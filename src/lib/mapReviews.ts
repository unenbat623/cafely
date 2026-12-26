import snapshot from "./cafes.json";
import { all, run } from "./db";

type Entry = typeof snapshot[number];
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

export async function reviewedPlaces() {
  const reviews = new Map((await all<Review>("SELECT osm,fingerprint,status,url,reviewed FROM map_reviews")).map(r=>[r.osm,r]));
  return snapshot.map(c=>{
    const review = reviews.get(c.osm);
    return {...c, review:review?.fingerprint===fingerprint(c) ? review : undefined};
  });
}

export async function saveReview(actor:string, osm:string, status:string, url:string) {
  const cafe = snapshot.find(c=>c.osm===osm);
  if (!cafe || !["matched","hidden","pending"].includes(status)) throw Error("Invalid review");
  if (status==="matched" && (!isMapsLink(url) || url.length>2048)) throw Error("Invalid Google Maps link");
  await run(`INSERT INTO map_reviews(osm,fingerprint,status,url,actor,reviewed)
    SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM users WHERE id=? AND role='admin' AND id NOT IN (SELECT user_id FROM suspended))
    ON CONFLICT(osm) DO UPDATE SET fingerprint=excluded.fingerprint,status=excluded.status,
      url=excluded.url,actor=excluded.actor,reviewed=excluded.reviewed`,
    [osm,fingerprint(cafe),status,status==="matched"?url:"",actor,Date.now(),actor]);
}
