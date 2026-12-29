"use client";

import "leaflet/dist/leaflet.css";
import "maplibre-gl/dist/maplibre-gl.css";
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
/** OpenFreeMap has no visit limit and allows commercial use; OpenStreetMap's own small server only stands in when it fails. */
async function background(L:Leaflet, map:LeafletMap, live:()=>boolean) {
  const spare = () => { if (live()) L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,className:"map-tiles",
    attribution:'<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>'}).addTo(map); };
  if (!document.createElement("canvas").getContext("webgl2")) return spare();
  try {
    const {maplibreGL} = await import("@maplibre/maplibre-gl-leaflet");
    if (!live()) return;
    const dark = matchMedia("(prefers-color-scheme: dark)").matches;
    const drawn = maplibreGL({style:"https://tiles.openfreemap.org/styles/"+(dark ? "dark" : "bright"),attributionControl:{customAttribution:
      '<a href="https://openfreemap.org">OpenFreeMap</a> <a href="https://www.openmaptiles.org/">© OpenMapTiles</a> <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>'}}).addTo(map);
    const gl = drawn.getMaplibreMap();
    // Names in Mongolian only, and no other businesses' icons between our dots.
    gl.once("style.load",()=>{ for (const l of gl.getStyle().layers) {
      if (l.id.startsWith("poi")) gl.setLayoutProperty(l.id,"visibility","none");
      else if (JSON.stringify(l.layout ?? {}).includes('"name:latin"')) gl.setLayoutProperty(l.id,"text-field",["coalesce",["get","name:mn"],["get","name"]]);
    } });
    let failed = false;
    // Only a style that never arrived leaves the map empty; single missing tiles do not.
    gl.on("error",()=>{ if (failed || gl.getStyle()) return; failed = true; setTimeout(()=>{ if (live()) { drawn.remove(); spare(); } }); });
  } catch { spare(); }
}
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
      map = L.map(box.current,{preferCanvas:true,renderer:L.canvas({tolerance:8}),minZoom:4,maxZoom:19,zoomControl:false,
        zoomAnimation:!still,fadeAnimation:!still}).setView(UB,13);
      L.control.zoom({position:"topright",zoomInTitle:"Томруулах",zoomOutTitle:"Жижигрүүлэх"}).addTo(map);
      map.attributionControl.setPrefix(false);
      void background(L,map,()=>live);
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
    // The place card covers the lower half, so the chosen dot belongs in the upper part.
    const {map} = ready, size = map.getSize(), dot = map.latLngToContainerPoint(at);
    const seen = dot.x>size.x*.1 && dot.x<size.x*.85 && dot.y>size.y*.1 && dot.y<size.y*.4;
    if (!seen) {
      const zoom = map.getBounds().contains(at) ? map.getZoom() : Math.max(map.getZoom(),15);
      map.setView(map.unproject(map.project(at,zoom).add([0,size.y*.25]),zoom),zoom);
    }
    return ()=>{ ring.remove(); };
  },[ready,selected,cafes]);

  return <>
    <div ref={box} role="region" aria-label="Газрын зураг" className="h-full w-full bg-surface-2"/>
    {failed && <p role="alert" className="absolute inset-x-0 top-1/2 text-center">Газрын зургийг ачаалж чадсангүй. Жагсаалтаар үзнэ үү.</p>}
  </>;
}
