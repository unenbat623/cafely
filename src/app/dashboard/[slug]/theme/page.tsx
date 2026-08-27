import type { Metadata } from "next";
import { getShopBySlug, readSettings } from "@/lib/shops";
import ThemeEditor from "@/components/admin/ThemeEditor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Дизайн & өнгө" };

export default async function ThemePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = (await getShopBySlug(slug))!;
  return <ThemeEditor site={await readSettings(shop.id)} />;
}
