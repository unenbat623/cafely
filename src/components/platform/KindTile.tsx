import { CakeSlice, Coffee, Croissant, Hamburger, Store, UtensilsCrossed } from "lucide-react";
import type { Kind } from "@/lib/places";

export const KIND_ICONS = {coffee:Coffee, restaurant:UtensilsCrossed, fast:Hamburger, bakery:Croissant, dessert:CakeSlice} as const;
export const kindColor = (kind?:Kind) => `var(--kind-${kind ?? "shop"})`;

/** The place's logo over its type icon. A logo that fails to load draws nothing, so the icon shows. */
export default function KindTile({kind,large,logo}:{kind?:Kind; large?:boolean; logo?:string}) {
  const Icon = kind ? KIND_ICONS[kind] : Store;
  return <span aria-hidden="true" style={{color:kindColor(kind),background:`color-mix(in oklab, ${kindColor(kind)} 15%, transparent)`}}
    className={"relative grid shrink-0 place-items-center overflow-hidden rounded-2xl "+(large ? "h-20 w-20" : "h-14 w-14")}><Icon size={large ? 34 : 24}/>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {logo && <img src={logo} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover"/>}</span>;
}
