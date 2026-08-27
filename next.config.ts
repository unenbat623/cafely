import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // libSQL драйверыг bundle хийхгүй, серверийн талд шууд ачаална
  serverExternalPackages: ["@libsql/client"],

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
