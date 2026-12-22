import { revalidatePath } from "next/cache";
import { dashboardShop, requireShop } from "@/lib/auth";
import { addStaff, clockIn, clockOut, historyForMonth, monthPattern, roster } from "@/lib/attendance";

async function record(slug:string, form:FormData) {
  "use server";
  const {shop} = await requireShop(slug);
  const id = String(form.get("id") ?? "");
  switch(form.get("action")) {
    case "add": await addStaff(shop.id,String(form.get("name") ?? "")); break;
    case "in": await clockIn(shop.id,id); break;
    case "out": await clockOut(shop.id,id); break;
  }
  revalidatePath("/dashboard/"+slug+"/attendance");
}

const local = new Intl.DateTimeFormat("sv-SE",{
  timeZone:"Asia/Ulaanbaatar",dateStyle:"short",timeStyle:"short"
});
function duration(ms:number) {
  const minutes = Math.floor(ms/60000);
  return Math.floor(minutes/60)+" ц "+minutes%60+" мин";
}

export default async function Attendance({params,searchParams}:{
  params:Promise<{slug:string}>; searchParams:Promise<{month?:string}>
}) {
  const {slug} = await params;
  const shop = await dashboardShop(slug);
  const {month} = await searchParams;
  const selected = typeof month==="string" && monthPattern.test(month)
    ? month : local.format().slice(0,7);
  const [staff,history] = await Promise.all([roster(shop.id),historyForMonth(shop.id,selected)]);
  const action = record.bind(null,slug);
  const totals = new Map<string,number>();
  for (const h of history) totals.set(h.name,(totals.get(h.name) ?? 0)+h.ended-h.started);
  return <div className="space-y-6">
    <h1 className="text-3xl font-bold">Цаг бүртгэл</h1>
    <p>Улаанбаатарын цаг · Ажиллаж байгаа {staff.filter(s=>s.shift).length} / {staff.length}</p>
    <form action={action} className="card flex flex-wrap gap-3 p-5">
      <input className="field min-w-0 flex-1" name="name" required pattern=".*\S.*" maxLength={80}
        placeholder="Ажилтны нэр, код" aria-label="Ажилтны нэр, код"/>
      <button className="btn btn-gradient" name="action" value="add">Ажилтан нэмэх</button>
      <p className="w-full text-sm muted-text">Ижил нэртэй ажилтнуудыг кодоор ялгана уу.</p>
    </form>
    {staff.map(s=><form key={s.id} action={action} className="card flex flex-wrap items-center justify-between gap-3 p-4">
      <input type="hidden" name="id" value={s.shift ?? s.id}/>
      <div className="wrap-anywhere"><strong>{s.name}</strong>
        <p className="text-sm muted-text">{s.started ? "Ирсэн · "+local.format(s.started) : "Ээлж эхлээгүй"}</p>
      </div>
      <button className="btn btn-ghost" name="action" value={s.shift?"out":"in"}>{s.shift?"Явсан":"Ирсэн"}</button>
    </form>)}
    <h2 className="text-xl font-bold">Сарын тайлан</h2>
    <form className="flex flex-wrap gap-3">
      <input className="field max-w-52" type="month" name="month" aria-label="Тайлангийн сар" defaultValue={selected}/>
      <button className="btn btn-ghost">Харах</button>
    </form>
    {history.length>0 && <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
      <strong>{totals.size} ажилтан · {history.length} ээлж · {duration([...totals.values()].reduce((a,b)=>a+b,0))}</strong>
      <a className="btn btn-gradient" download href={`/dashboard/${slug}/attendance/export?month=${selected}`}>CSV татах</a>
    </div>}
    <p className="text-sm muted-text">Дууссан ээлжийг эхэлсэн сараар нь тооцно. Завсарлага хасаагүй.</p>
    {!history.length && <p>Энэ сард дууссан ээлж алга.</p>}
    {[...totals].map(([name,total])=><details key={name} className="card p-4 wrap-anywhere">
      <summary className="cursor-pointer font-bold">{name} · {duration(total)}</summary>
      {history.filter(h=>h.name===name).map(h=><p key={h.id} className="mt-3 text-sm">
        {local.format(h.started)} → {local.format(h.ended)} · {duration(h.ended-h.started)}
      </p>)}
    </details>)}
  </div>;
}
