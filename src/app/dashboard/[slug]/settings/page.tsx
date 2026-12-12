import type { Metadata } from "next";
import { dashboardShop } from "@/lib/auth";
import { readSettings } from "@/lib/shops";
import { listCategories, listItems } from "@/lib/data";
import ShopSettingsPanel from "@/components/dashboard/ShopSettingsPanel";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Дэлгүүрийн тохиргоо" };

export default async function ShopSettingsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await dashboardShop(slug);
  return (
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
  );
}
