import { CakeSlice, Coffee, Croissant, Hamburger, Store, UtensilsCrossed } from "lucide-react";
import type { Kind } from "@/lib/places";

export const KIND_ICONS = {coffee:Coffee, restaurant:UtensilsCrossed, fast:Hamburger, bakery:Croissant, dessert:CakeSlice} as const;
export const kindColor = (kind?:Kind) => `var(--kind-${kind ?? "shop"})`;

/** Same colour here, on the type filter and on the map dots. */
export default function KindTile({kind,large}:{kind?:Kind; large?:boolean}) {
  const Icon = kind ? KIND_ICONS[kind] : Store;
  return <span aria-hidden="true" style={{color:kindColor(kind),background:`color-mix(in oklab, ${kindColor(kind)} 15%, transparent)`}}
    className={"grid shrink-0 place-items-center rounded-2xl "+(large ? "h-16 w-16" : "h-12 w-12")}><Icon size={large ? 30 : 22}/></span>;
}
