import Link from "next/link";
import {
  CalendarCheck, CheckCircle2, Circle, ExternalLink, Images, MapPin,
  Palette, QrCode, Sparkles, UtensilsCrossed,
} from "lucide-react";
import { dashboardShop } from "@/lib/auth";
import { readSettings } from "@/lib/shops";
import { previewProducts, listCategories, listItems, listReservations } from "@/lib/data";
import { all } from "@/lib/db";
import { planById } from "@/lib/plans";
import { formatPrice, openState } from "@/lib/utils";
import ShopPreview from "@/components/shared/ShopPreview";

export const dynamic = "force-dynamic";

export default async function ShopOverview({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await dashboardShop(slug);
  const s = await readSettings(shop.id);
  const categories = await listCategories(shop.id);
  const items = await listItems(shop.id);
  const reservations = await listReservations(shop.id);
  const activity = await all<{status:string; requests:number; guests:number}>(`SELECT status,count(*) requests,sum(guests) guests
    FROM reservations WHERE shop_id=? AND created_at>=? GROUP BY status ORDER BY requests DESC`,
    [shop.id,new Date().getTime()-30*86400000]);
  const labels:Record<string,string> = {new:"Шинэ",confirmed:"Баталгаажсан",done:"Ирсэн",cancelled:"Цуцалсан",no_show:"Ирээгүй"};
  const newRes = reservations.filter((r) => r.status === "new");
  const status = openState(s.hours);
  const plan = planById(shop.plan);
  const avg = items.length ? Math.round(items.reduce((a, i) => a + i.price, 0) / items.length) : 0;

  const checklist = [
    { done: !!s.brand.logo, label: "Лого нэмэх", href: `/dashboard/${slug}/content` },
    { done: !!s.hero.image && !s.hero.image.startsWith("/demo/"), label: "Нүүр зураг оруулах", href: `/dashboard/${slug}/content` },
    { done: !!s.contact.phone, label: "Утасны дугаар тохируулах", href: `/dashboard/${slug}/contact` },
    { done: !!(s.contact.lat && s.contact.lng), label: "Google Maps байршил", href: `/dashboard/${slug}/contact` },
    { done: items.some((i) => i.image && !i.image.startsWith("/demo/")), label: "Цэсэнд өөрийн зургаа оруулах", href: `/dashboard/${slug}/menu` },
    { done: s.gallery.some((g) => !g.url.startsWith("/demo/")), label: "Зургийн цомог үүсгэх", href: `/dashboard/${slug}/gallery` },
    { done: !!(s.social.facebook || s.social.instagram), label: "Сошиал холбоос", href: `/dashboard/${slug}/contact` },
  ];
  const doneCount = checklist.filter((c) => c.done).length;
  const progress = Math.round((doneCount / checklist.length) * 100);

  const stats = [
    { label: "Ангилал", value: categories.length, href: `/dashboard/${slug}/menu` },
    { label: "Бүтээгдэхүүн", value: `${items.length}/${plan.maxItems}`, href: `/dashboard/${slug}/menu` },
    { label: "Дууссан", value: items.filter((i) => !i.available).length, href: `/dashboard/${slug}/menu` },
    { label: "Шинэ захиалга", value: newRes.length, href: `/dashboard/${slug}/reservations` },
  ];

  const quick = [
    { href: `/dashboard/${slug}/theme`, label: "Дизайн солих", desc: "Загвар, өнгө, фонт", Icon: Palette },
    { href: `/dashboard/${slug}/menu`, label: "Цэс засах", desc: "Хоол, үнэ, зураг", Icon: UtensilsCrossed },
    { href: `/dashboard/${slug}/qr`, label: "QR код авах", desc: "Татах, хэвлэх", Icon: QrCode },
    { href: `/dashboard/${slug}/gallery`, label: "Зураг нэмэх", desc: "Орчны цомог", Icon: Images },
    { href: `/dashboard/${slug}/contact`, label: "Байршил", desc: "Газрын зураг, цаг", Icon: MapPin },
    { href: `/dashboard/${slug}/reservations`, label: "Захиалга", desc: "Ширээний хүсэлт", Icon: CalendarCheck },
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{shop.name}</h1>
          <p className="mt-1.5 flex items-center gap-2 text-sm muted-text">
            <span className={`h-2 w-2 rounded-full ${status.open ? "bg-emerald-400" : "bg-red-400"}`} />
            {status.label} · {plan.name} багц
          </p>
        </div>
        <div className="flex gap-2">
          <Link href={`/s/${slug}`} target="_blank" className="btn btn-ghost !py-2.5 text-sm">
            <ExternalLink size={15} /> Сайт
          </Link>
          <Link href={`/s/${slug}/menu`} target="_blank" className="btn btn-gradient !py-2.5 text-sm">
            <QrCode size={15} /> QR цэс
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((st) => (
          <Link key={st.label} href={st.href} className="card p-4 hover:-translate-y-0.5 hover:border-brand/60 hover:elev-2">
            <div className="font-display text-2xl font-extrabold tabular-nums text-brand sm:text-3xl">{st.value}</div>
            <div className="mt-1 text-sm muted-text">{st.label}</div>
          </Link>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_20rem] lg:items-start">
        <div className="space-y-5">
          <section className="card p-5">
            <h2 className="font-display mb-4 flex items-center gap-2 text-lg font-bold">
              <Sparkles size={18} className="text-brand" /> Хурдан үйлдэл
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {quick.map(({ href, label, desc, Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex items-start gap-3 rounded-xl border border-line p-4 transition duration-[var(--dur)] [transition-timing-function:var(--ease-out-quint)] hover:-translate-y-0.5 hover:border-brand/60 hover:elev-2"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[color-mix(in_oklab,var(--brand)_16%,transparent)] text-brand">
                    <Icon size={18} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">{label}</span>
                    <span className="mt-0.5 block text-xs muted-text">{desc}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>

          <section className="card p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Сүүлийн захиалгууд</h2>
              <Link href={`/dashboard/${slug}/reservations`} className="text-sm text-brand hover:underline">
                Бүгд →
              </Link>
            </div>
            {reservations.length === 0 ? (
              <p className="py-8 text-center text-sm muted-text">Одоогоор захиалга алга байна</p>
            ) : (
              <ul className="space-y-2">
                {reservations.slice(0, 5).map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{r.name}</span>
                      <span className="block text-xs muted-text">
                        {r.date || "—"} {r.time} · {r.guests} хүн · {r.phone}
                      </span>
                    </span>
                    {r.status === "new" ? (
                      <span className="shrink-0 rounded-pill bg-red-500 px-2 py-0.5 text-[11px] font-bold text-white">шинэ</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-5">
          <section className="card overflow-hidden p-0">
            <div className="border-b border-line px-4 py-3">
              <h2 className="font-display text-sm font-bold">Сайтын загвар</h2>
            </div>
            <div className="aspect-16/13">
              <ShopPreview
                theme={s.theme}
                variant="card"
                data={{
                  products: await previewProducts(shop.id), logo: s.brand.logo,
                  name: s.brand.name,
                  tagline: s.brand.tagline,
                  heroTitle: s.hero.title,
                  badge: s.hero.badge,
                  currency: s.currency,
                  image: s.hero.image,
                }}
                className="h-full"
              />
            </div>
          </section>

          <section className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-sm font-bold">Бэлэн байдал</h2>
              <span className="text-sm font-bold text-brand">{progress}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--text)_10%,transparent)]">
              <div
                className="h-full rounded-full bg-[linear-gradient(90deg,var(--brand),var(--accent))] transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <ul className="mt-4 space-y-1.5">
              {checklist.map((c) => (
                <li key={c.label}>
                  <Link
                    href={c.href}
                    className={`flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition hover:bg-[color-mix(in_oklab,var(--text)_6%,transparent)] ${
                      c.done ? "muted-text line-through" : ""
                    }`}
                  >
                    {c.done ? (
                      <CheckCircle2 size={15} className="shrink-0 text-emerald-400" />
                    ) : (
                      <Circle size={15} className="shrink-0 muted-text" />
                    )}
                    {c.label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="card p-5">
            <h2 className="font-display mb-3 text-sm font-bold">Цэсний тойм</h2>
            <ul className="space-y-1.5">
              {categories.map((c) => (
                <li key={c.id} className="flex items-center justify-between text-sm">
                  <span className="truncate">
                    {c.icon} {c.name}
                  </span>
                  <span className="muted-text">{items.filter((i) => i.categoryId === c.id).length}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 border-t border-line pt-3 text-sm muted-text">
              Дундаж үнэ: <strong className="text-content">{items.length ? formatPrice(avg, s.currency) : "—"}</strong>
            </p>
          </section>
        </div>
      </div>
      <section className="card space-y-3 p-5">
        <h2 className="font-display text-lg font-semibold">Захиалга · сүүлийн 30 хоног</h2>
        {!activity.length && <p className="muted-text">Энэ хугацаанд хүсэлт ирээгүй.</p>}
        {activity.map(row => <div key={row.status} className="flex flex-wrap justify-between gap-2 border-t border-line pt-3 text-sm">
          <span>{labels[row.status] ?? row.status}</span><span>{row.requests} хүсэлт · {row.guests} хүн</span>
        </div>)}
      </section>
    </div>
  );
}
