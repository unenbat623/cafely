import { validateServices } from "./security";
import { cloudflare } from "./cloudflare";
import fs from "node:fs";
import path from "node:path";
import { slugify } from "./slug";

/**
 * Зургийн хадгалалт — гурван горим:
 *  · Cloudflare дээр               → R2 (/uploads/... замаар үйлчилнэ)
 *  · BLOB_READ_WRITE_TOKEN байвал  → Vercel Blob (production)
 *  · үгүй бол                      → public/uploads (локал хөгжүүлэлт)
 */

const LOCAL_ROOT = path.join(process.cwd(), "public", "uploads");
const blobEnabled = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

export type StoredFile = { url: string; pathname: string; size: number };

/** Кирилл нэрийг ч утга хадгалсан латин файлын нэр болгоно */
function safeBase(name: string) {
  return slugify(name.replace(/\.[^.]+$/, "")) || "img";
}

export async function saveFile(shopId: string, buffer: Buffer, ext: string, baseName: string): Promise<StoredFile> {
  validateServices(process.env);
  const file = `${safeBase(baseName)}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}${ext}`;
  const pathname = `uploads/${shopId}/${file}`;

  const bindings = cloudflare();
  if (bindings) {
    await bindings.MEDIA.put(pathname, buffer, { httpMetadata: { contentType: contentTypeFor(ext) } });
    return { url: `/${pathname}`, pathname, size: buffer.length };
  }

  if (blobEnabled()) {
    const { put } = await import("@vercel/blob");
    const blob = await put(pathname, buffer, {
      access: "public",
      addRandomSuffix: false,
      contentType: contentTypeFor(ext),
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    return { url: blob.url, pathname: blob.pathname, size: buffer.length };
  }

  const dir = path.join(LOCAL_ROOT, shopId);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, file), buffer);
  return { url: `/uploads/${shopId}/${file}`, pathname, size: buffer.length };
}

export async function deleteFile(url: string, pathname: string): Promise<void> {
  const bindings = cloudflare();
  if (bindings) return bindings.MEDIA.delete(pathname);

  if (blobEnabled()) {
    const { del } = await import("@vercel/blob");
    await del(url, { token: process.env.BLOB_READ_WRITE_TOKEN });
    return;
  }
  const rel = pathname.replace(/^uploads\//, "");
  validateServices(process.env);
  const file = path.join(LOCAL_ROOT, rel);
  if (!file.startsWith(LOCAL_ROOT + path.sep)) throw Error("Invalid media path");
  fs.rmSync(file, { force: true });
}

/** Дэлгүүр устгахад бүх зургийг нь цэвэрлэнэ */
export async function deleteFolder(shopId: string, urls: string[]): Promise<void> {
  const bindings = cloudflare();
  if (bindings) {
    const keys = urls.filter((url) => url.startsWith(`/uploads/${shopId}/`)).map((url) => url.slice(1));
    // R2 deletes at most 1000 keys per call.
    for (let i = 0; i < keys.length; i += 1000) await bindings.MEDIA.delete(keys.slice(i, i + 1000));
    return;
  }

  if (blobEnabled()) {
    if (!urls.length) return;
    const { del } = await import("@vercel/blob");
    await del(urls, { token: process.env.BLOB_READ_WRITE_TOKEN }).catch(() => {});
    return;
  }
  fs.rmSync(path.join(LOCAL_ROOT, shopId), { recursive: true, force: true });
}

export const EXT_BY_MIME: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/pjpeg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/svg+xml": ".svg",
  "image/avif": ".avif",
  "image/bmp": ".bmp",
  "image/x-icon": ".ico",
};

function contentTypeFor(ext: string) {
  const found = Object.entries(EXT_BY_MIME).find(([, e]) => e === ext);
  return found ? found[0] : "application/octet-stream";
}
