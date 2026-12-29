import Image from "next/image";
import Link from "next/link";
import { Heart } from "lucide-react";
import { cafeHours, cafeId, FEATURES, KINDS, mapsLink, placeImage, placePath, type Cafe } from "@/lib/places";
import KindTile, { kindColor } from "./KindTile";
import OpenStatus from "./OpenStatus";

const distance = (km:number) => km<1 ? Math.round(km*1000)+" м" : km.toFixed(1)+" км";

export default function PlaceCard({cafe:c,km,saved,onSave}:{cafe:Cafe; km:number; saved:boolean; onSave:(id:string)=>void}) {
  const id = cafeId(c), hours = cafeHours(c);
  const image = c.image || (c.photo ? placeImage(id,"photo") : "");
  const facts = [...(c.cuisine ?? []),...(c.features ?? []).map(x=>FEATURES[x])].slice(0,3);
  if (c.branches && c.branches>1) facts.push(c.branches+" салбар");
  return <article style={{"--wash":kindColor(c.kind)} as React.CSSProperties} className="place-wash relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface p-5 transition focus-within:border-brand hover:-translate-y-0.5 hover:border-brand hover:shadow-lg">
    {image && <div className="relative -mx-5 -mt-5 mb-5 aspect-16/9"><Image src={image} alt="" fill unoptimized className="object-cover"/></div>}
    <div className="flex items-start gap-3.5">
      <KindTile kind={c.kind} logo={c.logo ? placeImage(id,"logo") : undefined}/>
      <div className="min-w-0 flex-1">
        <h3 className="text-lg leading-snug font-bold wrap-anywhere">
          <Link prefetch={false} className="after:absolute after:inset-0 after:content-['']" href={c.slug ? "/s/"+c.slug : placePath(id)}>{c.name}</Link></h3>
        <p className="mt-1 text-sm muted-text"><span className="font-semibold" style={{color:kindColor(c.kind)}}>{c.kind ? KINDS[c.kind] : "Cafely сайттай"}</span> · {c.region}</p>
      </div>
      <button className="relative z-1 -mt-1 -mr-1 grid h-11 w-11 shrink-0 place-items-center rounded-full text-brand transition hover:bg-brand/15"
        aria-pressed={saved} aria-label={c.name+" хадгалах"} onClick={()=>onSave(id)}>
        <Heart size={20} fill={saved ? "currentColor" : "none"}/>
      </button>
    </div>
    <div className="mt-4 mb-5 grid gap-2.5">
      {hours && <OpenStatus hours={hours}/>}
      {c.address && <p className="text-sm wrap-anywhere muted-text">{c.address}</p>}
      {c.mapsUrl && <p className="text-sm text-brand">Админ Google Maps-тай тулгасан</p>}
      {!!facts.length && <ul className="flex flex-wrap gap-1.5 text-xs">{facts.map(x=><li key={x} className="rounded-full bg-content/8 px-2.5 py-1">{x}</li>)}</ul>}
    </div>
    <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-3 text-sm">
      {Number.isFinite(km) ? <span className="font-semibold">{distance(km)}</span> :
        <span className="text-brand" aria-hidden="true">{c.slug ? "Сайт үзэх" : c.facebook ? "Зураг, дэлгэрэнгүй" : "Дэлгэрэнгүй"}</span>}
      <span className="flex shrink-0 gap-4 whitespace-nowrap">
        {!!c.hasMenu && <Link className="relative z-1 py-2 font-semibold text-brand" href={"/s/"+c.slug+"/menu"}>Цэс үзэх</Link>}
        {!c.hasMenu && c.menu && <a target="_blank" rel="noopener noreferrer" aria-label={c.name+" · цэс"} className="relative z-1 py-2 font-semibold text-brand" href={c.menu}>Цэс</a>}
        <a target="_blank" rel="noopener noreferrer" aria-label={c.name+" · Google Maps"} className="relative z-1 py-2 font-semibold hover:text-brand" href={mapsLink(c)}>Google Maps ↗</a>
      </span>
    </div>
  </article>;
}
