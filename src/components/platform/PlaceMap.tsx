"use client";

import "leaflet/dist/leaflet.css";
import type { CircleMarker, LayerGroup, Map as LeafletMap } from "leaflet";
import { useEffect, useRef, useState } from "react";
import { cafeId, type Cafe } from "@/lib/places";

type Leaflet = typeof import("leaflet");
type Props = {
  cafes:Cafe[]; selected:string; onSelect:(id:string)=>void;
  origin:Pick<GeolocationCoordinates,"latitude"|"longitude"> | null;
  /** A long list from the whole country opens on the capital, where most places are. */
  national:boolean;
};
const UB:[number,number] = [47.9175,106.917];
const radius = (zoom:number) => zoom<11 ? 4 : zoom<14 ? 5.5 : zoom<16 ? 7 : 9;

export default function PlaceMap({cafes,selected,onSelect,origin,national}:Props) {
  const box = useRef<HTMLDivElement>(null);
  const dots = useRef(new Map<string,CircleMarker>());
  const [ready,start] = useState<{L:Leaflet; map:LeafletMap; layer:LayerGroup} | null>(null);
  const [failed,fail] = useState(false);

  useEffect(()=>{
    let map:LeafletMap | undefined, live = true;
    import("leaflet").then(module=>{
      if (!live || !box.current) return;
      const L = (module.default ?? module) as Leaflet;
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      map = L.map(box.current,{preferCanvas:true,renderer:L.canvas({tolerance:8}),minZoom:4,zoomControl:false,
        zoomAnimation:!still,fadeAnimation:!still}).setView(UB,13);
      L.control.zoom({position:"topright",zoomInTitle:"Томруулах",zoomOutTitle:"Жижигрүүлэх"}).addTo(map);
      map.attributionControl.setPrefix(false);
      // shortcut: OpenStreetMap's shared tile server suits light traffic only; use a paid tile service once visits grow.
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,className:"map-tiles",
        attribution:'<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>'}).addTo(map);
      start({L,map,layer:L.layerGroup().addTo(map)});
    },()=>{ if (live) fail(true); });
    return ()=>{ live = false; map?.remove(); };
  },[]);

  useEffect(()=>{
    if (!ready) return;
    const {L,map,layer} = ready, colors = getComputedStyle(document.documentElement), all = dots.current;
    layer.clearLayers(); all.clear();
    const edge = colors.getPropertyValue("--bg");
    for (const c of cafes) all.set(cafeId(c),L.circleMarker([c.lat,c.lng],{radius:radius(map.getZoom()),weight:1.5,color:edge,
      fillColor:colors.getPropertyValue("--kind-"+(c.kind ?? "shop")),fillOpacity:.95}).on("click",()=>onSelect(cafeId(c))).addTo(layer));
    const resize = () => all.forEach(dot=>dot.setRadius(radius(map.getZoom())));
    map.on("zoomend",resize);
    return ()=>{ map.off("zoomend",resize); };
  },[ready,cafes,onSelect]);

  useEffect(()=>{
    if (!ready) return;
    if (origin) ready.map.setView([origin.latitude,origin.longitude],15);
    else if (!cafes.length || (national && cafes.length>200)) ready.map.setView(UB,13);
    else {
      // A few remote places must not shrink a busy district to a dot.
      const range = (values:number[]) => { values.sort((a,b)=>a-b); const cut = cafes.length>20 ? Math.floor(cafes.length*.05) : 0; return [values[cut],values[values.length-1-cut]]; };
      const [south,north] = range(cafes.map(c=>c.lat)), [west,east] = range(cafes.map(c=>c.lng));
      ready.map.fitBounds([[south,west],[north,east]],{padding:[40,40],maxZoom:16});
    }
  },[ready,cafes,origin,national]);

  useEffect(()=>{
    if (!ready || !origin) return;
    const me = ready.L.circleMarker([origin.latitude,origin.longitude],{radius:9,weight:4,color:"#fff",fillColor:"#2563eb",fillOpacity:1,interactive:false}).addTo(ready.map);
    return ()=>{ me.remove(); };
  },[ready,origin]);

  useEffect(()=>{
    const at = ready && dots.current.get(selected)?.getLatLng();
    if (!ready || !at) return;
    const ring = ready.L.circleMarker(at,{radius:15,weight:4,color:getComputedStyle(document.documentElement).getPropertyValue("--text"),fill:false,interactive:false}).addTo(ready.map);
    if (!ready.map.getBounds().pad(-.2).contains(at)) ready.map.setView(at,Math.max(ready.map.getZoom(),15));
    return ()=>{ ring.remove(); };
  },[ready,selected,cafes]);

  return <>
    <div ref={box} role="region" aria-label="Газрын зураг" className="h-full w-full bg-surface-2"/>
    {failed && <p role="alert" className="absolute inset-x-0 top-1/2 text-center">Газрын зургийг ачаалж чадсангүй. Жагсаалтаар үзнэ үү.</p>}
  </>;
}
