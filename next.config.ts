import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep dynamic shop metadata in the head before rendering the QR menu.
  htmlLimitedBots: /.*/,
  // libSQL драйверыг bundle хийхгүй, серверийн талд шууд ачаална
  serverExternalPackages: ["@libsql/client"],

  devIndicators: process.env.CAFELY_BROWSER_TEST === "1" ? false : undefined,
  experimental: { serverActions: { bodySizeLimit: "4500kb" } },
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "geolocation=(self), microphone=()" },
      { key: "Content-Security-Policy", value: "object-src 'none'; base-uri 'self'; frame-ancestors 'self'; form-action 'self'; frame-src 'self' https://www.google.com https://maps.google.com https://www.facebook.com" },
    ] }];
  },
  images: {
    // Vercel Blob дээрх зургууд (бүх <Image> unoptimized-аар ачаалагддаг ч
    // хожим optimize идэвхжүүлэхэд бэлэн байлгав)
    remotePatterns: [
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
      { protocol: "https", hostname: "**.blob.vercel-storage.com" },
    ],
  },
};

export default nextConfig;
