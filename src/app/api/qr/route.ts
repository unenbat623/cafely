import { NextResponse, type NextRequest } from "next/server";
import QRCode from "qrcode";

export const dynamic = "force-dynamic";

/** /api/qr?data=<url>&size=600&dark=%23000&light=%23fff&format=png|svg */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const data = (p.get("data") || "").slice(0, 1200);
  if (!data) return NextResponse.json({ error: "data шаардлагатай" }, { status: 400 });

  const size = Math.min(2000, Math.max(120, Number(p.get("size")) || 600));
  const margin = Math.min(8, Math.max(0, Number(p.get("margin") ?? 2)));
  const dark = sanitizeColor(p.get("dark"), "#000000");
  const light = sanitizeColor(p.get("light"), "#ffffff");
  const format = p.get("format") === "svg" ? "svg" : "png";
  const opts = { width: size, margin, errorCorrectionLevel: "M" as const, color: { dark, light } };

  try {
    if (format === "svg") {
      const svg = await QRCode.toString(data, { ...opts, type: "svg" });
      return new NextResponse(svg, {
        headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=600" },
      });
    }
    const buf = await QRCode.toBuffer(data, { ...opts, type: "png" });
    return new NextResponse(new Uint8Array(buf), {
      headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=600" },
    });
  } catch {
    return NextResponse.json({ error: "QR үүсгэж чадсангүй" }, { status: 500 });
  }
}

function sanitizeColor(value: string | null, fallback: string) {
  return value && /^#?[0-9a-fA-F]{3,8}$/.test(value) ? (value.startsWith("#") ? value : "#" + value) : fallback;
}
