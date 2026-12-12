import type { Metadata } from "next";
import { dashboardShop } from "@/lib/auth";
import { readSettings } from "@/lib/shops";
import { listCategories, listItems } from "@/lib/data";
import MenuManager from "@/components/admin/MenuManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Цэс удирдах" };

export default async function MenuPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await dashboardShop(slug);
  const settings = await readSettings(shop.id);
  return (
    <MenuManager
      categories={await listCategories(shop.id)}
      items={await listItems(shop.id)}
      currency={settings.currency}
    />
  );
}
