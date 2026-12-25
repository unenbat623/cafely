CREATE TABLE IF NOT EXISTS users (
     id         TEXT PRIMARY KEY,
     email      TEXT NOT NULL UNIQUE,
     name       TEXT NOT NULL DEFAULT '',
     phone      TEXT NOT NULL DEFAULT '',
     salt       TEXT NOT NULL,
     hash       TEXT NOT NULL,
     role       TEXT NOT NULL DEFAULT 'owner',
     created_at INTEGER NOT NULL
   );
CREATE TABLE IF NOT EXISTS shops (
     id         TEXT PRIMARY KEY,
     slug       TEXT NOT NULL UNIQUE,
     owner_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     name       TEXT NOT NULL,
     plan       TEXT NOT NULL DEFAULT 'free',
     status     TEXT NOT NULL DEFAULT 'active',
     settings   TEXT NOT NULL,
     created_at INTEGER NOT NULL,
     updated_at INTEGER NOT NULL
   );
CREATE INDEX IF NOT EXISTS idx_shops_owner ON shops(owner_id);
CREATE TABLE IF NOT EXISTS staff (
    id TEXT PRIMARY KEY, shop_id TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    name TEXT NOT NULL, UNIQUE(shop_id,name), UNIQUE(shop_id,id)
  );
CREATE TABLE IF NOT EXISTS shifts (
    id TEXT PRIMARY KEY, shop_id TEXT NOT NULL, staff_id TEXT NOT NULL,
    started INTEGER NOT NULL, ended INTEGER CHECK(ended >= started),
    FOREIGN KEY(shop_id,staff_id) REFERENCES staff(shop_id,id) ON DELETE CASCADE
  );
CREATE UNIQUE INDEX IF NOT EXISTS active_shift ON shifts(staff_id) WHERE ended IS NULL;
CREATE INDEX IF NOT EXISTS shift_history ON shifts(shop_id,started);
CREATE TABLE IF NOT EXISTS map_reviews (
    osm TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, status TEXT NOT NULL,
    url TEXT NOT NULL, actor TEXT NOT NULL, reviewed INTEGER NOT NULL
  );
CREATE TABLE IF NOT EXISTS site_drafts (
     shop_id TEXT PRIMARY KEY REFERENCES shops(id) ON DELETE CASCADE, settings TEXT NOT NULL);
CREATE TRIGGER IF NOT EXISTS publish_site AFTER UPDATE OF settings ON shops
   BEGIN DELETE FROM site_drafts WHERE shop_id = NEW.id; END;
CREATE TABLE IF NOT EXISTS categories (
     id      TEXT PRIMARY KEY,
     shop_id TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
     name    TEXT NOT NULL,
     name_en TEXT NOT NULL DEFAULT '',
     icon    TEXT NOT NULL DEFAULT '',
     sort    INTEGER NOT NULL DEFAULT 0,
     visible INTEGER NOT NULL DEFAULT 1
   );
CREATE INDEX IF NOT EXISTS idx_categories_shop ON categories(shop_id);
CREATE TABLE IF NOT EXISTS items (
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
   );
CREATE INDEX IF NOT EXISTS idx_items_shop ON items(shop_id);
CREATE INDEX IF NOT EXISTS idx_items_category ON items(category_id);
CREATE TABLE IF NOT EXISTS order_settings (
    shop_id TEXT PRIMARY KEY REFERENCES shops(id) ON DELETE CASCADE, enabled INTEGER NOT NULL
  );
CREATE TABLE IF NOT EXISTS food_orders (
    id TEXT PRIMARY KEY, shop_id TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    ticket TEXT NOT NULL, destination TEXT NOT NULL, note TEXT NOT NULL, lines TEXT NOT NULL,
    total REAL NOT NULL, currency TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new',
    created INTEGER NOT NULL, updated INTEGER NOT NULL, UNIQUE(shop_id,ticket)
  );
CREATE INDEX IF NOT EXISTS orders_shop_time ON food_orders(shop_id,created DESC);
CREATE TABLE IF NOT EXISTS reservations (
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
   );
CREATE INDEX IF NOT EXISTS idx_reservations_shop ON reservations(shop_id);
CREATE INDEX IF NOT EXISTS reservation_slots ON reservations(shop_id,date,time,status);
CREATE TABLE IF NOT EXISTS reservation_history (
    reservation_id TEXT REFERENCES reservations(id) ON DELETE CASCADE, status TEXT, changed_at INTEGER);
CREATE TRIGGER IF NOT EXISTS guard_slot_0 BEFORE INSERT ON reservations
     WHEN NEW.status IN ('new','confirmed') AND EXISTS (
       SELECT 1 FROM reservations WHERE shop_id=NEW.shop_id AND date=NEW.date AND time=NEW.time
       AND status IN ('new','confirmed') AND id<>NEW.id
       GROUP BY shop_id HAVING max(phone=NEW.phone)=1 OR sum(guests)+NEW.guests >
       (SELECT coalesce(json_extract(settings,'$.reservation.maxGuests'),20) FROM shops WHERE id=NEW.shop_id))
     BEGIN SELECT RAISE(IGNORE); END;
CREATE TRIGGER IF NOT EXISTS record_slot_0 AFTER INSERT ON reservations
     BEGIN INSERT INTO reservation_history VALUES (NEW.id,NEW.status,unixepoch()); END;
CREATE TRIGGER IF NOT EXISTS guard_slot_1 BEFORE UPDATE OF status ON reservations
     WHEN NEW.status IN ('new','confirmed') AND EXISTS (
       SELECT 1 FROM reservations WHERE shop_id=NEW.shop_id AND date=NEW.date AND time=NEW.time
       AND status IN ('new','confirmed') AND id<>NEW.id
       GROUP BY shop_id HAVING max(phone=NEW.phone)=1 OR sum(guests)+NEW.guests >
       (SELECT coalesce(json_extract(settings,'$.reservation.maxGuests'),20) FROM shops WHERE id=NEW.shop_id))
     BEGIN SELECT RAISE(IGNORE); END;
CREATE TRIGGER IF NOT EXISTS record_slot_1 AFTER UPDATE OF status ON reservations
     BEGIN INSERT INTO reservation_history VALUES (NEW.id,NEW.status,unixepoch()); END;
CREATE TABLE IF NOT EXISTS media (
     id         TEXT PRIMARY KEY,
     shop_id    TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
     url        TEXT NOT NULL,
     pathname   TEXT NOT NULL,
     size       INTEGER NOT NULL DEFAULT 0,
     created_at INTEGER NOT NULL
   );
CREATE INDEX IF NOT EXISTS idx_media_shop ON media(shop_id);
CREATE TABLE IF NOT EXISTS sessions (
     token      TEXT PRIMARY KEY,
     user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     expires_at INTEGER NOT NULL,
     created_at INTEGER NOT NULL
   );
CREATE TRIGGER IF NOT EXISTS item_owner_0 BEFORE INSERT ON items
     WHEN NOT EXISTS (SELECT 1 FROM categories WHERE id = NEW.category_id AND shop_id = NEW.shop_id)
     BEGIN SELECT RAISE(ABORT, 'Invalid category'); END;
CREATE TRIGGER IF NOT EXISTS item_owner_1 BEFORE UPDATE OF category_id, shop_id ON items
     WHEN NOT EXISTS (SELECT 1 FROM categories WHERE id = NEW.category_id AND shop_id = NEW.shop_id)
     BEGIN SELECT RAISE(ABORT, 'Invalid category'); END;
CREATE TRIGGER IF NOT EXISTS item_limit BEFORE INSERT ON items
   WHEN (SELECT COUNT(*) FROM items WHERE shop_id = NEW.shop_id) >=
   (SELECT CASE plan WHEN 'pro' THEN 2000 WHEN 'basic' THEN 200 ELSE 30 END FROM shops WHERE id = NEW.shop_id)
   BEGIN SELECT RAISE(ABORT, 'Menu limit'); END;
CREATE TRIGGER IF NOT EXISTS shop_limit BEFORE INSERT ON shops
   WHEN (SELECT count(*) FROM shops WHERE owner_id = NEW.owner_id) >=
   (SELECT coalesce(max(CASE plan WHEN 'pro' THEN 20 WHEN 'basic' THEN 3 ELSE 1 END),1) FROM shops WHERE owner_id = NEW.owner_id)
   BEGIN SELECT RAISE(ABORT, 'Shop limit'); END;
CREATE TABLE IF NOT EXISTS access_events (
    id INTEGER PRIMARY KEY, actor TEXT NOT NULL, target TEXT NOT NULL,
    action TEXT CHECK(action IN ('suspend','restore')), created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS suspended (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE);
CREATE TRIGGER IF NOT EXISTS suspend_owner AFTER INSERT ON access_events WHEN NEW.action='suspend'
   BEGIN INSERT OR IGNORE INTO suspended VALUES (NEW.target);
   DELETE FROM sessions WHERE user_id=NEW.target; END;
CREATE TRIGGER IF NOT EXISTS restore_owner AFTER INSERT ON access_events WHEN NEW.action='restore'
   BEGIN DELETE FROM suspended WHERE user_id=NEW.target; END;
CREATE TABLE IF NOT EXISTS password_resets(
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, digest TEXT UNIQUE, expires INTEGER NOT NULL);
CREATE TRIGGER IF NOT EXISTS credentials_changed AFTER UPDATE OF hash ON users
   BEGIN DELETE FROM password_resets WHERE user_id=NEW.id; DELETE FROM sessions WHERE user_id=NEW.id; END;
CREATE TABLE IF NOT EXISTS invoices (
    reference TEXT PRIMARY KEY, shop_id TEXT NOT NULL REFERENCES shops(id) ON DELETE RESTRICT,
    plan TEXT NOT NULL CHECK(plan IN ('basic','pro')), amount INTEGER NOT NULL CHECK(amount>0),
    invoice TEXT UNIQUE NOT NULL, expires_at INTEGER NOT NULL, payment TEXT UNIQUE, paid_at INTEGER);
CREATE TABLE IF NOT EXISTS subscriptions (
    shop_id TEXT PRIMARY KEY REFERENCES shops(id), plan TEXT NOT NULL, paid_until INTEGER NOT NULL);
CREATE TRIGGER IF NOT EXISTS apply_invoice AFTER UPDATE OF paid_at ON invoices
   WHEN OLD.paid_at IS NULL AND NEW.paid_at IS NOT NULL AND NEW.payment IS NOT NULL
   BEGIN INSERT INTO subscriptions VALUES(NEW.shop_id,NEW.plan,NEW.paid_at+2592000000)
     ON CONFLICT(shop_id) DO UPDATE SET plan=NEW.plan,paid_until=max(paid_until,NEW.paid_at)+2592000000;
     UPDATE shops SET plan=NEW.plan,updated_at=NEW.paid_at WHERE id=NEW.shop_id; END;
CREATE TABLE IF NOT EXISTS attempts (key TEXT PRIMARY KEY, until_ms INTEGER NOT NULL, hits INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS idx_attempts_until ON attempts(until_ms);
CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
