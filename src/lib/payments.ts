import { all, get, run } from "./db";
import { createInvoice, findPayment, type BankLink, type QPayAccount } from "./qpay";
import { seal, unseal, vaultReady } from "./vault";

/** Guests pay the cafe directly, so each shop uses its own QPay merchant account. */
export async function shopAccount(shop: string): Promise<QPayAccount | null> {
  if (!vaultReady()) return null;
  const row = await get<{ username: string; secret: string; invoice_code: string }>("SELECT username,secret,invoice_code FROM payment_accounts WHERE shop_id=?", [shop]);
  if (!row) return null;
  try { return { username: row.username, password: unseal(row.secret, shop), invoiceCode: row.invoice_code }; }
  catch { console.error(JSON.stringify({ level: "error", event: "payment_account_unreadable" })); return null; }
}

export async function saveAccount(shop: string, account: QPayAccount) {
  await run(`INSERT INTO payment_accounts(shop_id,username,secret,invoice_code) VALUES(?,?,?,?)
    ON CONFLICT(shop_id) DO UPDATE SET username=excluded.username,secret=excluded.secret,invoice_code=excluded.invoice_code`,
    [shop, account.username, seal(account.password, shop), account.invoiceCode]);
}

export type OrderPayment = { qr: string; links: BankLink[]; amount: number; paid: boolean };
type Row = { invoice: string; qr: string; links: string; amount: number; paid: number | null };
const read = (shop: string, order: string) => get<Row>("SELECT invoice,qr,links,amount,paid FROM order_payments WHERE shop_id=? AND order_id=?", [shop, order]);
const view = (r: Row): OrderPayment => ({ qr: String(r.qr), links: JSON.parse(r.links) as BankLink[], amount: Number(r.amount), paid: r.paid !== null });

export async function orderPayment(shop: string, order: string) {
  const row = await read(shop, order);
  return row ? view(row) : null;
}

export async function startPayment(shop: string, order: string): Promise<OrderPayment | null> {
  const saved = await orderPayment(shop, order);
  if (saved) return saved;
  const [account, row] = await Promise.all([shopAccount(shop),
    get<{ ticket: string; total: number; currency: string }>("SELECT ticket,total,currency FROM food_orders WHERE shop_id=? AND id=? AND status<>'cancelled'", [shop, order])]);
  if (!account || !row || row.currency !== "₮" || !(row.total > 0)) return null;
  const amount = Math.round(row.total);
  const invoice = await createInvoice(account, { reference: order, amount, description: "Захиалга #" + row.ticket,
    callback: process.env.SITE_URL + "/api/pay/order/" + order });
  // Two taps can both reach QPay; only the first stored invoice is ever shown.
  await run("INSERT INTO order_payments(order_id,shop_id,invoice,qr,links,amount,created) VALUES(?,?,?,?,?,?,?) ON CONFLICT(order_id) DO NOTHING",
    [order, shop, invoice.id, invoice.qr, JSON.stringify(invoice.links), amount, Date.now()]);
  return orderPayment(shop, order);
}

/** Ask QPay whether an order is paid. The callback itself is never trusted. */
export async function settleOrder(order: string, throttle = 0) {
  const now = Date.now();
  const row = await get<{ shop_id: string; invoice: string; amount: number }>(`UPDATE order_payments SET checked=?
    WHERE order_id=? AND paid IS NULL AND checked<=? RETURNING shop_id,invoice,amount`, [now, order, now - throttle]);
  if (!row) return;
  const account = await shopAccount(row.shop_id);
  const payment = account && await findPayment(account, row.invoice, Number(row.amount));
  if (payment) await run("UPDATE order_payments SET payment=?,paid=? WHERE order_id=? AND paid IS NULL", [payment, Date.now(), order]);
}

/** Catch payments whose callback was lost while the kitchen screen is open. */
export async function settleOpenOrders(shop: string) {
  const rows = await all<{ order_id: string }>(`SELECT p.order_id FROM order_payments p JOIN food_orders o ON o.id=p.order_id
    WHERE p.shop_id=? AND p.paid IS NULL AND p.created>? ORDER BY p.checked LIMIT 5`, [shop, Date.now() - 3 * 3600_000]);
  await Promise.allSettled(rows.map(r => settleOrder(r.order_id, 30_000)));
}

export async function paidOrders(shop: string) {
  return new Set((await all<{ order_id: string }>("SELECT order_id FROM order_payments WHERE shop_id=? AND paid IS NOT NULL AND created>?",
    [shop, Date.now() - 7 * 86400_000])).map(r => r.order_id));
}
