"use server";

import { after } from "next/server";
import { notifyShop } from "@/lib/push";
import { all } from "@/lib/db";
import { slotsFor } from "@/lib/booking";
import { allowAttempt } from "@/lib/auth";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireShop } from "@/lib/auth";
import { addReservation, deleteReservation, setReservationStatus } from "@/lib/data";
import { getShopBySlug, publicSettings } from "@/lib/shops";
import { reservationSchema, type Reservation } from "@/lib/types";
import type { ActionState } from "./auth";

/** Нийтийн үйлдэл — зочин сайтаас захиалга илгээнэ */
export async function createReservation(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const slug = String(formData.get("shopSlug") ?? "");
  const shop = await getShopBySlug(slug);
  if (!shop || shop.status !== "active") return { error: "Дэлгүүр олдсонгүй" };

  const settings = await publicSettings(shop);
  if (!settings.sections.reserve || !settings.reservation.enabled) return { error: "Онлайн захиалга түр хаалттай байна" };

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

  const input = parsed.data;
  input.phone = input.phone.replace(/[ ()-]/g, "");
  if (!/^\+?[0-9]{6,15}$/.test(input.phone) || input.name.trim().length < 2) return { error: "Нэр, утсаа шалгана уу" };
  if (!slotsFor(settings.hours, input.date).includes(input.time) || input.guests > settings.reservation.maxGuests)
    return { error: "Улаанбаатарын цагаар ажиллах цаг, хүний тоог шалгана уу" };
  if (!(await allowAttempt("reservation", shop.id + input.phone))) return { error: "Дараа дахин оролдоно уу" };
  if (!(await addReservation(shop.id, input))) return { error: "Давхардсан эсвэл суудал хүрэлцэхгүй байна" };
  revalidatePath(`/dashboard/${slug}/reservations`);
  after(() => notifyShop(shop.id));
  return { ok: true, message: "Захиалга илгээгдлээ. Бид тантай удахгүй холбогдоно." };
}

export async function updateReservationStatus(slug: string, id: string, status: Reservation["status"]): Promise<ActionState> {
  const { shop } = await requireShop(slug);
  if (!z.enum(["new", "confirmed", "done", "cancelled", "no_show"]).safeParse(status).success ||
      !(await setReservationStatus(shop.id, id, status))) return { error: "Төлөв солих боломжгүй байна" };
  revalidatePath(`/dashboard/${slug}/reservations`);
  return { ok: true };
}

export async function removeReservation(slug: string, id: string): Promise<ActionState> {
  const { shop } = await requireShop(slug);
  await deleteReservation(shop.id, id);
  revalidatePath(`/dashboard/${slug}/reservations`);
  return { ok: true, message: "Устлаа" };
}

export async function availableTimes(slug: string, date: string, guests: number) {
  if (!z.string().max(64).safeParse(slug).success || !z.iso.date().safeParse(date).success ||
      !z.number().int().positive().max(200).safeParse(guests).success) return [];
  const shop = await getShopBySlug(slug);
  if (!shop || shop.status !== "active") return [];
  const settings = await publicSettings(shop);
  if (!settings.sections.reserve || !settings.reservation.enabled) return [];
  const rows = await all<{time:string; used:number}>(`SELECT time,sum(guests) used FROM reservations
    WHERE shop_id=? AND date=? AND status IN ('new','confirmed') GROUP BY time`,[shop.id,date]);
  const used = new Map(rows.map(r => [r.time,Number(r.used)]));
  return slotsFor(settings.hours,date).filter(time => guests + (used.get(time) ?? 0) <= settings.reservation.maxGuests);
}
