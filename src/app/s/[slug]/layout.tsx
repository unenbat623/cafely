import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import { notFound } from "next/navigation";
import { publicShop, publicSettings } from "@/lib/shops";
import { themeToCssVars } from "@/lib/theme";
import { fontStack } from "@/lib/fonts";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const shop = await publicShop(slug);
  if (!shop) return { title: "Олдсонгүй" };
  const s = await publicSettings(shop);
  const title = s.seo.title || `${s.brand.name} — ${s.brand.tagline}`;
  const description = s.seo.description || s.hero.subtitle || s.brand.tagline;

  return {
    title: { absolute: title },
    description,
    keywords: s.seo.keywords,
    openGraph: {
      title,
      description,
      type: "website",
      locale: "mn_MN",
      images: s.hero.image ? [{ url: s.hero.image }] : undefined,
    },
    icons: {
      icon: s.brand.logo || `/s/${slug}/app-icon`,
      // iPhone does not accept the SVG made by app-icon.
      apple: s.brand.logo || "/apple-touch-icon.png",
    },
    manifest: `/s/${slug}/manifest`,
    appleWebApp: {
      capable: true,
      title: s.brand.name,
      statusBarStyle: s.theme.mode === "dark" ? "black-translucent" : "default",
    },
    alternates: { canonical: `/s/${slug}` },
  };
}

export async function generateViewport({ params }: { params: Promise<{ slug: string }> }): Promise<Viewport> {
  const { slug } = await params;
  const shop = await publicShop(slug);
  const bg = shop ? (await publicSettings(shop)).theme.bg : "#06060f";
  return { themeColor: bg, width: "device-width", initialScale: 1, viewportFit: "cover" };
}

export default async function ShopSiteLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const shop = await publicShop(slug);
  if (!shop || shop.status !== "active") notFound();
  const s = await publicSettings(shop);

  const vars = {
    ...themeToCssVars(s.theme),
    "--font-heading": fontStack(s.theme.headingFont),
    "--font-body": fontStack(s.theme.bodyFont),
    "--border": `color-mix(in oklab, ${s.theme.text} 14%, transparent)`,
    "--surface-2": `color-mix(in oklab, ${s.theme.surface} 88%, ${s.theme.text})`,
    colorScheme: s.theme.mode,
    background: "var(--bg)",
    color: "var(--text)",
    fontFamily: "var(--font-body)",
  } as CSSProperties;

  return (
    <div style={vars} className="min-h-svh">
      {children}
    </div>
  );
}
