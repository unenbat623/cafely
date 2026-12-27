import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { get, run } from "../src/lib/db";
import { DEFAULT_SITE } from "../src/lib/types";

test("legacy SQLite snapshot upgrades additively and restores original rows",async()=>{
  const dir=mkdtempSync(join(tmpdir(),"cafely-migration-"));
  const file=join(dir,"legacy.db"), backup=join(dir,"backup.db");
  process.env.DATABASE_FILE=file;
  delete process.env.TURSO_DATABASE_URL;
  delete process.env.VERCEL;
  process.env.SEED_DEMO="0";
  const legacy=new DatabaseSync(file);
  try {
    legacy.exec(`CREATE TABLE users(id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE,name TEXT NOT NULL DEFAULT '',phone TEXT NOT NULL DEFAULT '',salt TEXT NOT NULL,hash TEXT NOT NULL,role TEXT NOT NULL DEFAULT 'owner',created_at INTEGER NOT NULL);
      CREATE TABLE shops(id TEXT PRIMARY KEY,slug TEXT NOT NULL UNIQUE,owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,name TEXT NOT NULL,plan TEXT NOT NULL DEFAULT 'free',status TEXT NOT NULL DEFAULT 'active',settings TEXT NOT NULL,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL);
      INSERT INTO users(id,email,salt,hash,created_at) VALUES('owner','legacy@example.test','','',1)`);
    const old=structuredClone(DEFAULT_SITE);
    legacy.prepare("INSERT INTO shops VALUES('shop','legacy','owner','Legacy','free','active',?,1,1)").run(JSON.stringify(old));
    legacy.exec("VACUUM INTO '"+backup.replaceAll("'","''")+"'");
  } finally { legacy.close(); }
  try {
    assert.equal((await get("SELECT name FROM shops WHERE id='shop'"))?.name,"Legacy");
    for(const name of ["food_orders","food_order_rejections","staff","shifts","map_reviews","media_deletions"]) {
      assert(await get("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?",[name]));
    }
    await run("INSERT INTO staff VALUES('worker','shop','Worker')");
    assert.equal((await get("SELECT COUNT(*) n FROM staff"))?.n,1);
    const restored=new DatabaseSync(backup);
    try {
      assert.equal(restored.prepare("SELECT name FROM shops WHERE id='shop'").get()?.name,"Legacy");
      assert.equal(restored.prepare("SELECT count(*) n FROM users").get()?.n,1);
      assert.equal(restored.prepare("SELECT 1 FROM sqlite_master WHERE name='staff'").get(),undefined);
      assert.equal(restored.prepare("PRAGMA integrity_check").get()?.integrity_check,"ok");
      assert.equal(restored.prepare("PRAGMA foreign_key_check").all().length,0);
    } finally { restored.close(); }
  } finally { rmSync(dir,{recursive:true,force:true}); }
});
