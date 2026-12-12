import type { Metadata } from "next";
import { all } from "@/lib/db";
import { dashboardShop } from "@/lib/auth";
import { readSettings } from "@/lib/shops";
import { listCategories, listItems } from "@/lib/data";
import ShopSettingsPanel from "@/components/dashboard/ShopSettingsPanel";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Дэлгүүрийн тохиргоо" };

export default async function ShopSettingsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await dashboardShop(slug);
  const invoices = await all<{plan:string;amount:number;paid_at:number|null;expires_at:number;reference:string}>(
    "SELECT plan,amount,paid_at,expires_at,reference FROM invoices WHERE shop_id=? ORDER BY expires_at DESC LIMIT 100", [shop.id]);
  return <>
    <ShopSettingsPanel
      slug={shop.slug}
      shopName={shop.name}
      plan={shop.plan}
      backup={{
        settings: await readSettings(shop.id),
        categories: await listCategories(shop.id),
        items: await listItems(shop.id),
      }}
    />
    <section className="card mt-6 p-5">
      <h2 className="mb-3 font-semibold">Нэхэмжлэхийн түүх</h2>
      {!invoices.length && <p className="text-sm muted-text">Одоогоор нэхэмжлэх байхгүй.</p>}
      {invoices.map(i => <p key={i.reference} className="break-all py-2 text-sm">
        {i.reference} · {i.plan} · {i.amount}₮ · {i.paid_at ? "Төлсөн" : i.expires_at <= new Date().getTime() ? "Хугацаа дууссан" : "Хүлээгдэж буй"}
      </p>)}
    </section>
  </>;
}
