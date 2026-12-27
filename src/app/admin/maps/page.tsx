import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/auth";
import { reviewedPlaces, saveReview, isMapsLink } from "@/lib/mapReviews";

async function admin() {
  const user = await currentUser();
  if (user?.role !== "admin") notFound();
  return user;
}

async function update(form:FormData) {
  "use server";
  const user = await admin();
  const osm = String(form.get("osm"));
  const status = String(form.get("status"));
  const url = String(form.get("url") ?? "").trim();
  if (status==="matched" && !isMapsLink(url)) redirect("/admin/maps?error=link");
  await saveReview(user.id,osm,status,url);
  revalidatePath("/");
  revalidatePath("/admin/maps");
}

const labels = {pending:"Шалгаагүй", matched:"Тулгасан", hidden:"Нуусан"};
export default async function MapAdmin({searchParams}:{
  searchParams:Promise<{status?:string;error?:string;q?:string;page?:string}>
}) {
  await admin();
  const {status="pending",error,q="",page="1"} = await searchParams;
  const places = await reviewedPlaces();
  const found = places.filter(c=>(c.review?.status ?? "pending")===status &&
    [c.name,c.region,c.alias].join(" ").toLowerCase().includes(String(q).trim().toLowerCase()));
  const at = Math.max(1,Math.min(Number.parseInt(page) || 1,Math.ceil(found.length/50) || 1));
  const rows = found.slice((at-1)*50,at*50);
  const to = (n:number) => "/admin/maps?"+new URLSearchParams({status,q:String(q),page:String(n)});
  return <main className="container-x space-y-6 py-10">
    <Link href="/admin" className="text-brand">← Удирдлага</Link>
    <h1 className="text-3xl font-bold">Байршил шалгах</h1>
    <p>Нэр, салбар, хаяг, газрын зургийн цэг, ажиллаж байгаа эсэхийг тулгана уу. Таарвал Google Maps дээрх тухайн газрын холбоосыг хадгална. Хаагдсан эсвэл зөрүүтэй газрыг нуувал лавлахаас шууд алга болно. Шалгаагүй газар лавлахад баталгаажаагүй гэсэн тайлбартай харагдана.</p>
    <nav className="flex flex-wrap gap-3">{Object.entries(labels).map(([key,label])=>
      <Link key={key} className={status===key?"btn btn-gradient":"btn btn-ghost"} href={"/admin/maps?status="+key}>
        {label} · {places.filter(c=>(c.review?.status ?? "pending")===key).length}
      </Link>)}</nav>
    <form className="flex gap-2">
      <input type="hidden" name="status" value={status}/>
      <input className="field min-w-0" name="q" defaultValue={q} aria-label="Нэр, дүүрэг" placeholder="Нэр, дүүрэг"/>
      <button className="btn btn-ghost">Хайх</button>
    </form>
    {error && <p role="alert">Google Maps-ийн газрын холбоос эсвэл maps.app.goo.gl хуваалцах холбоос оруулна уу.</p>}
    {!rows.length && <p>Илэрц байхгүй.</p>}
    {rows.map(c=><form className="card space-y-4 p-5" key={c.osm} action={update}>
      <input type="hidden" name="osm" value={c.osm}/>
      <h2 className="font-bold">{c.name} · {c.region} · {c.address}</h2>
      <div className="flex flex-wrap gap-4 text-brand">
        <a target="_blank" rel="noreferrer" href={"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(c.name+", "+c.region+", Mongolia")}>Google Maps дээр хайх ↗</a>
        <a target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${c.lat},${c.lng}`}>{c.lat}, {c.lng} ↗</a>
        {c.osm.startsWith("ov/") ? c.facebook && <a target="_blank" rel="noreferrer" href={c.facebook}>Facebook ↗</a> : <a target="_blank" rel="noreferrer" href={"https://www.openstreetmap.org/"+c.osm}>OpenStreetMap ↗</a>}
      </div>
      {c.review && <p>Сүүлд шалгасан өдөр · {new Date(c.review.reviewed).toLocaleDateString("sv-SE",{timeZone:"Asia/Ulaanbaatar"})}</p>}
      <input aria-label="Google Maps холбоос" type="url" className="field" name="url" required maxLength={2048} defaultValue={c.review?.url} placeholder="https://maps.app.goo.gl/…"/>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-gradient" name="status" value="matched">Тулгаж хадгалах</button>
        <button className="btn btn-ghost" name="status" value="hidden" formNoValidate>Нуух</button>
        {status!=="pending" && <button className="btn btn-ghost" name="status" value="pending" formNoValidate>Шалгаагүй төлөвт буцаах</button>}
      </div>
    </form>)}
    {found.length>50 && <nav className="flex items-center gap-4">
      {at>1 && <Link className="btn btn-ghost" href={to(at-1)}>← Өмнөх</Link>}
      <span>{at} / {Math.ceil(found.length/50)}</span>
      {at*50<found.length && <Link className="btn btn-ghost" href={to(at+1)}>Дараах →</Link>}
    </nav>}
  </main>;
}
