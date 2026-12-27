import { all, count, get, newId, run } from "./db";
import { deleteFile, saveFile } from "./storage";
import { parseOptions } from "./options";
import type { Category, MediaFile, MenuItem, Reservation } from "./types";

const s = (v: unknown) => String(v ?? "");
const n = (v: unknown) => Number(v ?? 0);
const b = (v: unknown) => Number(v ?? 0) === 1;

type CatRow = { id: unknown; name: unknown; name_en: unknown; icon: unknown; sort: unknown; visible: unknown };
type ItemRow = {
  id: unknown; category_id: unknown; name: unknown; name_en: unknown; description: unknown; description_en: unknown;
  price: unknown; old_price: unknown; image: unknown; tags: unknown; featured: unknown; available: unknown; sort: unknown; options?: unknown;
};
const ITEM = "items.*, (SELECT config FROM item_options WHERE item_id = items.id) AS options";

const toCategory = (r: CatRow): Category => ({
  id: s(r.id), name: s(r.name), nameEn: s(r.name_en), icon: s(r.icon), sort: n(r.sort), visible: b(r.visible),
});

const toItem = (r: ItemRow): MenuItem => ({
  id: s(r.id),
  categoryId: s(r.category_id),
  name: s(r.name),
  nameEn: s(r.name_en),
  description: s(r.description),
  descriptionEn: s(r.description_en),
  price: n(r.price),
  oldPrice: n(r.old_price),
  image: s(r.image),
  tags: safeTags(s(r.tags)),
  featured: b(r.featured),
  available: b(r.available),
  sort: n(r.sort),
  options: parseOptions(r.options),
});

function safeTags(json: string): string[] {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

/* ------------------------------------------------------------ Ангилал */

export async function listCategories(shopId: string, onlyVisible = false): Promise<Category[]> {
  const sql = `SELECT * FROM categories WHERE shop_id = ?${onlyVisible ? " AND visible = 1" : ""} ORDER BY sort, name`;
  return (await all<CatRow>(sql, [shopId])).map(toCategory);
}

export async function upsertCategory(shopId: string, c: Category) {
  const exists = await get("SELECT 1 AS x FROM categories WHERE id = ? AND shop_id = ?", [c.id, shopId]);
  if (exists) {
    await run("UPDATE categories SET name = ?, name_en = ?, icon = ?, sort = ?, visible = ? WHERE id = ? AND shop_id = ?", [
      c.name, c.nameEn, c.icon, c.sort, c.visible ? 1 : 0, c.id, shopId,
    ]);
  } else {
    await run("INSERT INTO categories (id, shop_id, name, name_en, icon, sort, visible) VALUES (?, ?, ?, ?, ?, ?, ?)", [
      c.id || newId("c-"), shopId, c.name, c.nameEn, c.icon, c.sort, c.visible ? 1 : 0,
    ]);
  }
}

export async function deleteCategory(shopId: string, id: string) {
  await run("DELETE FROM categories WHERE id = ? AND shop_id = ?", [id, shopId]);
}

export async function moveCategory(shopId: string, id: string, dir: -1 | 1) {
  const list = await listCategories(shopId);
  const i = list.findIndex((c) => c.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  await run(`UPDATE categories SET sort=ordering.key+1 FROM json_each(?) ordering
    WHERE categories.shop_id=? AND categories.id=ordering.value`, [JSON.stringify(list.map(c=>c.id)),shopId]);
}

/* -------------------------------------------------------------- Бараа */

export async function listItems(
  shopId: string,
  opts: { publicOnly?: boolean; onlyAvailable?: boolean; categoryId?: string } = {},
): Promise<MenuItem[]> {
  const where = ["shop_id = ?"];
  const args: Array<string | number> = [shopId];
  if (opts.publicOnly) where.push("category_id IN (SELECT id FROM categories WHERE visible = 1 AND shop_id = items.shop_id)");
  if (opts.onlyAvailable) where.push("available = 1");
  if (opts.categoryId) {
    where.push("category_id = ?");
    args.push(opts.categoryId);
  }
  const sql = `SELECT ${ITEM} FROM items WHERE ${where.join(" AND ")} ORDER BY sort, name`;
  return (await all<ItemRow>(sql, args)).map(toItem);
}

export async function listFeatured(shopId: string, limit = 6): Promise<MenuItem[]> {
  const rows = await all<ItemRow>(
    `SELECT ${ITEM} FROM items WHERE shop_id = ? AND category_id IN (SELECT id FROM categories WHERE visible = 1 AND shop_id = items.shop_id) AND featured = 1 AND available = 1 ORDER BY sort LIMIT ?`,
    [shopId, limit],
  );
  return rows.map(toItem);
}

export async function countItems(shopId: string): Promise<number> {
  return count("SELECT COUNT(*) AS n FROM items WHERE shop_id = ?", [shopId]);
}

export async function getItem(shopId: string, id: string): Promise<MenuItem | null> {
  const row = await get<ItemRow>(`SELECT ${ITEM} FROM items WHERE id = ? AND shop_id = ?`, [id, shopId]);
  return row ? toItem(row) : null;
}

export async function upsertItem(shopId: string, it: MenuItem) {
  const exists = await get("SELECT 1 AS x FROM items WHERE id = ? AND shop_id = ?", [it.id, shopId]);
  const tags = JSON.stringify(it.tags);
  if (exists) {
    await run(
      `UPDATE items SET category_id = ?, name = ?, name_en = ?, description = ?, description_en = ?,
       price = ?, old_price = ?, image = ?, tags = ?, featured = ?, available = ?, sort = ?
       WHERE id = ? AND shop_id = ?`,
      [
        it.categoryId, it.name, it.nameEn, it.description, it.descriptionEn, it.price, it.oldPrice,
        it.image, tags, it.featured ? 1 : 0, it.available ? 1 : 0, it.sort, it.id, shopId,
      ],
    );
  } else {
    await run(
      `INSERT INTO items (id, shop_id, category_id, name, name_en, description, description_en, price, old_price, image, tags, featured, available, sort)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        it.id || newId("i-"), shopId, it.categoryId, it.name, it.nameEn, it.description, it.descriptionEn,
        it.price, it.oldPrice, it.image, tags, it.featured ? 1 : 0, it.available ? 1 : 0, it.sort,
      ],
    );
  }
  if (it.options.length) {
    await run(`INSERT INTO item_options(item_id,config) SELECT id,? FROM items WHERE id=? AND shop_id=?
      ON CONFLICT(item_id) DO UPDATE SET config=excluded.config`, [JSON.stringify(it.options), it.id, shopId]);
  } else {
    await run("DELETE FROM item_options WHERE item_id IN (SELECT id FROM items WHERE id=? AND shop_id=?)", [it.id, shopId]);
  }
}

export async function deleteItem(shopId: string, id: string) {
  await run("DELETE FROM items WHERE id = ? AND shop_id = ?", [id, shopId]);
}

export async function toggleItemField(shopId: string, id: string, field: "available" | "featured") {
  if (field !== "available" && field !== "featured") throw new Error("Invalid field");
  await run(`UPDATE items SET ${field} = 1 - ${field} WHERE id = ? AND shop_id = ?`, [id, shopId]);
}

export async function moveItem(shopId: string, id: string, dir: -1 | 1) {
  const item = await getItem(shopId, id);
  if (!item) return;
  const siblings = await listItems(shopId, { categoryId: item.categoryId });
  const i = siblings.findIndex((x) => x.id === id);
  const j = i + dir;
  if (j < 0 || j >= siblings.length) return;
  [siblings[i], siblings[j]] = [siblings[j], siblings[i]];
  await run(`UPDATE items SET sort=ordering.key+1 FROM json_each(?) ordering
    WHERE items.shop_id=? AND items.category_id=? AND items.id=ordering.value`,
    [JSON.stringify(siblings.map(x=>x.id)),shopId,item.categoryId]);
}

export async function nextSort(shopId: string, table: "categories" | "items", categoryId?: string): Promise<number> {
  const row =
    table === "items" && categoryId
      ? await get<{ m: unknown }>("SELECT COALESCE(MAX(sort), 0) AS m FROM items WHERE shop_id = ? AND category_id = ?", [shopId, categoryId])
      : await get<{ m: unknown }>(`SELECT COALESCE(MAX(sort), 0) AS m FROM ${table} WHERE shop_id = ?`, [shopId]);
  return n(row?.m) + 1;
}

/* ----------------------------------------------------------- Захиалга */

export async function listReservations(shopId: string): Promise<Reservation[]> {
  const rows = await all("SELECT *, (SELECT group_concat(status, '|') FROM (SELECT status FROM reservation_history WHERE reservation_id=reservations.id ORDER BY rowid)) AS history FROM reservations WHERE shop_id = ? ORDER BY created_at DESC LIMIT 500", [shopId]);
  return rows.map((r) => ({
    id: s(r.id),
    createdAt: n(r.created_at),
    name: s(r.name),
    phone: s(r.phone),
    date: s(r.date),
    time: s(r.time),
    guests: n(r.guests),
    note: s(r.note),
    status: s(r.status) as Reservation["status"],
    history: s(r.history).split("|").filter(Boolean),
  }));
}

export async function addReservation(
  shopId: string,
  r: Omit<Reservation, "id" | "createdAt" | "status">,
): Promise<string | null> {
  const id = newId("r-");
  const saved = await get(
    "INSERT INTO reservations (id, shop_id, created_at, name, phone, date, time, guests, note, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'new') RETURNING id",
    [id, shopId, Date.now(), r.name, r.phone, r.date, r.time, r.guests, r.note],
  );
  return saved ? id : null;
}

export async function setReservationStatus(shopId: string, id: string, status: Reservation["status"]) {
  return get("UPDATE reservations SET status = ? WHERE id = ? AND shop_id = ? RETURNING id", [status, id, shopId]);
}

export async function deleteReservation(shopId: string, id: string) {
  await run("DELETE FROM reservations WHERE id = ? AND shop_id = ?", [id, shopId]);
}

export async function countNewReservations(shopId: string): Promise<number> {
  return count("SELECT COUNT(*) AS n FROM reservations WHERE shop_id = ? AND status = 'new'", [shopId]);
}

/* -------------------------------------------------------------- Медиа */

export async function listMedia(shopId: string): Promise<MediaFile[]> {
  const rows = await all("SELECT * FROM media WHERE shop_id = ? ORDER BY created_at DESC LIMIT 300", [shopId]);
  return rows.map((r) => ({
    id: s(r.id),
    name: s(r.pathname).split("/").pop() || s(r.id),
    url: s(r.url),
    size: n(r.size),
    createdAt: n(r.created_at),
  }));
}

export async function saveMedia(shopId: string, buffer: Buffer, ext: string, baseName: string): Promise<MediaFile> {
  const stored = await saveFile(shopId, buffer, ext, baseName);
  const id = newId("m-");
  await run("INSERT INTO media (id, shop_id, url, pathname, size, created_at) VALUES (?, ?, ?, ?, ?, ?)", [
    id, shopId, stored.url, stored.pathname, stored.size, Date.now(),
  ]);
  return {
    id,
    name: stored.pathname.split("/").pop() || id,
    url: stored.url,
    size: stored.size,
    createdAt: Date.now(),
  };
}

export async function deleteMedia(shopId: string, id: string) {
  const row = await get<{ url: unknown; pathname: unknown }>("SELECT url, pathname FROM media WHERE id = ? AND shop_id = ?", [id, shopId]);
  if (!row) return false;
  // Claim the URL and check all persisted references in one database statement.
  // Once claimed, database triggers reject stale writes using that URL.
  await run(`INSERT INTO media_deletions(url,media_id,shop_id,created)
    SELECT m.url,m.id,m.shop_id,? FROM media m WHERE m.id=? AND m.shop_id=?
    AND NOT EXISTS(SELECT 1 FROM items WHERE image=m.url)
    AND NOT EXISTS(SELECT 1 FROM shops s JOIN json_tree(s.settings) j ON j.value=m.url WHERE j.type='text')
    AND NOT EXISTS(SELECT 1 FROM site_drafts d JOIN json_tree(d.settings) j ON j.value=m.url WHERE j.type='text')
    ON CONFLICT(url) DO NOTHING`,[Date.now(),id,shopId]);
  const claim=await get("SELECT 1 FROM media_deletions WHERE url=? AND shop_id=? AND media_id=?",[s(row.url),shopId,id]);
  if (!claim) return false;
  // If deletion fails the claim remains and the owner can retry safely.
  await deleteFile(s(row.url),s(row.pathname));
  await run("DELETE FROM media WHERE id = ? AND shop_id = ?", [id, shopId]);
  return true;
}

/** Keep previews scoped to the shop and exclude hidden categories. */
export async function previewProducts(shopId: string) {
  const rows = await all<{name:string;price:number;image:string;available:number}>(
    `SELECT i.name, i.price, i.image, i.available FROM items i
     JOIN categories c ON c.id=i.category_id AND c.shop_id=i.shop_id
     WHERE i.shop_id=? AND c.visible=1
     ORDER BY i.featured DESC, (i.image <> '') DESC, c.sort, i.sort, i.name LIMIT 3`, [shopId]);
  return rows.map(row => ({ ...row, available: Boolean(row.available) }));
}
