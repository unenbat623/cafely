import { z } from "zod";
import { all, get, run } from "./db";
import { nextStage, type Line, type Stage, type Order, type Receipt, type OrderRequest } from "./orderTypes";

export const basket = z.object({
  id:z.uuid(),
  destination:z.string().regex(/^(pickup|[1-9]\d{0,2})$/),
  note:z.string().trim().max(240),
  currency:z.string().max(6),
  items:z.array(z.object({id:z.string().min(1).max(40),qty:z.int().min(1).max(20),price:z.number().min(0).max(1e8)})).min(1).max(30)
}).refine(b=>new Set(b.items.map(i=>i.id)).size===b.items.length);

export async function accepting(shop:string) {
  return !!await get("SELECT 1 FROM order_settings WHERE shop_id=? AND enabled=1",[shop]);
}

export async function setAccepting(shop:string,enabled:boolean) {
  await run("INSERT INTO order_settings VALUES(?,?) ON CONFLICT(shop_id) DO UPDATE SET enabled=excluded.enabled",[shop,Number(enabled)]);
}

export async function receipt(shop:string,id:string):Promise<Receipt|undefined> {
  const row = await get<Omit<Receipt,"lines">&{lines:string}>(
    "SELECT ticket,status,total,currency,destination,lines FROM food_orders WHERE shop_id=? AND id=?",[shop,id]);
  // Copy into a plain object so it can cross the server action boundary.
  return row ? {ticket:String(row.ticket),status:row.status,total:Number(row.total),currency:String(row.currency),
    destination:String(row.destination),lines:JSON.parse(row.lines) as Line[]} : undefined;
}

export class OrderConflictError extends Error {
  constructor() { super("Order ID already belongs to a different basket"); }
}

/** Compare against the immutable saved line/price snapshot, not today's menu. */
export async function matchingReceipt(shop:string,b:OrderRequest):Promise<Receipt|undefined> {
  const row = await get<{note:string;destination:string;currency:string;lines:string}>(
    "SELECT note,destination,currency,lines FROM food_orders WHERE shop_id=? AND id=?", [shop,b.id]);
  if (!row) return undefined;
  const saved = JSON.parse(row.lines) as Line[];
  if (row.note !== b.note.trim() || row.destination !== b.destination || row.currency !== b.currency ||
      saved.length !== b.items.length || !b.items.every(i => saved.some(l => l.id===i.id && l.qty===i.qty && l.price===i.price))) {
    throw new OrderConflictError();
  }
  return receipt(shop,b.id);
}

export async function placeOrder(shop:string, raw:unknown) {
  const b = basket.parse(raw);
  const existing = await matchingReceipt(shop,b);
  if (existing) return existing;
  // A short per-shop number is easy to call out at the counter. Two simultaneous
  // orders can race for the same number; the unique index rejects one and it retries.
  for (let attempt = 1; ; attempt++) {
    try { await insertOrder(shop,b); break; }
    catch (error) {
      if (await matchingReceipt(shop,b)) break; // A parallel retry of this same order already stored it.
      if (attempt === 3) throw error;
    }
  }
  const saved = await matchingReceipt(shop,b);
  if (saved) return saved;
  // A rejected UUID must never later become a real order (e.g. a paused shop
  // reopens while an earlier request is still in flight). SQLite serializes
  // this decision with the guarded INSERT above.
  await run(`INSERT INTO food_order_rejections(shop_id,id,created)
    SELECT ?,?,? WHERE NOT EXISTS (SELECT 1 FROM food_orders WHERE shop_id=? AND id=?)
    ON CONFLICT(shop_id,id) DO NOTHING`, [shop,b.id,Date.now(),shop,b.id]);
  return matchingReceipt(shop,b);
}

async function insertOrder(shop:string,b:z.infer<typeof basket>) {
  const now = Date.now();
  // Validate the complete basket and snapshot live menu prices in one statement.
  await run(`WITH lines AS (
    SELECT i.id,i.name,i.price,json_extract(j.value,'$.qty') qty
    FROM json_each(?) j JOIN items i ON i.id=json_extract(j.value,'$.id')
    JOIN categories c ON c.id=i.category_id AND c.shop_id=i.shop_id
    WHERE i.shop_id=? AND i.available=1 AND c.visible=1 AND i.price=json_extract(j.value,'$.price')
  )
  INSERT INTO food_orders(id,shop_id,ticket,destination,note,lines,total,currency,created,updated)
  SELECT ?,s.id,(SELECT CAST(coalesce(max(CAST(ticket AS INTEGER)),0)+1 AS TEXT) FROM food_orders WHERE shop_id=s.id),?,?,
    (SELECT json_group_array(json_object('id',id,'name',name,'price',price,'qty',qty)) FROM lines),
    (SELECT sum(price*qty) FROM lines),?,?,?
  FROM shops s JOIN order_settings os ON os.shop_id=s.id
  WHERE s.id=? AND s.status='active' AND os.enabled=1 AND s.owner_id NOT IN (SELECT user_id FROM suspended)
    AND NOT EXISTS (SELECT 1 FROM food_order_rejections r WHERE r.shop_id=s.id AND r.id=?)
    AND coalesce(json_extract(s.settings,'$.currency'),'₮')=? AND (SELECT count(*) FROM lines)=?
  ON CONFLICT(id) DO NOTHING`,
  [JSON.stringify(b.items),shop,b.id,b.destination,b.note,b.currency,now,now,shop,b.id,b.currency,b.items.length]);
}

export async function ordersFor(shop:string) {
  const rows = await all<Omit<Order,"lines">&{lines:string}>(`SELECT id,ticket,status,total,currency,created,destination,note,lines FROM food_orders
    WHERE shop_id=? AND (status NOT IN ('done','cancelled') OR created>=?)
    ORDER BY status IN ('done','cancelled'), created DESC`,[shop,Date.now()-86400000]);
  return rows.map(r=>({...r,lines:JSON.parse(r.lines) as Order["lines"]}));
}

export async function progress(shop:string,id:string,from:Stage,to:Stage) {
  if (!Object.hasOwn(nextStage,from) || (nextStage[from]!==to && to!=="cancelled")) return;
  await run("UPDATE food_orders SET status=?,updated=? WHERE shop_id=? AND id=? AND status=?",[to,Date.now(),shop,id,from]);
}
