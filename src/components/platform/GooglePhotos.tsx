"use client";

import { useState } from "react";
import { ImageIcon } from "lucide-react";
import type { PhotoResult } from "@/lib/googlePhotos";

const REASON = {
  off:"Google зураг одоогоор идэвхгүй байна.", none:"Google Maps дээр энэ газрын зураг олдсонгүй.",
  limit:"Энэ удаагийн зургийн хязгаар дууссан байна.", failed:"Зургийг ачаалж чадсангүй. Дахин оролдоно уу.",
};

export default function GooglePhotos({path,name,maps}:{path:string;name:string;maps:string}) {
  const [result, set] = useState<PhotoResult | null>(null);
  const [busy, wait] = useState(false);
  async function load() {
    wait(true);
    try {
      const res = await fetch(path,{method:"POST"});
      set(res.ok ? await res.json() as PhotoResult : {error:"failed"});
    } catch { set({error:"failed"}); }
    wait(false);
  }
  const photos = result && "photos" in result ? result.photos : [];
  const error = result && "error" in result ? result.error : null;
  return <section className="card p-5">
    <h2 className="text-xl font-bold">Дотор орчин, хоолны зураг</h2>
    {!photos.length && (!error || error==="failed") && <button className="btn btn-gradient mt-4" disabled={busy} onClick={load}><ImageIcon size={17}/>{busy ? "Ачаалж байна…" : "Google зураг үзэх"}</button>}
    <div role="status">{error && <p className="mt-4 text-sm">{REASON[error]} <a className="text-brand underline" href={maps} target="_blank" rel="noopener noreferrer">Google Maps дээр үзэх ↗</a></p>}</div>
    {!!photos.length && <>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2">{photos.map((p,i)=><li key={p.src}>
        {/* Google serves these from short-lived addresses that must not be proxied or cached. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <a href={p.link ?? maps} target="_blank" rel="noopener noreferrer"><img src={p.src} alt={name+" · зураг "+(i+1)} referrerPolicy="no-referrer" className="aspect-4/3 w-full rounded-xl object-cover"/></a>
        {p.author && <p className="mt-1.5 text-xs muted-text">Зураг: {p.authorLink ? <a className="underline" href={p.authorLink} target="_blank" rel="noopener noreferrer">{p.author}</a> : p.author}</p>}
      </li>)}</ul>
      <p translate="no" className="mt-4 text-sm font-medium" style={{fontFamily:"Roboto, sans-serif"}}>Google Maps</p>
    </>}
  </section>;
}
