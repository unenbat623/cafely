import type { Metadata } from "next";
import { dashboardShop } from "@/lib/auth";
import { readSettings } from "@/lib/shops";
import QrStudio from "@/components/admin/QrStudio";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "QR код" };

export default async function QrPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await dashboardShop(slug);
  const s = await readSettings(shop.id);
  return (
    <QrStudio
      canonical={process.env.SITE_URL}
      slug={slug}
      brandName={s.brand.name}
      tagline={s.brand.tagline}
      primary={s.theme.primary}
      logoUrl={s.brand.logo}
    />
  );
}
