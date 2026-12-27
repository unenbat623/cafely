"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { allowAttempt, requireShop } from "@/lib/auth";
import { buyPlan } from "@/lib/billing";
import { run } from "@/lib/db";
import { saveAccount } from "@/lib/payments";
import { verifyAccount } from "@/lib/qpay";
import { vaultReady } from "@/lib/vault";
import type { ActionState } from "./auth";

const accountForm = z.object({
  username: z.string().trim().min(1).max(120), password: z.string().min(1).max(200), invoiceCode: z.string().trim().min(1).max(120),
});

export async function connectQPay(slug: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { shop } = await requireShop(slug);
  if (!vaultReady()) return { error: "QPay холболт Cafely дээр хараахан идэвхжээгүй байна" };
  const input = accountForm.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: "Гурван талбарыг бүгдийг бөглөнө үү" };
  if (!await allowAttempt("qpay-connect", shop.id)) return { error: "Түр хүлээгээд дахин оролдоно уу" };
  if (!await verifyAccount(input.data)) return { error: "QPay энэ нэр, нууц үгийг хүлээж авсангүй" };
  await saveAccount(shop.id, input.data);
  revalidatePath(`/dashboard/${slug}/payments`);
  return { ok: true, message: "QPay холбогдлоо. Бага дүнтэй захиалга хийж шалгаарай." };
}

export async function disconnectQPay(slug: string) {
  const { shop } = await requireShop(slug);
  await run("DELETE FROM payment_accounts WHERE shop_id=?", [shop.id]);
  revalidatePath(`/dashboard/${slug}/payments`);
}

export async function choosePlan(slug: string, plan: "basic" | "pro", _prev: ActionState): Promise<ActionState> {
  void _prev;
  const { shop } = await requireShop(slug);
  const id = z.enum(["basic", "pro"]).safeParse(plan);
  if (!id.success || !await allowAttempt("buy-plan", shop.id)) return { error: "Түр хүлээгээд дахин оролдоно уу" };
  try { if (!await buyPlan(shop.id, id.data)) return { error: "Энэ багцыг одоо авах боломжгүй байна" }; }
  catch { return { error: "QPay нэхэмжлэх үүсгэж чадсангүй. Дахин оролдоно уу." }; }
  revalidatePath(`/dashboard/${slug}/payments`);
  return { ok: true };
}
