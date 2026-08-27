"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireShop, requireUser } from "@/lib/auth";
import { deepMerge } from "@/lib/db";
import {
  createShop, deleteShop as removeShop, listShopsByOwner, readSettings,
  renameSlug, setPlan, writeSettings,
} from "@/lib/shops";
import { DEFAULT_SITE, siteSchema, type SiteSettings } from "@/lib/types";
import { PRESETS } from "@/lib/theme";
import type { PlanId } from "@/lib/plans";
import type { ActionState } from "./auth";

type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] };

const refresh = (slug: string) => {
  revalidatePath(`/dashboard/${slug}`, "layout");
  revalidatePath(`/s/${slug}`, "layout");
};

/* -------------------------------------------------------- Дэлгүүр үүсгэх */

export async function createShopAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2) return { error: "Дэлгүүрийн нэрээ бичнэ үү" };
  if ((await listShopsByOwner(user.id)).length >= 20) return { error: "Дэлгүүрийн тоо хязгаарт хүрсэн байна" };

  const shop = await createShop({
    ownerId: user.id,
    name,
    slug: String(formData.get("slug") ?? "") || name,
    presetId: String(formData.get("preset") ?? "espresso"),
    phone: String(formData.get("phone") ?? ""),
    address: String(formData.get("address") ?? ""),
    withSampleMenu: formData.get("sample") !== "off",
  });
  revalidatePath("/dashboard", "layout");
  redirect(`/dashboard/${shop.slug}?welcome=1`);
}

/* ---------------------------------------------------------- Тохиргоо */

export async function saveSettings(slug: string, patch: DeepPartial<SiteSettings>): Promise<ActionState> {
  const { shop } = await requireShop(slug);
  const merged = deepMerge(await readSettings(shop.id), patch);
  const parsed = siteSchema.safeParse(merged);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return { error: `${first.path.join(".")}: ${first.message}` };
  }
  await writeSettings(shop.id, parsed.data);
  refresh(slug);
  return { ok: true, message: "Хадгаллаа" };
}

export async function applyPresetAction(slug: string, presetId: string): Promise<ActionState> {
  const { shop } = await requireShop(slug);
  const p = PRESETS.find((x) => x.id === presetId);
  if (!p) return { error: "Загвар олдсонгүй" };
  const settings = await readSettings(shop.id);
  settings.theme = {
    ...settings.theme,
    preset: p.id, mode: p.mode, primary: p.primary, accent: p.accent, bg: p.bg,
    surface: p.surface, text: p.text, muted: p.muted, headingFont: p.headingFont, bodyFont: p.bodyFont,
  };
  await writeSettings(shop.id, settings);
  refresh(slug);
  return { ok: true, message: `${p.name} загвар идэвхжлээ` };
}

export async function resetSettingsAction(slug: string): Promise<ActionState> {
  const { shop } = await requireShop(slug);
  const fresh = structuredClone(DEFAULT_SITE);
  fresh.brand.name = shop.name;
  await writeSettings(shop.id, fresh);
  refresh(slug);
  return { ok: true, message: "Анхны тохиргоо руу буцаалаа" };
}

export async function importSettingsAction(slug: string, json: string): Promise<ActionState> {
  const { shop } = await requireShop(slug);
  try {
    const data = JSON.parse(json);
    const parsed = siteSchema.safeParse(deepMerge(DEFAULT_SITE, data.settings ?? data.site ?? data));
    if (!parsed.success) return { error: "Файлын бүтэц тохирохгүй байна" };
    await writeSettings(shop.id, parsed.data);
    refresh(slug);
    return { ok: true, message: "Импортлолоо" };
  } catch {
    return { error: "JSON уншиж чадсангүй" };
  }
}

/* ------------------------------------------------------------ Хаяг/багц */

export async function renameSlugAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const slug = String(formData.get("slug") ?? "");
  const next = String(formData.get("next") ?? "");
  const { shop } = await requireShop(slug);
  const err = await renameSlug(shop.id, next);
  if (err) return { error: err };
  revalidatePath("/dashboard", "layout");
  redirect(`/dashboard/${next}/settings`);
}

export async function changePlanAction(slug: string, plan: PlanId): Promise<ActionState> {
  const { shop } = await requireShop(slug);
  await setPlan(shop.id, plan);
  refresh(slug);
  return { ok: true, message: "Багц шинэчлэгдлээ" };
}

export async function deleteShopAction(slug: string): Promise<ActionState> {
  const { shop } = await requireShop(slug);
  await removeShop(shop.id);
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard");
}
