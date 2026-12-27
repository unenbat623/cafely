import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validateServices, digest } from "../src/lib/security";
import { publicAddress, raster, MAX_BYTES } from "../src/lib/images";
import { get, run, hashPassword, verifyPassword } from "../src/lib/db";
import { createShop, publicSettings } from "../src/lib/shops";
import { addReservation, deleteItem, listItems, setReservationStatus, toggleItemField, upsertItem } from "../src/lib/data";
import { acceptsSlot } from "../src/lib/booking";
import { DEFAULT_SITE, itemSchema } from "../src/lib/types";

process.env.DATABASE_FILE = ":memory:";
delete process.env.TURSO_DATABASE_URL;
delete process.env.VERCEL;
process.env.SEED_DEMO = "0";

test("deployment guard, passwords and session digest", () => {
  assert.throws(() => validateServices({ NODE_ENV: "production" }));
  const hash = hashPassword("test password");
  assert(verifyPassword("test password", hash.salt, hash.hash));
  assert(!verifyPassword("other", hash.salt, hash.hash));
  assert.equal(digest("token").length,64);
});

test("reject nonpublic addresses, SVG, truncated and oversized files", async () => {
  for (const ip of ["127.0.0.1","0.0.0.0","169.254.169.254","10.0.0.1","172.16.0.1","192.168.1.1","::1","100.64.1.1","224.1.2.3"]) assert(!publicAddress(ip));
  assert(publicAddress("8.8.8.8"));
  for (const buf of [Buffer.from("<svg/>"), Buffer.from("ffd8ff","hex"), Buffer.alloc(MAX_BYTES+1)]) await assert.rejects(raster(buf));
  assert.equal((await raster(readFileSync("public/demo/latte.jpg"))).toString("ascii",8,12),"WEBP");
});

test("local time, invalid dates and closing boundaries", () => {
  const hours = DEFAULT_SITE.hours;
  assert(acceptsSlot(hours,"2030-01-01","08:00",0));
  assert(!acceptsSlot(hours,"2030-02-30","12:00",0));
  assert(!acceptsSlot(hours,"2030-01-01","22:00",0));
  assert(!acceptsSlot(hours,"2030-01-01","08:00",Date.parse("2030-01-01T00:00Z")));
});

test("two owners, scoped writes, limits, hidden menu and booking conflicts", async () => {
  for (const id of ["first","second"]) {
    await run("INSERT INTO users(id,email,salt,hash,created_at) VALUES(?,?,'','',1)",[id,id]);
  }
  const a = await createShop({ownerId:"first", name:"First",withSampleMenu:false});
  const b = await createShop({ownerId:"second", name:"Second",withSampleMenu:false});
  await assert.rejects(createShop({ownerId:"first",name:"Third"}));
  assert.equal((await publicSettings(a)).reservation.enabled,false);
  await run("INSERT INTO categories(id,shop_id,name,visible) VALUES('c',?,'Coffee',0)",[a.id]);
  const item = itemSchema.parse({id:"i",categoryId:"c",name:"Latte",price:8000});
  await assert.rejects(upsertItem(b.id,item));
  await upsertItem(a.id,item);
  await deleteItem(b.id,"i");
  await toggleItemField(b.id,"i","available");
  assert.equal((await listItems(a.id))[0].available,true);
  assert.equal((await listItems(a.id,{publicOnly:true})).length,0);
  assert.deepEqual(await listItems(b.id),[]);
  for (let i=1;i<30;i++) await upsertItem(a.id,{...item,id:"i"+i});
  await assert.rejects(upsertItem(a.id,{...item,id:"extra"}));
  const slot = {name:"Guest", phone:"12345678",date:"2030-01-01",time:"10:00",guests:12,note:""};
  const id = await addReservation(a.id,slot);
  assert(id);
  assert.equal(await addReservation(a.id,{...slot,guests:1}),null);
  assert.equal(await addReservation(a.id,{...slot,phone:"22345678"}),null);
  assert.equal(await setReservationStatus(b.id,id,"confirmed"),undefined);
  await setReservationStatus(a.id,id,"confirmed");
  assert.equal((await get("SELECT count(*) n FROM reservation_history"))?.n,2);
});

test("single-use recovery invalidates old credentials", async () => {
  const { issueReset, consumeReset } = await import("../src/lib/recovery");
  await run("INSERT INTO users(id,email,salt,hash,created_at) VALUES('reset','reset','','',1)");
  await run("INSERT INTO sessions VALUES('old','reset',9999999999999,1)");
  let token = "";
  await issueReset("reset",async value => { token = value; });
  assert(!await consumeReset(token,"short"));
  assert(await consumeReset(token,"long test password"));
  assert(!await consumeReset(token,"another long test password"));
  assert.equal(await get("SELECT 1 FROM sessions WHERE user_id='reset'"),undefined);
});

test("unverified billing callbacks cannot change a plan", async () => {
  const { paymentProvider, reconcile } = await import("../src/lib/billing");
  assert.equal(paymentProvider(),null);
  await run("INSERT INTO users(id,email,salt,hash,created_at) VALUES('bill','bill','','',1)");
  const shop = await createShop({ownerId:"bill",name:"Billing",withSampleMenu:false});
  await run("INSERT INTO invoices(reference,shop_id,plan,amount,invoice,expires_at) VALUES('ref',?,'basic',39000,'invoice',?)",[shop.id,Date.now()+30000]);
  assert(!await reconcile({createInvoice:async()=>{throw Error()},check:async()=>({status:"PENDING"})},"ref","merchant"));
  assert.equal((await get("SELECT plan FROM shops WHERE id=?",[shop.id]))?.plan,"free");
});

test("menu ordering, drafts, media isolation and suspension revocation",async () => {
  const menu = await import("../src/lib/data");
  const shops = await import("../src/lib/shops");
  const auth = await import("../src/lib/auth");
  delete process.env.BLOB_READ_WRITE_TOKEN;
  const owner = await auth.createUser({name:"Owner",email:"owner@example.test",password:"test only credential"});
  assert.equal((await auth.authenticate("OWNER@example.test","test only credential"))?.id,owner.id);
  assert.equal(await auth.authenticate("owner@example.test","incorrect"),null);
  const shop = await createShop({ownerId:owner.id,name:"Cafe",withSampleMenu:false});
  for (const name of ["Food","Tea"]) await menu.upsertCategory(shop.id,{
    id:name,name,nameEn:name,visible:true,icon:"",sort:await menu.nextSort(shop.id,"categories"),
  });
  await menu.moveCategory(shop.id,"Tea",-1);
  assert.equal((await menu.listCategories(shop.id,true))[0].name,"Tea");
  for (const name of ["Mint","Green"]) await upsertItem(shop.id,itemSchema.parse({
    id:name,name,price:5000,categoryId:"Tea",featured:true, sort:await menu.nextSort(shop.id,"items","Tea"),
  }));
  await menu.moveItem(shop.id,"Green",-1);
  assert.equal((await menu.listFeatured(shop.id))[0].name,"Green");
  assert.equal(await menu.countItems(shop.id),2);
  await menu.deleteCategory("another","Tea");
  assert.equal(await menu.countItems(shop.id),2);
  const settings = await shops.readSettings(shop.id);
  settings.brand.name = "New";
  await shops.writeSettings(shop.id,settings);
  assert.equal((await shops.readSettings(shop.id)).brand.name,"New");
  assert.equal((await shops.publicSettings(shop)).brand.name,"Cafe");
  const file = await menu.saveMedia(shop.id,await raster(readFileSync("public/demo/latte.jpg")),".webp","image");
  await menu.deleteMedia("another",file.id);
  assert.equal((await menu.listMedia(shop.id)).length,1);
  await run("UPDATE items SET image=? WHERE shop_id=?",[file.url,shop.id]);
  assert.equal(await menu.deleteMedia(shop.id,file.id),false);
  await run("UPDATE items SET image='' WHERE shop_id=?",[shop.id]);
  settings.brand.logo=file.url;
  await shops.writeSettings(shop.id,settings);
  assert.equal(await menu.deleteMedia(shop.id,file.id),false);
  settings.brand.logo="";
  await shops.writeSettings(shop.id,settings);
  assert.equal(await menu.deleteMedia(shop.id,file.id),true);
  assert.equal((await menu.listMedia(shop.id)).length,0);
  // Stale editors cannot write deleted URLs back, even across tenants.
  await assert.rejects(run("UPDATE items SET image=? WHERE shop_id=?",[file.url,shop.id]),/Deleted media/);
  settings.brand.logo=file.url;
  await assert.rejects(shops.writeSettings(shop.id,settings),/Deleted media/);
  await assert.rejects(run("UPDATE shops SET settings=? WHERE id=?",[JSON.stringify(settings),shop.id]),/Deleted media/);
  await run("INSERT INTO sessions VALUES('before',?,9999999999999,1)",[owner.id]);
  await run("INSERT INTO access_events(actor,target,action,created_at) VALUES('test',?,'suspend',1)",[owner.id]);
  assert.equal(await auth.authenticate(owner.email,"test only credential"),null);
  assert.equal(await shops.publicShop(shop.slug),null);
  assert.equal(await get("SELECT 1 FROM sessions WHERE user_id=?",[owner.id]),undefined);
  await run("INSERT INTO access_events(actor,target,action,created_at) VALUES('test',?,'restore',2)",[owner.id]);
  assert.equal((await shops.publicShop(shop.slug))?.id,shop.id);
  await shops.deleteShop(shop.id);
  assert.equal(await shops.getShopById(shop.id),null);
});
