import { searchIndex, matchesSearch } from "./search";
import { inRegion } from "./regions";
import type { Hours } from "./types";

/** Shared by the server and the browser: keep database and dataset imports out of here. */
export const KINDS = {coffee:"Кофе шоп", restaurant:"Ресторан", fast:"Түргэн хоол", bakery:"Бейкери", dessert:"Амттан"} as const;
export type Kind = keyof typeof KINDS;
export const FEATURES = {
  wifi:"Wi-Fi", terrace:"Гадаа суудалтай", takeaway:"Авч явна", delivery:"Хүргэлттэй", drive:"Машинаас захиална",
  card:"Картаар төлнө", vegetarian:"Цагаан хоолтой", wheelchair:"Тэргэнцэртэй хүн орно", baby:"Хүүхдийн живх солих ширээтэй", nosmoking:"Тамхи татахгүй",
} as const;
export type Feature = keyof typeof FEATURES;

export type Cafe = {
  name:string; region:string; address?:string; lat:number; lng:number; alias?:string;
  slug?:string; hasMenu?:number; hours?:Hours; image?:string;
  /** Source id: node/1, way/1, relation/1 (OpenStreetMap) or ov/<uuid> (Overture Maps). */
  osm?:string; mapsUrl?:string; kind?:Kind; cuisine?:string[]; features?:Feature[];
  /** How many places in the country share this name, including this one. */
  branches?:number; facebook?:number; approx?:number;
};
export type PlaceDetails = Omit<Cafe,"facebook"|"approx"> & {
  osm:string; phone?:string[]; facebook?:string; instagram?:string; website?:string;
  opening?:string; branch?:string; brand?:string; approx?:boolean;
};
export type Reviews = {hidden:string[]; matched:Record<string,string>};
export type Filters = {q:string; region:string; kind:string; cuisine:string; feature:string; menus:boolean};

export const PAGE = 12;
export const cafeId = (c:Cafe) => c.osm || "shop/"+c.slug;
export const placePath = (id:string) => "/p/"+id.replace("/","-");
export const placeId = (param:string) => param.replace("-","/");

/** Published shops first, then open-data places that no shop or admin decision replaces. */
export function combine(shops:Cafe[], places:Cafe[], {hidden,matched}:Reviews):Cafe[] {
  const gone = new Set(hidden);
  const names = new Map<string,Cafe[]>();
  for (const s of shops) {
    const key = s.name.trim().toLowerCase();
    names.set(key,[...(names.get(key) ?? []),s]);
  }
  return [...shops, ...places.filter(c=>!gone.has(c.osm!) && !names.get(c.name.toLowerCase())?.some(s=>
    Math.abs(s.lat-c.lat)<0.0004 && Math.abs(s.lng-c.lng)<0.0006))
    .map(c=>matched[c.osm!] ? {...c,mapsUrl:matched[c.osm!]} : c)];
}

export const cafeIndex = (c:Cafe) =>
  searchIndex([c.name,c.alias ?? "",c.address ?? "",c.kind ? KINDS[c.kind] : "",...(c.cuisine ?? [])],c.region);

export function passes(c:Cafe, index:()=>string, f:Filters) {
  return (!f.menus || !!c.hasMenu) && inRegion(c.region,f.region) && (!f.kind || c.kind===f.kind) &&
    (!f.cuisine || !!c.cuisine?.includes(f.cuisine)) && (!f.feature || !!c.features?.includes(f.feature as Feature)) &&
    (!f.q.trim() || matchesSearch(index(),f.q));
}

export function mapsLink(c:Pick<Cafe,"name"|"region"|"address"|"mapsUrl">) {
  return c.mapsUrl || "https://www.google.com/maps/search/?api=1&query="+encodeURIComponent([c.name,c.address,c.region,"Монгол"].filter(Boolean).join(", "));
}
