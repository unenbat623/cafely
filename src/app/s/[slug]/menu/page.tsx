import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getShopBySlug, readSettings } from "@/lib/shops";
import { listCategories, listItems } from "@/lib/data";
import QrMenuView from "@/components/site/QrMenuView";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const shop = await getShopBySlug(slug);
  return { title: { absolute: shop ? `${shop.name} — Цэс` : "Цэс" } };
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
  const tableNo = Number(table) > 0 && Number(table) <= 999 ? String(Number(table)) : "";
  const shop = await getShopBySlug(slug);
  if (!shop) notFound();

  return (
    <QrMenuView
      slug={slug}
      table={tableNo}
      site={await readSettings(shop.id)}
      categories={await listCategories(shop.id, true)}
      items={await listItems(shop.id)}
    />
  );
}
