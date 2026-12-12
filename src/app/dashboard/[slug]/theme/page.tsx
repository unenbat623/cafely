import { previewProducts } from "@/lib/data";
import type { Metadata } from "next";
import { dashboardShop } from "@/lib/auth";
import { readSettings } from "@/lib/shops";
import ThemeEditor from "@/components/admin/ThemeEditor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Дизайн & өнгө" };

export default async function ThemePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await dashboardShop(slug);
  return <ThemeEditor products={await previewProducts(shop.id)} site={await readSettings(shop.id)} />;
}
