"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, ImageIcon, Navigation, MapPin, Search, Share2 } from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { cafeId, cafeIndex, combine, FEATURES, KINDS, mapsLink, PAGE, passes, placePath, type Cafe, type Feature, type Filters, type Reviews } from "@/lib/places";
import { CAPITAL, districts, provinces } from "@/lib/regions";
import { distanceKm } from "@/lib/search";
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

export default function Finder({ shops, reviews, first, total, initial }: {
  shops: Cafe[];
  reviews: Reviews;
  /** The server's first page of results, shown until the full list arrives. */
  first: Cafe[];
  total: number;
  initial: Filters & { open:boolean };
}) {
  const [places, load] = useState<Cafe[] | null>(null);
  const [failed, fail] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(()=>{
    let live = true;
    fetch("/places.json").then(r=>r.ok ? r.json() : Promise.reject(r.status))
      .then((rows:Cafe[])=>{ if (live) { load(rows); fail(false); } }, ()=>{ if (live) fail(true); });
    return ()=>{ live = false; };
  },[attempt]);
  const [q, query] = useState(initial.q);
  const [region, select] = useState(initial.region);
  const [kind, setKind] = useState(initial.kind);
  const [cuisine, setCuisine] = useState(initial.cuisine);
  const [feature, setFeature] = useState(initial.feature);
  const [menus, setMenus] = useState(initial.menus);
  const [open, setOpen] = useState(initial.open);
  const [savedOnly, setSavedOnly] = useState(false);
  const saved = parseSaved(useSyncExternalStore(subscribe,readSaved,()=>""));
  const [limit, show] = useState(PAGE);
  const [origin, locate] = useState<GeolocationCoordinates | null>(null);
  const [pending, wait] = useState(false);
  const [message, report] = useState("");
  const now = useMinute();
  const indexed = useMemo(()=>(places ? combine(shops,places,reviews) : first).map(c=>({c,id:cafeId(c),index:cafeIndex(c)})),
    [places,shops,reviews,first]);
  const cuisines = useMemo(()=>{
    const count = new Map<string,number>();
    for (const {c} of indexed) for (const x of c.cuisine ?? []) count.set(x,(count.get(x) ?? 0)+1);
    return [...count].sort((a,b)=>b[1]-a[1]).map(([x])=>x);
  },[indexed]);
  const filters = {q,region,kind,cuisine,feature,menus};
  const matches = indexed.filter(({c,id,index})=>(!savedOnly || saved.has(id)) && passes(c,()=>index,filters))
    .map(({c,id})=>({c,id,km:c.approx ? Infinity : distanceKm(c.lat,c.lng,origin),status:c.hours && openState(c.hours,now)}))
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
    if (kind) url.searchParams.set("kind",kind);
    if (cuisine) url.searchParams.set("cuisine",cuisine);
    if (feature) url.searchParams.set("feature",feature);
    if (menus) url.searchParams.set("menu","1");
    if (open) url.searchParams.set("open","1");
    try {
      await navigator.clipboard.writeText(url.href);
      report("Хайлтын холбоосыг хууллаа.");
    } catch { window.prompt("Хайлтын холбоос",url.href); }
  }

  function reset() {
    select(""); query(""); setKind(""); setCuisine(""); setFeature(""); setMenus(false); setOpen(false); setSavedOnly(false); show(PAGE); report("");
    if (location.search) window.history.replaceState(null,"","/");
  }

  function nearby() {
    show(PAGE);
    if (origin) { report(""); return locate(null); }
    const denied = () => { wait(false); report("Байршил авах боломжгүй байна. Дүүрэг, аймгаар шүүнэ үү."); };
    if (!navigator.geolocation) return denied();
    wait(true);
    report("Байршил хайж байна…");
    navigator.geolocation.getCurrentPosition(p => { wait(false); locate(p.coords); report(""); }, denied, {timeout:10000});
  }

  return <>
    <div className="relative mx-3 -mt-7 grid gap-3 rounded-2xl border border-line bg-surface p-4 shadow-lg sm:mx-8 md:grid-cols-[1fr_220px_auto]">
      <label className="flex min-w-0 items-center gap-3 px-2">
        <Search size={20} className="text-brand"/>
        <input type="search" maxLength={120} className="min-w-0 flex-1 py-3" aria-label="Кафе, ресторан хайх" placeholder="Нэр, хоол, дүүрэг, гудамж…" value={q}
          onChange={e=>{query(e.target.value);show(PAGE);}}/>
      </label>
      <select aria-label="Байршил" className="field" value={region} onChange={e=>{select(e.target.value);show(PAGE);}}>
        <option value="">Монгол даяар</option>
        <option value={CAPITAL}>Улаанбаатар (бүх дүүрэг)</option>
        <optgroup label="Дүүрэг">{districts.map(r=><option key={r}>{r}</option>)}</optgroup>
        <optgroup label="Аймаг">{provinces.map(r=><option key={r}>{r}</option>)}</optgroup>
      </select>
      <button className="btn btn-gradient" disabled={pending} aria-pressed={!!origin} onClick={nearby}>
        <Navigation size={16}/>{origin ? "Зайгаар эрэмбэлсэн" : "Надад ойр"}
      </button>
    </div>
    <div role="group" aria-label="Төрөл" className="mt-5 flex flex-wrap gap-2">
      {[["","Бүгд"],...Object.entries(KINDS)].map(([key,label])=>
        <button key={key} aria-pressed={kind===key} onClick={()=>{setKind(key);show(PAGE);}}
          className={"rounded-full border px-4 py-2 text-sm font-semibold transition "+(kind===key ? "border-brand bg-brand/15 text-brand" : "border-line hover:border-brand")}>{label}</button>)}
    </div>
    <div role="status" className="mt-4 text-center text-sm">{message}</div>
    <div className="mt-9 flex flex-wrap items-center justify-between gap-3">
      <h2 aria-live="polite" className="font-display text-2xl font-bold">{region || "Монгол даяар"} · {places || savedOnly || open ? matches.length : total}</h2>
      {!savedOnly && <button onClick={share} className="flex items-center gap-2 text-sm text-brand"><Share2 size={16}/>Хайлтын холбоос хуулах</button>}
    </div>
    <div className="mt-5 flex flex-wrap items-center gap-4 text-sm">
      <select aria-label="Хоолны төрөл" className="field !w-auto !py-2" value={cuisine} onChange={e=>{setCuisine(e.target.value);show(PAGE);}}>
        <option value="">Бүх хоол</option>
        {(cuisine && !cuisines.includes(cuisine) ? [cuisine,...cuisines] : cuisines).map(c=><option key={c}>{c}</option>)}
      </select>
      <select aria-label="Онцлог" className="field !w-auto !py-2" value={feature} onChange={e=>{setFeature(e.target.value);show(PAGE);}}>
        <option value="">Бүх онцлог</option>
        {Object.entries(FEATURES).map(([key,label])=><option key={key} value={key}>{label}</option>)}
      </select>
      <label className="flex gap-2"><input type="checkbox" checked={savedOnly} onChange={e=>{setSavedOnly(e.target.checked);show(PAGE);}}/>Хадгалсан ({indexed.filter(row=>saved.has(row.id)).length})</label>
      <label className="flex gap-2"><input type="checkbox" checked={open} onChange={e=>{setOpen(e.target.checked);show(PAGE);}}/>Одоо нээлттэй</label>
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={menus} onChange={e=>{setMenus(e.target.checked);show(PAGE);}}/>Cafely цэстэй</label>
      {(q || kind || cuisine || feature || menus || region || savedOnly || open) && <button onClick={reset} className="underline">Шүүлт арилгах</button>}
    </div>
    {open && <p className="mt-3 text-sm">Зөвхөн эзэмшигч нь ажиллах цагаа баталж нийтэлсэн газрууд харагдана.</p>}
    <p className="mt-3 mb-6 text-sm muted-text">
      Нээлттэй газрын зургийн мэдээлэл: <a className="underline" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors (ODbL)</a>, <a className="underline" href="https://docs.overturemaps.org/attribution/">Overture Maps</a>. Хаагдсан, нүүсэн газар байж болзошгүй тул очихын өмнө шалгаарай.
    </p>
    {failed && <p role="alert" className="mb-6 text-sm">Бүрэн жагсаалтыг ачаалж чадсангүй. <button className="underline" onClick={()=>retry(attempt+1)}>Дахин ачаалах</button></p>}
    {!places && !failed && !matches.length && <p className="py-12 text-center">Хайж байна…</p>}
    {(places || failed) && !matches.length && <div className="py-12 text-center">
      <p className="mb-4">Тохирох газар олдсонгүй.</p>
      {savedOnly && !saved.size && <p>Зүрхэн дээр дарж дуртай газраа хадгалаарай.</p>}
    </div>}
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {matches.slice(0,limit).map(({c,id,km,status})=>{
        return <article key={id} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface p-6 transition hover:border-brand">
          {c.image && <div className="relative -mx-6 -mt-6 mb-4 aspect-16/9"><Image src={c.image} alt="" fill unoptimized className="object-cover"/></div>}
          <div className="flex items-center gap-2 text-sm font-semibold text-brand">
            <MapPin size={16}/>{c.kind && KINDS[c.kind]+" · "}{c.region}{Number.isFinite(km) && " · "+km.toFixed(1)+" км"}
            <button className="ml-auto grid h-10 w-10 place-items-center rounded-full border border-line"
              aria-pressed={saved.has(id)} aria-label={c.name+" хадгалах"} onClick={()=>toggle(id)}>
              <Heart size={18} fill={saved.has(id)?"currentColor":"none"}/>
            </button>
          </div>
          <h3 className="mt-4 text-xl font-bold wrap-anywhere"><Link prefetch={false} href={c.slug ? "/s/"+c.slug : placePath(id)}>{c.name}</Link></h3>
          {status && <p className={status.open?"text-sm text-brand":"text-sm muted-text"}>{status.label}</p>}
          {c.mapsUrl && <span className="text-sm text-brand">Админ Google Maps-тай тулгасан</span>}
          <p className="mt-2 text-sm wrap-anywhere muted-text">{c.address || "Хаяг бүртгэгдээгүй. Газрын зургаас харна уу."}</p>
          <p className="mt-3 mb-6 flex flex-wrap gap-2 text-xs">
            {[...(c.cuisine ?? []),...(c.features ?? []).map((x:Feature)=>FEATURES[x])].slice(0,4).map(x=><span key={x} className="rounded-full border border-line px-2.5 py-1">{x}</span>)}
            {!!c.branches && c.branches>1 && <span className="rounded-full border border-line px-2.5 py-1">{c.branches} салбар</span>}
          </p>
          <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-4 text-sm">
            {c.slug ? <Link className="text-brand" href={"/s/"+c.slug+(c.hasMenu ? "/menu" : "")}>{c.hasMenu ? "Цэс үзэх" : "Сайт үзэх"}</Link> :
              <Link prefetch={false} className="flex items-center gap-1.5 text-brand" href={placePath(id)}>{c.facebook ? <><ImageIcon size={15}/>Зураг, дэлгэрэнгүй</> : "Дэлгэрэнгүй"}</Link>}
            <a target="_blank" rel="noopener noreferrer" className="font-semibold" href={mapsLink(c)}>Google Maps ↗</a>
          </div>
        </article>;
      })}
    </div>
    {limit<matches.length && <div className="mt-8 text-center"><button className="btn btn-ghost" onClick={()=>show(limit+PAGE)}>Цааш үзэх</button></div>}
  </>;
}
