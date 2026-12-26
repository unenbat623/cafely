import type { MetadataRoute } from "next";

export default function robots():MetadataRoute.Robots {
  return {
    rules:{userAgent:"*",allow:"/",disallow:["/dashboard","/admin","/api/","/login","/register","/s/*/menu/order/"]},
    sitemap:process.env.SITE_URL ? new URL("/sitemap.xml",process.env.SITE_URL).href : undefined
  };
}
