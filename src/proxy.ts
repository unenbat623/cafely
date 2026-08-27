import { NextResponse, type NextRequest } from "next/server";

/**
 * Дэд домэйн дэмжлэг: aroma.cafely.mn → /s/aroma
 * ROOT_DOMAIN тохируулаагүй бол зөвхөн /s/<slug> зам ажиллана.
 */
const ROOT = process.env.ROOT_DOMAIN || "";
const SKIP = new Set(["www", "app", "api", "admin", "dashboard", "localhost"]);

export default function proxy(req: NextRequest) {
  if (!ROOT) return NextResponse.next();

  const host = (req.headers.get("host") || "").split(":")[0].toLowerCase();
  if (host === ROOT || !host.endsWith(`.${ROOT}`)) return NextResponse.next();

  const sub = host.slice(0, -(ROOT.length + 1));
  if (!sub || SKIP.has(sub) || sub.includes(".")) return NextResponse.next();

  const { pathname, search } = req.nextUrl;
  if (pathname.startsWith("/s/") || pathname.startsWith("/api/") || pathname.startsWith("/_next")) {
    return NextResponse.next();
  }

  const url = req.nextUrl.clone();
  url.pathname = `/s/${sub}${pathname === "/" ? "" : pathname}`;
  url.search = search;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|uploads|favicon.ico).*)"],
};
