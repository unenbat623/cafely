"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireShop, requireUser } from "@/lib/auth";
import { deepMerge, get, run } from "@/lib/db";
import {
  createShop, deleteShop as removeShop, listShopsByOwner, readSettings,
  renameSlug, planLimits, writeSettings, slugify,
} from "@/lib/shops";
import { DEFAULT_SITE, siteSchema, type SiteSettings } from "@/lib/types";
import { PRESETS, presetLayout } from "@/lib/theme";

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
  if (name.length < 2 || name.length > 80) return { error: "Дэлгүүрийн нэрээ бичнэ үү" };
  const shops = await listShopsByOwner(user.id);
  const max = Math.max(1, ...shops.map(s => s.plan === "pro" ? 20 : s.plan === "basic" ? 3 : 1));
  if (shops.length >= max) return { error: "Дэлгүүрийн тоо хязгаарт хүрсэн байна" };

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
  if (parsed.data.gallery.length > planLimits(shop).maxGallery) return { error: "Зургийн цомгийн хязгаарт хүрсэн байна" };
  try { await writeSettings(shop.id, parsed.data); }
  catch (error) {
    if (error instanceof Error && error.message.includes("Deleted media")) return {error:"Зураг устсан байна. Өөр зураг сонгоно уу."};
    throw error;
  }
  refresh(slug);
  return { ok: true, message: "Хадгаллаа" };
}

export async function applyPresetAction(slug: string, presetId: string): Promise<ActionState> {
  const { shop } = await requireShop(slug);
  const p = PRESETS.find((x) => x.id === presetId);
  if (!p) return { error: "Загвар олдсонгүй" };
  const settings = await readSettings(shop.id);
  settings.theme = {
    ...settings.theme, ...presetLayout(p.id),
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
    if (parsed.data.gallery.length > planLimits(shop).maxGallery) return { error: "Зургийн цомгийн хязгаарт хүрсэн байна" };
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
  const next = slugify(String(formData.get("next") ?? ""));
  const { shop } = await requireShop(slug);
  const err = await renameSlug(shop.id, next);
  if (err) return { error: err };
  revalidatePath("/dashboard", "layout");
  redirect(`/dashboard/${next}/settings`);
}


export async function deleteShopAction(slug: string): Promise<ActionState> {
  const { shop } = await requireShop(slug);
  await removeShop(shop.id);
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard");
}

export async function publishSettings(slug: string) {
  const { shop } = await requireShop(slug);
  const row = await get<{settings:string}>("SELECT settings FROM site_drafts WHERE shop_id=?", [shop.id]);
  if (!row) return;
  const draft = siteSchema.parse(deepMerge(DEFAULT_SITE, JSON.parse(row.settings)));
  if (draft.gallery.length > planLimits(shop).maxGallery) throw Error("Gallery limit");
  await run(`UPDATE shops SET settings = ?, name = ?, updated_at = ?
    WHERE id = ? AND EXISTS (SELECT 1 FROM site_drafts WHERE shop_id = ? AND settings = ?)`,
    [JSON.stringify(draft), draft.brand.name, Date.now(), shop.id, shop.id, row.settings]);
  revalidatePath("/");
  refresh(slug);
}
