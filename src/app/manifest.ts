import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Cafely — Ресторан & кофе шопын вэб сайт бүтээгч",
    short_name: "Cafely",
    description: "Ресторан, кофе шопууд минутын дотор өөрийн вэб сайт, QR цэстэй болно.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#06060f",
    theme_color: "#06060f",
    lang: "mn",
    dir: "ltr",
    categories: ["business", "food", "productivity"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-maskable.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Миний дэлгүүрүүд", url: "/dashboard" },
      { name: "Шинэ дэлгүүр", url: "/dashboard/new" },
    ],
  };
}
