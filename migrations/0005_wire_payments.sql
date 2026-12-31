-- Separate merchant credentials and immutable payment attempts. Existing QPay
-- invoices remain untouched and continue reconciling via their original path.
CREATE TABLE IF NOT EXISTS wire_accounts (
  shop_id TEXT PRIMARY KEY REFERENCES shops(id) ON DELETE CASCADE,
  secret TEXT NOT NULL, fingerprint TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS wire_attempts (
  id TEXT PRIMARY KEY, shop_id TEXT NOT NULL REFERENCES shops(id) ON DELETE RESTRICT,
  kind TEXT NOT NULL CHECK(kind IN ('order','plan')), subject TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK(amount>0), fingerprint TEXT NOT NULL,
  return_url TEXT NOT NULL, description TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL,
  intent TEXT UNIQUE, checkout TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT 'open' CHECK(state IN ('open','paid','canceled')),
  checked INTEGER NOT NULL DEFAULT 0, paid_at INTEGER
);
CREATE UNIQUE INDEX IF NOT EXISTS wire_order_active ON wire_attempts(shop_id,subject)
  WHERE kind='order' AND state IN ('open','paid');
CREATE UNIQUE INDEX IF NOT EXISTS wire_plan_active ON wire_attempts(shop_id)
  WHERE kind='plan' AND state='open';
CREATE INDEX IF NOT EXISTS wire_pending ON wire_attempts(shop_id,kind,state,checked);
-- Pin the existing QPay account before an external invoice request. A lost
-- reply blocks switching providers until the same invoice request is resolved.
CREATE TABLE IF NOT EXISTS qpay_order_claims (
  order_id TEXT PRIMARY KEY REFERENCES food_orders(id) ON DELETE RESTRICT,
  shop_id TEXT NOT NULL REFERENCES shops(id) ON DELETE RESTRICT,
  checked INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS qpay_claim_shop ON qpay_order_claims(shop_id);
