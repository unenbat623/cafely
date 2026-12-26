import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, ExternalLink, Plus, QrCode, Settings2, Store } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { listShopsByOwner, readSettings } from "@/lib/shops";
import { previewProducts, countItems, countNewReservations } from "@/lib/data";
import { planById } from "@/lib/plans";
import ShopPreview from "@/components/shared/ShopPreview";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Миний дэлгүүрүүд" };

export default async function DashboardHome() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const shops = await listShopsByOwner(user.id);

  const cards = await Promise.all(
    shops.map(async (shop) => ({
      shop,
      settings: await readSettings(shop.id),
      products: await previewProducts(shop.id),
      items: await countItems(shop.id),
      news: await countNewReservations(shop.id),
      plan: planById(shop.plan),
    })),
  );

  return (
    <main className="container-x py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold">Миний дэлгүүрүүд</h1>
          <p className="mt-1.5 text-sm muted-text">
            {shops.length ? `${shops.length} дэлгүүр` : "Одоогоор дэлгүүр байхгүй байна"}
          </p>
        </div>
        <Link href="/dashboard/new" className="btn btn-gradient">
          <Plus size={16} /> Шинэ дэлгүүр
        </Link>
      </header>

      {shops.length === 0 ? (
        <div className="card mt-10 flex flex-col items-center px-6 py-20 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-2xl bg-[color-mix(in_oklab,var(--brand)_16%,transparent)] text-brand">
            <Store size={28} />
          </span>
          <h2 className="font-display mt-6 text-xl font-bold">Эхний дэлгүүрээ үүсгэе</h2>
          <p className="mt-2 max-w-sm text-sm muted-text">
            Газрынхаа нэрийг бичээд дизайн загвараа сонгоход л хангалттай. Цэс бэлэн орж ирнэ.
          </p>
          <Link href="/dashboard/new" className="btn btn-gradient mt-7">
            <Plus size={16} /> Дэлгүүр үүсгэх
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map(({ shop, settings, products, items, news, plan }) => {
            return (
              <article key={shop.id} className="card group overflow-hidden hover:-translate-y-1 hover:border-brand/50 hover:elev-3">
                <div className="relative aspect-16/10 overflow-hidden border-b border-line">
                  <ShopPreview
                    theme={settings.theme}
                    variant="card"
                    data={{
                      products, logo: settings.brand.logo,
                      name: settings.brand.name,
                      tagline: settings.brand.tagline,
                      heroTitle: settings.hero.title,
                      currency: settings.currency,
                      image: settings.hero.image,
                    }}
                    className="h-full"
                  />
                  {news > 0 ? (
                    <span className="absolute right-3 top-3 rounded-pill bg-red-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-lg">
                      {news} шинэ захиалга
                    </span>
                  ) : null}
                </div>

                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display truncate text-lg font-bold">{shop.name}</h3>
                      <p className="truncate text-xs muted-text">/s/{shop.slug}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-pill px-2.5 py-1 text-[10px] font-bold uppercase ${
                        shop.plan === "free"
                          ? "bg-[color-mix(in_oklab,var(--text)_10%,transparent)] muted-text"
                          : "bg-[linear-gradient(100deg,var(--brand),var(--accent))] text-white"
                      }`}
                    >
                      {plan.name}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center gap-4 text-xs muted-text">
                    <span>{items} бүтээгдэхүүн</span>
                    <span>·</span>
                    <span>{settings.theme.preset} загвар</span>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2">
                    <Link href={`/dashboard/${shop.slug}`} className="btn btn-gradient flex-1 !py-2.5 text-sm">
                      <Settings2 size={15} /> Удирдах
                    </Link>
                    <Link href={`/s/${shop.slug}`} target="_blank" className="btn btn-ghost !px-3 !py-2.5" title="Сайт үзэх">
                      <ExternalLink size={15} />
                    </Link>
                    <Link href={`/dashboard/${shop.slug}/qr`} className="btn btn-ghost !px-3 !py-2.5" title="QR код">
                      <QrCode size={15} />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}

          <Link
            href="/dashboard/new"
            className="card grid min-h-64 place-items-center border-dashed p-8 text-center transition hover:-translate-y-1 hover:border-brand/60"
          >
            <span>
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-[color-mix(in_oklab,var(--brand)_16%,transparent)] text-brand">
                <Plus size={22} />
              </span>
              <span className="mt-4 block font-semibold">Шинэ дэлгүүр нэмэх</span>
              <span className="mt-1 block text-xs muted-text">Салбар эсвэл өөр газар</span>
            </span>
          </Link>
        </div>
      )}

      <section className="card mt-10 flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h3 className="font-display font-bold">Тусламж хэрэгтэй юу?</h3>
          <p className="mt-1 text-sm muted-text">Загвар сонгох, QR хэвлэх зэрэг зааврыг нүүр хуудаснаас үзээрэй.</p>
        </div>
        <Link href="/business#how" className="btn btn-ghost !py-2.5 text-sm">
          Заавар үзэх <ArrowUpRight size={15} />
        </Link>
      </section>
    </main>
  );
}
