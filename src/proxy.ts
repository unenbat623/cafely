import { NextResponse, type NextRequest } from "next/server";

/**
 * Дэд домэйн дэмжлэг: aroma.cafely.mn → /s/aroma
 * ROOT_DOMAIN тохируулаагүй бол зөвхөн /s/<slug> зам ажиллана.
 */
const ROOT = process.env.ROOT_DOMAIN || "";
const SKIP = new Set(["www", "app", "api", "admin", "dashboard", "localhost"]);

function shopDestination(req: NextRequest) {
  if (!ROOT) return null;

  const host = (req.headers.get("host") || "").split(":")[0].toLowerCase();
  if (host === ROOT || !host.endsWith(`.${ROOT}`)) return null;

  const sub = host.slice(0, -(ROOT.length + 1));
  if (!sub || SKIP.has(sub) || sub.includes(".")) return null;

  const { pathname, search } = req.nextUrl;
  if (pathname.startsWith("/s/") || pathname.startsWith("/api/") || pathname.startsWith("/_next")) {
    return null;
  }

  const url = req.nextUrl.clone();
  url.pathname = `/s/${sub}${pathname === "/" ? "" : pathname}`;
  url.search = search;
  return url;
}

export default function proxy(req: NextRequest) {
  const dest = shopDestination(req);
  const headers = new Headers(req.headers);
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const policy = [
    "object-src 'none'", "base-uri 'self'", "frame-ancestors 'self'", "form-action 'self'",
    "frame-src 'self' https://www.google.com https://maps.google.com https://www.facebook.com",
    // The map draws in a worker it creates from its own script.
    "worker-src 'self' blob:",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  ].join("; ");
  headers.set("content-security-policy",policy);
  headers.set("x-nonce",nonce);
  const options = {request:{headers}};
  const response = dest ? NextResponse.rewrite(dest,options) : NextResponse.next(options);
  response.headers.set("Content-Security-Policy",policy);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|uploads|favicon.ico).*)"],
};
