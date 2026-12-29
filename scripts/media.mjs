// Adds logo, menu and photo to the directory. Run after scripts/places.py: node scripts/media.mjs
// Nothing is copied here: logo is a Facebook page id, menu and photo are addresses on the place's own site.
import { readFileSync, writeFileSync } from "node:fs";

const read = file => JSON.parse(readFileSync(file,"utf8"));
const media = read("scripts/media.json"), places = read("src/lib/places.json");
const pageId = p => p.facebook?.match(/\/(\d{8,})\/?$/)?.[1];
const host = p => p.website && new URL(p.website).hostname.toLowerCase().replace(/^www\./,"");

const real = new Set(), queue = [...new Set(places.map(pageId).filter(Boolean))];
await Promise.all(Array.from({length:12},async()=>{
  for (let id; (id = queue.pop());) {
    const res = await fetch(`https://graph.facebook.com/${id}/picture?width=200&height=200&redirect=false`,{signal:AbortSignal.timeout(15000)});
    const {data} = await res.json();
    if (!data) throw Error(`Facebook answered ${res.status} for ${id}; nothing was written`);
    if (!data.is_silhouette && !media.notLogos.includes(id)) real.add(id);
  }
}));

for (const p of places) {
  if (media.deadSites.includes(host(p)) || media.deadMenus.includes(p.website)) delete p.website;
  const own = pageId(p), site = host(p);
  p.logo = media.chains[p.brand] ?? (real.has(own) ? own : undefined);
  p.menu = media.placeMenus[p.osm] ?? media.menus[site] ?? media.brandMenus[p.brand] ?? (media.menuHosts.includes(site) ? p.website : undefined);
  p.photo = media.photos[p.osm];
}
// Places a visitor can see and read about come first; the documented order holds within each group.
const front = Object.keys(media.photos);
const rank = p => 4*!!p.photo+2*!!p.menu+!!p.logo;
places.sort((a,b)=>rank(b)-rank(a) || front.indexOf(a.osm)-front.indexOf(b.osm));

const slim = new Map(read("public/places.json").map(p=>[p.osm,p]));
const write = (file,rows) => writeFileSync(file,"[\n"+rows.map(r=>JSON.stringify(r)).join(",\n")+"\n]\n");
write("src/lib/places.json",places);
write("public/places.json",places.map(p=>({...slim.get(p.osm),logo:p.logo && 1,menu:p.menu,photo:p.photo && 1})));
console.log(Object.fromEntries(["logo","menu","photo"].map(k=>[k,places.filter(p=>p[k]).length])));
