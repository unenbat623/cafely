import { get, run } from "./db";
import { distanceKm } from "./search";
import type { PlaceDetails } from "./places";

/**
 * Live photos from Google Places. Google allows storing the place id only, so
 * photos are requested when a visitor asks and never saved.
 */
export type Photo = {src:string; link?:string; author?:string; authorLink?:string};
export type PhotoResult = {photos:Photo[]} | {error:"off"|"limit"|"none"|"failed"};

const PER_PLACE = 4;
const RECHECK = 90*86400_000;
const API = "https://places.googleapis.com/v1/";
const key = () => process.env.GOOGLE_PLACES_API_KEY?.trim();
/** GOOGLE_PHOTOS_MONTHLY=0 switches photos off without removing the key. */
export const photosReady = () => !!key() && monthlyLimit("photo")>0;

/** Below the free monthly tiers (1,000 photos, 5,000 searches) unless the owner raises it. */
function monthlyLimit(kind:"photo"|"search") {
  const set = Number(process.env.GOOGLE_PHOTOS_MONTHLY || NaN);
  const photos = Number.isInteger(set) && set>=0 ? set : 900;
  return kind==="photo" ? photos : 4500;
}

/** Counts in the shared attempts table. Google's billing month follows Pacific time. */
async function take(name:string, limit:number, until:number, amount=1, now=Date.now()) {
  const row = await get<{hits:number}>(`INSERT INTO attempts VALUES (?,?,?)
    ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN until_ms<=? THEN excluded.hits ELSE hits+excluded.hits END,
      until_ms=CASE WHEN until_ms<=? THEN excluded.until_ms ELSE until_ms END
    RETURNING hits`,[name,until,amount,now,now]);
  return Number(row?.hits ?? Infinity)<=limit;
}
export function monthEnd(now=Date.now()) {
  const pacific = new Date(now-8*3600_000);
  return Date.UTC(pacific.getUTCFullYear(),pacific.getUTCMonth()+1,1)+8*3600_000;
}

const CYRILLIC:Record<string,string> = Object.fromEntries([..."абвгдеёжзийклмноөпрстуүфхцчшщъыьэюя"].map((c,i)=>
  [c,"a b v g d e yo j z i i k l m n o o p r s t u u f h ts ch sh sh - i - e yu ya".split(" ")[i].replace("-","")]));
const GENERIC = new Set("coffee cafe caffe kafe kofe shop restaurant restoran bakery house lounge pub bar grill mongolia mongolian ulaanbaatar the and food foods kitchen korean chinese japanese italian indian solongos hyatad yapon hool hoolni zoog zoogiin gazar tsaini guanz".split(" "));
const words = (text:string) => (text.toLowerCase().normalize("NFKD").replace(/й/g,"и").replace(/\p{M}|['’`]/gu,"")
  .replace(/[а-яёөү]/g,c=>CYRILLIC[c] ?? c).match(/[\p{L}\p{N}]+/gu) ?? []);

/** A nearby result counts only if it shares a distinctive word with the place. */
export function sameName(a:string, b:string) {
  const mine = words(a).filter(w=>w.length>1 && !GENERIC.has(w));
  const theirs = words(b).filter(w=>w.length>1 && !GENERIC.has(w));
  if (!mine.length || !theirs.length) return words(a).join("")===words(b).join("");
  return mine.some(w=>theirs.includes(w)) || mine.join("")===theirs.join("");
}

async function google<T>(path:string, init:{mask?:string; body?:unknown}={}):Promise<T> {
  const res = await fetch(API+path,{
    method:init.body ? "POST" : "GET",
    headers:{"X-Goog-Api-Key":key()!,...(init.mask ? {"X-Goog-FieldMask":init.mask} : {}),...(init.body ? {"Content-Type":"application/json"} : {})},
    body:init.body ? JSON.stringify(init.body) : undefined,
    signal:AbortSignal.timeout(8000), cache:"no-store",
  });
  if (!res.ok) throw Error("google_places_"+res.status);
  return await res.json() as T;
}

type Found = {places?:{id:string; displayName?:{text?:string}; location?:{latitude:number;longitude:number}}[]};
async function findPlace(c:PlaceDetails):Promise<string | undefined | false> {
  const known = await get<{place:string;checked:number}>("SELECT place,checked FROM google_places WHERE osm=?",[c.osm]);
  if (known && (known.place || known.checked>Date.now()-RECHECK)) return known.place;
  if (!await take("google:search",monthlyLimit("search"),monthEnd())) return false;
  const {places=[]} = await google<Found>("places:searchText",{
    mask:"places.id,places.displayName,places.location",
    body:{textQuery:[c.name,c.address,c.region,"Монгол"].filter(Boolean).join(", "),pageSize:5,
      locationBias:{circle:{center:{latitude:c.lat,longitude:c.lng},radius:c.approx ? 10000 : 500}}},
  });
  const limit = c.approx ? 15 : 0.3;
  const match = places.map(p=>({p,km:p.location ? distanceKm(c.lat,c.lng,p.location) : Infinity}))
    .filter(({p,km})=>km<=limit && [c.name,c.alias ?? ""].some(n=>n && sameName(n,p.displayName?.text ?? "")))
    .sort((a,b)=>a.km-b.km)[0];
  const place = match?.p.id ?? "";
  await run("INSERT INTO google_places VALUES (?,?,?) ON CONFLICT(osm) DO UPDATE SET place=excluded.place,checked=excluded.checked",[c.osm,place,Date.now()]);
  return place;
}

const web = (url?:string) => {
  const full = url?.startsWith("//") ? "https:"+url : url;
  return full && /^https:\/\//.test(full) ? full : undefined;
};

type Raw = {photos?:{name:string; googleMapsUri?:string; authorAttributions?:{displayName?:string;uri?:string}[]}[]};
export async function placePhotos(c:PlaceDetails, visitor:string):Promise<PhotoResult> {
  if (!photosReady()) return {error:"off"};
  try {
    if (!await take("google:visitor:"+visitor,20,Date.now()+3600_000)) return {error:"limit"};
    const place = await findPlace(c);
    if (place===false) return {error:"limit"};
    if (!place) return {error:"none"};
    const raw = (await google<Raw>("places/"+encodeURIComponent(place),{mask:"photos"})).photos?.slice(0,PER_PLACE) ?? [];
    if (!raw.length) return {error:"none"};
    if (!await take("google:photo",monthlyLimit("photo"),monthEnd(),raw.length)) return {error:"limit"};
    const loaded = await Promise.allSettled(raw.map(async p=>{
      const {photoUri} = await google<{photoUri?:string}>(p.name+"/media?maxWidthPx=900&skipHttpRedirect=true");
      const author = p.authorAttributions?.[0];
      return {src:web(photoUri) ?? "",link:web(p.googleMapsUri),author:author?.displayName,authorLink:web(author?.uri)};
    }));
    const photos = loaded.flatMap(r=>r.status==="fulfilled" && r.value.src ? [r.value] : []);
    return photos.length ? {photos} : {error:"failed"};
  } catch (error) {
    // The message holds a status only: never the key or the request.
    console.error(JSON.stringify({level:"error",event:"google_photos",detail:error instanceof Error ? error.message.slice(0,60) : ""}));
    return {error:"failed"};
  }
}
