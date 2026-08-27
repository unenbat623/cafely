"use client";

/**
 * Байршуулахын өмнө зургийг хөтөч дээр нь жижигрүүлж, WebP болгоно.
 *  · Утасны 8–12MB-ийн зураг ~200–600KB болно
 *  · HEIC зэрэг форматыг хөтөч тайлж чадвал автоматаар хөрвүүлнэ
 *  · Хөрвүүлж чадаагүй бол эх файлыг нь буцаана (сервер шалгана)
 */

export type Prepared = { file: File; converted: boolean; reason?: "decode" | "canvas" | "encode" };

/** Хөрвүүлэлгүй шууд дамжуулах формат — вектор, анимаци алдагдахаас сэргийлнэ */
const KEEP_AS_IS = new Set(["image/svg+xml", "image/gif"]);

export async function prepareImage(
  file: File,
  opts: { maxSide?: number; quality?: number } = {},
): Promise<Prepared> {
  const maxSide = opts.maxSide ?? 1600;
  const quality = opts.quality ?? 0.86;

  if (KEEP_AS_IS.has(file.type)) return { file, converted: false };

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return { file, converted: false, reason: "decode" };
  }

  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close?.();
    return { file, converted: false, reason: "canvas" };
  }
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", quality));
  if (!blob) return { file, converted: false, reason: "encode" };

  // Хөтөч WebP-г дэмжихгүй бол PNG буцаадаг — төрлөөр нь шийднэ
  const type = blob.type || "image/png";
  const ext = type === "image/webp" ? ".webp" : type === "image/jpeg" ? ".jpg" : ".png";

  // Илүү том болгосон бол эхийг нь үлдээнэ
  if (blob.size >= file.size && scale === 1) return { file, converted: false };

  const base = file.name.replace(/\.[^.]+$/, "") || "image";
  return { file: new File([blob], base + ext, { type }), converted: true };
}

export const prettyBytes = (n: number) =>
  n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)}MB` : `${Math.max(1, Math.round(n / 1024))}KB`;
