import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { get, run } from "../src/lib/db";
import { directory, directoryPage } from "../src/lib/directory";
import { listedPlaces, placeDetails } from "../src/lib/mapReviews";
import { cafeHours, combine, FEATURES, KINDS, PAGE, placeId, placePath, readFilters, type Cafe } from "../src/lib/places";
import { createShop, readSettings, writeSettings } from "../src/lib/shops";
import { regions } from "../src/lib/regions";
import { openState, parseOpening } from "../src/lib/hours";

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

test("open-data hours become an open or closed state in Ulaanbaatar time", () => {
  const at = (text:string, utc:string) => openState(parseOpening(text)!,new Date(utc)).open;
  // 2026-12-28 is a Monday; Ulaanbaatar is UTC+8.
  assert.equal(at("Да-Ба 09:00-18:00","2026-12-28T01:00Z"),true);
  assert.equal(at("Да-Ба 09:00-18:00","2026-12-28T10:00Z"),false);
  assert.equal(at("Да-Ба 09:00-18:00; Бя-Ня 10:00-24:00","2026-12-27T15:59Z"),true);
  assert.equal(at("Да-Бя 10:00-04:00","2026-12-28T19:00Z"),true,"Tuesday 03:00 belongs to Monday night");
  assert.equal(at("Да-Бя 11:00-20:00; Ня амарна","2026-12-27T05:00Z"),false);
  assert.equal(at("24 цаг","2026-12-27T20:00Z"),true);
  assert.equal(parseOpening("Да-Ня 09:00-12:00"),undefined,"noon closing is usually a mistyped midnight");
  assert.equal(parseOpening("Ня-Пү 23:00-11:00"),undefined,"swapped opening and closing time");
  assert.equal(parseOpening("хааяа"),undefined);
  const known = listedPlaces.filter(c=>c.opening);
  assert(known.filter(c=>cafeHours(c)).length > known.length*.9);
});

test("filters come only from known values in the address", () => {
  const read = (query:string) => readFilters(new URLSearchParams(query));
  assert.deepEqual(read(""),{...none,open:false});
  assert.deepEqual(read("kind=coffee&district=Хан-Уул&open=1&feature=wifi"),{...none,kind:"coffee",region:"Хан-Уул",feature:"wifi",open:true});
  assert.deepEqual(read("kind=toString&district=x&feature=__proto__"),{...none,open:false});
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

import { monthEnd, placePhotos, sameName } from "../src/lib/googlePhotos";

test("Google photos match by name and distance, store only the place id and stop at the cap", async (t) => {
  assert(sameName("Модерн номадс","Modern Nomads Restaurant"));
  assert(!sameName("Elim restaurant","Tansag restaurant"));
  assert.equal(monthEnd(Date.parse("2027-01-01T05:00:00Z")),Date.parse("2027-01-01T08:00:00Z"));
  const place = listedPlaces.find(c=>c.osm==="node/3886060466")!;
  assert.deepEqual(await placePhotos(place,"v"),{error:"off"});
  process.env.GOOGLE_PLACES_API_KEY="test-key"; process.env.GOOGLE_PHOTOS_MONTHLY="0";
  assert.deepEqual(await placePhotos(place,"v"),{error:"off"},"a zero cap switches photos off");
  process.env.GOOGLE_PHOTOS_MONTHLY="3";
  const calls:string[] = []; let far = false;
  t.mock.method(globalThis,"fetch",async (url:string)=>{
    calls.push(url);
    if (url.endsWith(":searchText")) return Response.json({places:[
      {id:"wrong",displayName:{text:"Other place"},location:{latitude:place.lat,longitude:place.lng}},
      {id:"right",displayName:{text:"220 Cafe"},location:{latitude:place.lat+(far?1:0),longitude:place.lng}}]});
    if (url.includes("/media")) return Response.json({photoUri:"https://lh3.googleusercontent.com/x"});
    return Response.json({photos:[1,2].map(n=>({name:"places/right/photos/"+n,googleMapsUri:"https://maps.google.com/x",authorAttributions:[{displayName:"Bat",uri:"//maps.google.com/a"}]}))});
  });
  try {
    const first = await placePhotos(place,"v");
    assert("photos" in first && first.photos.length===2 && first.photos[0].authorLink==="https://maps.google.com/a");
    assert(calls.every(u=>!u.includes("test-key")),"the key travels in a header only");
    assert.deepEqual({...(await get("SELECT osm,place FROM google_places"))},{osm:place.osm,place:"right"});
    assert.deepEqual(await placePhotos(place,"v"),{error:"limit"},"monthly cap");
    assert.equal(calls.filter(u=>u.endsWith(":searchText")).length,1,"a known place is not searched again");
    assert.equal(calls.filter(u=>u.includes("/media")).length,2,"no photo is fetched past the cap");
    far = true; await run("DELETE FROM google_places");
    assert.deepEqual(await placePhotos(place,"v"),{error:"none"},"a namesake far away is rejected");
  } finally { delete process.env.GOOGLE_PLACES_API_KEY; delete process.env.GOOGLE_PHOTOS_MONTHLY; }
});

import { GET as picture } from "../src/app/api/places/[id]/[image]/route";

test("logos, menus and photos come only from the dataset", async (t) => {
  const safe = (s?:string) => !s || /^https?:$/.test(new URL(s).protocol);
  assert(listedPlaces.filter(c=>c.logo).length>600 && listedPlaces.filter(c=>c.menu).length>100);
  assert(listedPlaces.every(c=>(!c.logo || /^\d{8,}$/.test(c.logo)) && safe(c.menu) && (!c.photo || c.photo.startsWith("https://"))));
  const ask = (id:string, image:string) => picture(new Request("https://cafely.test/"),{params:Promise.resolve({id:placePath(id).slice(3),image})});
  const place = listedPlaces.find(c=>c.logo && !c.photo)!, urls:string[] = [];
  let type = "image/jpeg";
  t.mock.method(globalThis,"fetch",async (url:string)=>{ urls.push(url); return new Response("x",{headers:{"content-type":type}}); });
  assert.equal((await ask(place.osm,"logo")).status,200);
  assert.deepEqual(urls,[`https://graph.facebook.com/${place.logo}/picture?width=200&height=200`]);
  type = "text/html";
  assert.equal((await ask(place.osm,"logo")).status,502,"only pictures are passed on");
  assert.equal((await ask(place.osm,"photo")).status,404);
  assert.equal((await ask("node/1","logo")).status,404);
  assert.equal((await ask(place.osm,"other")).status,404);
});

test("a picture is still shown when another visitor is saving the same one", async t=>{
  t.mock.method(globalThis,"fetch",async ()=>new Response("x",{headers:{"content-type":"image/png"}}));
  t.mock.method(console,"warn",()=>{});
  globalThis.__cafelyBindings = {
    MEDIA:{get:async()=>null, put:async()=>{ throw Error("Reduce your concurrent request rate for the same object"); }},
    IMAGES:{input:()=>({transform:()=>({output:async()=>({response:()=>new Response("small")})})})},
  } as unknown as typeof globalThis.__cafelyBindings;
  t.after(()=>{ globalThis.__cafelyBindings = undefined; });
  const {placeImage} = await import("../src/lib/placeImages");
  assert.equal((await placeImage("logo","1")).type,"image/webp");
});
