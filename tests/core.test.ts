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
