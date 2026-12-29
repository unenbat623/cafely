// The dev server compiles each route on its first visit, and the hot reload that
// follows refreshes every open page, which can wipe a half-filled form. Compile
// all routes once, before any test opens a browser page.
export default async function warmup(config) {
  const base = config.projects[0]?.use?.baseURL ?? "http://127.0.0.1:3191";
  const shop = ["", "/theme", "/content", "/orders", "/menu", "/gallery", "/contact", "/reservations", "/attendance", "/qr", "/settings", "/sales", "/payments"];
  const routes = [
    "/", "/business", "/example", "/pricing", "/robots.txt", "/sitemap.xml", "/register", "/login", "/admin", "/admin/maps",
    "/dashboard", "/dashboard/new", "/dashboard/account", ...shop.map(p => "/dashboard/warmup" + p),
    "/p/node-3886158498", "/s/warmup", "/s/warmup/menu", "/s/warmup/menu/order/00000000-0000-4000-8000-000000000000",
  ];
  for (const route of routes) await fetch(base + route, { redirect: "manual" }).catch(() => {});
}
