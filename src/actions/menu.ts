"use server";

import { revalidatePath } from "next/cache";
import { requireShop } from "@/lib/auth";
import {
  countItems, getItem, deleteCategory, deleteItem, listCategories, moveCategory, moveItem,
  nextSort, toggleItemField, upsertCategory, upsertItem,
} from "@/lib/data";
import { planLimits } from "@/lib/shops";
import { categorySchema, itemSchema } from "@/lib/types";
import { newId } from "@/lib/db";
import type { ActionState } from "./auth";

const refresh = (slug: string) => {
  revalidatePath(`/dashboard/${slug}`, "layout");
  revalidatePath(`/s/${slug}`, "layout");
};

/* ------------------------------------------------------------- Ангилал */

export async function saveCategory(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const slug = String(formData.get("shopSlug") ?? "");
  const { shop } = await requireShop(slug);
  const parsed = categorySchema.safeParse({
    id: String(formData.get("id") || "") || newId("c-"),
    name: formData.get("name"),
    nameEn: formData.get("nameEn") ?? "",
    icon: formData.get("icon") ?? "",
    sort: Number(formData.get("sort") || 0) || (await nextSort(shop.id, "categories")),
    visible: formData.get("visible") === "true",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await upsertCategory(shop.id, parsed.data);
  refresh(slug);
  return { ok: true, message: "Ангилал хадгалагдлаа" };
}

export async function removeCategory(slug: string, id: string): Promise<ActionState> {
  const { shop } = await requireShop(slug);
  if ((await listCategories(shop.id)).length <= 1) return { error: "Хамгийн багадаа нэг ангилал байх ёстой" };
  await deleteCategory(shop.id, id);
  refresh(slug);
  return { ok: true, message: "Ангилал устлаа" };
}

export async function reorderCategory(slug: string, id: string, dir: -1 | 1): Promise<ActionState> {
  const { shop } = await requireShop(slug);
  if (dir !== 1 && dir !== -1) return { error: "Чиглэл буруу байна" };
  await moveCategory(shop.id, id, dir);
  refresh(slug);
  return { ok: true };
}

/* --------------------------------------------------------------- Бараа */

export async function saveItem(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const slug = String(formData.get("shopSlug") ?? "");
  const { shop } = await requireShop(slug);
  const id = String(formData.get("id") || "");
  const categoryId = String(formData.get("categoryId") || "");

  if (id && !(await getItem(shop.id, id))) return { error: "Бараа олдсонгүй" };
  if (!(await listCategories(shop.id)).some(c => c.id === categoryId)) return { error: "Ангилал олдсонгүй" };
  if (!id) {
    const limit = planLimits(shop).maxItems;
    if ((await countItems(shop.id)) >= limit) {
      return { error: `${planLimits(shop).name} багцад ${limit} хүртэл бүтээгдэхүүн нэмэх боломжтой. Багцаа ахиулна уу.` };
    }
  }

  let options: unknown;
  try { options = JSON.parse(String(formData.get("options") || "[]")); }
  catch { return { error: "Сонголтын мэдээлэл буруу байна" }; }
  const parsed = itemSchema.safeParse({
    options,
    id: id || newId("i-"),
    categoryId,
    name: formData.get("name"),
    nameEn: formData.get("nameEn") ?? "",
    description: formData.get("description") ?? "",
    descriptionEn: formData.get("descriptionEn") ?? "",
    price: formData.get("price") ?? 0,
    oldPrice: formData.get("oldPrice") ?? 0,
    image: formData.get("image") ?? "",
    tags: formData.getAll("tags").map(String),
    featured: formData.get("featured") === "on",
    available: formData.get("available") === "on",
    sort: Number(formData.get("sort") || 0) || (await nextSort(shop.id, "items", categoryId)),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (!parsed.data.categoryId) return { error: "Ангиллаа сонгоно уу" };

  try { await upsertItem(shop.id, parsed.data); }
  catch (error) {
    if (error instanceof Error && error.message.includes("Deleted media")) return {error:"Зураг устсан байна. Өөр зураг сонгоно уу."};
    throw error;
  }
  refresh(slug);
  return { ok: true, message: "Бүтээгдэхүүн хадгалагдлаа" };
}

export async function removeItem(slug: string, id: string): Promise<ActionState> {
  const { shop } = await requireShop(slug);
  await deleteItem(shop.id, id);
  refresh(slug);
  return { ok: true, message: "Устлаа" };
}

export async function toggleItem(slug: string, id: string, field: "available" | "featured"): Promise<ActionState> {
  const { shop } = await requireShop(slug);
  await toggleItemField(shop.id, id, field);
  refresh(slug);
  return { ok: true };
}

export async function reorderItem(slug: string, id: string, dir: -1 | 1): Promise<ActionState> {
  const { shop } = await requireShop(slug);
  if (dir !== 1 && dir !== -1) return { error: "Чиглэл буруу байна" };
  await moveItem(shop.id, id, dir);
  refresh(slug);
  return { ok: true };
}
