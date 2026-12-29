// A recovery rehearsal using only synthetic data and local, independently
// persisted D1/R2 emulators. Never reads the application's wrangler config.
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { getPlatformProxy, unstable_splitSqlQuery } from "wrangler";
import { DEFAULT_SITE } from "../src/lib/types.ts";

const root = process.cwd();
const cli = resolve(root, "node_modules/wrangler/bin/wrangler.js");
const scratch = await mkdtemp(join(tmpdir(), "cafely-recovery-"));
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const migrations = (await readdir(join(root, "migrations"))).filter(x => x.endsWith(".sql")).sort();
const config = async name => {
  const dir = join(scratch, name);
  await mkdir(dir);
  const path = join(dir, "wrangler.json");
  await writeFile(path, JSON.stringify({
    name: `cafely-rehearsal-${name}`, compatibility_date: "2026-12-01",
    d1_databases: [{ binding: "DB", database_name: "rehearsal", database_id: randomUUID() }],
    r2_buckets: [{ binding: "MEDIA", bucket_name: `rehearsal-${name}` }]
  }));
  return { dir, path };
};
const open = c => getPlatformProxy({ configPath: c.path, persist: { path: join(c.dir, ".wrangler/state/v3") }, remoteBindings: false });
const wrangler = (c, command, args) => execFileSync(process.execPath, [cli, "d1", command, "rehearsal", "--local", "--config", c.path, ...args], {
  cwd: c.dir, env: { ...process.env, WRANGLER_SEND_METRICS: "false" }, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"]
});
const rows = async (db, sql) => (await db.prepare(sql).all()).results;
const stable = list => list.map(r => JSON.stringify(Object.fromEntries(Object.entries(r).sort(([a],[b])=>a.localeCompare(b))))).sort();
const quote = name => `"${name.replaceAll('"', '""')}"`;
async function databaseState(db) {
  const schema = await rows(db, "SELECT type,name,tbl_name FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY type,name");
  const tables = {};
  for (const {name} of schema.filter(r=>r.type === "table")) {
    tables[name] = stable(await rows(db, `SELECT * FROM ${quote(name)}`));
  }
  assert.deepEqual(await rows(db,"PRAGMA foreign_key_check"), [], "database must satisfy all foreign keys");
  return { schema, tables };
}
async function mediaInventory(bucket) {
  let cursor;
  const objects=[];
  do {
    const page=await bucket.list({limit:1,cursor});
    for(const entry of page.objects) {
      const o=await bucket.get(entry.key);
      assert(o, `listed object must exist: ${entry.key}`);
      const bytes=Buffer.from(await o.arrayBuffer());
      objects.push({key:entry.key,hash:digest(bytes),size:bytes.length,httpMetadata:o.httpMetadata??{},customMetadata:o.customMetadata??{}});
    }
    cursor=page.truncated?page.cursor:undefined;
  } while(cursor);
  return objects.sort((a,b)=>a.key.localeCompare(b.key));
}
let source, target;
try {
  const a=await config("source"), b=await config("target");
  source=await open(a);
  const db=source.env.DB, media=source.env.MEDIA;
  for(const file of migrations) {
    const sql=unstable_splitSqlQuery(await readFile(join(root,"migrations",file),"utf8")).filter(x=>x.trim());
    await db.batch(sql.map(x=>db.prepare(x)));
  }
  for(const id of ["a","b"]) {
    await db.prepare("INSERT INTO users(id,email,salt,hash,created_at) VALUES(?,?,?,?,1)").bind(id,`${id}@example.test`,"fixture","fixture").run();
    await db.prepare("INSERT INTO shops(id,slug,owner_id,name,settings,created_at,updated_at) VALUES(?,?,?,?,?,1,1)").bind(`shop-${id}`,`cafe-${id}`,id,`Cafe ${id}`,JSON.stringify(DEFAULT_SITE)).run();
    await db.prepare("INSERT INTO categories(id,shop_id,name) VALUES(?,?,?)").bind(`cat-${id}`,`shop-${id}`,"Coffee").run();
    const bytes=Buffer.from(`synthetic-media-${id}`), key=`uploads/shop-${id}/fixture.webp`;
    await media.put(key,bytes,{httpMetadata:{contentType:"image/webp",cacheControl:"public, max-age=60"},customMetadata:{fixture:id}});
    await db.prepare("INSERT INTO media(id,shop_id,url,pathname,size,created_at) VALUES(?,?,?,?,?,1)").bind(`media-${id}`,`shop-${id}`,`/${key}`,key,bytes.length).run();
    await db.prepare("INSERT INTO items(id,shop_id,category_id,name,price,image) VALUES(?,?,?,?,?,?)").bind(`item-${id}`,`shop-${id}`,`cat-${id}`,"Mocha",8000,`/${key}`).run();
  }
  const orderId=randomUUID(), rejectedId=randomUUID();
  await db.prepare("INSERT INTO order_settings VALUES('shop-a',1)").run();
  await db.prepare("INSERT INTO food_orders VALUES(?, 'shop-a','1','3','',?,8000,'₮','ready',1,1)").bind(orderId,JSON.stringify([{id:"item-a",name:"Mocha",price:8000,qty:1}])).run();
  await db.prepare("INSERT INTO food_order_rejections VALUES('shop-a',?,1)").bind(rejectedId).run();
  await db.prepare("INSERT INTO media_deletions VALUES('/uploads/shop-a/deleted.webp','deleted','shop-a',1)").run();
  await db.prepare("INSERT INTO reservations(id,shop_id,created_at,name,phone,date,time) VALUES('r','shop-a',1,'Fixture','00000000','2030-01-01','10:00')").run();
  await db.prepare("UPDATE reservations SET status='confirmed' WHERE id='r'").run();
  // Pilot tables introduced by migrations 0003 and 0004 also need data coverage.
  await db.prepare("INSERT INTO item_options VALUES('item-a',?)").bind(JSON.stringify([{name:"Size",choices:["Medium"]}])).run();
  await db.prepare("INSERT INTO push_subscriptions VALUES('https://push.example.test/fixture','shop-a','a',1)").run();
  await db.prepare("INSERT INTO payment_accounts VALUES('shop-a','fixture-user','fixture-encrypted','fixture-code')").run();
  await db.prepare("INSERT INTO order_payments(order_id,shop_id,invoice,qr,links,amount,created) VALUES(?, 'shop-a','fixture-invoice','fixture-qr','[]',8000,1)").bind(orderId).run();
  await db.prepare("INSERT INTO invoices(reference,shop_id,plan,amount,invoice,expires_at) VALUES('ref','shop-a','basic',8000,'fixture-plan-invoice',1000)").run();
  await db.prepare("INSERT INTO invoice_links VALUES('ref','fixture-qr','[]')").run();
  await db.prepare("INSERT INTO google_places VALUES('node/fixture','fixture-place',1)").run();
  // Synthetic Wire fixtures exercise recovery of both the existing provider
  // claim and the immutable payment references, without live credentials.
  await db.prepare("INSERT INTO wire_accounts VALUES('shop-a','fixture-ciphertext','fixture-fingerprint')").run();
  await db.prepare("INSERT INTO qpay_order_claims(order_id,shop_id) VALUES(?, 'shop-a')").bind(orderId).run();
  const wireFixture = (id, shop, kind, subject, state, intent, paidAt) => db.prepare(
    "INSERT INTO wire_attempts(id,shop_id,kind,subject,amount,fingerprint,return_url,description,created,expires,state,intent,paid_at) VALUES(?,?,?,?,8000,'fixture-fingerprint','https://cafely.test','fixture',1,2,?,?,?)"
  ).bind(id,shop,kind,subject,state,intent,paidAt).run();
  await wireFixture("wire-canceled","shop-b","order","fixture-order","canceled","fixture-canceled-intent",null);
  await wireFixture("wire-paid","shop-b","order","fixture-order","paid","fixture-paid-intent",2);
  await wireFixture("wire-plan","shop-a","plan","basic","open","fixture-plan-intent",null);
  const expected=await databaseState(db), expectedMedia=await mediaInventory(media);
  assert.equal(expected.tables.reservation_history.length,2);
  assert.equal(expected.tables.wire_accounts.length,1);
  assert.equal(expected.tables.wire_attempts.length,3);
  assert.equal(expected.tables.qpay_order_claims.length,1);
  assert.equal(expectedMedia.length,2);
  const backup=join(scratch,"database.sql");
  const objectDir=join(scratch,"objects");
  await mkdir(objectDir);
  for(const object of expectedMedia) {
    const body=await media.get(object.key);
    await writeFile(join(objectDir,object.hash),Buffer.from(await body.arrayBuffer()));
  }
  await source.dispose(); source=undefined; // all writes frozen before export
  wrangler(a,"export",["--output",backup]);
  const sqlBytes=await readFile(backup);
  assert(sqlBytes.length>1000,"SQL backup must contain the migrated schema and fixture rows");
  const manifest={databaseSha256:digest(sqlBytes),objects:expectedMedia};
  const manifestPath=join(scratch,"manifest.json");
  await writeFile(manifestPath,JSON.stringify(manifest));
  const saved=JSON.parse(await readFile(manifestPath,"utf8"));
  assert.equal(digest(await readFile(backup)),saved.databaseSha256);
  wrangler(b,"execute",["--file",backup,"--yes"]);
  target=await open(b);
  for(const object of saved.objects) {
    const bytes=await readFile(join(objectDir,object.hash));
    assert.equal(digest(bytes),object.hash,`backup checksum ${object.key}`);
    assert.equal(bytes.length,object.size);
    await target.env.MEDIA.put(object.key,bytes,{httpMetadata:object.httpMetadata,customMetadata:object.customMetadata});
  }
  const restored=await databaseState(target.env.DB);
  assert.deepEqual(restored,expected,"restored schema and every application row must match frozen source");
  assert.deepEqual(await mediaInventory(target.env.MEDIA),expectedMedia,"all R2 bytes and metadata must match");
  assert.equal(await target.env.MEDIA.get("uploads/shop-a/deleted.webp"),null);
  await assert.rejects(target.env.DB.prepare("UPDATE items SET image='/uploads/shop-a/deleted.webp' WHERE id='item-a'").run(),/Deleted media/);
  await assert.rejects(target.env.DB.prepare("UPDATE items SET category_id='cat-b' WHERE id='item-a'").run(),/Invalid category/);
  await assert.rejects(target.env.DB.prepare("UPDATE wire_attempts SET state='open' WHERE id='wire-canceled'").run(),/UNIQUE/);
  await assert.rejects(target.env.DB.prepare("UPDATE wire_attempts SET shop_id='shop-a',kind='plan',state='open' WHERE id='wire-canceled'").run(),/UNIQUE/);
  console.log("PASS restored Wire payment references, active-attempt uniqueness and QPay claim");
  console.log(`PASS D1 export/import: ${Object.keys(restored.tables).length} tables, exact rows, schema objects, reservation history and foreign keys`);
  console.log(`PASS R2 recovery: ${expectedMedia.length} objects with SHA-256 and metadata; deletion and tenant guards retained`);
} finally {
  await Promise.allSettled([source?.dispose(), target?.dispose()]);
  await rm(scratch,{recursive:true,force:true});
}
