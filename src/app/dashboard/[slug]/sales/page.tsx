import Link from "next/link";
import { dashboardShop } from "@/lib/auth";
import { salesReport } from "@/lib/sales";
import { readSettings } from "@/lib/shops";
import { formatPrice } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Борлуулалт" };

const RANGES = { "1": "Өнөөдөр", "7": "7 хоног", "30": "30 хоног" } as const;

function Bar({ label, value, share }: { label: string; value: string; share: number }) {
  return <li className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-3 text-sm">
    <span className="tabular-nums muted-text">{label}</span>
    <span className="h-3 rounded-r bg-brand" style={{ width: `${Math.max(share * 100, share ? 1 : 0)}%` }} aria-hidden />
    <span className="tabular-nums">{value}</span>
  </li>;
}

export default async function Sales({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ days?: string }> }) {
  const { slug } = await params;
  const { days: raw } = await searchParams;
  const days = raw && Object.hasOwn(RANGES, raw) ? raw as keyof typeof RANGES : "7";
  const shop = await dashboardShop(slug);
  const { currency } = await readSettings(shop.id, true);
  const r = await salesReport(shop.id, Number(days), currency);
  const topDay = Math.max(1, ...r.byDay.map(d => d.revenue));
  const topHour = Math.max(1, ...r.byHour.map(h => h.orders));
  const money = (n: number) => formatPrice(n, currency);

  return <div className="space-y-6">
    <header>
      <h1 className="font-display text-3xl font-bold">Борлуулалт</h1>
      <p className="mt-2 text-sm muted-text">QR цэсээр ирж, «Олгосон» болсон захиалга. Кассаар шууд авсан захиалга орохгүй.</p>
    </header>
    <nav className="flex flex-wrap gap-2" aria-label="Хугацаа">
      {Object.entries(RANGES).map(([key, label]) => <Link key={key} href={"?days=" + key} aria-current={key === days ? "page" : undefined}
        className={"btn " + (key === days ? "btn-primary" : "btn-ghost")}>{label}</Link>)}
    </nav>
    <dl className="grid gap-3 sm:grid-cols-3">
      {[["Орлого", money(r.revenue)], ["Захиалга", String(r.orders)], ["Дундаж захиалга", r.orders ? money(r.revenue / r.orders) : "—"]].map(([k, v]) =>
        <div key={k} className="card p-5"><dt className="text-sm muted-text">{k}</dt><dd className="mt-1 text-2xl font-bold tabular-nums">{v}</dd></div>)}
    </dl>
    {!r.orders ? <p className="card p-8 text-center">Энэ хугацаанд олгосон захиалга алга.</p> : <>
      {r.byDay.length > 1 && <section className="card p-5"><h2 className="mb-4 font-bold">Өдрийн орлого</h2>
        <ul className="space-y-2">{r.byDay.map(d => <Bar key={d.day} label={d.day.slice(5)} value={money(d.revenue)} share={d.revenue / topDay} />)}</ul></section>}
      <section className="card p-5"><h2 className="mb-4 font-bold">Эрэлттэй бүтээгдэхүүн</h2>
        <table className="w-full text-sm"><thead><tr className="border-b border-line text-left muted-text">
          <th className="py-2 font-medium">Нэр</th><th className="py-2 text-right font-medium">Тоо</th><th className="py-2 text-right font-medium">Орлого</th></tr></thead>
          <tbody>{r.items.map((i, n) => <tr key={n} className="border-b border-line">
            <td className="py-2 wrap-anywhere">{i.name}</td><td className="py-2 text-right tabular-nums">{i.qty}</td><td className="py-2 text-right tabular-nums">{money(i.revenue)}</td></tr>)}</tbody></table></section>
      <section className="card p-5"><h2 className="mb-4 font-bold">Ачаалалтай цаг</h2>
        <ul className="space-y-2">{r.byHour.map(h => <Bar key={h.hour} label={String(h.hour).padStart(2, "0") + ":00"} value={h.orders + " захиалга"} share={h.orders / topHour} />)}</ul></section>
    </>}
  </div>;
}
