// Read-only release smoke check. Use an explicitly selected HTTPS staging origin
// and a disposable, published staging shop. No credentials or customer writes.
import assert from "node:assert/strict";

const [raw,slug]=process.argv.slice(2);
if(!raw || !slug || !/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
  console.error("Usage: npm run release:smoke -- https://staging.example.com published-test-shop");
  process.exit(2);
}
const origin=new URL(raw);
assert.equal(origin.protocol,"https:");
assert.equal(origin.pathname,"/");
assert(!origin.username && !origin.password && !origin.search && !origin.hash);
const request=path=>fetch(new URL(path,origin),{redirect:"manual",signal:AbortSignal.timeout(30_000)});
async function ok(path,match) {
  const res=await request(path);
  assert.equal(res.status,200,path);
  assert.match(await res.text(),match,path);
  console.log("PASS",path);
}
const health=await request("/api/health");
assert.equal(health.status,200);
assert.equal((await health.json()).database,"ready");
console.log("PASS database health");
await ok("/",/Монголын кафе, рестораны лавлах/);
await ok("/p/node-3886060466",/220 Cafe/);
await ok("/places.json",/node\/3886060466/);
await ok("/business",/Cafely/);
await ok("/example",/Cafely/);
await ok("/s/"+slug+"/menu?table=3",/Ширээ/);
await ok("/sitemap.xml",/<urlset/);
await ok("/robots.txt",/Disallow: \/dashboard/);
const hx=await request("/dashboard/"+slug+"/attendance/export?month="+new Date().toISOString().slice(0,7));
assert.equal(hx.status,401);
assert.equal((await request("/admin/maps")).status,404);
const redirect=await request("/dashboard/"+slug+"/orders");
assert([303,307,308].includes(redirect.status));
assert.equal(new URL(redirect.headers.get("location"),origin).pathname,"/login");
console.log("PASS anonymous access isolation");
console.log("PASS read-only hosted smoke; Blob, authenticated writes, concurrency and restore still require staging acceptance.");
