-- Item options, kitchen push alerts and QPay payments. Additive only.
CREATE TABLE IF NOT EXISTS item_options (
  item_id TEXT PRIMARY KEY REFERENCES items(id) ON DELETE CASCADE, config TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS push_subscriptions (
  endpoint TEXT NOT NULL, shop_id TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, created INTEGER NOT NULL, PRIMARY KEY(endpoint,shop_id)
);
CREATE INDEX IF NOT EXISTS push_shop ON push_subscriptions(shop_id);
CREATE TABLE IF NOT EXISTS payment_accounts (
  shop_id TEXT PRIMARY KEY REFERENCES shops(id) ON DELETE CASCADE,
  username TEXT NOT NULL, secret TEXT NOT NULL, invoice_code TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS order_payments (
  order_id TEXT PRIMARY KEY REFERENCES food_orders(id) ON DELETE CASCADE, shop_id TEXT NOT NULL,
  invoice TEXT UNIQUE NOT NULL, qr TEXT NOT NULL, links TEXT NOT NULL, amount INTEGER NOT NULL,
  created INTEGER NOT NULL, checked INTEGER NOT NULL DEFAULT 0, payment TEXT, paid INTEGER
);
CREATE INDEX IF NOT EXISTS order_payments_shop ON order_payments(shop_id,created);
CREATE TABLE IF NOT EXISTS invoice_links (
  reference TEXT PRIMARY KEY REFERENCES invoices(reference) ON DELETE CASCADE, qr TEXT NOT NULL, links TEXT NOT NULL
);
