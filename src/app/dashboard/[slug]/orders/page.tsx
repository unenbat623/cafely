import { dashboardShop, requireShop } from "@/lib/auth";
import { accepting, ordersFor, progress, setAccepting } from "@/lib/orders";
import { nextStage, stages, type Stage } from "@/lib/orderTypes";
import { formatPrice } from "@/lib/utils";
import { revalidatePath } from "next/cache";
import Link from "next/link";
import AutoRefresh from "@/components/platform/AutoRefresh";
import NewOrderAlert from "./NewOrderAlert";
import KitchenAlerts from "./KitchenAlerts";
import { after } from "next/server";
import { paidOrders, settleOpenOrders } from "@/lib/payments";
import { pushKey } from "@/lib/push";

async function change(slug:string,data:FormData) {
  "use server";
  const {shop} = await requireShop(slug);
  if (data.has("enabled")) {
    await setAccepting(shop.id,data.get("enabled")==="yes");
    revalidatePath("/s/"+slug+"/menu");
  } else {
    await progress(shop.id,String(data.get("id")),data.get("from") as Stage,data.get("to") as Stage);
  }
  revalidatePath("/dashboard/"+slug+"/orders");
}

const clock = new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Ulaanbaatar",timeStyle:"short"});
function waited(created:number) {
  const minutes = Math.max(0,Math.floor((Date.now()-created)/60000));
  return minutes < 1 ? "дөнгөж сая" : minutes < 60 ? minutes+" мин" : Math.floor(minutes/60)+" ц "+minutes%60+" мин";
}

export default async function Orders({params}:{params:Promise<{slug:string}>}) {
  const {slug} = await params;
  const shop = await dashboardShop(slug);
  const [enabled,orders,paid] = await Promise.all([accepting(shop.id),ordersFor(shop.id),paidOrders(shop.id)]);
  after(()=>settleOpenOrders(shop.id));
  const action = change.bind(null,slug);
  const active = orders.filter(o=>nextStage[o.status]);
  const closed = orders.filter(o=>!nextStage[o.status]);
  const buttons = {new:"Хүлээн авах",cooking:"Бэлэн болгох",ready:"Олгох",done:"",cancelled:""};
  return <div className="space-y-6">
    <AutoRefresh background/>
    <NewOrderAlert waiting={active.filter(o=>o.status==="new").length} latest={Math.max(0,...orders.map(o=>o.created))}/>
    <header className="flex flex-wrap items-center justify-between gap-4">
      <h1 className="font-display text-3xl font-bold">Хоолны захиалга</h1>
      <Link className="btn btn-ghost" href={"/s/"+slug+"/menu"}>Цэс нээх ↗</Link>
    </header>
    <KitchenAlerts slug={slug} pushKey={pushKey()}/>
    <form action={action} className="card flex flex-wrap items-center justify-between gap-4 p-5">
      <div><strong>{enabled?"Захиалга авч байна":"Захиалга түр хаалттай"}</strong>
        <p className="mt-2 text-sm muted-text">QR цэсээр ширээ болон авч явах захиалга авна. «Онлайнаар төлсөн» тэмдэггүй захиалгын төлбөрийг касс дээр авна.</p></div>
      <button name="enabled" value={enabled?"no":"yes"} className="btn btn-primary">{enabled?"Түр зогсоох":"Захиалга нээх"}</button>
    </form>
    <div className="grid grid-cols-3 gap-2">
      {(["new","cooking","ready"] as const).map((key,i)=><div key={key} className={"rounded-2xl p-3 "+["bg-orange-400/15","bg-sky-400/15","bg-emerald-400/15"][i]}>
        <p className="text-xs">{stages[key]}</p><b className="text-3xl">{active.filter(o=>o.status===key).length}</b>
      </div>)}
    </div>
    <p className="text-sm muted-text">10 секунд тутам шинэчлэгдэнэ · Эхэлж ирсэн захиалга эхэнд харагдана</p>
    {!active.length && <p className="card p-8 text-center">Одоогоор хүлээгдэж буй захиалга алга.</p>}
    <div className="grid gap-4 md:grid-cols-2">
      {active.reverse().map(o=><article key={o.id} className="card flex flex-col gap-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div><b className="font-display text-3xl tabular-nums">#{o.ticket}</b>
            <p className="mt-1 text-lg font-semibold">{o.destination==="pickup"?"Авч явах":"Ширээ "+o.destination}</p></div>
          <span className={"rounded-pill px-3 py-1 text-sm font-semibold "+{new:"bg-orange-400/15 text-orange-500",cooking:"bg-sky-400/15 text-sky-500",ready:"bg-emerald-400/15 text-emerald-500",done:"",cancelled:""}[o.status]}>{stages[o.status]}</span>
        </div>
        <p className="text-sm muted-text">{clock.format(o.created)} · {waited(o.created)}</p>
        {o.lines.map((l,i)=><p className="flex justify-between gap-2 wrap-anywhere" key={i}><span>{l.qty} × {l.name}{l.detail && <strong className="block text-sm text-brand">{l.detail}</strong>}</span><span>{formatPrice(l.qty*l.price,o.currency)}</span></p>)}
        {o.note && <p className="rounded-xl bg-orange-400/10 p-3 wrap-anywhere">{o.note}</p>}
        <strong className="mt-auto border-t border-line pt-3">Нийт {formatPrice(o.total,o.currency)}{paid.has(o.id) && <span className="ml-2 rounded-pill bg-emerald-400/15 px-3 py-1 text-sm text-emerald-500">Онлайнаар төлсөн</span>}</strong>
        <form action={action} className="space-y-2">
          <input type="hidden" name="id" value={o.id}/><input type="hidden" name="from" value={o.status}/>
          <button className="btn btn-primary w-full" name="to" value={nextStage[o.status]}>{buttons[o.status]}</button>
          <details><summary className="cursor-pointer text-sm muted-text">Цуцлах</summary>
            {paid.has(o.id) && <p className="mt-2 text-sm text-red-500">Зочин төлсөн. Цуцалбал мөнгийг нь төлбөрийн оператор эсвэл кассаар өөрөө буцаана.</p>}
            <button className="btn btn-ghost mt-2" name="to" value="cancelled">Цуцлахыг батлах</button></details>
        </form>
      </article>)}
    </div>
    <details className="card p-5"><summary className="cursor-pointer font-bold">Сүүлийн 24 цагийн дууссан захиалга · {closed.length}</summary>
      {closed.map(o=><p key={o.id} className="border-b border-line py-3 wrap-anywhere">#{o.ticket} · {stages[o.status]}{paid.has(o.id) && (o.status==="cancelled"?" · Онлайнаар төлсөн, буцаалт шаардлагатай":" · Онлайнаар төлсөн")} · {formatPrice(o.total,o.currency)} · {o.lines.map(l=>l.qty+" × "+l.name+(l.detail?" ("+l.detail+")":"")).join(", ")}</p>)}
    </details>
  </div>;
}
