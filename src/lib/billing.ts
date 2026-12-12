import { z } from "zod";
import { get } from "./db";
import { planById } from "./plans";

export interface PaymentProvider {
  createInvoice(request: { reference: string; amount: number; currency: "MNT"; callback: URL }): Promise<{ id: string; checkout: URL }>;
  // Implementations must query the authenticated merchant API using the stored invoice.
  check(invoice: string): Promise<unknown>;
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
  const result = settlement.safeParse(await provider.check(row.invoice));
  if (!result.success || result.data.invoice !== row.invoice || result.data.merchant !== merchant ||
      result.data.amount !== row.amount) return false;
  const now = Date.now();
  const saved = await get(`UPDATE invoices SET payment=?,paid_at=? WHERE reference=? AND invoice=?
    AND amount=? AND paid_at IS NULL AND expires_at>? RETURNING reference`,
    [result.data.payment,now,reference,row.invoice,row.amount,now]);
  return Boolean(saved);
}

// Keep callbacks unavailable until a merchant adapter and its credentials are provisioned.
export function paymentProvider(): PaymentProvider | null { return null; }
