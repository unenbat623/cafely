import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

// Wire Merchant API: https://docs.wire.mn/docs/quickstart. No live requests in tests.
export const validWireKey = (v: string) => /^sk_live_[a-zA-Z0-9_-]{8,240}$/.test(v);
export const validWebhookSecret = (v: string) => /^whsec_[a-zA-Z0-9_-]{8,240}$/.test(v);
const intentId = z.string().regex(/^pi_[a-zA-Z0-9_-]{1,150}$/);
const Intent = z.object({id:intentId, object:z.literal("payment_intent"), amount:z.number().int().positive(),
  currency:z.literal("MNT"), status:z.string(), metadata:z.record(z.string(),z.string()), livemode:z.literal(true), expires_at:z.number().int()});
export type WireIntent = z.infer<typeof Intent>;
export type WireInput = {reference:string; amount:number; description:string; expires:number; returnUrl:string};

async function request(key:string, path:string, data?:unknown, idempotency?:string) {
  if (!validWireKey(key)) throw new Error("Wire configuration unavailable");
  const response=await fetch("https://api.wire.mn/v1"+path, {
    method:data===undefined?"GET":"POST", redirect:"error", cache:"no-store", signal:AbortSignal.timeout(12000),
    headers:{Authorization:"Bearer "+key,...(data===undefined?{}:{"Content-Type":"application/json","Idempotency-Key":idempotency!})},
    body:data===undefined?undefined:JSON.stringify(data)
  });
  if (!response.ok) throw new Error("Wire API "+response.status);
  return response.json() as Promise<unknown>;
}
export async function verifyWireKey(key:string) {
  try { return z.object({object:z.literal("list"),data:z.array(z.unknown())}).safeParse(await request(key,"/payment_intents?limit=1")).success; }
  catch { return false; }
}
export function matchesWireIntent(intent:WireIntent,input:Pick<WireInput,"reference"|"amount">,id?:string) {
  return (!id || intent.id===id) && intent.amount===input.amount && intent.metadata.cafely_ref===input.reference;
}
export async function createWireIntent(key:string,input:WireInput) {
  const intent=Intent.parse(await request(key,"/payment_intents",{amount:input.amount,currency:"MNT",description:input.description,
    metadata:{cafely_ref:input.reference},expires_at:Math.floor(input.expires/1000)},`cafely-${input.reference}-intent`));
  if (!matchesWireIntent(intent,input)) throw new Error("Wire intent mismatch");
  return intent;
}
export async function retrieveWireIntent(key:string,id:string) {
  return Intent.parse(await request(key,"/payment_intents/"+intentId.parse(id)));
}
export function safeCheckout(url:string) {
  try { const u=new URL(url); return u.origin==="https://pay.wire.mn" && !u.username && !u.password && !u.search && !u.hash && /^\/c\/[a-zA-Z0-9_-]{1,200}$/.test(u.pathname); }
  catch { return false; }
}
export async function createWireCheckout(key:string,intent:string,input:WireInput) {
  const data=z.object({object:z.literal("checkout_session"),payment_intent:intentId,url:z.string().refine(safeCheckout)}).parse(
    await request(key,"/checkout/sessions",{payment_intent:intentId.parse(intent),success_url:input.returnUrl,cancel_url:input.returnUrl},`cafely-${input.reference}-checkout`));
  if (data.payment_intent!==intent) throw new Error("Wire checkout mismatch");
  return data.url;
}
export function verifyWireSignature(raw:Uint8Array,header:string,secret:string,now=Date.now()) {
  if (!validWebhookSecret(secret) || header.length>512) return false;
  const parts=header.split(",").map(p=>p.trim());
  const t=parts.filter(p=>p.startsWith("t=")),v=parts.filter(p=>p.startsWith("v1="));
  if(t.length!==1||v.length!==1||!/^t=\d{1,12}$/.test(t[0])||!/^v1=[0-9a-f]{64}$/i.test(v[0])) return false;
  const timestamp=t[0].slice(2);
  if (Math.abs(now/1000-Number(timestamp))>300) return false;
  const expected=createHmac("sha256",secret).update(timestamp+".").update(raw).digest();
  return timingSafeEqual(expected,Buffer.from(v[0].slice(3),"hex"));
}
