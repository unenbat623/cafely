import type { Metadata } from "next";
import { getShopBySlug, readSettings } from "@/lib/shops";
import ContentEditor from "@/components/admin/ContentEditor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Агуулга" };

export default async function ContentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = (await getShopBySlug(slug))!;
  return <ContentEditor site={await readSettings(shop.id)} />;
}
