import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, Clock, Globe, Navigation, Phone } from "lucide-react";
import Logo from "@/components/platform/Logo";
import FacebookPage from "@/components/platform/FacebookPage";
import KindTile, { kindColor } from "@/components/platform/KindTile";
import OpenStatus from "@/components/platform/OpenStatus";
import GooglePhotos from "@/components/platform/GooglePhotos";
import { photosReady } from "@/lib/googlePhotos";
import { placeDetails } from "@/lib/mapReviews";
import { cafeHours, FEATURES, KINDS, mapsLink, placeId, placeImage, placePath } from "@/lib/places";
import { isCapital } from "@/lib/regions";

type Props = {params:Promise<{id:string}>};
const where = (region:string) => isCapital(region) ? region+" дүүрэг, Улаанбаатар" : region;

export async function generateMetadata({params}:Props):Promise<Metadata> {
  const found = await placeDetails(placeId((await params).id));
  if (!found) return {};
  const {place:c} = found;
  const title = c.name+" · "+c.region;
  const description = [c.kind && KINDS[c.kind],where(c.region),c.address].filter(Boolean).join(" · ")+". Байршил, салбар, холбоо барих мэдээлэл.";
  return {title,description,alternates:{canonical:placePath(c.osm)},openGraph:{title,description,url:placePath(c.osm)}};
}

export const dynamic = "force-dynamic";

export default async function PlacePage({params}:Props) {
  const found = await placeDetails(placeId((await params).id));
  if (!found) notFound();
  const {place:c,branches,nearby} = found, hours = cafeHours(c);
  // Pin by coordinate: a name Google does not know would leave the map empty.
  const map = "https://www.google.com/maps?"+new URLSearchParams({q:c.lat+","+c.lng,z:"17",hl:"mn",output:"embed"});
  return <main className="container-x pb-20">
    <header className="flex items-center justify-between gap-3 py-5"><Logo/><Link href="/" className="text-sm font-semibold text-brand">← Лавлах</Link></header>
    <section style={{"--wash":kindColor(c.kind)} as React.CSSProperties} className="place-wash overflow-hidden rounded-3xl border border-line bg-surface p-5 sm:p-8">
    {c.photo && <figure className="relative -mx-5 -mt-5 mb-6 sm:-mx-8 sm:-mt-8 sm:mb-8">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={placeImage(c.osm,"photo")} alt={c.name+" · зураг"} className="aspect-16/9 max-h-[420px] w-full bg-surface-2 object-cover"/>
      {c.website && <figcaption className="absolute right-3 bottom-3 rounded-full bg-black/60 px-3 py-1 text-xs text-white">Зураг: {new URL(c.website).hostname.replace(/^www\./,"")}</figcaption>}</figure>}
    <div className="flex items-center gap-4"><KindTile kind={c.kind} logo={c.logo && placeImage(c.osm,"logo")} large/>
      <div className="min-w-0"><p className="text-sm font-semibold muted-text">{c.kind && <span style={{color:kindColor(c.kind)}}>{KINDS[c.kind]} · </span>}{where(c.region)}</p>
        <h1 className="mt-1 font-display text-3xl font-bold wrap-anywhere sm:text-5xl">{c.name}</h1></div></div>
    {c.branch && <p className="mt-2">{c.branch}</p>}
    <p className="mt-3 wrap-anywhere muted-text">{c.address || "Хаяг бүртгэгдээгүй. Газрын зургаас харна уу."}</p>
    <div className="mt-3">{hours ? <OpenStatus hours={hours}/> : <p className="flex items-start gap-2 text-sm muted-text"><Clock size={16} className="mt-0.5 shrink-0"/>
      <span>Ажиллах цаг нь тодорхойгүй. {!!c.phone?.length && "Утсаар лавлах эсвэл "}<a className="underline" href={mapsLink(c)} target="_blank" rel="noopener noreferrer">Google Maps дээрээс шалгаарай</a>.</span></p>}</div>
    <div className="mt-6 flex flex-wrap gap-3">
      <a className="btn btn-gradient" href={mapsLink(c)} target="_blank" rel="noopener noreferrer"><Navigation size={16}/>Google Maps</a>
      {c.menu && <a className="btn btn-ghost" href={c.menu} target="_blank" rel="noopener noreferrer"><BookOpen size={16}/>Цэс үзэх</a>}
      {c.phone?.map(p=><a key={p} className="btn btn-ghost" href={"tel:+976"+p}><Phone size={16}/>{p.slice(0,4)+"-"+p.slice(4)}</a>)}
      {c.website && c.website!==c.menu && <a className="btn btn-ghost" href={c.website} target="_blank" rel="noopener noreferrer"><Globe size={16}/>Вэб сайт</a>}
      {c.instagram && <a className="btn btn-ghost" href={c.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>}
    </div>
    </section>
    <div className="mt-6 grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
      <div className="grid min-w-0 gap-6">
        <section className="card overflow-hidden">
          {!c.approx && <iframe src={map} title={c.name+" · Google Maps"} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-96 w-full border-0"/>}
          <p className="p-4 text-sm muted-text">{c.approx ? "Энэ газрын яг цэг бүртгэгдээгүй байна. Google Maps товчоор нэр, хаягаар нь хайна уу." : "Үнэлгээ, зочдын оруулсан зургийг Google Maps товчоор нээж үзнэ."}</p>
        </section>
        {photosReady() && <GooglePhotos path={"/api/places/"+placePath(c.osm).slice(3)+"/photos"} name={c.name} maps={mapsLink(c)}/>}
        {c.facebook && <FacebookPage url={c.facebook} name={c.name}/>}
      </div>
      <div className="grid min-w-0 gap-6">
        {!!(hours || c.cuisine?.length || c.features?.length) && <section className="card p-5">
          <h2 className="text-xl font-bold">Онцлог</h2>
          {hours && c.opening && <p className="mt-3 flex gap-2 text-sm"><Clock size={16} className="shrink-0"/>{c.opening}</p>}
          <ul className="mt-3 flex flex-wrap gap-2 text-sm">
            {[...(c.cuisine ?? []),...(c.features ?? []).map(f=>FEATURES[f])].map(x=><li key={x} className="rounded-full border border-line px-3 py-1">{x}</li>)}
          </ul>
        </section>}
        {!!branches.length && <section className="card p-5">
          <h2 className="text-xl font-bold">Ижил нэртэй салбарууд · {branches.length}</h2>
          <ul className="mt-3 max-h-96 divide-y divide-line overflow-y-auto text-sm">
            {branches.map(b=><li key={b.osm} className="py-3"><Link prefetch={false} className="font-semibold text-brand" href={placePath(b.osm)}>{b.name}</Link>
              <span className="block muted-text">{[b.region,b.address].filter(Boolean).join(" · ")}</span></li>)}
          </ul>
        </section>}
        {!!nearby.length && <section className="card p-5">
          <h2 className="text-xl font-bold">Ойролцоо</h2>
          <ul className="mt-3 divide-y divide-line text-sm">
            {nearby.map(({c:n,km})=><li key={n.osm} className="flex justify-between gap-3 py-3"><Link prefetch={false} className="font-semibold text-brand" href={placePath(n.osm)}>{n.name}</Link>
              <span className="shrink-0 muted-text">{km<1 ? Math.round(km*1000)+" м" : km.toFixed(1)+" км"}</span></li>)}
          </ul>
        </section>}
        <section className="card p-5">
          <h2 className="text-xl font-bold">Энэ таны газар уу?</h2>
          <p className="mt-2 text-sm muted-text">Үнэгүй бүртгүүлээд өөрийн зураг, цэс, ажиллах цагаа оруулаарай.</p>
          <Link href="/register" className="btn btn-ghost mt-4">Газраа бүртгүүлэх</Link>
        </section>
      </div>
    </div>
    <p className="mt-8 text-sm muted-text">{c.mapsUrl ? "Админ Google Maps-тай тулгасан. " : "Энэ мэдээллийг Cafely баталгаажуулаагүй. "}Эх сурвалж: {c.osm.startsWith("ov/") ?
      <a className="underline" href="https://docs.overturemaps.org/attribution/">Overture Maps</a> :
      <a className="underline" href={"https://www.openstreetmap.org/"+c.osm}>© OpenStreetMap contributors (ODbL)</a>}</p>
  </main>;
}
