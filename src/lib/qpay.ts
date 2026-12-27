import { z } from "zod";
import { digest } from "./security";

/** QPay Merchant API v2. Set QPAY_BASE=https://merchant-sandbox.qpay.mn to test. */
export type QPayAccount = { username: string; password: string; invoiceCode: string };
export type BankLink = { name: string; link: string };
export type Checkout = { id: string; qr: string; links: BankLink[] };

const base = () => process.env.QPAY_BASE === "https://merchant-sandbox.qpay.mn" ? process.env.QPAY_BASE : "https://merchant.qpay.mn";
const tokens = new Map<string, { value: string; until: number }>();
const cacheKey = (a: QPayAccount) => digest(base() + "\n" + a.username + "\n" + a.password);

async function request(path: string, authorization: string, body?: unknown) {
  return fetch(base() + path, {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(12000),
    headers: { Authorization: authorization, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
}

async function token(account: QPayAccount, fresh = false) {
  const key = cacheKey(account), cached = tokens.get(key);
  if (!fresh && cached && cached.until > Date.now() + 60_000) return cached.value;
  const res = await request("/v2/auth/token", "Basic " + Buffer.from(account.username + ":" + account.password).toString("base64"));
  if (!res.ok) throw new Error("QPay auth " + res.status);
  const data = z.object({ access_token: z.string().min(1), expires_in: z.coerce.number() }).parse(await res.json());
  // expires_in is an absolute Unix time in seconds, not a duration.
  if (tokens.size > 500) tokens.clear();
  tokens.set(key, { value: data.access_token, until: data.expires_in * 1000 });
  return data.access_token;
}

async function call(account: QPayAccount, path: string, body: unknown) {
  let res = await request(path, "Bearer " + await token(account), body);
  if (res.status === 401 || res.status === 403) res = await request(path, "Bearer " + await token(account, true), body);
  if (!res.ok) throw new Error("QPay " + path + " " + res.status);
  return res.json() as Promise<unknown>;
}

export const verifyAccount = (account: QPayAccount) => token(account, true).then(() => true, () => false);

export async function createInvoice(account: QPayAccount, input: { reference: string; amount: number; description: string; callback: string }): Promise<Checkout> {
  const data = z.object({
    invoice_id: z.string().min(1), qr_text: z.string().min(1),
    urls: z.array(z.object({ name: z.string().default(""), description: z.string().nullish(), link: z.string() })).default([]),
  }).parse(await call(account, "/v2/invoice", {
    invoice_code: account.invoiceCode, sender_invoice_no: input.reference, invoice_receiver_code: "terminal",
    invoice_description: input.description.slice(0, 200), amount: input.amount, callback_url: input.callback,
  }));
  return {
    id: data.invoice_id, qr: data.qr_text,
    // Bank app deep links use their own schemes; never render one that could run script.
    links: data.urls.filter(u => /^[a-z][a-z0-9+.-]*:\/\//i.test(u.link) && !/^(javascript|data|vbscript|file):/i.test(u.link))
      .map(u => ({ name: u.description || u.name, link: u.link })),
  };
}

/** The settled payment for an invoice, or null while less than `amount` has arrived. */
export async function findPayment(account: QPayAccount, invoice: string, amount: number) {
  const data = z.object({ rows: z.array(z.object({
    payment_id: z.coerce.string(), payment_status: z.string(), payment_amount: z.coerce.number(), payment_currency: z.string().nullish(),
  })).nullish() }).parse(await call(account, "/v2/payment/check", {
    object_type: "INVOICE", object_id: invoice, offset: { page_number: 1, page_limit: 100 },
  }));
  const paid = (data.rows ?? []).filter(r => r.payment_status === "PAID" && (r.payment_currency ?? "MNT") === "MNT");
  return paid.length && paid.reduce((sum, r) => sum + r.payment_amount, 0) >= amount ? paid[0].payment_id : null;
}
