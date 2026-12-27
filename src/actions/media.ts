"use server";

import { revalidatePath } from "next/cache";
import { requireShop } from "@/lib/auth";
import { deleteMedia, saveMedia } from "@/lib/data";
import { downloadImage, raster, MAX_BYTES } from "@/lib/images";
import type { MediaFile } from "@/lib/types";



type UploadResult = { ok: true; file: MediaFile } | { ok: false; error: string };



export async function uploadImage(formData: FormData): Promise<UploadResult> {
  const slug = String(formData.get("shopSlug") ?? "");
  const { shop } = await requireShop(slug);

  const file = formData.get("file");
  if (!(file instanceof File)) return { ok: false, error: "Файл сонгогдоогүй байна" };

  if (file.size > MAX_BYTES) return { ok: false, error: `Зураг ${Math.round(file.size / 1024 / 1024)}MB байна — 4MB-с бага байх ёстой` };
  if (file.size === 0) return { ok: false, error: "Файл хоосон байна" };

  const buffer = await raster(Buffer.from(await file.arrayBuffer())).catch(() => null);
  if (!buffer) return { ok: false, error: "JPG, PNG, WEBP, GIF эсвэл AVIF зураг сонгоно уу" };
  const saved = await saveMedia(shop.id, buffer, ".webp", file.name.replace(/\.[^.]+$/, ""));
  revalidatePath(`/dashboard/${slug}`, "layout");
  return { ok: true, file: saved };
}

/** Интернэт дэх зургийн холбоосыг татаж, өөрийн санд хадгална */
export async function importImageFromUrl(slug: string, rawUrl: string): Promise<UploadResult> {
  const { shop } = await requireShop(slug);

  let url: URL;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    return { ok: false, error: "Холбоос буруу байна" };
  }
  try {
    const buffer = await raster(await downloadImage(url));
    const base = decodeURIComponent(url.pathname.split("/").pop() || "image").replace(/\.[^.]+$/, "");
    const saved = await saveMedia(shop.id, buffer, ".webp", base);
    revalidatePath(`/dashboard/${slug}`, "layout");
    return { ok: true, file: saved };
  } catch {
    return { ok: false, error: "Холбоосоос татахад алдаа гарлаа" };
  }
}

export async function removeMedia(slug: string, mediaId: string) {
  const { shop } = await requireShop(slug);
  try {
    if (!await deleteMedia(shop.id, mediaId)) {
      return {ok:false, error:"Зураг олдсонгүй эсвэл цэс, сайт, ноорогт ашиглагдаж байна. Зургаа сольж, нийтэлсний дараа устгана уу."};
    }
  } catch { return {ok:false,error:"Хадгалалтын үйлчилгээнд алдаа гарлаа. Зураг устгах үйлдлийг дахин оролдоно уу."}; }
  revalidatePath(`/dashboard/${slug}`, "layout");
  return { ok: true };
}
