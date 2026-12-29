import Link from "next/link";
import { listedPlaces } from "@/lib/mapReviews";
import { cafeIndex, KINDS, passes, placeImage, type Cafe, type Kind } from "@/lib/places";
import { districts } from "@/lib/regions";
import KindTile from "./KindTile";

const W = 150, H = 84;
/** A district drawn from its own places, like the city in the header. */
function outline(places:typeof listedPlaces) {
  const exact = places.filter(c=>!c.approx);
  const span = (values:number[]) => { values.sort((a,b)=>a-b); const cut = Math.floor(values.length*.06); return [values[cut],values[values.length-1-cut]]; };
  const [south,north] = span(exact.map(c=>c.lat)), [west,east] = span(exact.map(c=>c.lng));
  const scale = Math.min((W-16)/((east-west)*.67),(H-16)/(north-south));
  return (Object.keys(KINDS) as Kind[]).map(kind=>[kind,exact.filter(c=>c.kind===kind)
    .map(c=>[Math.round(W/2+(c.lng-(west+east)/2)*.67*scale),Math.round(H/2-(c.lat-(south+north)/2)*scale)])
    .filter(([x,y])=>x>4 && x<W-4 && y>4 && y<H-4).map(([x,y])=>`M${x} ${y}h0`).join("")] as const);
}
const areas = districts.map(name=>({name,places:listedPlaces.filter(c=>c.region===name)})).filter(a=>a.places.length>20)
  .sort((a,b)=>b.places.length-a.places.length).map(a=>({name:a.name,count:a.places.length,paths:outline(a.places)}));

const none = {q:"",region:"",kind:"",cuisine:"",feature:"",menus:false};
const chains = ["Tom N Toms","Caffe Bene","KFC","Pizza Hut","Jur Ur","Modern Nomads","Милая","Mr Pizza","Dony Pork","Loving Hut"].flatMap(name=>{
  const found = listedPlaces.filter(c=>passes(c as unknown as Cafe,()=>cafeIndex(c as unknown as Cafe),{...none,q:name}));
  const face = found.find(c=>c.logo);
  return face && found.length>1 ? [{name,count:found.length,kind:face.kind,logo:placeImage(face.osm,"logo")}] : [];
});

const row = "no-scrollbar -mx-4 mt-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 py-1 sm:mx-0 sm:scroll-px-0 sm:px-0";

/** Ways into the city for a visitor who has not searched yet. */
export default function CityIntro() {
  return <>
    <section aria-labelledby="areas" className="mt-10">
      <h2 id="areas" className="font-display text-2xl font-bold">Улаанбаатарыг дүүргээр</h2>
      <ul className={row+" lg:grid lg:grid-cols-6"}>{areas.map(a=><li key={a.name} className="w-40 shrink-0 snap-start lg:w-auto">
        <Link scroll={false} href={"/?district="+encodeURIComponent(a.name)} className="block overflow-hidden rounded-2xl border border-line bg-surface transition hover:-translate-y-0.5 hover:border-brand hover:shadow-lg">
          <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} className="block w-full bg-[radial-gradient(#2b2f7a,#0d1024)]" fill="none" strokeLinecap="round" strokeWidth="3.2">
            {a.paths.map(([kind,d])=><path key={kind} d={d} style={{stroke:`var(--light-${kind})`}}/>)}</svg>
          <span className="block px-3.5 py-3"><span className="block truncate font-semibold">{a.name}</span><span className="text-sm muted-text">{a.count} газар</span></span>
        </Link></li>)}</ul>
    </section>
    <section aria-labelledby="chains" className="mt-10">
      <h2 id="chains" className="font-display text-2xl font-bold">Алдартай сүлжээ</h2>
      <ul className={row}>{chains.map(c=><li key={c.name} className="w-24 shrink-0 snap-start">
        <Link scroll={false} href={"/?q="+encodeURIComponent(c.name)} className="flex flex-col items-center rounded-2xl p-1.5 text-center transition hover:bg-brand/10">
          <KindTile kind={c.kind} logo={c.logo} large/>
          <span className="mt-2 text-sm leading-tight font-semibold">{c.name}</span><span className="mt-0.5 text-xs muted-text">{c.count} газар</span>
        </Link></li>)}</ul>
    </section>
  </>;
}
