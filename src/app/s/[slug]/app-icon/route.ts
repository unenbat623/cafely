import { NextResponse, type NextRequest } from "next/server";
import { getShopBySlug, readSettings } from "@/lib/shops";
import { readableOn } from "@/lib/theme";

export const dynamic = "force-dynamic";

const esc = (s: string) => s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Дэлгүүрийн өнгө, эхний үсгээр бүтсэн апп дүрс */
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await getShopBySlug(slug);
  if (!shop) return new NextResponse("not found", { status: 404 });

  const s = await readSettings(shop.id);
  const maskable = req.nextUrl.searchParams.get("maskable") === "1";
  const letter = esc((s.brand.name.trim()[0] || "C").toUpperCase());
  const fg = readableOn(s.theme.primary);
  const scale = maskable ? 0.62 : 1;
  const radius = maskable ? 0 : 20;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${esc(s.theme.primary)}"/>
      <stop offset="1" stop-color="${esc(s.theme.accent)}"/>
    </linearGradient>
  </defs>
  <rect width="96" height="96" rx="${radius}" fill="url(#g)"/>
  <g transform="translate(48 48) scale(${scale}) translate(-48 -48)">
    <text x="48" y="48" text-anchor="middle" dominant-baseline="central"
      font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
      font-size="52" font-weight="700" fill="${fg}">${letter}</text>
  </g>
</svg>`;

  return new NextResponse(svg, {
    headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=300" },
  });
}
