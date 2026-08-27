import { notFound } from "next/navigation";
import { getShopBySlug, readSettings } from "@/lib/shops";
import { listCategories, listFeatured, listItems } from "@/lib/data";
import HomeView from "@/components/site/HomeView";

export const dynamic = "force-dynamic";

export default async function ShopHome({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await getShopBySlug(slug);
  if (!shop) notFound();

  return (
    <HomeView
      slug={slug}
      site={await readSettings(shop.id)}
      categories={await listCategories(shop.id, true)}
      items={await listItems(shop.id)}
      featured={await listFeatured(shop.id, 6)}
    />
  );
}
