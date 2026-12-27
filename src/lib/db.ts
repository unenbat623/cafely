import { validateServices } from "./security";
import { cloudflare, type CloudflareBindings } from "./cloudflare";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DEFAULT_SITE } from "./types";
import { PRESETS, type Preset } from "./theme";

/**
 * Хоёр backend-тэй нэгдсэн өгөгдлийн давхарга.
 *
 *  · Локал хөгжүүлэлт → Node-ийн суурилуулагдсан `node:sqlite` (data/app.db)
 *  · Production        → Turso / libSQL (HTTP, serverless-д тохирсон)
 *
 * SQL нь хоёуланд ижил (libSQL бол SQLite) тул нэг л хувилбар кодтой.
 */

export type Row = Record<string, unknown>;
export type Args = Array<string | number | null>;

type Driver = {
  all: (sql: string, args: Args) => Promise<Row[]>;
  run: (sql: string, args: Args) => Promise<void>;
  /** Олон мэдэгдлийг нэг удаагийн хандалтаар (cold start-ыг хурдасгана) */
  runMany: (statements: string[]) => Promise<void>;
  kind: "sqlite" | "turso" | "d1";
};

declare global {
  var __cafelyDriver: Promise<Driver> | undefined;
}

/* ------------------------------------------------------------- Драйверууд */

async function createTursoDriver(url: string, authToken?: string): Promise<Driver> {
  const { createClient } = await import("@libsql/client/web");
  const client = createClient({ url, authToken });

  return {
    kind: "turso",
    async all(sql, args) {
      const res = await client.execute({ sql, args });
      return res.rows.map((row) => {
        const obj: Row = {};
        res.columns.forEach((col, i) => {
          obj[col] = (row as unknown as unknown[])[i];
        });
        return obj;
      });
    },
    async run(sql, args) {
      await client.execute({ sql, args });
    },
    async runMany(statements) {
      await client.batch(statements, "write");
    },
  };
}

/** D1's schema is applied at deploy time from migrations/, not on first request. */
function createD1Driver(db: CloudflareBindings["DB"]): Driver {
  const query = (sql: string, args: Args) => {
    const statement = db.prepare(sql);
    return (args.length ? statement.bind(...args) : statement).all();
  };
  return {
    kind: "d1",
    all: async (sql, args) => (await query(sql, args)).results ?? [],
    run: async (sql, args) => { await query(sql, args); },
    runMany: async (statements) => { await db.batch(statements.map((sql) => db.prepare(sql))); },
  };
}

async function createSqliteDriver(file: string): Promise<Driver> {
  const { DatabaseSync } = await import("node:sqlite");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL");
  db.exec("PRAGMA foreign_keys = ON");

  return {
    kind: "sqlite",
    async all(sql, args) {
      return db.prepare(sql).all(...args) as Row[];
    },
    async run(sql, args) {
      db.prepare(sql).run(...args);
    },
    async runMany(statements) {
      db.exec("BEGIN IMMEDIATE");
      try {
        for (const sql of statements) db.exec(sql);
        db.exec("COMMIT");
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
  };
}

async function init(): Promise<Driver> {
  validateServices(process.env);
  const bindings = cloudflare();
  if (bindings) return createD1Driver(bindings.DB);
  const url = process.env.TURSO_DATABASE_URL;
  const defaultFile =
    process.env.DATABASE_FILE ||
    path.join(process.cwd(), "data", "app.db");
  const driver =
    url && !url.startsWith("file:")
      ? await createTursoDriver(url, process.env.TURSO_AUTH_TOKEN)
      : await createSqliteDriver(
          url ? url.replace(/^file:/, "") : defaultFile,
        );

  await driver.runMany(SCHEMA);
  if (driver.kind === "sqlite" && process.env.NODE_ENV === "development" && process.env.SEED_DEMO === "1") {
    await driver.run("BEGIN IMMEDIATE", []);
    try {
      await seedDemo(driver);
      await driver.run("COMMIT", []);
    } catch (error) {
      await driver.run("ROLLBACK", []);
      throw error;
    }
  }
  return driver;
}

function driver(): Promise<Driver> {
  if (!globalThis.__cafelyDriver) globalThis.__cafelyDriver = init().catch((error) => {
    globalThis.__cafelyDriver = undefined;
    throw error;
  });
  return globalThis.__cafelyDriver;
}

/* ------------------------------------------------------------- Query API */

export async function all<T = Row>(sql: string, args: Args = []): Promise<T[]> {
  const d = await driver();
  return (await d.all(sql, args)) as T[];
}

export async function get<T = Row>(sql: string, args: Args = []): Promise<T | undefined> {
  const rows = await all<T>(sql, args);
  return rows[0];
}

export async function run(sql: string, args: Args = []): Promise<void> {
  const d = await driver();
  await d.run(sql, args);
}

export async function count(sql: string, args: Args = []): Promise<number> {
  const row = await get<{ n: number | bigint }>(sql, args);
  return Number(row?.n ?? 0);
}

/* ------------------------------------------------------------- Бүтэц */

export const SCHEMA: string[] = [
  `CREATE TABLE IF NOT EXISTS users (
     id         TEXT PRIMARY KEY,
     email      TEXT NOT NULL UNIQUE,
     name       TEXT NOT NULL DEFAULT '',
     phone      TEXT NOT NULL DEFAULT '',
     salt       TEXT NOT NULL,
     hash       TEXT NOT NULL,
     role       TEXT NOT NULL DEFAULT 'owner',
     created_at INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS shops (
     id         TEXT PRIMARY KEY,
     slug       TEXT NOT NULL UNIQUE,
     owner_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     name       TEXT NOT NULL,
     plan       TEXT NOT NULL DEFAULT 'free',
     status     TEXT NOT NULL DEFAULT 'active',
     settings   TEXT NOT NULL,
     created_at INTEGER NOT NULL,
     updated_at INTEGER NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS idx_shops_owner ON shops(owner_id)`,
  `CREATE TABLE IF NOT EXISTS staff (
    id TEXT PRIMARY KEY, shop_id TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    name TEXT NOT NULL, UNIQUE(shop_id,name), UNIQUE(shop_id,id)
  )`,
  `CREATE TABLE IF NOT EXISTS shifts (
    id TEXT PRIMARY KEY, shop_id TEXT NOT NULL, staff_id TEXT NOT NULL,
    started INTEGER NOT NULL, ended INTEGER CHECK(ended >= started),
    FOREIGN KEY(shop_id,staff_id) REFERENCES staff(shop_id,id) ON DELETE CASCADE
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS active_shift ON shifts(staff_id) WHERE ended IS NULL`,
  `CREATE INDEX IF NOT EXISTS shift_history ON shifts(shop_id,started)`,
  `CREATE TABLE IF NOT EXISTS map_reviews (
    osm TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, status TEXT NOT NULL,
    url TEXT NOT NULL, actor TEXT NOT NULL, reviewed INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS site_drafts (
     shop_id TEXT PRIMARY KEY REFERENCES shops(id) ON DELETE CASCADE, settings TEXT NOT NULL)`,
  `CREATE TRIGGER IF NOT EXISTS publish_site AFTER UPDATE OF settings ON shops
   BEGIN DELETE FROM site_drafts WHERE shop_id = NEW.id; END`,
  `CREATE TABLE IF NOT EXISTS categories (
     id      TEXT PRIMARY KEY,
     shop_id TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
     name    TEXT NOT NULL,
     name_en TEXT NOT NULL DEFAULT '',
     icon    TEXT NOT NULL DEFAULT '',
     sort    INTEGER NOT NULL DEFAULT 0,
     visible INTEGER NOT NULL DEFAULT 1
   )`,
  `CREATE INDEX IF NOT EXISTS idx_categories_shop ON categories(shop_id)`,
  `CREATE TABLE IF NOT EXISTS items (
     id             TEXT PRIMARY KEY,
     shop_id        TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
     category_id    TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
     name           TEXT NOT NULL,
     name_en        TEXT NOT NULL DEFAULT '',
     description    TEXT NOT NULL DEFAULT '',
     description_en TEXT NOT NULL DEFAULT '',
     price          REAL NOT NULL DEFAULT 0,
     old_price      REAL NOT NULL DEFAULT 0,
     image          TEXT NOT NULL DEFAULT '',
     tags           TEXT NOT NULL DEFAULT '[]',
     featured       INTEGER NOT NULL DEFAULT 0,
     available      INTEGER NOT NULL DEFAULT 1,
     sort           INTEGER NOT NULL DEFAULT 0
   )`,
  `CREATE INDEX IF NOT EXISTS idx_items_shop ON items(shop_id)`,
  `CREATE INDEX IF NOT EXISTS idx_items_category ON items(category_id)`,
  `CREATE TABLE IF NOT EXISTS order_settings (
    shop_id TEXT PRIMARY KEY REFERENCES shops(id) ON DELETE CASCADE, enabled INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS food_orders (
    id TEXT PRIMARY KEY, shop_id TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    ticket TEXT NOT NULL, destination TEXT NOT NULL, note TEXT NOT NULL, lines TEXT NOT NULL,
    total REAL NOT NULL, currency TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new',
    created INTEGER NOT NULL, updated INTEGER NOT NULL, UNIQUE(shop_id,ticket)
  )`,
  `CREATE TABLE IF NOT EXISTS food_order_rejections (
    shop_id TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    id TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(shop_id,id)
  )`,
  `CREATE INDEX IF NOT EXISTS orders_shop_time ON food_orders(shop_id,created DESC)`,
  `CREATE TABLE IF NOT EXISTS reservations (
     id         TEXT PRIMARY KEY,
     shop_id    TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
     created_at INTEGER NOT NULL,
     name       TEXT NOT NULL,
     phone      TEXT NOT NULL,
     date       TEXT NOT NULL DEFAULT '',
     time       TEXT NOT NULL DEFAULT '',
     guests     INTEGER NOT NULL DEFAULT 2,
     note       TEXT NOT NULL DEFAULT '',
     status     TEXT NOT NULL DEFAULT 'new'
   )`,
  `CREATE INDEX IF NOT EXISTS idx_reservations_shop ON reservations(shop_id)`,
  `CREATE INDEX IF NOT EXISTS reservation_slots ON reservations(shop_id,date,time,status)`,
  `CREATE TABLE IF NOT EXISTS reservation_history (
    reservation_id TEXT REFERENCES reservations(id) ON DELETE CASCADE, status TEXT, changed_at INTEGER)`,
  ...["INSERT", "UPDATE OF status"].flatMap((operation, i) => [
    `CREATE TRIGGER IF NOT EXISTS guard_slot_${i} BEFORE ${operation} ON reservations
     WHEN NEW.status IN ('new','confirmed') AND EXISTS (
       SELECT 1 FROM reservations WHERE shop_id=NEW.shop_id AND date=NEW.date AND time=NEW.time
       AND status IN ('new','confirmed') AND id<>NEW.id
       GROUP BY shop_id HAVING max(phone=NEW.phone)=1 OR sum(guests)+NEW.guests >
       (SELECT coalesce(json_extract(settings,'$.reservation.maxGuests'),20) FROM shops WHERE id=NEW.shop_id))
     BEGIN SELECT RAISE(IGNORE); END`,
    `CREATE TRIGGER IF NOT EXISTS record_slot_${i} AFTER ${operation} ON reservations
     BEGIN INSERT INTO reservation_history VALUES (NEW.id,NEW.status,unixepoch()); END`,
  ]),
  `CREATE TABLE IF NOT EXISTS media (
     id         TEXT PRIMARY KEY,
     shop_id    TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
     url        TEXT NOT NULL,
     pathname   TEXT NOT NULL,
     size       INTEGER NOT NULL DEFAULT 0,
     created_at INTEGER NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS idx_media_shop ON media(shop_id)`,
  // Durable deletion claims prevent a stale editor from saving a URL after the
  // reference check but before (or after) the object-store delete.
  `CREATE TABLE IF NOT EXISTS media_deletions (
    url TEXT PRIMARY KEY, media_id TEXT NOT NULL, shop_id TEXT NOT NULL, created INTEGER NOT NULL
  )`,
  ...["INSERT","UPDATE OF image,shop_id"].map((event,i)=>
    `CREATE TRIGGER IF NOT EXISTS guard_deleted_item_image_${i} BEFORE ${event} ON items
     WHEN EXISTS(SELECT 1 FROM media_deletions WHERE url=NEW.image)
     BEGIN SELECT RAISE(ABORT,'Deleted media'); END`),
  ...["INSERT","UPDATE OF settings"].flatMap((event,i)=>["shops","site_drafts"].map(table=>
    `CREATE TRIGGER IF NOT EXISTS guard_deleted_${table}_image_${i} BEFORE ${event} ON ${table}
     WHEN EXISTS(SELECT 1 FROM media_deletions d JOIN json_tree(NEW.settings) j ON j.value=d.url WHERE j.type='text')
     BEGIN SELECT RAISE(ABORT,'Deleted media'); END`)),

  `CREATE TABLE IF NOT EXISTS sessions (
     token      TEXT PRIMARY KEY,
     user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     expires_at INTEGER NOT NULL,
     created_at INTEGER NOT NULL
   )`,
  ...["INSERT", "UPDATE OF category_id, shop_id"].map((operation, i) =>
    `CREATE TRIGGER IF NOT EXISTS item_owner_${i} BEFORE ${operation} ON items
     WHEN NOT EXISTS (SELECT 1 FROM categories WHERE id = NEW.category_id AND shop_id = NEW.shop_id)
     BEGIN SELECT RAISE(ABORT, 'Invalid category'); END`),
  `CREATE TRIGGER IF NOT EXISTS item_limit BEFORE INSERT ON items
   WHEN (SELECT COUNT(*) FROM items WHERE shop_id = NEW.shop_id) >=
   (SELECT CASE plan WHEN 'pro' THEN 2000 WHEN 'basic' THEN 200 ELSE 30 END FROM shops WHERE id = NEW.shop_id)
   BEGIN SELECT RAISE(ABORT, 'Menu limit'); END`,
  `CREATE TRIGGER IF NOT EXISTS shop_limit BEFORE INSERT ON shops
   WHEN (SELECT count(*) FROM shops WHERE owner_id = NEW.owner_id) >=
   (SELECT coalesce(max(CASE plan WHEN 'pro' THEN 20 WHEN 'basic' THEN 3 ELSE 1 END),1) FROM shops WHERE owner_id = NEW.owner_id)
   BEGIN SELECT RAISE(ABORT, 'Shop limit'); END`,
  `CREATE TABLE IF NOT EXISTS access_events (
    id INTEGER PRIMARY KEY, actor TEXT NOT NULL, target TEXT NOT NULL,
    action TEXT CHECK(action IN ('suspend','restore')), created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS suspended (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TRIGGER IF NOT EXISTS suspend_owner AFTER INSERT ON access_events WHEN NEW.action='suspend'
   BEGIN INSERT OR IGNORE INTO suspended VALUES (NEW.target);
   DELETE FROM sessions WHERE user_id=NEW.target; END`,
  `CREATE TRIGGER IF NOT EXISTS restore_owner AFTER INSERT ON access_events WHEN NEW.action='restore'
   BEGIN DELETE FROM suspended WHERE user_id=NEW.target; END`,
  `CREATE TABLE IF NOT EXISTS password_resets(
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, digest TEXT UNIQUE, expires INTEGER NOT NULL)`,
  `CREATE TRIGGER IF NOT EXISTS credentials_changed AFTER UPDATE OF hash ON users
   BEGIN DELETE FROM password_resets WHERE user_id=NEW.id; DELETE FROM sessions WHERE user_id=NEW.id; END`,
  `CREATE TABLE IF NOT EXISTS invoices (
    reference TEXT PRIMARY KEY, shop_id TEXT NOT NULL REFERENCES shops(id) ON DELETE RESTRICT,
    plan TEXT NOT NULL CHECK(plan IN ('basic','pro')), amount INTEGER NOT NULL CHECK(amount>0),
    invoice TEXT UNIQUE NOT NULL, expires_at INTEGER NOT NULL, payment TEXT UNIQUE, paid_at INTEGER)`,
  `CREATE TABLE IF NOT EXISTS subscriptions (
    shop_id TEXT PRIMARY KEY REFERENCES shops(id), plan TEXT NOT NULL, paid_until INTEGER NOT NULL)`,
  `CREATE TRIGGER IF NOT EXISTS apply_invoice AFTER UPDATE OF paid_at ON invoices
   WHEN OLD.paid_at IS NULL AND NEW.paid_at IS NOT NULL AND NEW.payment IS NOT NULL
   BEGIN INSERT INTO subscriptions VALUES(NEW.shop_id,NEW.plan,NEW.paid_at+2592000000)
     ON CONFLICT(shop_id) DO UPDATE SET plan=NEW.plan,paid_until=max(paid_until,NEW.paid_at)+2592000000;
     UPDATE shops SET plan=NEW.plan,updated_at=NEW.paid_at WHERE id=NEW.shop_id; END`,
  `CREATE TABLE IF NOT EXISTS google_places (
    osm TEXT PRIMARY KEY, place TEXT NOT NULL, checked INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS attempts (key TEXT PRIMARY KEY, until_ms INTEGER NOT NULL, hits INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS idx_attempts_until ON attempts(until_ms)`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at)`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id)`,
  `CREATE TABLE IF NOT EXISTS item_options (
  item_id TEXT PRIMARY KEY REFERENCES items(id) ON DELETE CASCADE, config TEXT NOT NULL
)`,
  `CREATE TABLE IF NOT EXISTS push_subscriptions (
  endpoint TEXT NOT NULL, shop_id TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, created INTEGER NOT NULL, PRIMARY KEY(endpoint,shop_id)
)`,
  `CREATE INDEX IF NOT EXISTS push_shop ON push_subscriptions(shop_id)`,
  `CREATE TABLE IF NOT EXISTS payment_accounts (
  shop_id TEXT PRIMARY KEY REFERENCES shops(id) ON DELETE CASCADE,
  username TEXT NOT NULL, secret TEXT NOT NULL, invoice_code TEXT NOT NULL
)`,
  `CREATE TABLE IF NOT EXISTS order_payments (
  order_id TEXT PRIMARY KEY REFERENCES food_orders(id) ON DELETE CASCADE, shop_id TEXT NOT NULL,
  invoice TEXT UNIQUE NOT NULL, qr TEXT NOT NULL, links TEXT NOT NULL, amount INTEGER NOT NULL,
  created INTEGER NOT NULL, checked INTEGER NOT NULL DEFAULT 0, payment TEXT, paid INTEGER
)`,
  `CREATE INDEX IF NOT EXISTS order_payments_shop ON order_payments(shop_id,created)`,
  `CREATE TABLE IF NOT EXISTS invoice_links (
  reference TEXT PRIMARY KEY REFERENCES invoices(reference) ON DELETE CASCADE, qr TEXT NOT NULL, links TEXT NOT NULL
)`,
  `CREATE TABLE IF NOT EXISTS wire_accounts (
  shop_id TEXT PRIMARY KEY REFERENCES shops(id) ON DELETE CASCADE,
  secret TEXT NOT NULL, fingerprint TEXT NOT NULL UNIQUE
)`,
  `CREATE TABLE IF NOT EXISTS wire_attempts (
  id TEXT PRIMARY KEY, shop_id TEXT NOT NULL REFERENCES shops(id) ON DELETE RESTRICT,
  kind TEXT NOT NULL CHECK(kind IN ('order','plan')), subject TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK(amount>0), fingerprint TEXT NOT NULL,
  return_url TEXT NOT NULL, description TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL,
  intent TEXT UNIQUE, checkout TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT 'open' CHECK(state IN ('open','paid','canceled')),
  checked INTEGER NOT NULL DEFAULT 0, paid_at INTEGER
)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS wire_order_active ON wire_attempts(shop_id,subject)
  WHERE kind='order' AND state IN ('open','paid')`,
  `CREATE UNIQUE INDEX IF NOT EXISTS wire_plan_active ON wire_attempts(shop_id)
  WHERE kind='plan' AND state='open'`,
  `CREATE INDEX IF NOT EXISTS wire_pending ON wire_attempts(shop_id,kind,state,checked)`,
  `CREATE TABLE IF NOT EXISTS qpay_order_claims (
  order_id TEXT PRIMARY KEY REFERENCES food_orders(id) ON DELETE RESTRICT,
  shop_id TEXT NOT NULL REFERENCES shops(id) ON DELETE RESTRICT,
  checked INTEGER NOT NULL DEFAULT 0
)`,
  `CREATE INDEX IF NOT EXISTS qpay_claim_shop ON qpay_order_claims(shop_id)`,
];

/* ------------------------------------------------------------- Нууц үг */

export function hashPassword(password: string, salt = crypto.randomBytes(16).toString("hex")) {
  return { salt, hash: crypto.scryptSync(password, salt, 64).toString("hex") };
}

export function verifyPassword(password: string, salt: string, hash: string) {
  const a = Buffer.from(crypto.scryptSync(password, salt, 64).toString("hex"));
  const b = Buffer.from(hash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export const newId = (prefix: string) =>
  prefix + crypto.randomBytes(6).toString("hex") + Date.now().toString(36).slice(-4);

/* ------------------------------------------------------- Жишээ дэлгүүр */

async function seedDemo(d: Driver) {
  if (process.env.NODE_ENV !== "development" || d.kind !== "sqlite" || process.env.SEED_DEMO !== "1") return;
  const { DEMO_EMAIL: email, DEMO_PASSWORD: password } = process.env;
  if (!email || !password || password.length < 12) throw new Error("Local demo credentials required");
  const rows = await d.all("SELECT COUNT(*) AS n FROM users", []);
  if (Number(rows[0]?.n ?? 0) > 0) return;

  const { salt, hash } = hashPassword(password);
  const userId = newId("u-");
  await d.run(
    "INSERT INTO users (id, email, name, phone, salt, hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?, 'owner', ?)",
    [userId, email, "Жишээ эзэн", "99112233", salt, hash, Date.now()],
  );

  const shopId = newId("s-");
  const settings = structuredClone(DEFAULT_SITE);
  settings.brand.name = "Aroma Coffee & Kitchen";
  settings.theme = { ...settings.theme, ...pickPreset(PRESETS[0]) };
  settings.hero.image = "/demo/hero.jpg";
  settings.about.image = "/demo/about.jpg";
  settings.gallery = DEMO_GALLERY;

  await d.run(
    "INSERT INTO shops (id, slug, owner_id, name, plan, status, settings, created_at, updated_at) VALUES (?, 'aroma', ?, ?, 'pro', 'active', ?, ?, ?)",
    [shopId, userId, settings.brand.name, JSON.stringify(settings), Date.now(), Date.now()],
  );

  await seedMenuWith(d, shopId);
}

function pickPreset(p: Preset) {
  return {
    preset: p.id, mode: p.mode, primary: p.primary, accent: p.accent, bg: p.bg,
    surface: p.surface, text: p.text, muted: p.muted, headingFont: p.headingFont, bodyFont: p.bodyFont,
  };
}

export const SEED_CATEGORIES: Array<[string, string, string, string, number]> = [
  ["coffee", "Кофе", "Coffee", "☕", 1],
  ["tea", "Цай & Бусад", "Tea & More", "🍵", 2],
  ["breakfast", "Өглөөний цай", "Breakfast", "🍳", 3],
  ["main", "Үндсэн хоол", "Main dishes", "🍝", 4],
  ["dessert", "Амттан", "Dessert", "🍰", 5],
];

type SeedItem = {
  cat: string;
  name: string;
  nameEn: string;
  desc: string;
  descEn: string;
  price: number;
  oldPrice: number;
  image: string;
  tags: string;
  featured: number;
  sort: number;
};

/** Зургууд public/demo/ дотор — Openverse-ээс сонгосон CC0 / олон нийтийн эзэмшлийн гэрэл зураг */
export const SEED_ITEMS: SeedItem[] = [
  { cat: "coffee", name: "Эспрессо", nameEn: "Espresso", desc: "Давхар шот, 100% арабика", descEn: "Double shot, 100% arabica", price: 4500, oldPrice: 0, image: "/demo/espresso.jpg", tags: '["popular","hot"]', featured: 1, sort: 1 },
  { cat: "coffee", name: "Американо", nameEn: "Americano", desc: "Халуун ус нэмсэн эспрессо", descEn: "Espresso with hot water", price: 5000, oldPrice: 0, image: "/demo/americano.jpg", tags: '["hot"]', featured: 0, sort: 2 },
  { cat: "coffee", name: "Капучино", nameEn: "Cappuccino", desc: "Зөөлөн хөөс, шинэхэн сүү", descEn: "Silky foam, fresh milk", price: 7500, oldPrice: 0, image: "/demo/cappuccino.jpg", tags: '["popular"]', featured: 1, sort: 3 },
  { cat: "coffee", name: "Латте", nameEn: "Latte", desc: "Латте арт бүхий сонгодог амт", descEn: "Classic with latte art", price: 8000, oldPrice: 0, image: "/demo/latte.jpg", tags: "[]", featured: 0, sort: 4 },
  { cat: "coffee", name: "Карамель Макиато", nameEn: "Caramel Macchiato", desc: "Ванилин, карамель сироп", descEn: "Vanilla & caramel syrup", price: 9500, oldPrice: 11000, image: "/demo/caramel.jpg", tags: '["new"]', featured: 1, sort: 5 },
  { cat: "coffee", name: "Айс Латте", nameEn: "Iced Latte", desc: "Мөстэй, зуны амтат", descEn: "Chilled, summer favourite", price: 8500, oldPrice: 0, image: "/demo/iced-latte.jpg", tags: '["cold"]', featured: 0, sort: 6 },
  { cat: "tea", name: "Матча Латте", nameEn: "Matcha Latte", desc: "Японы церемони зэрэглэлийн матча", descEn: "Ceremonial grade matcha", price: 9000, oldPrice: 0, image: "/demo/matcha.jpg", tags: '["vegan"]', featured: 0, sort: 1 },
  { cat: "tea", name: "Сүүтэй цай", nameEn: "Milk Tea", desc: "Монгол сүүтэй цай", descEn: "Traditional Mongolian milk tea", price: 3500, oldPrice: 0, image: "/demo/milk-tea.jpg", tags: '["hot"]', featured: 0, sort: 2 },
  { cat: "breakfast", name: "Авокадо тост", nameEn: "Avocado Toast", desc: "Хөрсөн талх, авокадо, шарсан өндөг", descEn: "Sourdough, avocado, poached egg", price: 16500, oldPrice: 0, image: "/demo/avocado.jpg", tags: '["popular"]', featured: 1, sort: 1 },
  { cat: "breakfast", name: "Панкейк", nameEn: "Pancakes", desc: "Зөгийн бал, улаан жимс", descEn: "Honey & berries", price: 14000, oldPrice: 0, image: "/demo/pancake.jpg", tags: "[]", featured: 0, sort: 2 },
  { cat: "main", name: "Карбонара", nameEn: "Carbonara", desc: "Бекон, пармезан, өндөгний шар", descEn: "Bacon, parmesan, egg yolk", price: 24000, oldPrice: 0, image: "/demo/carbonara.jpg", tags: "[]", featured: 0, sort: 1 },
  { cat: "main", name: "Цезарь салат", nameEn: "Caesar Salad", desc: "Шарсан тахианы мах, croutons", descEn: "Grilled chicken, croutons", price: 19000, oldPrice: 0, image: "/demo/caesar.jpg", tags: "[]", featured: 0, sort: 2 },
  { cat: "main", name: "Ароома бургер", nameEn: "Aroma Burger", desc: "Ангус үхрийн мах, чеддар, шарсан төмс", descEn: "Angus beef, cheddar, fries", price: 26000, oldPrice: 0, image: "/demo/burger.jpg", tags: '["spicy"]', featured: 1, sort: 3 },
  { cat: "dessert", name: "Чизкейк", nameEn: "Cheesecake", desc: "Улаан жимсний соустай", descEn: "With berry coulis", price: 11000, oldPrice: 0, image: "/demo/cheesecake.jpg", tags: "[]", featured: 0, sort: 1 },
  { cat: "dessert", name: "Тирамису", nameEn: "Tiramisu", desc: "Маскарпоне, эспрессо", descEn: "Mascarpone & espresso", price: 12000, oldPrice: 0, image: "/demo/tiramisu.jpg", tags: '["popular"]', featured: 0, sort: 2 },
  { cat: "dessert", name: "Круассан", nameEn: "Croissant", desc: "Франц маягийн, өдөр бүр шинэ", descEn: "French style, baked daily", price: 6500, oldPrice: 0, image: "/demo/croissant.jpg", tags: "[]", featured: 0, sort: 3 },
];

export const DEMO_GALLERY = [
  { url: "/demo/gallery-1.jpg", caption: "Өөрсдийн шарлагын газар" },
  { url: "/demo/gallery-2.jpg", caption: "Өдөр бүр шинэхэн боов" },
  { url: "/demo/gallery-3.jpg", caption: "Бариста нарын булан" },
];

async function seedMenuWith(d: Driver, shopId: string) {
  const ids: Record<string, string> = {};
  for (const [key, name, nameEn, icon, sort] of SEED_CATEGORIES) {
    ids[key] = newId("c-");
    await d.run(
      "INSERT INTO categories (id, shop_id, name, name_en, icon, sort, visible) VALUES (?, ?, ?, ?, ?, ?, 1)",
      [ids[key], shopId, name, nameEn, icon, sort],
    );
  }
  for (const it of SEED_ITEMS) {
    await d.run(
      `INSERT INTO items (id, shop_id, category_id, name, name_en, description, description_en, price, old_price, image, tags, featured, available, sort)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [newId("i-"), shopId, ids[it.cat], it.name, it.nameEn, it.desc, it.descEn, it.price, it.oldPrice, it.image, it.tags, it.featured, it.sort],
    );
  }
}

/** Шинэ дэлгүүрт анхны цэс суулгана */
export async function seedMenu(shopId: string) {
  await seedMenuWith(await driver(), shopId);
}

/* -------------------------------------------------------------- Туслах */

type Plain = Record<string, unknown>;

export function deepMerge<T>(base: T, patch: unknown): T {
  if (patch === null || patch === undefined) return base;
  if (Array.isArray(patch) || typeof patch !== "object" || typeof base !== "object" || base === null || Array.isArray(base)) {
    return patch as T;
  }
  const out: Plain = { ...(base as Plain) };
  for (const [k, v] of Object.entries(patch as Plain)) {
    if (["__proto__", "prototype", "constructor"].includes(k)) continue;
    out[k] = Object.hasOwn(out, k) ? deepMerge((base as Plain)[k], v) : v;
  }
  return out as T;
}
