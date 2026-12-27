import test, { mock } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { get, run } from "../src/lib/db";
import { createShop } from "../src/lib/shops";
process.env.DATABASE_FILE = ":memory:";
delete process.env.TURSO_DATABASE_URL; delete process.env.VERCEL;
process.env.SEED_DEMO = "0";
process.env.SITE_URL = "https://cafely.test";
const keys = JSON.parse(execFileSync("node", ["scripts/keys.mjs"], { encoding: "utf8" }));
Object.assign(process.env, keys);

/** Fake QPay: records requests, `paid` controls what payment/check reports. */
function fakeQPay() {
  const state = { paid: 0, status: "PAID", invoices: [] as Record<string, unknown>[], auths: 0, expireOnce: false };
  mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    const { pathname } = new URL(url), body = init.body ? JSON.parse(String(init.body)) : {};
    if (pathname === "/v2/auth/token") { state.auths++; return Response.json({ access_token: "t" + state.auths, expires_in: Math.floor(Date.now() / 1000) + 86400 }); }
    if (state.expireOnce) { state.expireOnce = false; return new Response(null, { status: 401 }); }
    if (pathname === "/v2/invoice") { state.invoices.push(body); return Response.json({ invoice_id: "inv-" + body.sender_invoice_no, qr_text: "QR", qr_image: "",
      urls: [{ name: "Khan bank", description: "Хаан банк", link: "khanbank://q?qPay_QRcode=QR" }, { name: "bad", link: "javascript://alert(1)" }] }); }
    return Response.json({ count: state.paid ? 1 : 0, rows: state.paid ? [{ payment_id: "p-" + body.object_id, payment_status: state.status, payment_amount: String(state.paid), payment_currency: "MNT" }] : [] });
  });
  return state;
}

async function shopWithOrder(owner: string, total = 9000, status = "new") {
  await run("INSERT INTO users(id,email,salt,hash,created_at) VALUES(?,?,'','',1)", [owner, owner]);
  const shop = await createShop({ name: owner, ownerId: owner, withSampleMenu: false });
  const id = crypto.randomUUID();
  await run("INSERT INTO food_orders VALUES(?,?,'1','2','','[]',?,'₮',?,?,?)", [id, shop.id, total, status, Date.now(), Date.now()]);
  return { shop: shop.id, id };
}

test("guest payment uses the stored total and settles only when QPay confirms it", async () => {
  const p = await import("../src/lib/payments");
  const { shop, id } = await shopWithOrder("payer");
  const qpay = fakeQPay();
  try {
    assert.equal(await p.startPayment(shop, id), null, "no merchant account yet");
    await p.saveAccount(shop, { username: "cafe", password: "s3cret", invoiceCode: "CAFE" });
    assert(!(await get<{ secret: string }>("SELECT secret FROM payment_accounts WHERE shop_id=?", [shop]))!.secret.includes("s3cret"));
    assert.equal((await p.shopAccount(shop))?.password, "s3cret");
    qpay.expireOnce = true;
    const first = await p.startPayment(shop, id);
    assert.equal(qpay.auths, 2, "a rejected token is replaced once");
    assert.deepEqual(first, { qr: "QR", links: [{ name: "Хаан банк", link: "khanbank://q?qPay_QRcode=QR" }], amount: 9000, paid: false });
    assert.deepEqual(await p.startPayment(shop, id), first);
    assert.equal(qpay.invoices.length, 1);
    assert.equal(qpay.invoices[0].callback_url, "https://cafely.test/api/pay/order/" + id);
    await p.settleOrder(id); assert.equal((await p.orderPayment(shop, id))?.paid, false);
    qpay.paid = 100; await p.settleOrder(id); assert.equal((await p.orderPayment(shop, id))?.paid, false, "underpaid");
    qpay.paid = 9000; qpay.status = "FAILED"; await p.settleOrder(id); assert.equal((await p.orderPayment(shop, id))?.paid, false);
    qpay.status = "PAID"; await p.settleOrder(id, 60_000); assert.equal((await p.orderPayment(shop, id))?.paid, false, "throttled");
    await p.settleOrder(id); assert.equal((await p.orderPayment(shop, id))?.paid, true);
    assert((await p.paidOrders(shop)).has(id));
    assert.equal(await p.orderPayment("other", id), null);
    const off = await shopWithOrder("payer2", 5000, "cancelled");
    await p.saveAccount(off.shop, { username: "b", password: "b", invoiceCode: "B" });
    assert.equal(await p.startPayment(off.shop, off.id), null, "cancelled orders cannot be paid");
    await run("UPDATE payment_accounts SET secret=(SELECT secret FROM payment_accounts WHERE shop_id=?) WHERE shop_id=?", [shop, off.shop]);
    mock.method(console, "error", () => {});
    assert.equal(await p.shopAccount(off.shop), null, "a secret copied from another shop is unreadable");
  } finally { mock.restoreAll(); }
});

test("plans are bought, renewed late and never downgraded mid-term", async () => {
  const b = await import("../src/lib/billing");
  const { shop } = await shopWithOrder("subscriber");
  assert.equal(await b.buyPlan(shop, "basic"), false);
  Object.assign(process.env, { QPAY_USERNAME: "cafely", QPAY_PASSWORD: "x", QPAY_INVOICE_CODE: "CAFELY" });
  const qpay = fakeQPay();
  try {
    assert.equal(await b.buyPlan(shop, "free"), false);
    assert(await b.buyPlan(shop, "basic")); assert(await b.buyPlan(shop, "basic"));
    assert.equal(qpay.invoices.length, 1); assert.equal(qpay.invoices[0].amount, 39000);
    const open = (await b.openInvoice(shop, "basic"))!;
    const provider = b.paymentProvider()!;
    assert.equal(await b.reconcile(provider, open.reference, "cafely"), false);
    qpay.paid = 39000;
    assert.equal(await b.reconcile(provider, open.reference, "cafely"), true);
    assert.equal(await b.reconcile(provider, open.reference, "cafely"), true);
    const current = (await b.subscription(shop))!;
    assert.equal(current.plan, "basic");
    assert(current.until < Date.now() + 31 * 86400_000, "a repeated callback adds no days");
    assert.equal(b.canBuy(current, "basic"), false); assert.equal(b.canBuy(current, "pro"), true);
    assert.equal(b.canBuy(current, "basic", current.until - 86400_000), true);
    assert.equal(b.canBuy({ ...current, plan: "pro" }, "basic"), false);
  } finally { mock.restoreAll(); for (const k of ["QPAY_USERNAME", "QPAY_PASSWORD", "QPAY_INVOICE_CODE"]) delete process.env[k]; }
});

test("sales count handed-over orders by Ulaanbaatar day", async () => {
  const { salesReport } = await import("../src/lib/sales");
  const { shop } = await shopWithOrder("seller");
  const now = Date.parse("2026-12-27T04:00:00Z"); // 12:00 in Ulaanbaatar
  const add = (at: string, status: string, qty: number) => run("INSERT INTO food_orders VALUES(?,?,?,'1','',?,?,'₮',?,?,1)",
    [crypto.randomUUID(), shop, crypto.randomUUID(), JSON.stringify([{ id: "a", name: "Латте", qty, price: 8000 }]), qty * 8000, status, Date.parse(at)]);
  await add("2026-12-26T16:30:00Z", "done", 2); // 00:30 on the 27th
  await add("2026-12-26T15:30:00Z", "done", 1); // 23:30 on the 26th
  await add("2026-12-27T03:00:00Z", "cancelled", 9);
  const today = await salesReport(shop, 1, "₮", now);
  assert.equal(today.revenue, 16000); assert.deepEqual(today.byHour.map(h => ({ ...h })), [{ hour: 0, orders: 1 }]);
  const week = await salesReport(shop, 7, "₮", now);
  assert.equal(week.orders, 2); assert.equal(week.byDay.length, 7);
  assert.deepEqual(week.byDay.slice(-2).map(d => d.revenue), [8000, 16000]);
  assert.deepEqual({ ...week.items[0] }, { name: "Латте", qty: 3, revenue: 24000 });
});

test("push goes only to known services with a verifiable VAPID signature", async () => {
  const { isPushEndpoint, notifyShop } = await import("../src/lib/push");
  for (const bad of ["http://fcm.googleapis.com/x", "https://fcm.googleapis.com.evil.test/x", "https://127.0.0.1/", "https://push.apple.com.evil.test/", "x"]) assert(!isPushEndpoint(bad), bad);
  assert(isPushEndpoint("https://web.push.apple.com/abc"));
  const endpoint = "https://fcm.googleapis.com/fcm/send/abc";
  assert(isPushEndpoint(endpoint));
  const { shop } = await shopWithOrder("pusher");
  await run("INSERT INTO push_subscriptions VALUES(?,?,'pusher',1)", [endpoint, shop]);
  let auth = "";
  mock.method(globalThis, "fetch", async (_: string, init: RequestInit) => { auth = (init.headers as Record<string, string>).Authorization; return new Response(null, { status: 410 }); });
  try { await notifyShop(shop); } finally { mock.restoreAll(); }
  const [, head, body, sig] = /t=([^.]+)\.([^.]+)\.([^,]+)/.exec(auth)!;
  assert.equal(JSON.parse(Buffer.from(body, "base64url").toString()).aud, "https://fcm.googleapis.com");
  const key = await crypto.subtle.importKey("raw", Buffer.from(keys.VAPID_PUBLIC_KEY, "base64url"), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
  assert(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, Buffer.from(sig, "base64url"), Buffer.from(head + "." + body)));
  assert.equal(await get("SELECT 1 FROM push_subscriptions WHERE shop_id=?", [shop]), undefined, "gone devices are removed");
});
