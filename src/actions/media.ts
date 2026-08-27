"use server";

import { revalidatePath } from "next/cache";
import { requireShop } from "@/lib/auth";
import { deleteMedia, saveMedia } from "@/lib/data";
import { EXT_BY_MIME } from "@/lib/storage";
import type { MediaFile } from "@/lib/types";

const MAX_BYTES = 15 * 1024 * 1024;

type UploadResult = { ok: true; file: MediaFile } | { ok: false; error: string };

function extFor(mime: string): string | undefined {
  return EXT_BY_MIME[mime.split(";")[0].trim().toLowerCase()];
}

export async function uploadImage(formData: FormData): Promise<UploadResult> {
  const slug = String(formData.get("shopSlug") ?? "");
  const { shop } = await requireShop(slug);

  const file = formData.get("file");
  if (!(file instanceof File)) return { ok: false, error: "Файл сонгогдоогүй байна" };

  const ext = extFor(file.type);
  if (!ext) {
    return {
      ok: false,
      error:
        file.type.includes("heic") || file.type.includes("heif")
          ? "iPhone-ийн HEIC зургийг энэ хөтөч уншиж чадсангүй. Тохиргоо → Камер → Формат → «Most Compatible» болгоод дахин оролдоно уу."
          : `${file.type || "Тодорхойгүй"} форматыг дэмжихгүй. JPG, PNG, WEBP, GIF, SVG, AVIF ашиглана уу.`,
    };
  }
  if (file.size > MAX_BYTES) return { ok: false, error: `Зураг ${Math.round(file.size / 1024 / 1024)}MB байна — 15MB-с бага байх ёстой` };
  if (file.size === 0) return { ok: false, error: "Файл хоосон байна" };

  const buffer = Buffer.from(await file.arrayBuffer());
  const saved = await saveMedia(shop.id, buffer, ext, file.name.replace(/\.[^.]+$/, ""));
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
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return { ok: false, error: "Зөвхөн http/https холбоос зөвшөөрнө" };
  }

  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(15000),
      headers: { accept: "image/*" },
    });
    if (!res.ok) return { ok: false, error: `Татаж чадсангүй (${res.status})` };

    const ext = extFor(res.headers.get("content-type") ?? "");
    if (!ext) return { ok: false, error: "Холбоос зураг руу заагаагүй байна" };

    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.length > MAX_BYTES) return { ok: false, error: "Зураг 15MB-с их байна" };
    if (!buffer.length) return { ok: false, error: "Зураг хоосон байна" };

    const base = decodeURIComponent(url.pathname.split("/").pop() || "image").replace(/\.[^.]+$/, "");
    const saved = await saveMedia(shop.id, buffer, ext, base);
    revalidatePath(`/dashboard/${slug}`, "layout");
    return { ok: true, file: saved };
  } catch {
    return { ok: false, error: "Холбоосоос татахад алдаа гарлаа" };
  }
}

export async function removeMedia(slug: string, mediaId: string) {
  const { shop } = await requireShop(slug);
  await deleteMedia(shop.id, mediaId);
  revalidatePath(`/dashboard/${slug}`, "layout");
  return { ok: true };
}
