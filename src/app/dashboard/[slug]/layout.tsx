import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getShopBySlug } from "@/lib/shops";
import { countNewReservations } from "@/lib/data";
import { planById } from "@/lib/plans";
import { ShopProvider } from "@/components/admin/ShopProvider";
import ShopSidebar from "@/components/dashboard/ShopSidebar";
import ShopTabBar from "@/components/dashboard/ShopTabBar";

export const dynamic = "force-dynamic";

export default async function ShopDashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await currentUser();
  if (!user) redirect("/login");

  const shop = await getShopBySlug(slug);
  if (!shop) notFound();
  if (shop.ownerId !== user.id && user.role !== "admin") redirect("/dashboard");

  const newReservations = await countNewReservations(shop.id);

  return (
    <ShopProvider value={{ slug: shop.slug, plan: shop.plan, shopName: shop.name }}>
      <div className="lg:flex">
        <ShopSidebar
          slug={shop.slug}
          shopName={shop.name}
          planName={planById(shop.plan).name}
          newReservations={newReservations}
        />
        <main className="pb-tabbar min-w-0 flex-1 px-4 pt-5 sm:px-6 lg:px-8 lg:pb-20 lg:pt-6">
          <div className="mx-auto w-full max-w-5xl">{children}</div>
        </main>
      </div>
      <ShopTabBar slug={shop.slug} newReservations={newReservations} />
    </ShopProvider>
  );
}
