"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Dices, Heart, List, Map as MapIcon, Navigation, Search, Share2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cafeHours, cafeId, cafeIndex, combine, FEATURES, KINDS, PAGE, passes, readFilters, type Cafe, type Kind, type Reviews } from "@/lib/places";
import { CAPITAL, districts, provinces } from "@/lib/regions";
import { distanceKm } from "@/lib/search";
import { useMinute } from "@/lib/useHours";
import { openState } from "@/lib/hours";
import { KIND_ICONS, kindColor } from "@/components/platform/KindTile";
import PlaceCard from "@/components/platform/PlaceCard";

const PlaceMap = dynamic(()=>import("@/components/platform/PlaceMap"),{ssr:false});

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

/** Kept between visits to the page, so going back from a place shows the full list at once. */
let loaded:Cafe[] | null = null;

const chip = "inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition ";
const chipState = (on:boolean) => chip+(on ? "border-brand bg-brand/15 text-brand" : "border-line bg-surface hover:border-brand");

function Toggle({on,set,children}:{on:boolean; set:(on:boolean)=>void; children:React.ReactNode}) {
  return <button aria-pressed={on} onClick={()=>set(!on)} className={chipState(on)}>{children}</button>;
}

export default function Finder({ shops, reviews, first, total, intro }: {
  shops: Cafe[];
  reviews: Reviews;
  /** The server's first page of results, shown until the full list arrives. */
  first: Cafe[];
  total: number;
  /** Shown until the visitor searches or filters. */
  intro?: React.ReactNode;
}) {
  const [places, load] = useState(loaded);
  const [failed, fail] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(()=>{
    if (loaded) return;
    let live = true;
    fetch("/places.json").then(r=>r.ok ? r.json() : Promise.reject(r.status))
      .then((rows:Cafe[])=>{ loaded = rows; if (live) { load(rows); fail(false); } }, ()=>{ if (live) fail(true); });
    return ()=>{ live = false; };
  },[attempt]);

  const params = useSearchParams();
  const [served] = useState(()=>params.toString());
  const {q:urlQ,region,kind,cuisine,feature,menus,open} = readFilters(params);
  const onMap = params.get("view")==="map";
  const limit = Math.max(PAGE,Math.min(2400,Number(params.get("n")) || 0));

  // Typing filters at once and reaches the address a moment later; any other change of the address wins.
  const [q, type] = useState(urlQ);
  const [seen, see] = useState(urlQ);
  const [written, write] = useState<string | null>(null);
  if (seen!==urlQ) { see(urlQ); write(null); if (urlQ!==written) type(urlQ); }
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(()=>()=>clearTimeout(timer.current),[]);

  const [savedOnly, setSavedOnly] = useState(false);
  const savedText = useSyncExternalStore(subscribe,readSaved,()=>"");
  const saved = useMemo(()=>parseSaved(savedText),[savedText]);
  const [selected, choose] = useState("");
  const [origin, locate] = useState<GeolocationCoordinates | null>(null);
  const [pending, wait] = useState(false);
  const [message, report] = useState("");
  const minute = useMinute().valueOf();

  function change(next:Record<string,string>, keep=false) {
    const url = new URL(location.href);
    if (!keep) { url.searchParams.delete("n"); choose(""); }
    for (const [key,value] of Object.entries(next)) if (value) url.searchParams.set(key,value); else url.searchParams.delete(key);
    window.history.replaceState(null,"",url.pathname+url.search);
  }
  function search(text:string) {
    type(text); choose("");
    clearTimeout(timer.current);
    timer.current = setTimeout(()=>{ write(text.trim()); change({q:text.trim()}); },300);
  }

  const indexed = useMemo(()=>(places ? combine(shops,places,reviews) : first).map(c=>({c,id:cafeId(c),index:cafeIndex(c)})),
    [places,shops,reviews,first]);
  const cuisines = useMemo(()=>{
    const count = new Map<string,number>();
    for (const {c} of indexed) for (const x of c.cuisine ?? []) count.set(x,(count.get(x) ?? 0)+1);
    return [...count].sort((a,b)=>b[1]-a[1]).map(([x])=>x);
  },[indexed]);
  const only = savedOnly ? saved : null;
  const at = open ? minute : 0;
  const matches = useMemo(()=>indexed.filter(({c,id,index})=>{
    if (only && !only.has(id) || !passes(c,()=>index,{q,region,kind,cuisine,feature,menus})) return false;
    const hours = at ? cafeHours(c) : undefined;
    return !at || !!hours && openState(hours,new Date(at)).open;
  }).map(({c,id})=>({c,id,km:c.approx ? Infinity : distanceKm(c.lat,c.lng,origin)}))
    .sort((a,b)=>a.km===b.km ? 0 : a.km-b.km),[indexed,only,q,region,kind,cuisine,feature,menus,at,origin]);
  const pins = useMemo(()=>matches.filter(({c})=>!c.approx && c.lat && c.lng).map(({c})=>c),[matches]);
  const filtered = !!(q || kind || cuisine || feature || menus || region || savedOnly || open);
  const partial = !places && !failed;
  // Until the full list arrives only the server's own count is right, and only for the filters it was given.
  const timed = useMemo(()=>open ? indexed.filter(({c})=>cafeHours(c)).length : 0,[indexed,open]);
  const count = !partial ? matches.length : params.toString()===served && q===urlQ && !savedOnly && !open ? total : null;
  const current = matches.find(row=>row.id===selected);

  const toggle = useCallback((id:string) => {
    const next = parseSaved(readSaved());
    if (!next.delete(id)) next.add(id);
    try {
      localStorage.setItem(storageKey,[...next].join(","));
      window.dispatchEvent(new Event("cafely-saved"));
      report(next.has(id) ? "Энэ төхөөрөмж дээр хадгаллаа." : "Хадгалсан жагсаалтаас хаслаа.");
    } catch { report("Энэ хөтөч дээр хадгалах боломжгүй байна."); }
  },[]);

  async function share() {
    const url = new URL(location.href);
    url.searchParams.delete("n");
    if (q.trim()) url.searchParams.set("q",q.trim()); else url.searchParams.delete("q");
    try {
      await navigator.clipboard.writeText(url.href);
      report("Хайлтын холбоосыг хууллаа.");
    } catch { window.prompt("Хайлтын холбоос",url.href); }
  }

  function reset() {
    clearTimeout(timer.current);
    type(""); setSavedOnly(false); report("");
    change({q:"",district:"",kind:"",cuisine:"",feature:"",menu:"",open:""});
  }

  function nearby() {
    if (origin) { report(""); return locate(null); }
    const denied = () => { wait(false); report("Байршил авах боломжгүй байна. Дүүрэг, аймгаар шүүнэ үү."); };
    if (!navigator.geolocation) return denied();
    wait(true);
    report("Байршил хайж байна…");
    navigator.geolocation.getCurrentPosition(p => { wait(false); choose(""); locate(p.coords); report(""); }, denied, {timeout:10000});
  }

  function surprise() {
    const pool = (onMap ? matches.filter(({c})=>pins.includes(c)) : matches).filter(row=>row.id!==selected);
    if (pool.length) choose(pool[Math.floor(Math.random()*pool.length)].id);
  }

  const card = ({c,id,km}:typeof matches[number]) => <PlaceCard key={id} cafe={c} km={km} saved={saved.has(id)} onSave={toggle}/>;

  return <>
    <div className="relative mx-3 -mt-7 grid gap-3 rounded-2xl border border-line bg-surface p-3 shadow-lg sm:mx-8 sm:grid-cols-[1fr_auto] sm:p-4 lg:grid-cols-[1fr_230px_auto]">
      <label className="flex min-w-0 items-center gap-3 px-2 sm:col-span-2 lg:col-span-1">
        <Search size={20} className="shrink-0 text-brand"/>
        <input type="search" maxLength={120} className="min-w-0 flex-1 bg-transparent py-3 outline-none" aria-label="Кафе, ресторан хайх" placeholder="Нэр, хоол, дүүрэг, гудамж…" value={q}
          onChange={e=>search(e.target.value)}/>
      </label>
      <select aria-label="Байршил" className="field" value={region} onChange={e=>change({district:e.target.value})}>
        <option value="">Монгол даяар</option>
        <option value={CAPITAL}>Улаанбаатар (бүх дүүрэг)</option>
        <optgroup label="Дүүрэг">{districts.map(r=><option key={r}>{r}</option>)}</optgroup>
        <optgroup label="Аймаг">{provinces.map(r=><option key={r}>{r}</option>)}</optgroup>
      </select>
      <button className="btn btn-gradient min-h-11" disabled={pending} aria-pressed={!!origin} onClick={nearby}>
        <Navigation size={16}/>{origin ? "Зайгаар эрэмбэлсэн" : "Надад ойр"}
      </button>
    </div>

    <div role="group" aria-label="Төрөл" className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
      <button aria-pressed={!kind} onClick={()=>change({kind:""})} className={chipState(!kind)}>Бүгд</button>
      {(Object.keys(KINDS) as Kind[]).map(key=>{
        const Icon = KIND_ICONS[key];
        return <button key={key} aria-pressed={kind===key} onClick={()=>change({kind:key})} className={chipState(kind===key)}>
          <Icon size={17} style={{color:kindColor(key)}}/>{KINDS[key]}</button>;
      })}
    </div>
    <div className="no-scrollbar -mx-4 mt-2 flex items-center gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
      <Toggle on={open} set={on=>change({open:on ? "1" : ""})}><span aria-hidden="true" className="h-2 w-2 rounded-full bg-open"/>Одоо нээлттэй</Toggle>
      <Toggle on={savedOnly} set={on=>{setSavedOnly(on);change({});}}><Heart size={16}/>Хадгалсан ({indexed.filter(row=>saved.has(row.id)).length})</Toggle>
      <Toggle on={menus} set={on=>change({menu:on ? "1" : ""})}>Цэстэй</Toggle>
      <select aria-label="Хоолны төрөл" className="field min-h-11 !w-auto max-w-44 shrink-0 !rounded-full !py-2" value={cuisine} onChange={e=>change({cuisine:e.target.value})}>
        <option value="">Бүх хоол</option>
        {(cuisine && !cuisines.includes(cuisine) ? [cuisine,...cuisines] : cuisines).map(c=><option key={c}>{c}</option>)}
      </select>
      <select aria-label="Онцлог" className="field min-h-11 !w-auto max-w-44 shrink-0 !rounded-full !py-2" value={feature} onChange={e=>change({feature:e.target.value})}>
        <option value="">Бүх онцлог</option>
        {Object.entries(FEATURES).map(([key,label])=><option key={key} value={key}>{label}</option>)}
      </select>
    </div>

    {!filtered && !onMap && intro}

    <div className="mt-10 flex flex-wrap items-center gap-3">
      <h2 aria-live="polite" className="mr-auto font-display text-2xl font-bold">{region || "Монгол даяар"}{count!==null && " · "+count.toLocaleString("en-US")}</h2>
      <button onClick={share} aria-label="Хайлтын холбоос хуулах" title="Хайлтын холбоос хуулах" className="grid h-11 w-11 place-items-center rounded-full border border-line bg-surface text-brand transition hover:border-brand"><Share2 size={17}/></button>
      <button onClick={surprise} disabled={!matches.length} className={chipState(false)+" disabled:opacity-50"}><Dices size={18} className="text-brand"/>Надад сонгоод өг</button>
      <div role="group" aria-label="Харагдац" className="flex rounded-full border border-line bg-surface p-1">
        {([["","Жагсаалт",List],["map","Газрын зураг",MapIcon]] as const).map(([view,label,Icon])=>
          <button key={view} aria-label={label} aria-pressed={onMap===!!view} onClick={()=>change({view},true)}
            className={"inline-flex min-h-9 min-w-11 items-center justify-center gap-2 rounded-full px-3.5 text-sm font-semibold transition "+(onMap===!!view ? "bg-[#4952d6] text-white" : "muted-text hover:text-content")}><Icon size={16}/><span className="hidden lg:inline">{label}</span></button>)}
      </div>
    </div>
    <div className="mt-1 flex min-h-11 flex-wrap items-center gap-x-4 text-sm">
      {filtered && <button onClick={reset} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-brand"><X size={16}/>Шүүлт арилгах</button>}
      <p role="status" className="muted-text">{message}</p>
    </div>
    {open && <p className="mt-1 text-sm muted-text">Ажиллах цаг нь бүртгэлтэй {timed.toLocaleString("en-US")} газраас одоо нээлттэйг нь харуулж байна. Бусдынх нь цагийг газрын хуудаснаас шалгаарай.</p>}
    {failed && <p role="alert" className="mt-2 text-sm">Бүрэн жагсаалтыг ачаалж чадсангүй. <button className="underline" onClick={()=>retry(attempt+1)}>Дахин ачаалах</button></p>}

    {onMap ? <div className="relative isolate mt-3 h-[min(62svh,680px)] min-h-96 overflow-hidden rounded-2xl border border-line">
      <PlaceMap cafes={pins} selected={selected} onSelect={choose} origin={origin} national={!region}/>
      {!pins.length && !partial && <p className="absolute inset-x-4 top-4 z-[1000] rounded-xl bg-surface p-4 text-center text-sm">Газрын зураг дээр харуулах газар олдсонгүй.</p>}
      {current && <div className="absolute inset-x-3 bottom-7 z-[1000] sm:right-auto sm:w-96">
        <button aria-label="Хаах" onClick={()=>choose("")} className="absolute -top-3 -right-2 z-2 grid h-11 w-11 place-items-center rounded-full border border-line bg-surface shadow-lg"><X size={17}/></button>
        {card(current)}
      </div>}
    </div> : <>
      {current && <section aria-live="polite" aria-label="Санал болгосон газар" className="mt-3 mb-8 rounded-3xl border border-brand bg-brand/10 p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="font-display text-xl font-bold">Өнөөдөр эндээс?</p>
          <button aria-label="Хаах" onClick={()=>choose("")} className="grid h-11 w-11 place-items-center rounded-full"><X size={18}/></button>
        </div>
        <div className="grid items-center gap-4 md:grid-cols-[1fr_auto]">{card(current)}
          <button onClick={surprise} className="btn btn-gradient min-h-11"><Dices size={17}/>Өөрийг сонго</button></div>
      </section>}
      {partial && !matches.length && <p className="py-12 text-center">Хайж байна…</p>}
      {!partial && !matches.length && <div className="rounded-2xl border border-dashed border-line px-6 py-14 text-center">
        <p className="text-lg font-semibold">Тохирох газар олдсонгүй.</p>
        <p className="mt-2 text-sm muted-text">{savedOnly && !saved.size ? "Зүрхэн дээр дарж дуртай газраа хадгалаарай." : menus ? "Цэсээ нийтэлсэн газар одоогоор энд алга." : "Өөр нэрээр хайх эсвэл шүүлтээ цөөлөөд үзээрэй."}</p>
      </div>}
      <div className="mt-1 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{matches.slice(0,limit).map(card)}</div>
      {limit<matches.length && <div className="mt-8 text-center"><button className="btn btn-ghost min-h-11" onClick={()=>change({n:String(limit+PAGE)},true)}>Цааш үзэх</button></div>}
    </>}
    <p className="mt-8 text-sm muted-text">
      Нээлттэй газрын зургийн мэдээлэл: <a className="underline" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors (ODbL)</a>, <a className="underline" href="https://docs.overturemaps.org/attribution/">Overture Maps</a>. Хаагдсан, нүүсэн газар байж болзошгүй тул очихын өмнө шалгаарай.
    </p>
  </>;
}
