import { accepting } from "@/lib/orders";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { publicShop, publicSettings } from "@/lib/shops";
import { listCategories, listItems } from "@/lib/data";
import QrMenuView from "@/components/site/QrMenuView";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const shop = await publicShop(slug);
  return { title: { absolute: shop ? `${shop.name} — Цэс` : "Цэс" }, alternates:{canonical:"/s/"+slug+"/menu"} };
}

export default async function ShopMenu({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ table?: string }>;
}) {
  const { slug } = await params;
  const { table } = await searchParams;
  const tableNo = typeof table === "string" && /^[1-9]\d{0,2}$/.test(table) ? table : "";
  const shop = await publicShop(slug);
  if (!shop) notFound();

  const [enabled,site,categories,items] = await Promise.all([
    accepting(shop.id),publicSettings(shop),listCategories(shop.id,true),listItems(shop.id,{publicOnly:true})
  ]);
  return (
    <QrMenuView enabled={enabled}
      slug={slug}
      table={tableNo}
      site={site}
      categories={categories}
      items={items}
    />
  );
}
