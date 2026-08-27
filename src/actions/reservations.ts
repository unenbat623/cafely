"use server";

import { revalidatePath } from "next/cache";
import { requireShop } from "@/lib/auth";
import { addReservation, deleteReservation, setReservationStatus } from "@/lib/data";
import { getShopBySlug, readSettings } from "@/lib/shops";
import { reservationSchema, type Reservation } from "@/lib/types";
import type { ActionState } from "./auth";

/** Нийтийн үйлдэл — зочин сайтаас захиалга илгээнэ */
export async function createReservation(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const slug = String(formData.get("shopSlug") ?? "");
  const shop = await getShopBySlug(slug);
  if (!shop || shop.status !== "active") return { error: "Дэлгүүр олдсонгүй" };

  const settings = await readSettings(shop.id);
  if (!settings.reservation.enabled) return { error: "Онлайн захиалга түр хаалттай байна" };

  // Нуугдмал талбар дүүрсэн бол бот гэж үзнэ
  if (String(formData.get("company") || "")) return { ok: true, message: "Хүлээн авлаа" };

  const parsed = reservationSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone"),
    date: formData.get("date") ?? "",
    time: formData.get("time") ?? "",
    guests: formData.get("guests") ?? 2,
    note: formData.get("note") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  await addReservation(shop.id, parsed.data);
  revalidatePath(`/dashboard/${slug}/reservations`);
  return { ok: true, message: "Захиалга илгээгдлээ. Бид тантай удахгүй холбогдоно." };
}

export async function updateReservationStatus(slug: string, id: string, status: Reservation["status"]): Promise<ActionState> {
  const { shop } = await requireShop(slug);
  await setReservationStatus(shop.id, id, status);
  revalidatePath(`/dashboard/${slug}/reservations`);
  return { ok: true };
}

export async function removeReservation(slug: string, id: string): Promise<ActionState> {
  const { shop } = await requireShop(slug);
  await deleteReservation(shop.id, id);
  revalidatePath(`/dashboard/${slug}/reservations`);
  return { ok: true, message: "Устлаа" };
}
