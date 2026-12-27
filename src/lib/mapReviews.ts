import data from "./places.json";
import { all, run } from "./db";
import type { PlaceDetails, Reviews } from "./places";
import { distanceKm } from "./search";

type Entry = PlaceDetails;
const snapshot = data as Entry[];
const byId = new Map(snapshot.map(c=>[c.osm,c]));
type Review = {osm:string;fingerprint:string;status:"matched"|"hidden"|"pending";url:string;reviewed:number};
const fingerprint = (c:Entry) => JSON.stringify([c.name,c.region,c.address,c.alias,c.lat,c.lng]);

export function isMapsLink(value:string) {
  try {
    const u = new URL(value);
    return u.protocol==="https:" && !u.username && !u.password && !u.port &&
      ((["www.google.com","google.com"].includes(u.hostname) && /^\/maps\/place\/[^/]+/.test(u.pathname)) ||
      (u.hostname==="maps.app.goo.gl" && /^\/[a-zA-Z0-9]+\/?$/.test(u.pathname)));
  } catch { return false; }
}

/** Decisions that still describe the current dataset; a moved or renamed place needs a new look. */
async function currentReviews() {
  const rows = await all<Review>("SELECT osm,fingerprint,status,url,reviewed FROM map_reviews");
  return new Map(rows.filter(r=>{
    const c = byId.get(r.osm);
    return c && r.fingerprint===fingerprint(c);
  }).map(r=>[r.osm,r]));
}

export async function reviewedPlaces() {
  const reviews = await currentReviews();
  return snapshot.map(c=>({...c, review:reviews.get(c.osm)}));
}

export async function publicReviews():Promise<Reviews> {
  const rows = [...(await currentReviews()).values()];
  return {
    hidden:rows.filter(r=>r.status==="hidden").map(r=>r.osm),
    matched:Object.fromEntries(rows.filter(r=>r.status==="matched").map(r=>[r.osm,r.url])),
  };
}

/** One visible place with the other places of the same name and its nearest neighbours. */
export async function placeDetails(id:string) {
  const place = byId.get(id);
  if (!place) return;
  const {hidden,matched} = await publicReviews();
  if (hidden.includes(id)) return;
  const others = snapshot.filter(c=>c.osm!==id && !hidden.includes(c.osm));
  return {
    place:{...place,mapsUrl:matched[id]} as Entry,
    branches:place.brand ? others.filter(c=>c.brand===place.brand).sort((a,b)=>Number(b.region===place.region)-Number(a.region===place.region) || a.region.localeCompare(b.region,"mn")) : [],
    nearby:place.approx ? [] : others.filter(c=>!c.approx && c.brand!==(place.brand ?? "") && Math.abs(c.lat-place.lat)<0.02 && Math.abs(c.lng-place.lng)<0.03)
      .map(c=>({c,km:distanceKm(c.lat,c.lng,{latitude:place.lat,longitude:place.lng})})).sort((a,b)=>a.km-b.km).slice(0,6),
  };
}

export const listedPlaces = snapshot;

export async function saveReview(actor:string, osm:string, status:string, url:string) {
  const cafe = byId.get(osm);
  if (!cafe || !["matched","hidden","pending"].includes(status)) throw Error("Invalid review");
  if (status==="matched" && (!isMapsLink(url) || url.length>2048)) throw Error("Invalid Google Maps link");
  await run(`INSERT INTO map_reviews(osm,fingerprint,status,url,actor,reviewed)
    SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM users WHERE id=? AND role='admin' AND id NOT IN (SELECT user_id FROM suspended))
    ON CONFLICT(osm) DO UPDATE SET fingerprint=excluded.fingerprint,status=excluded.status,
      url=excluded.url,actor=excluded.actor,reviewed=excluded.reviewed`,
    [osm,fingerprint(cafe),status,status==="matched"?url:"",actor,Date.now(),actor]);
}
