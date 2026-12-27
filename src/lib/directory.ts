import { cloudflare } from "./cloudflare";
import type { Hours } from "./types";
import { regions } from "./regions";
import { all } from "./db";
import { reviewedPlaces } from "./mapReviews";

export type Cafe = {
  name: string; region: string; address: string; lat: number; lng: number;
  alias: string; slug?: string; hasMenu?: number; osm?: string; mapsUrl?: string; hours?: Hours; image?: string;
};

export async function directory(): Promise<Cafe[]> {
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
  const shops = rows.map(({schedule,...shop})=>({
    ...shop, hours:schedule ? JSON.parse(schedule) as Hours : undefined
  }));
  const showUnverified=process.env.NODE_ENV!=="production" && !process.env.VERCEL && !cloudflare() && process.env.DIRECTORY_SHOW_UNVERIFIED==="1";
  const places = (await reviewedPlaces()).filter(c=>c.review?.status==="matched" || (showUnverified && c.review?.status!=="hidden"))
    .map(({review,...c})=>({...c, mapsUrl:review?.status==="matched" ? review.url : undefined}));
  return [...shops, ...places.filter(c => !shops.some(s =>
    s.name.trim().toLowerCase() === c.name.toLowerCase() &&
    Math.abs(s.lat-c.lat)<0.0004 && Math.abs(s.lng-c.lng)<0.0006))];
}
