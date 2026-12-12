import { publishSettings } from "@/actions/shop";
import { get } from "@/lib/db";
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

  const draft = await get("SELECT 1 FROM site_drafts WHERE shop_id=?", [shop.id]);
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
          <div className="mx-auto w-full max-w-5xl">
            {draft && <form action={publishSettings.bind(null, slug)} className="card mb-5 flex flex-wrap items-center justify-between gap-3 p-4">
              <p className="text-sm">Сайтын өөрчлөлт ноорогт хадгалагдсан. Цэс шууд шинэчлэгдэнэ.</p>
              <button className="btn btn-gradient" type="submit">Нийтлэх</button>
            </form>}
            {children}
          </div>
        </main>
      </div>
      <ShopTabBar slug={shop.slug} newReservations={newReservations} />
    </ShopProvider>
  );
}
