import { randomUUID } from "node:crypto";
import { all,get,run } from "./db";
import { digest } from "./security";
import { seal,unseal,vaultReady } from "./vault";
import { planById } from "./plans";
import { createWireCheckout,createWireIntent,matchesWireIntent,retrieveWireIntent,safeCheckout,validWireKey,validWebhookSecret,verifyWireKey } from "./wire";

type Attempt={id:string;shop_id:string;kind:"order"|"plan";subject:string;amount:number;fingerprint:string;return_url:string;description:string;created:number;expires:number;intent:string|null;checkout:string;state:"open"|"paid"|"canceled";checked:number;paid_at:number|null};
const platformKey=()=>validWireKey(process.env.WIRE_API_KEY??"")?process.env.WIRE_API_KEY!:null;
export const wireBillingReady=()=>process.env.WIRE_BILLING_ENABLED==="1" && !!platformKey() && validWebhookSecret(process.env.WIRE_WEBHOOK_SECRET??"");
export const wireShopsReady=()=>process.env.WIRE_SHOPS_ENABLED==="1" && vaultReady();
export async function wireShopKey(shop:string) {
  if (!vaultReady()) return null;
  const row=await get<{secret:string;fingerprint:string}>("SELECT secret,fingerprint FROM wire_accounts WHERE shop_id=?",[shop]);
  if (!row) return null;
  try { const key=unseal(row.secret,`wire:${shop}`); return validWireKey(key)&&digest(key)===row.fingerprint?key:null; }
  catch { return null; }
}
export async function connectWireAccount(shop:string,key:string) {
  if(!wireShopsReady() || !validWireKey(key) || key===platformKey() || !await verifyWireKey(key)) return false;
  // No key switch while any payment is unresolved; do not route shop proceeds to Cafely.
  await run(`INSERT INTO wire_accounts(shop_id,secret,fingerprint)
    SELECT ?,?,? WHERE NOT EXISTS(SELECT 1 FROM payment_accounts WHERE shop_id=?)
      AND NOT EXISTS(SELECT 1 FROM wire_attempts WHERE shop_id=? AND kind='order' AND state='open')
      AND NOT EXISTS(SELECT 1 FROM order_payments WHERE shop_id=? AND paid IS NULL)
      AND NOT EXISTS(SELECT 1 FROM qpay_order_claims WHERE shop_id=?)
    ON CONFLICT(shop_id) DO UPDATE SET secret=excluded.secret,fingerprint=excluded.fingerprint`,
    [shop,seal(key,`wire:${shop}`),digest(key),shop,shop,shop,shop]);
  return (await wireShopKey(shop))===key;
}
export async function disconnectWireAccount(shop:string) {
  await run(`DELETE FROM wire_accounts WHERE shop_id=? AND NOT EXISTS(SELECT 1 FROM wire_attempts WHERE shop_id=? AND kind='order' AND state='open')`,[shop,shop]);
  return !await get("SELECT 1 FROM wire_accounts WHERE shop_id=?",[shop]);
}
const orderAttempt=(shop:string,order:string)=>get<Attempt>(`SELECT * FROM wire_attempts WHERE shop_id=? AND kind='order' AND subject=? AND state IN ('open','paid') LIMIT 1`,[shop,order]);
const openPlanAttempt=(shop:string)=>get<Attempt>(`SELECT * FROM wire_attempts WHERE shop_id=? AND kind='plan' AND state='open' LIMIT 1`,[shop]);
const input=(a:Attempt)=>({reference:a.id,amount:Number(a.amount),description:a.description,expires:Number(a.expires),returnUrl:a.return_url});
function origin() { const u=new URL(process.env.SITE_URL??""); if(u.protocol!=="https:"||u.username||u.password||u.pathname!=="/"||u.search||u.hash) throw Error("Wire requires canonical HTTPS SITE_URL"); return u.origin; }
function view(a:Attempt) { return {qr:"",links:[],amount:Number(a.amount),paid:a.state==="paid",checkoutUrl:safeCheckout(a.checkout)?a.checkout:undefined,provider:"wire" as const}; }
async function ensureCheckout(a:Attempt,key:string) {
  if (a.fingerprint!==digest(key)) throw Error("Wire account changed; reconcile existing intent first");
  if(a.state!=="open"||a.checkout) return a;
  let id=a.intent;
  if(!id) {
    // A durable attempt was inserted before any external request. A lost reply reuses the exact same key/body.
    const i=await createWireIntent(key,input(a));
    await run("UPDATE wire_attempts SET intent=? WHERE id=? AND intent IS NULL AND state='open'",[i.id,a.id]);
    id=(await get<Attempt>("SELECT * FROM wire_attempts WHERE id=?",[a.id]))?.intent??null;
    if(id!==i.id) throw Error("Wire intent changed");
  }
  const checkout=await createWireCheckout(key,id,input(a));
  await run("UPDATE wire_attempts SET checkout=? WHERE id=? AND intent=? AND checkout='' AND state='open'",[checkout,a.id,id]);
  return (await get<Attempt>("SELECT * FROM wire_attempts WHERE id=?",[a.id]))!;
}
export async function wireOrderPayment(shop:string,order:string) {
  const a=await orderAttempt(shop,order);
  return a?view(a):null;
}
export async function startWireOrder(shop:string,order:string) {
  const key=await wireShopKey(shop); if(!wireShopsReady()||!key) return null;
  const row=await get<{total:number;ticket:string;currency:string;slug:string}>(`SELECT o.total,o.ticket,o.currency,s.slug FROM food_orders o JOIN shops s ON s.id=o.shop_id
    WHERE o.id=? AND o.shop_id=? AND o.status<>'cancelled'`,[order,shop]);
  if(!row || row.currency!=="₮" || !Number.isSafeInteger(row.total)||row.total<=0||row.total>1_000_000_000) return null;
  const now=Date.now();
  await run(`INSERT INTO wire_attempts(id,shop_id,kind,subject,amount,fingerprint,return_url,description,created,expires)
    SELECT ?,?,'order',?,?,?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM order_payments WHERE order_id=?)
      AND NOT EXISTS(SELECT 1 FROM qpay_order_claims WHERE order_id=?)
      AND EXISTS(SELECT 1 FROM wire_accounts WHERE shop_id=? AND fingerprint=?)
      AND EXISTS(SELECT 1 FROM food_orders WHERE id=? AND shop_id=? AND status<>'cancelled') ON CONFLICT DO NOTHING`,
    [randomUUID(),shop,order,row.total,digest(key),`${origin()}/s/${encodeURIComponent(row.slug)}/menu/order/${encodeURIComponent(order)}`,`Захиалга #${row.ticket}`,now,now+3600000,order,order,shop,digest(key),order,shop]);
  const a=await orderAttempt(shop,order); return a?view(await ensureCheckout(a,key)):null;
}
export async function wirePlanInvoice(shop:string,plan:string) {
  const a=await openPlanAttempt(shop); return a&&a.subject===plan&&a.checkout?{...view(a),reference:a.id}:null;
}
export async function startWirePlan(shop:string,plan:"basic"|"pro") {
  const key=platformKey(); if(!wireBillingReady()||!key) return false;
  const row=await get<{slug:string}>("SELECT slug FROM shops WHERE id=? AND status='active'",[shop]); if(!row)return false;
  const {price,name}=planById(plan),now=Date.now();
  await run(`INSERT INTO wire_attempts(id,shop_id,kind,subject,amount,fingerprint,return_url,description,created,expires)
    SELECT ?,?,'plan',?,?,?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM invoices WHERE shop_id=? AND paid_at IS NULL)
      AND NOT EXISTS(SELECT 1 FROM subscriptions WHERE shop_id=? AND paid_until>? AND
        ((plan='pro' AND ?='basic') OR (plan=? AND paid_until>=?))) ON CONFLICT DO NOTHING`,
    [randomUUID(),shop,plan,price,digest(key),`${origin()}/dashboard/${encodeURIComponent(row.slug)}/payments`,`Cafely ${name} багц, 30 хоног`,now,now+3600000,shop,shop,now,plan,plan,now+7*86400000]);
  const a=await openPlanAttempt(shop);
  return !!a&&a.subject===plan&&!!(await ensureCheckout(a,key)).checkout;
}
async function settleAttempt(a:Attempt) {
  if(!a.intent||a.state!=="open") return;
  const key=a.kind==="plan"?platformKey():await wireShopKey(a.shop_id);
  if(!key||digest(key)!==a.fingerprint) throw Error("Wire reconciliation credentials changed");
  const i=await retrieveWireIntent(key,a.intent);
  if(!matchesWireIntent(i,input(a),a.intent)) throw Error("Wire settlement mismatch");
  if (i.status==="canceled") {await run("UPDATE wire_attempts SET state='canceled' WHERE id=? AND state='open'",[a.id]);return;}
  if(i.status!=="succeeded") return;
  const now=Date.now();
  if(a.kind==="plan") {
    if(!["basic","pro"].includes(a.subject)||planById(a.subject).price!==Number(a.amount))throw Error("Wire plan mismatch");
    // If another payment upgraded the account during checkout, require operator review rather than downgrade an active plan.
    if(a.subject==="basic"&&await get("SELECT 1 FROM subscriptions WHERE shop_id=? AND plan='pro' AND paid_until>?",[a.shop_id,now]))throw Error("Wire plan reconciliation requires review");
    await run(`INSERT INTO invoices(reference,shop_id,plan,amount,invoice,expires_at) VALUES(?,?,?,?,?,?) ON CONFLICT(reference) DO NOTHING`,[a.id,a.shop_id,a.subject,a.amount,a.intent,a.expires]);
    await run(`UPDATE invoices SET payment=?,paid_at=? WHERE reference=? AND shop_id=? AND plan=? AND amount=? AND invoice=? AND paid_at IS NULL`,[`wire:${a.intent}`,now,a.id,a.shop_id,a.subject,a.amount,a.intent]);
    if(!await get("SELECT 1 FROM invoices WHERE reference=? AND invoice=? AND paid_at IS NOT NULL AND payment=?",[a.id,a.intent,`wire:${a.intent}`]))throw Error("Wire invoice mismatch");
  }
  await run("UPDATE wire_attempts SET state='paid',paid_at=? WHERE id=? AND state='open' AND intent=?",[now,a.id,a.intent]);
}
async function poll(a:Attempt,throttle:number) {
  const now=Date.now();
  const claimed=await get<Attempt>("UPDATE wire_attempts SET checked=? WHERE id=? AND state='open' AND intent IS NOT NULL AND checked<=? RETURNING *",[now,a.id,now-throttle]);
  if(claimed)await settleAttempt(claimed);
}
export async function settleWireOrder(shop:string,order:string,throttle=8000) {const a=await orderAttempt(shop,order);if(a)await poll(a,throttle);}
export async function settleWireOrders(shop:string) {const list=await all<Attempt>("SELECT * FROM wire_attempts WHERE shop_id=? AND kind='order' AND state='open' AND intent IS NOT NULL ORDER BY checked LIMIT 5",[shop]);await Promise.allSettled(list.map(a=>poll(a,30000)));}
export async function settleWirePlans(shop:string) {const a=await openPlanAttempt(shop);if(a)await poll(a,10000);}
export async function settleWireWebhook(intent:string) {const a=await get<Attempt>("SELECT * FROM wire_attempts WHERE intent=? AND kind='plan'",[intent]);if(a)await settleAttempt(a);}
export async function wirePaidOrders(shop:string) {return (await all<{subject:string}>("SELECT subject FROM wire_attempts WHERE shop_id=? AND kind='order' AND state='paid' AND created>?",[shop,Date.now()-7*86400000])).map(a=>a.subject);}
