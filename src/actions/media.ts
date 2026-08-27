"use server";

import { revalidatePath } from "next/cache";
import { requireShop } from "@/lib/auth";
import { deleteMedia, saveMedia } from "@/lib/data";
import { EXT_BY_MIME } from "@/lib/storage";
import type { MediaFile } from "@/lib/types";

const MAX_BYTES = 8 * 1024 * 1024;

export async function uploadImage(
  formData: FormData,
): Promise<{ ok: true; file: MediaFile } | { ok: false; error: string }> {
  const slug = String(formData.get("shopSlug") ?? "");
  const { shop } = await requireShop(slug);

  const file = formData.get("file");
  if (!(file instanceof File)) return { ok: false, error: "Файл сонгогдоогүй байна" };
  const ext = EXT_BY_MIME[file.type];
  if (!ext) return { ok: false, error: "Зөвхөн PNG, JPG, WEBP, GIF, SVG, AVIF зөвшөөрнө" };
  if (file.size > MAX_BYTES) return { ok: false, error: "Зураг 8MB-с их байна" };

  const buffer = Buffer.from(await file.arrayBuffer());
  const saved = await saveMedia(shop.id, buffer, ext, file.name.replace(/\.[^.]+$/, ""));
  revalidatePath(`/dashboard/${slug}`, "layout");
  return { ok: true, file: saved };
}

export async function removeMedia(slug: string, name: string) {
  const { shop } = await requireShop(slug);
  deleteMedia(shop.id, name);
  revalidatePath(`/dashboard/${slug}`, "layout");
  return { ok: true };
}
