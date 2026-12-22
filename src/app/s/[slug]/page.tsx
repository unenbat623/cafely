import { accepting } from "@/lib/orders";
import { notFound } from "next/navigation";
import { publicShop, publicSettings } from "@/lib/shops";
import { listCategories, listFeatured, listItems } from "@/lib/data";
import HomeView from "@/components/site/HomeView";

export const dynamic = "force-dynamic";

export default async function ShopHome({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await publicShop(slug);
  if (!shop) notFound();

  return (
    <HomeView ordersEnabled={await accepting(shop.id)}
      slug={slug}
      site={await publicSettings(shop)}
      categories={await listCategories(shop.id, true)}
      items={await listItems(shop.id, { publicOnly: true })}
      featured={await listFeatured(shop.id, 6)}
    />
  );
}
