// Run only against isolated, ephemeral Cloudflare emulation. Never use --remote.
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { getPlatformProxy, unstable_splitSqlQuery } from "wrangler";
import { get, run, SCHEMA } from "../src/lib/db.ts";
import { createShop } from "../src/lib/shops.ts";
import { placeOrder, setAccepting, ordersFor, OrderConflictError } from "../src/lib/orders.ts";
import { saveMedia, deleteMedia } from "../src/lib/data.ts";
import { raster } from "../src/lib/images.ts";
import { directory } from "../src/lib/directory.ts";

const proxy = await getPlatformProxy({ configPath: "wrangler.jsonc", persist: false, remoteBindings: false });
try {
  globalThis.__cafelyBindings = proxy.env;
  process.env.SITE_URL = "https://cafely.test";
  process.env.SEED_DEMO = "0";
  const db=proxy.env.DB;
  const migrations=(await readdir("migrations")).filter(x=>x.endsWith(".sql")).sort();
  for (const file of migrations) {
    const sql=unstable_splitSqlQuery(await readFile("migrations/"+file,"utf8")).filter(x=>x.trim());
    await db.batch(sql.map(x=>db.prepare(x)));
    if(file==="0001_schema.sql") {
      await db.prepare("INSERT INTO users(id,email,salt,hash,created_at) VALUES('legacy','legacy@example.test','','',1)").run();
    }
    console.log("PASS D1 migration",file);
  }
  assert.equal((await get("SELECT email FROM users WHERE id='legacy'")).email,"legacy@example.test");
  // Compare D1 migration object names with the runtime SQLite schema, not merely the migration exit code.
  const { DatabaseSync }=await import("node:sqlite");
  const reference=new DatabaseSync(":memory:");
  try {
    reference.exec(SCHEMA.join(";\n"));
    const names="SELECT type,name FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type,name";
    const actual=(await db.prepare(names).all()).results;
    assert.deepEqual(actual.map(x=>[x.type,x.name]),reference.prepare(names).all().map(x=>[x.type,x.name]));
  } finally { reference.close(); }
  assert((await directory()).some(x=>x.osm),"open-data places are listed");
  await run("INSERT INTO map_reviews SELECT 'node/3886060466','stale','hidden','','legacy',1");
  assert((await directory()).some(x=>x.osm==="node/3886060466"),"a decision about older data does not apply");

  const shop=await createShop({name:"CF Test",ownerId:"legacy",withSampleMenu:false});
  await run("INSERT INTO categories(id,shop_id,name) VALUES('c',?,'Coffee')",[shop.id]);
  await run("INSERT INTO items(id,shop_id,category_id,name,price) VALUES('i',?,'c','Mocha',8000)",[shop.id]);
  const order={id:crypto.randomUUID(),items:[{id:"i",qty:1,price:8000}],currency:"₮",note:"",destination:"3"};
  const rejected={...order,id:crypto.randomUUID()};
  assert.equal(await placeOrder(shop.id,rejected),undefined);
  await setAccepting(shop.id,true);
  assert.equal(await placeOrder(shop.id,rejected),undefined);
  const [first,retry]=await Promise.all([placeOrder(shop.id,order),placeOrder(shop.id,order)]);
  assert(first); assert.deepEqual(first,retry);
  await assert.rejects(placeOrder(shop.id,{...order,note:"changed"}),OrderConflictError);
  let total=1;
  for (const count of [10,50,100]) {
    const start=performance.now();
    const others=await Promise.all(Array.from({length:count},()=>placeOrder(shop.id,{...order,id:crypto.randomUUID()})));
    assert(others.every(Boolean));
    assert.equal(new Set(others.map(x=>x?.ticket)).size,count);
    assert.deepEqual(others.map(x=>Number(x.ticket)).sort((a,b)=>a-b),Array.from({length:count},(_,i)=>total+i+1));
    total+=count;
    assert.equal((await ordersFor(shop.id)).length,total);
    console.log(`PASS local D1 ${count} concurrent orders (${Math.round(performance.now()-start)}ms)`);
  }
  console.log("PASS D1 rejection, idempotency and 161 distinct tickets");
  // Validate the new payment uniqueness guards on real local D1.
  const wireAttempt=(id,subject,kind)=>db.prepare(`INSERT INTO wire_attempts
   (id,shop_id,kind,subject,amount,fingerprint,return_url,description,created,expires)
   VALUES(?,?,?,?,8000,'fixture','https://cafely.test','fixture',1,2)`).bind(id,shop.id,kind,subject).run();
  await wireAttempt("wire-1",order.id,"order");
  await assert.rejects(wireAttempt("wire-2",order.id,"order"),/UNIQUE/);
  await db.prepare("UPDATE wire_attempts SET state='canceled' WHERE id='wire-1'").run();
  await wireAttempt("wire-2",order.id,"order");
  await wireAttempt("plan-1","basic","plan");
  await assert.rejects(wireAttempt("plan-2","pro","plan"),/UNIQUE/);
  console.log("PASS D1 Wire uniqueness, canceled retry and plan exclusivity");


  const bytes=await raster(await readFile("public/demo/latte.jpg"));
  const media=await saveMedia(shop.id,bytes,".webp","cf-test");
  const object=await proxy.env.MEDIA.get(media.url.slice(1));
  assert(object); assert.deepEqual(Buffer.from(await object.arrayBuffer()),bytes);
  await run("UPDATE items SET image=? WHERE id='i'",[media.url]);
  assert.equal(await deleteMedia(shop.id,media.id),false);
  await run("UPDATE items SET image='' WHERE id='i'");
  assert.equal(await deleteMedia(shop.id,media.id),true);
  assert.equal(await proxy.env.MEDIA.get(media.url.slice(1)),null);
  await assert.rejects(run("UPDATE items SET image=? WHERE id='i'",[media.url]),/Deleted media/);
  console.log("PASS Images conversion, R2 storage, deletion and D1 stale-write guard");
} finally {
  globalThis.__cafelyBindings=undefined;
  globalThis.__cafelyDriver=undefined;
  await proxy.dispose();
}
