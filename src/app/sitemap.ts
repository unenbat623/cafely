import type { MetadataRoute } from "next";
import { all } from "@/lib/db";

export const dynamic="force-dynamic";

export default async function sitemap():Promise<MetadataRoute.Sitemap> {
  const origin=process.env.SITE_URL;
  if (!origin) return [];
  const shops=await all<{slug:string;updated_at:number}>(
    "SELECT slug,updated_at FROM shops WHERE status='active' AND owner_id NOT IN (SELECT user_id FROM suspended)");
  return [
    ...["/","/business","/pricing","/example"].map(path=>({url:new URL(path,origin).href})),
    ...shops.flatMap(s=>["","/menu"].map(path=>({
      url:new URL("/s/"+encodeURIComponent(s.slug)+path,origin).href,
      lastModified:new Date(s.updated_at)
    })))
  ];
}
