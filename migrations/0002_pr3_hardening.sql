-- Add PR #3 rejection and deletion guards without editing the applied baseline.
CREATE TABLE IF NOT EXISTS food_order_rejections (
  shop_id TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  id TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(shop_id,id)
);
CREATE TABLE IF NOT EXISTS media_deletions (
  url TEXT PRIMARY KEY, media_id TEXT NOT NULL, shop_id TEXT NOT NULL, created INTEGER NOT NULL
);
CREATE TRIGGER IF NOT EXISTS guard_deleted_item_image_0 BEFORE INSERT ON items
  WHEN EXISTS(SELECT 1 FROM media_deletions WHERE url=NEW.image)
  BEGIN SELECT RAISE(ABORT,'Deleted media'); END;
CREATE TRIGGER IF NOT EXISTS guard_deleted_item_image_1 BEFORE UPDATE OF image,shop_id ON items
  WHEN EXISTS(SELECT 1 FROM media_deletions WHERE url=NEW.image)
  BEGIN SELECT RAISE(ABORT,'Deleted media'); END;
CREATE TRIGGER IF NOT EXISTS guard_deleted_shops_image_0 BEFORE INSERT ON shops
  WHEN EXISTS(SELECT 1 FROM media_deletions d JOIN json_tree(NEW.settings) j ON j.value=d.url WHERE j.type='text')
  BEGIN SELECT RAISE(ABORT,'Deleted media'); END;
CREATE TRIGGER IF NOT EXISTS guard_deleted_shops_image_1 BEFORE UPDATE OF settings ON shops
  WHEN EXISTS(SELECT 1 FROM media_deletions d JOIN json_tree(NEW.settings) j ON j.value=d.url WHERE j.type='text')
  BEGIN SELECT RAISE(ABORT,'Deleted media'); END;
CREATE TRIGGER IF NOT EXISTS guard_deleted_site_drafts_image_0 BEFORE INSERT ON site_drafts
  WHEN EXISTS(SELECT 1 FROM media_deletions d JOIN json_tree(NEW.settings) j ON j.value=d.url WHERE j.type='text')
  BEGIN SELECT RAISE(ABORT,'Deleted media'); END;
CREATE TRIGGER IF NOT EXISTS guard_deleted_site_drafts_image_1 BEFORE UPDATE OF settings ON site_drafts
  WHEN EXISTS(SELECT 1 FROM media_deletions d JOIN json_tree(NEW.settings) j ON j.value=d.url WHERE j.type='text')
  BEGIN SELECT RAISE(ABORT,'Deleted media'); END;
