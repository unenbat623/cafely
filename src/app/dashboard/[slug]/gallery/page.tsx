import type { Metadata } from "next";
import { getShopBySlug, readSettings } from "@/lib/shops";
import { listMedia } from "@/lib/data";
import GalleryEditor from "@/components/admin/GalleryEditor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Зургийн цомог" };

export default async function GalleryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = (await getShopBySlug(slug))!;
  return <GalleryEditor site={await readSettings(shop.id)} media={await listMedia(shop.id)} />;
}
