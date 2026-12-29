import type { Hours } from "./types";
import { regions } from "./regions";
import { all } from "./db";
import { listedPlaces, publicReviews } from "./mapReviews";
import { cafeIndex, combine, passes, PAGE, type Cafe, type Filters, type PlaceDetails } from "./places";

async function listedShops(): Promise<Cafe[]> {
  const rows = await all<Cafe & {schedule:string|null}>(`
    SELECT slug, name,
      CASE WHEN json_extract(settings,'$.contact.confirmedHours')=1
        AND json_extract(settings,'$.sections.hours')=1
        THEN json_extract(settings,'$.hours') END AS schedule,
      EXISTS(SELECT 1 FROM items i JOIN categories k ON k.id=i.category_id AND k.shop_id=i.shop_id
        WHERE i.shop_id=shops.id AND k.visible=1 AND i.available=1) AS hasMenu, json_extract(settings,'$.brand.nameEn') AS alias,
      json_extract(settings,'$.contact.directoryDistrict') AS region,
      json_extract(settings,'$.contact.address') AS address, json_extract(settings,'$.hero.image') AS image,
      json_extract(settings,'$.contact.lat') AS lat, json_extract(settings,'$.contact.lng') AS lng
    FROM shops WHERE status='active' AND owner_id NOT IN (SELECT user_id FROM suspended)
      AND json_valid(settings) AND region IN (${regions.map(() => "?").join(",")}) AND length(trim(address))>0
    ORDER BY name`, [...regions]);
  return rows.map(({schedule,...shop})=>({
    ...shop, hours:schedule ? JSON.parse(schedule) as Hours : undefined
  }));
}

const card = ({name,alias,region,lat,lng,osm,address,kind,cuisine,features,branches,facebook,approx,opening,logo,photo,menu}:PlaceDetails):Cafe =>
  ({name,alias,region,lat,lng,osm,address,kind,cuisine,features,branches,opening,menu,logo:logo?1:undefined,photo:photo?1:undefined,facebook:facebook?1:undefined,approx:approx?1:undefined});

/**
 * Everything the first response needs. The full place list is a static file
 * (public/places.json) that the browser loads afterwards, so the page stays small.
 */
export async function directoryPage(filters:Filters) {
  const [shops,reviews] = await Promise.all([listedShops(),publicReviews()]);
  const every = combine(shops,listedPlaces as unknown as Cafe[],reviews);
  const found = every.filter(c=>passes(c,()=>cafeIndex(c),filters));
  return {shops, reviews, total:found.length,
    first:found.slice(0,PAGE).map(c=>c.slug ? c : card(c as unknown as PlaceDetails))};
}

export async function directory(): Promise<Cafe[]> {
  const [shops,reviews] = await Promise.all([listedShops(),publicReviews()]);
  return combine(shops,(listedPlaces as PlaceDetails[]).map(card),reviews);
}
