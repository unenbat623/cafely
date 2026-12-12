import { NextResponse } from "next/server";
import { publicShop, publicSettings } from "@/lib/shops";

export const dynamic = "force-dynamic";

/** Дэлгүүр бүр өөрийн нэр, өнгөтэй "апп" болж утсанд суудаг */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await publicShop(slug);
  if (!shop) return NextResponse.json({ error: "not found" }, { status: 404 });

  const s = await publicSettings(shop);
  const base = `/s/${slug}`;

  return NextResponse.json(
    {
      id: base,
      name: `${s.brand.name} — Цэс`,
      short_name: s.brand.name.slice(0, 12),
      description: s.brand.tagline || s.hero.subtitle,
      start_url: `${base}/menu`,
      scope: base,
      display: "standalone",
      orientation: "portrait",
      background_color: s.theme.bg,
      theme_color: s.theme.bg,
      lang: "mn",
      categories: ["food", "lifestyle"],
      icons: [
        { src: `${base}/app-icon`, sizes: "any", type: "image/svg+xml", purpose: "any" },
        { src: `${base}/app-icon?maskable=1`, sizes: "any", type: "image/svg+xml", purpose: "maskable" },
      ],
      shortcuts: [
        { name: "Цэс", url: `${base}/menu` },
        { name: "Ширээ захиалах", url: `${base}#reserve` },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json; charset=utf-8", "Cache-Control": "no-store" } },
  );
}
