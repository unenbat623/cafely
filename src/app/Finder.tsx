"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, Navigation, MapPin, Search, Share2 } from "lucide-react";
import { useMemo, useState, useSyncExternalStore } from "react";
import type { Cafe } from "@/lib/directory";
import { regions } from "@/lib/regions";
import { matchesSearch, searchIndex, distanceKm } from "@/lib/search";
import { useMinute } from "@/lib/useHours";
import { openState } from "@/lib/hours";

const storageKey = "cafely:saved:v1";
function subscribe(notify:()=>void) {
  window.addEventListener("storage",notify);
  window.addEventListener("cafely-saved",notify);
  return ()=>{
    window.removeEventListener("storage",notify);
    window.removeEventListener("cafely-saved",notify);
  };
}
function readSaved() {
  try { return localStorage.getItem(storageKey) || ""; }
  catch { return ""; }
}
function parseSaved(value:string) {
  return new Set(value.split(",").filter(Boolean));
}

export default function Finder({ cafes, initial }: {
  cafes: Cafe[];
  initial: { q:string; region:string; menus:boolean; open:boolean };
}) {
  const [q, query] = useState(initial.q);
  const [region, select] = useState(initial.region);
  const [menus, setMenus] = useState(initial.menus);
  const [open, setOpen] = useState(initial.open);
  const [savedOnly, setSavedOnly] = useState(false);
  const saved = parseSaved(useSyncExternalStore(subscribe,readSaved,()=>""));
  const [limit, show] = useState(12);
  const [origin, locate] = useState<GeolocationCoordinates | null>(null);
  const [pending, wait] = useState(false);
  const [message, report] = useState("");
  const now = useMinute();
  const indexed = useMemo(()=>cafes.map(c=>({
    c, id:c.osm || "shop/"+c.slug,
    index:searchIndex([c.name,c.alias,c.address],c.region)
  })),[cafes]);
  const matches = indexed.filter(({c,id,index})=>
    (!menus || c.hasMenu) && (!region || region === c.region) &&
    (!savedOnly || saved.has(id)) && matchesSearch(index,q))
    .map(({c,id})=>({c,id,km:distanceKm(c.lat,c.lng,origin),status:c.hours && openState(c.hours,now)}))
    .filter(row=>!open || row.status?.open)
    .sort((a,b)=>a.km===b.km ? 0 : a.km-b.km);

  function toggle(id:string) {
    const next = parseSaved(readSaved());
    if (!next.delete(id)) next.add(id);
    try {
      localStorage.setItem(storageKey,[...next].join(","));
      window.dispatchEvent(new Event("cafely-saved"));
      report(next.has(id) ? "Энэ төхөөрөмж дээр хадгаллаа." : "Хадгалсан жагсаалтаас хаслаа.");
    } catch { report("Энэ хөтөч дээр хадгалах боломжгүй байна."); }
  }

  async function share() {
    const url = new URL("/",location.origin);
    if (q.trim()) url.searchParams.set("q",q.trim());
    if (region) url.searchParams.set("district",region);
    if (menus) url.searchParams.set("menu","1");
    if (open) url.searchParams.set("open","1");
    try {
      await navigator.clipboard.writeText(url.href);
      report("Хайлтын холбоосыг хууллаа.");
    } catch { window.prompt("Хайлтын холбоос",url.href); }
  }

  function reset() {
    select(""); query(""); setMenus(false); setOpen(false); setSavedOnly(false); show(12); report("");
    if (location.search) window.history.replaceState(null,"","/");
  }

  function nearby() {
    show(12);
    if (origin) { report(""); return locate(null); }
    const failed = () => { wait(false); report("Байршил авах боломжгүй байна. Дүүргээр шүүнэ үү."); };
    if (!navigator.geolocation) return failed();
    wait(true);
    report("Байршил хайж байна…");
    navigator.geolocation.getCurrentPosition(p => { wait(false); locate(p.coords); report(""); }, failed, {timeout:10000});
  }

  return <>
    <div className="relative mx-3 -mt-7 grid gap-3 rounded-2xl border border-line bg-surface p-4 shadow-lg sm:mx-8 md:grid-cols-[1fr_220px_auto]">
      <label className="flex min-w-0 items-center gap-3 px-2">
        <Search size={20} className="text-brand"/>
        <input type="search" maxLength={120} className="min-w-0 flex-1 py-3" aria-label="Кафе хайх" placeholder="Нэр, дүүрэг, гудамж…" value={q}
          onChange={e=>{query(e.target.value);show(12);}}/>
      </label>
      <select aria-label="Дүүрэг" className="field" value={region} onChange={e=>{select(e.target.value);show(12);}}>
        <option value="">Бүх дүүрэг</option>
        {regions.map(r=><option key={r}>{r}</option>)}
      </select>
      <button className="btn btn-gradient" disabled={pending} aria-pressed={!!origin} onClick={nearby}>
        <Navigation size={16}/>{origin ? "Зайгаар эрэмбэлсэн" : "Надад ойр"}
      </button>
    </div>
    <div role="status" className="mt-4 text-center text-sm">{message}</div>
    <div className="mt-9 flex flex-wrap items-center justify-between gap-3">
      <h2 aria-live="polite" className="font-display text-2xl font-bold">{region || "Улаанбаатар"} · {matches.length}</h2>
      {!savedOnly && <button onClick={share} className="flex items-center gap-2 text-sm text-brand"><Share2 size={16}/>Хайлтын холбоос хуулах</button>}
    </div>
    <div className="mt-5 flex flex-wrap items-center gap-4 text-sm">
      <label className="flex gap-2"><input type="checkbox" checked={savedOnly} onChange={e=>{setSavedOnly(e.target.checked);show(12);}}/>Хадгалсан ({indexed.filter(row=>saved.has(row.id)).length})</label>
      <label className="flex gap-2"><input type="checkbox" checked={open} onChange={e=>{setOpen(e.target.checked);show(12);}}/>Одоо нээлттэй</label>
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={menus} onChange={e=>{setMenus(e.target.checked);show(12);}}/>Cafely цэстэй</label>
      {(q || menus || region || savedOnly || open) && <button onClick={reset} className="underline">Шүүлт арилгах</button>}
    </div>
    {open && <p className="mt-3 text-sm">Зөвхөн эзэмшигч нь ажиллах цагаа баталж нийтэлсэн газрууд харагдана.</p>}
    <p className="mt-3 mb-6 text-sm muted-text">
      <a className="underline" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors (ODbL)</a> · Газрын зургийн бүртгэл өөрчлөгдөж болно. Очихын өмнө шалгаарай.
    </p>
    {!matches.length && <div className="py-12 text-center">
      <p className="mb-4">{cafes.length?"Тохирох газар олдсонгүй.":"Баталгаажуулсан кафе хараахан нэмэгдээгүй байна."}</p>
      {savedOnly && !saved.size && <p>Зүрхэн дээр дарж дуртай газраа хадгалаарай.</p>}
    </div>}
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {matches.slice(0,limit).map(({c,id,km,status})=>{
        const point = c.lat && c.lng ? c.lat+","+c.lng : "";
        return <article key={id} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface p-6 transition hover:border-brand">
          {c.image && <div className="relative -mx-6 -mt-6 mb-4 aspect-16/9"><Image src={c.image} alt="" fill unoptimized className="object-cover"/></div>}
          <div className="flex items-center gap-2 text-sm font-semibold text-brand">
            <MapPin size={16}/>{c.region}{Number.isFinite(km) && " · "+km.toFixed(1)+" км"}
            <button className="ml-auto grid h-10 w-10 place-items-center rounded-full border border-line"
              aria-pressed={saved.has(id)} aria-label={c.name+" хадгалах"} onClick={()=>toggle(id)}>
              <Heart size={18} fill={saved.has(id)?"currentColor":"none"}/>
            </button>
          </div>
          <h3 className="mt-4 text-xl font-bold wrap-anywhere">{c.slug ? <Link href={"/s/"+c.slug}>{c.name}</Link> : c.name}</h3>
          {status && <p className={status.open?"text-sm text-brand":"text-sm muted-text"}>{status.label}</p>}
          {c.mapsUrl && <span className="text-sm text-brand">Админ Google Maps-тай тулгасан</span>}
          <p className="mt-2 mb-6 text-sm wrap-anywhere muted-text">{c.address || "Хаяг бүртгэгдээгүй. Газрын зургаас харна уу."}</p>
          <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-4 text-sm">
            {c.slug ? <Link className="text-brand" href={"/s/"+c.slug+(c.hasMenu ? "/menu" : "")}>{c.hasMenu ? "Цэс үзэх" : "Сайт үзэх"}</Link> :
              <a className="muted-text" href={"https://www.openstreetmap.org/"+c.osm}>OpenStreetMap</a>}
            <a target="_blank" rel="noopener noreferrer" className="font-semibold" href={c.mapsUrl || "https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(point || [c.name,c.address,c.region,"Улаанбаатар"].join(", "))}>Газрын зураг ↗</a>
          </div>
        </article>;
      })}
    </div>
    {limit<matches.length && <div className="mt-8 text-center"><button className="btn btn-ghost" onClick={()=>show(limit+12)}>Цааш үзэх</button></div>}
  </>;
}
