import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { run } from "../src/lib/db";
import { directory, directoryPage } from "../src/lib/directory";
import { listedPlaces, placeDetails } from "../src/lib/mapReviews";
import { combine, FEATURES, KINDS, PAGE, placeId, placePath, type Cafe } from "../src/lib/places";
import { createShop, readSettings, writeSettings } from "../src/lib/shops";
import { regions } from "../src/lib/regions";

process.env.DATABASE_FILE = ":memory:";
delete process.env.TURSO_DATABASE_URL;
delete process.env.VERCEL;
process.env.SEED_DEMO = "0";

const none = {q:"",region:"",kind:"",cuisine:"",feature:"",menus:false};

test("the open dataset covers every province and is safe to render", () => {
  assert(listedPlaces.length > 1500);
  assert.equal(new Set(listedPlaces.map(c=>c.osm)).size,listedPlaces.length);
  const web = (s?:string) => !s || /^https?:$/.test(new URL(s).protocol);
  for (const c of listedPlaces) {
    assert(regions.some(r=>r===c.region),c.name);
    assert(c.lat>41 && c.lat<53 && c.lng>87 && c.lng<120,c.name);
    assert.equal(placeId(placePath(c.osm).slice(3)),c.osm);
    assert(c.kind && c.kind in KINDS && (c.features ?? []).every(f=>f in FEATURES));
    assert(web(c.facebook) && web(c.website) && web(c.instagram),c.name);
    assert((c.phone ?? []).every(p=>/^\d{8}$/.test(p)));
    assert(!("email" in c));
  }
  assert.equal(regions.filter(r=>r.endsWith("аймаг") && !listedPlaces.some(c=>c.region===r)).length,0);
  const slim = JSON.parse(readFileSync("public/places.json","utf8")) as Cafe[];
  assert.deepEqual(slim.map(c=>c.osm),listedPlaces.map(c=>c.osm),"browser list matches the server list");
});

test("first page is small, filters agree with the browser list, branches are linked", async () => {
  const all = await directoryPage(none);
  assert.equal(all.first.length,PAGE);
  assert.equal(all.total,listedPlaces.length);
  assert(all.first.every(c=>!("phone" in c)));
  const ub = await directoryPage({...none,region:"Улаанбаатар"});
  const aimag = await directoryPage({...none,region:"Сүхбаатар аймаг"});
  assert(ub.total>1000 && aimag.total>0 && aimag.first.every(c=>c.region==="Сүхбаатар аймаг"));
  assert((await directoryPage({...none,cuisine:"Солонгос",region:"Улаанбаатар"})).total>10);
  const chain = listedPlaces.find(c=>c.brand==="tomntoms")!;
  const detail = await placeDetails(chain.osm);
  assert.equal(detail!.branches.length+1,chain.branches);
  assert.equal(await placeDetails("node/1"),undefined);
  const twin = {...all.first[0],osm:undefined,slug:"mine"} as Cafe;
  assert.equal(combine([twin],all.first,all.reviews).length,PAGE,"a registered shop replaces its open-data twin");
});

test("directory lists published opt-ins only and respects suspensions", async () => {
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
  assert.equal(await placeDetails(id),undefined,"a hidden place has no page");
  const url="https://www.google.com/maps/place/Fixture";
  await saveReview("root",id,"matched",url);
  assert.equal((await lookup())?.mapsUrl,url);
  await saveReview("root",id,"pending","");
  assert.equal((await lookup())?.mapsUrl,undefined);
});
