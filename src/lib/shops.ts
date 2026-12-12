import { all, count, deepMerge, get, newId, run, seedMenu } from "./db";
import { DEFAULT_SITE, type SiteSettings } from "./types";
import { PRESETS, presetLayout } from "./theme";
import { planById, type PlanId } from "./plans";
import { slugify } from "./slug";

export { slugify };

export type Shop = {
  id: string;
  slug: string;
  ownerId: string;
  name: string;
  plan: PlanId;
  status: "active" | "suspended";
  createdAt: number;
  updatedAt: number;
};

type ShopRow = {
  id: string; slug: string; owner_id: string; name: string; plan: string;
  status: string; created_at: number; updated_at: number;
};

const toShop = (r: ShopRow): Shop => ({
  id: String(r.id),
  slug: String(r.slug),
  ownerId: String(r.owner_id),
  name: String(r.name),
  plan: String(r.plan) as PlanId,
  status: String(r.status) as Shop["status"],
  createdAt: Number(r.created_at),
  updatedAt: Number(r.updated_at),
});

const COLS = `id, slug, owner_id, name,
  CASE WHEN EXISTS(SELECT 1 FROM subscriptions WHERE shop_id=shops.id AND paid_until<=unixepoch()*1000)
  THEN 'free' ELSE plan END AS plan, status, created_at, updated_at`;

/** Системд эзэмшигдсэн, дэлгүүрийн хаяг болгож болохгүй үгс */
export const RESERVED_SLUGS = new Set([
  "s", "api", "admin", "dashboard", "login", "register", "logout", "pricing", "help",
  "about", "contact", "terms", "privacy", "www", "app", "static", "uploads", "assets",
  "new", "settings", "account", "support", "blog", "docs", "menu", "qr", "manifest",
]);

export async function uniqueSlug(base: string): Promise<string> {
  let slug = slugify(base) || "shop";
  if (RESERVED_SLUGS.has(slug)) slug = `${slug}-cafe`;
  let candidate = slug;
  let i = 2;
  while (await get("SELECT 1 AS x FROM shops WHERE slug = ?", [candidate])) candidate = `${slug}-${i++}`;
  return candidate;
}

/* --------------------------------------------------------------- Query */

export async function getShopBySlug(slug: string): Promise<Shop | null> {
  const row = await get<ShopRow>(`SELECT ${COLS} FROM shops WHERE slug = ? AND owner_id NOT IN (SELECT user_id FROM suspended)`, [slug]);
  return row ? toShop(row) : null;
}

export async function getShopById(id: string): Promise<Shop | null> {
  const row = await get<ShopRow>(`SELECT ${COLS} FROM shops WHERE id = ?`, [id]);
  return row ? toShop(row) : null;
}

export async function listShopsByOwner(ownerId: string): Promise<Shop[]> {
  const rows = await all<ShopRow>(`SELECT ${COLS} FROM shops WHERE owner_id = ? ORDER BY created_at DESC`, [ownerId]);
  return rows.map(toShop);
}

export async function countShops(): Promise<number> {
  return count("SELECT COUNT(*) AS n FROM shops");
}

/* ------------------------------------------------------------ Тохиргоо */

export async function readSettings(shopId: string, live = false): Promise<SiteSettings> {
  const row = await get<{ settings: string }>(live ? "SELECT settings FROM shops WHERE id = ?" :
    "SELECT coalesce(d.settings,s.settings) settings FROM shops s LEFT JOIN site_drafts d ON d.shop_id=s.id WHERE s.id=?", [shopId]);
  if (!row) return DEFAULT_SITE;
  try {
    return deepMerge(DEFAULT_SITE, JSON.parse(String(row.settings))) as SiteSettings;
  } catch {
    return DEFAULT_SITE;
  }
}

export async function writeSettings(shopId: string, settings: SiteSettings) {
  await run(`INSERT INTO site_drafts VALUES (?,?) ON CONFLICT(shop_id) DO UPDATE SET settings=excluded.settings`,
    [shopId, JSON.stringify(settings)]);
}

/* -------------------------------------------------------------- Үүсгэх */

export async function createShop(opts: {
  ownerId: string;
  name: string;
  slug?: string;
  presetId?: string;
  phone?: string;
  address?: string;
  withSampleMenu?: boolean;
}): Promise<Shop> {
  const id = newId("s-");
  const slug = await uniqueSlug(opts.slug || opts.name);
  const preset = PRESETS.find((p) => p.id === opts.presetId) ?? PRESETS[0];

  const settings = structuredClone(DEFAULT_SITE);
  settings.brand.name = opts.name;
  settings.brand.nameEn = opts.name;
  settings.hero.title = opts.name;
  settings.hero.titleEn = opts.name;
  settings.about.title = "Бидний тухай";
  settings.about.text = settings.about.textEn = "";
  settings.hero.badge = settings.hero.subtitle = settings.hero.subtitleEn = "";
  settings.brand.tagline = settings.brand.taglineEn = "";
  settings.features = [];
  settings.sections.features = settings.sections.about = false;
  settings.contact.email = settings.contact.addressEn = "";
  settings.contact.lat = settings.contact.lng = 0;
  settings.social.facebook = settings.social.instagram = "";
  settings.contact.phone = opts.phone ?? "";
  settings.contact.address = opts.address ?? "";
  settings.gallery = [];
  settings.theme = {
    ...settings.theme,
    ...presetLayout(preset.id),
    preset: preset.id,
    mode: preset.mode,
    primary: preset.primary,
    accent: preset.accent,
    bg: preset.bg,
    surface: preset.surface,
    text: preset.text,
    muted: preset.muted,
    headingFont: preset.headingFont,
    bodyFont: preset.bodyFont,
  };

  await run(
    "INSERT INTO shops (id, slug, owner_id, name, plan, status, settings, created_at, updated_at) VALUES (?, ?, ?, ?, 'free', 'active', ?, ?, ?)",
    [id, slug, opts.ownerId, opts.name, JSON.stringify(settings), Date.now(), Date.now()],
  );

  if (opts.withSampleMenu !== false) await seedMenu(id);
  return (await getShopById(id))!;
}

export async function deleteShop(shopId: string) {
  const { deleteFolder } = await import("./storage");
  const rows = await all<{ url: string }>("SELECT url FROM media WHERE shop_id = ?", [shopId]);
  await run("DELETE FROM shops WHERE id = ?", [shopId]);
  await deleteFolder(shopId, rows.map((r) => String(r.url)));
}

export async function renameSlug(shopId: string, slug: string): Promise<string | null> {
  const clean = slugify(slug);
  if (clean.length < 3) return "Хаяг дор хаяж 3 тэмдэгт байх ёстой";
  if (RESERVED_SLUGS.has(clean)) return "Энэ хаягийг системд ашигладаг";
  const taken = await get("SELECT id FROM shops WHERE slug = ? AND id != ?", [clean, shopId]);
  if (taken) return "Энэ хаяг аль хэдийн эзэмшигдсэн байна";
  await run("UPDATE shops SET slug = ?, updated_at = ? WHERE id = ?", [clean, Date.now(), shopId]);
  return null;
}


export function planLimits(shop: Shop) {
  return planById(shop.plan);
}

export async function publicShop(slug: string) {
  const shop = await getShopBySlug(slug);
  return shop?.status === "active" ? shop : null;
}

export async function publicSettings(shop: Shop) {
  const settings = structuredClone(await readSettings(shop.id, true));
  if (planLimits(shop).id === "free") {
    settings.reservation.enabled = false;
    settings.sections.reserve = false;
  }
  return settings;
}
