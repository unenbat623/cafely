import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Cafely — Монголын кафе, рестораны лавлах",
    short_name: "Cafely",
    description: "Улаанбаатарын кафе, кофе шопын байршил, цахим цэс.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#06060f",
    theme_color: "#06060f",
    lang: "mn",
    dir: "ltr",
    categories: ["business", "food", "productivity"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-maskable.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Миний дэлгүүрүүд", url: "/dashboard" },
      { name: "Шинэ дэлгүүр", url: "/dashboard/new" },
    ],
  };
}
