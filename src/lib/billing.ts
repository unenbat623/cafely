import { randomUUID } from "node:crypto";
import { z } from "zod";
import { get, run } from "./db";
import { planById, type PlanId } from "./plans";
import { createInvoice, findPayment, type BankLink, type Checkout, type QPayAccount } from "./qpay";
import { wireBillingReady, wirePlanInvoice, startWirePlan } from "./wire-payments";

export interface PaymentProvider {
  createInvoice(request: { reference: string; amount: number; description: string; callback: string }): Promise<Checkout>;
  // Implementations must query the authenticated merchant API using the stored invoice.
  check(invoice: string, amount: number): Promise<unknown>;
}

const settlement = z.object({
  invoice: z.string().min(1), payment: z.string().min(1).max(200),
  merchant: z.string().min(1), amount: z.number().int().positive(),
  currency: z.literal("MNT"), status: z.literal("PAID"),
});

export async function reconcile(provider: PaymentProvider, reference: string, merchant: string) {
  const row = await get<{ invoice: string; amount: number; plan: string; paid_at: number | null }>(
    "SELECT invoice,amount,plan,paid_at FROM invoices WHERE reference=?", [reference]);
  if (!row || row.amount !== planById(row.plan).price) return false;
  if (row.paid_at !== null) return true;
  const result = settlement.safeParse(await provider.check(row.invoice, row.amount));
  if (!result.success || result.data.invoice !== row.invoice || result.data.merchant !== merchant ||
      result.data.amount !== row.amount) return false;
  const now = Date.now();
  const saved = await get(`UPDATE invoices SET payment=?,paid_at=? WHERE reference=? AND invoice=?
    AND amount=? AND paid_at IS NULL AND expires_at>? RETURNING reference`,
    [result.data.payment,now,reference,row.invoice,row.amount,now]);
  return Boolean(saved);
}

/** The platform's own QPay account, which receives plan fees. */
function platformAccount(): QPayAccount | null {
  const { QPAY_USERNAME: username, QPAY_PASSWORD: password, QPAY_INVOICE_CODE: invoiceCode } = process.env;
  return username && password && invoiceCode ? { username, password, invoiceCode } : null;
}
export const platformMerchant = () => platformAccount()?.username ?? "";

export function paymentProvider(): PaymentProvider | null {
  const account = platformAccount();
  return account && {
    createInvoice: request => createInvoice(account, request),
    async check(invoice, amount) {
      const payment = await findPayment(account, invoice, amount);
      return payment && { invoice, payment, merchant: account.username, amount, currency: "MNT", status: "PAID" };
    },
  };
}

const DAY = 86_400_000;
const RANK: Record<PlanId, number> = { free: 0, basic: 1, pro: 2 };

export async function subscription(shop: string) {
  const row = await get<{ plan: PlanId; paid_until: number }>("SELECT plan,paid_until FROM subscriptions WHERE shop_id=?", [shop]);
  return row && row.paid_until > Date.now() ? { plan: row.plan, until: Number(row.paid_until) } : null;
}

/** Renew near the end of the month, or upgrade. Buying a lower plan would relabel days already paid for. */
export function canBuy(current: { plan: PlanId; until: number } | null, plan: PlanId, now = Date.now()) {
  if (plan === "free") return false;
  return !current || RANK[plan] > RANK[current.plan] || (plan === current.plan && current.until - now < 7 * DAY);
}

export const billingAvailable = () => process.env.WIRE_BILLING_ENABLED === "1" ? wireBillingReady() : paymentProvider() !== null;

export async function openInvoice(shop: string, plan: PlanId) {
  const row = await get<{ reference: string; qr: string; links: string; amount: number }>(`SELECT i.reference,l.qr,l.links,i.amount
    FROM invoices i JOIN invoice_links l ON l.reference=i.reference
    WHERE i.shop_id=? AND i.plan=? AND i.paid_at IS NULL AND i.expires_at>? ORDER BY i.expires_at DESC LIMIT 1`, [shop, plan, Date.now() + DAY]);
  return row ? { reference: row.reference, qr: row.qr, amount: Number(row.amount), links: JSON.parse(row.links) as BankLink[], checkoutUrl: undefined as string | undefined, provider: undefined as "wire" | undefined } : wirePlanInvoice(shop,plan);
}

export async function buyPlan(shop: string, plan: PlanId) {
  const provider = paymentProvider();
  if (!canBuy(await subscription(shop), plan) || plan === "free") return false;
  if (await openInvoice(shop, plan)) return true;
  if (process.env.WIRE_BILLING_ENABLED === "1") return wireBillingReady() && startWirePlan(shop,plan);
  if (!provider || await get("SELECT 1 FROM wire_attempts WHERE shop_id=? AND kind='plan' AND state='open'",[shop])) return false;
  const reference = randomUUID(), { price, name } = planById(plan);
  const invoice = await provider.createInvoice({ reference, amount: price, description: `Cafely ${name} багц, 30 хоног`,
    callback: `${process.env.SITE_URL}/api/billing/callback?reference=${reference}` });
  // Kept open for a week so a late callback still counts; reused only while a day remains.
  await run("INSERT INTO invoices(reference,shop_id,plan,amount,invoice,expires_at) VALUES(?,?,?,?,?,?)",
    [reference, shop, plan, price, invoice.id, Date.now() + 7 * DAY]);
  await run("INSERT INTO invoice_links(reference,qr,links) VALUES(?,?,?)", [reference, invoice.qr, JSON.stringify(invoice.links)]);
  return true;
}
