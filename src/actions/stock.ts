"use server";

import { requireUser } from "@/lib/auth";

/* --------------------------------------------------------- Кэш ба токен */

type CacheEntry = { at: number; photos: StockPhoto[] };
const CACHE_TTL = 1000 * 60 * 30;
const cache = new Map<string, CacheEntry>();

function readCache(key: string): StockPhoto[] | null {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > CACHE_TTL) {
    cache.delete(key);
    return null;
  }
  return hit.photos;
}

function writeCache(key: string, photos: StockPhoto[]) {
  if (cache.size > 200) cache.delete(cache.keys().next().value as string);
  cache.set(key, { at: Date.now(), photos });
}

let ovToken: { value: string; exp: number } | null = null;

/** Openverse-ийн үнэгүй түлхүүр байвал хязгаар олон дахин өснө */
async function openverseAuth(): Promise<Record<string, string>> {
  const id = process.env.OPENVERSE_CLIENT_ID;
  const secret = process.env.OPENVERSE_CLIENT_SECRET;
  if (!id || !secret) return {};
  if (ovToken && ovToken.exp > Date.now()) return { Authorization: `Bearer ${ovToken.value}` };

  try {
    const res = await fetch("https://api.openverse.org/v1/auth_tokens/token/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: secret }),
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return {};
    const data = (await res.json()) as { access_token?: string; expires_in?: number };
    if (!data.access_token) return {};
    ovToken = { value: data.access_token, exp: Date.now() + (data.expires_in ?? 3600) * 1000 - 60_000 };
    return { Authorization: `Bearer ${ovToken.value}` };
  } catch {
    return {};
  }
}

export type StockPhoto = {
  id: string;
  thumb: string;
  url: string;
  title: string;
  author: string;
  license: string;
  provider: string;
};

type OpenverseResult = {
  id: string;
  title?: string;
  creator?: string;
  license?: string;
  provider?: string;
  url: string;
  thumbnail?: string;
  width?: number;
  height?: number;
};

/**
 * Үнэгүй ашиглаж болох зураг хайх.
 *  · Openverse (түлхүүр шаардахгүй) — зөвхөн CC0 / олон нийтийн эзэмшлийн зураг,
 *    ингэснээр зохиогчийн нэр бичих шаардлагагүй
 *  · UNSPLASH_ACCESS_KEY тохируулсан бол Unsplash-аас илүү чанартай үр дүн авна
 */
export async function searchStockPhotos(query: string, page = 1): Promise<{ photos: StockPhoto[]; error?: string }> {
  await requireUser();

  const q = query.trim().slice(0, 80);
  if (q.length < 2) return { photos: [] };
  const safePage = Math.min(20, Math.max(1, Math.floor(page)));

  const cacheKey = `${q.toLowerCase()}::${safePage}`;
  const cached = readCache(cacheKey);
  if (cached) return { photos: cached };

  const key = process.env.UNSPLASH_ACCESS_KEY;
  if (key) {
    const unsplash = await fromUnsplash(q, safePage, key);
    if (unsplash && unsplash.length) {
      writeCache(cacheKey, unsplash);
      return { photos: unsplash };
    }
  }

  try {
    const url =
      `https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}` +
      `&license=cc0,pdm&page_size=24&page=${safePage}&mature=false&extension=jpg,png,webp`;
    const res = await fetch(url, { headers: await openverseAuth(), signal: AbortSignal.timeout(15000) });
    if (res.status === 429) {
      return {
        photos: [],
        error: "Хайлтын хязгаарт хүрлээ. Хэдэн минутын дараа дахин оролдоно уу (эсвэл эзэмшигч OPENVERSE_CLIENT_ID тохируулбал хязгаар өснө).",
      };
    }
    if (!res.ok) return { photos: [], error: "Хайлтын үйлчилгээ хариу өгсөнгүй" };

    const data = (await res.json()) as { results?: OpenverseResult[] };
    const photos = (data.results ?? [])
      .filter((r) => (r.width ?? 0) >= 800)
      .map((r) => ({
        id: r.id,
        thumb: r.thumbnail || r.url,
        url: r.url,
        title: (r.title || "").slice(0, 60),
        author: (r.creator || "").slice(0, 40),
        license: (r.license || "cc0").toUpperCase(),
        provider: r.provider || "openverse",
      }));
    if (photos.length) writeCache(cacheKey, photos);
    return { photos };
  } catch {
    return { photos: [], error: "Хайж чадсангүй. Интернэт холболтоо шалгана уу." };
  }
}

type UnsplashPhoto = {
  id: string;
  description?: string;
  alt_description?: string;
  user?: { name?: string };
  urls: { small: string; regular: string };
};

async function fromUnsplash(q: string, page: number, key: string): Promise<StockPhoto[] | null> {
  try {
    const res = await fetch(
      `https://api.unsplash.com/search/photos?query=${encodeURIComponent(q)}&per_page=24&page=${page}&orientation=landscape`,
      { headers: { Authorization: `Client-ID ${key}` }, signal: AbortSignal.timeout(15000) },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { results?: UnsplashPhoto[] };
    return (data.results ?? []).map((r) => ({
      id: r.id,
      thumb: r.urls.small,
      url: r.urls.regular,
      title: (r.description || r.alt_description || "").slice(0, 60),
      author: r.user?.name ?? "",
      license: "UNSPLASH",
      provider: "unsplash",
    }));
  } catch {
    return null;
  }
}
