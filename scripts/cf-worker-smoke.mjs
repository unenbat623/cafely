// Smoke-test the actual built Worker in a fresh local workerd instance, with
// deliberately synthetic bindings. This never accesses the configured account.
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { unstable_splitSqlQuery } from "wrangler";
import { DEFAULT_SITE } from "../src/lib/types.ts";

const root=resolve("dist/server");
const config=JSON.parse(readFileSync(resolve(root,"wrangler.json"),"utf8"));
const main=config.main;
const modules=[main,...readdirSync(root,{recursive:true}).filter(f=>typeof f==="string"&&f.endsWith(".js")&&f!==main)]
  .map(p=>({path:resolve(root,p),type:"ESModule"}));
const origin="https://cafely.test";
const wireSecret="whsec_fixture-worker-smoke-only";
const mf=new Miniflare(convertV4MiniflareOptions({
  host:"127.0.0.1",
  workers:[{
    name:"cafely",modules,modulesRoot:root,
    compatibilityDate:config.compatibility_date,compatibilityFlags:config.compatibility_flags,
    d1Databases:{DB:"isolated-db"},r2Buckets:{MEDIA:"isolated-media"},images:{binding:"IMAGES"},
    assets:{directory:resolve(root,config.assets.directory),binding:"ASSETS",routerConfig:{has_user_worker:true},assetConfig:{not_found_handling:"none"}},
    bindings:{SITE_URL:origin,SEED_DEMO:"0",WIRE_WEBHOOK_SECRET:wireSecret}
  }]
}));
try {
  const db=await mf.getD1Database("DB","cafely");
  for(const f of readdirSync("migrations").filter(x=>x.endsWith(".sql")).sort()) {
    const sql=unstable_splitSqlQuery(readFileSync("migrations/"+f,"utf8")).filter(x=>x.trim());
    await db.batch(sql.map(x=>db.prepare(x)));
    if (f==="0001_schema.sql") {
      const old=await mf.dispatchFetch(origin+"/api/health");
      assert.equal(old.status,503,"health must not pass without the release migration");
      console.log("PASS Worker rejects missing D1 release migration");
    }
  }
  await db.prepare("INSERT INTO users(id,email,salt,hash,created_at) VALUES('owner','owner@example.test','','',1)").run();
  await db.prepare("INSERT INTO shops VALUES('s','smoke-cafe','owner','Smoke Cafe','free','active',?,1,1)").bind(JSON.stringify(DEFAULT_SITE)).run();
  await db.prepare("INSERT INTO order_settings VALUES('s',1)").run();
  const request=path=>mf.dispatchFetch(origin+path,{redirect:"manual"});
  async function ok(path,pattern) {
    const r=await request(path);
    assert.equal(r.status,200,path);
    assert.match(await r.text(),pattern,path);
    console.log("PASS Worker",path);
  }
  await ok("/api/health",/"database":"ready"/);
  const raw=JSON.stringify({type:"endpoint.verification"}),now=Math.floor(Date.now()/1000);
  const signature="t="+now+",v1="+createHmac("sha256",wireSecret).update(now+"."+raw).digest("hex");
  const webhook=sig=>mf.dispatchFetch(origin+"/api/webhooks/wire",{method:"POST",headers:{"WirePayment-Signature":sig,"Content-Type":"application/json"},body:raw});
  assert.equal((await webhook(signature)).status,204);
  assert.equal((await webhook("t="+now+",v1="+"00".repeat(32))).status,400);
  console.log("PASS Worker Wire webhook signature and verification ping");
  await ok("/",/Монголын кафе, рестораны лавлах/);
  await ok("/p/node-3886060466",/220 Cafe/);
  assert.equal((await request("/p/node-1")).status,404);
  await ok("/business",/Cafely/);
  await ok("/example",/Cafely/);
  await ok("/s/smoke-cafe/menu?table=3",/Ширээ/);
  await ok("/robots.txt",/Disallow: \/dashboard/);
  await ok("/sitemap.xml",/<loc>https:\/\/cafely.test\/s\/smoke-cafe\/menu<\/loc>/);
  const admin=await request("/admin/maps");
  assert.equal(admin.status,404);
  assert.equal((await request("/dashboard/smoke-cafe/attendance/export?month=2030-01")).status,401);
  const dashboard=await request("/dashboard/smoke-cafe/orders");
  assert([303,307,308].includes(dashboard.status));
  assert.equal(new URL(dashboard.headers.get("location"),origin).pathname,"/login");
  const media=await mf.getR2Bucket("MEDIA","cafely");
  const bytes=Buffer.from("local-smoke-image");
  await media.put("uploads/s/test.webp",bytes,{httpMetadata:{contentType:"image/webp"}});
  const img=await request("/uploads/s/test.webp");
  assert.equal(img.status,200);
  assert.equal(img.headers.get("content-type"),"image/webp");
  assert.deepEqual(Buffer.from(await img.arrayBuffer()),bytes);
  await media.delete("uploads/s/test.webp");
  assert.equal((await request("/uploads/s/test.webp")).status,404);
  console.log("PASS Worker anonymous access isolation and R2 delivery");
} finally { await mf.dispose(); }
