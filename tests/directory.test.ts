import test from "node:test";
import assert from "node:assert/strict";
import { run } from "../src/lib/db";
import { directory } from "../src/lib/directory";
import { createShop, readSettings, writeSettings } from "../src/lib/shops";
import { regions } from "../src/lib/regions";

process.env.DATABASE_FILE = ":memory:";
delete process.env.TURSO_DATABASE_URL;
delete process.env.VERCEL;
process.env.SEED_DEMO = "0";
process.env.DIRECTORY_SHOW_UNVERIFIED = "1";

test("directory lists published opt-ins only and respects suspensions", async () => {
  delete process.env.DIRECTORY_SHOW_UNVERIFIED;
  assert.equal((await directory()).length,0,"unverified import is hidden by default");
  process.env.DIRECTORY_SHOW_UNVERIFIED="1";
  const initial = await directory();
  assert(initial.length > 0);
  assert(initial.every(c => regions.some(r => r === c.region) && c.lat && c.lng));
  await run("INSERT INTO users(id,email,salt,hash,created_at) VALUES('a','a','','',1)");
  const shop = await createShop({ownerId:"a",name:"Test Cafe",address:"Test",withSampleMenu:false});
  const visible = async () => (await directory()).some(c => c.slug === shop.slug);
  const settings = await readSettings(shop.id);
  settings.contact.directoryDistrict = "Хан-Уул";
  await writeSettings(shop.id,settings);
  assert.equal(await visible(),false);
  await run("UPDATE shops SET settings=? WHERE id=?", [JSON.stringify(settings),shop.id]);
  assert.equal(await visible(),true);
  await run("INSERT INTO suspended VALUES ('a')");
  assert.equal(await visible(),false);
  await run("DELETE FROM suspended WHERE user_id='a'");
  await run("UPDATE shops SET status='suspended' WHERE id=?", [shop.id]);
  assert.equal(await visible(),false);
});

import { addStaff, clockIn, clockOut, roster, historyForMonth } from "../src/lib/attendance";
import { saveReview, isMapsLink } from "../src/lib/mapReviews";

test("shifts are shop scoped, cannot overlap and use UB month boundaries", async () => {
  await run("INSERT INTO users(id,email,salt,hash,created_at) VALUES('b','b','','',1),('c','c','','',1)");
  const one = await createShop({ownerId:"b",name:"One",withSampleMenu:false});
  const two = await createShop({ownerId:"c",name:"Two",withSampleMenu:false});
  await addStaff(one.id,"Test");
  const [staff] = await roster(one.id);
  await clockIn(two.id,staff.id);
  assert.equal((await roster(one.id))[0].shift,null);
  await clockIn(one.id,staff.id);
  await clockIn(one.id,staff.id);
  const workers = await roster(one.id);
  assert.equal(workers.length,1);
  const id = workers[0].shift!;
  assert.ok(id);
  await clockOut(two.id,id);
  assert.equal((await roster(one.id))[0].shift,id);
  await run("UPDATE shifts SET started=? WHERE id=?",[Date.parse("2025-10-31T16:00:00Z"),id]);
  await clockOut(one.id,id);
  assert.equal((await roster(one.id))[0].shift,null);
  assert.equal((await historyForMonth(one.id,"2025-11")).length,1);
  assert.equal((await historyForMonth(one.id,"2025-10")).length,0);
  assert.equal((await historyForMonth(two.id,"2025-11")).length,0);
});

test("map review requires admin, supports hiding and restoring", async () => {
  await run("INSERT INTO users(id,email,salt,hash,created_at,role) VALUES('root','root','','',1,'admin')");
  const id = (await directory()).find(c=>c.osm)!.osm!;
  const lookup = async () => (await directory()).find(c=>c.osm===id);
  assert.equal(isMapsLink("https://maps.app.goo.gl.example.com/test"),false);
  await saveReview("a",id,"hidden","");
  assert.ok(await lookup());
  await saveReview("root",id,"hidden","");
  assert.equal(await lookup(),undefined);
  const url="https://www.google.com/maps/place/Fixture";
  await saveReview("root",id,"matched",url);
  assert.equal((await lookup())?.mapsUrl,url);
  delete process.env.DIRECTORY_SHOW_UNVERIFIED;
  assert.equal((await lookup())?.mapsUrl,url);
  assert.equal((await directory()).filter(c=>c.osm).length,1);
  await saveReview("root",id,"pending","");
  assert.equal(await lookup(),undefined);
  process.env.DIRECTORY_SHOW_UNVERIFIED="1";
  assert.equal((await lookup())?.mapsUrl,undefined);
});
