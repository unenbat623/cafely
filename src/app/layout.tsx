import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import { Toaster } from "sonner";
import "@fontsource-variable/comfortaa/index.css";
import "@fontsource-variable/cormorant-garamond/index.css";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/lora/index.css";
import "@fontsource-variable/manrope/index.css";
import "@fontsource-variable/montserrat/index.css";
import "@fontsource-variable/nunito/index.css";
import "@fontsource-variable/oswald/index.css";
import "@fontsource-variable/playfair-display/index.css";
import "@fontsource-variable/rubik/index.css";
import "./globals.css";
import { FONT_CLASSNAMES, fontStack } from "@/lib/fonts";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  title: {
    default: "Cafely — Ресторан, кофе шопын вэб сайт бүтээгч",
    template: "%s · Cafely",
  },
  description:
    "Ресторан, кофе шопууд минутын дотор өөрийн вэб сайт, QR цэстэй болно. 12 бэлэн дизайн, өөрийн өнгө, фонт, Google Maps, ширээний захиалга.",
  keywords: "ресторан вэб сайт, кофе шоп сайт, QR цэс, menu, Монгол, дэлгүүр үүсгэх",
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Cafely", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
  openGraph: {
    type: "website",
    locale: "mn_MN",
    title: "Cafely — Ресторан, кофе шопын вэб сайт бүтээгч",
    description: "Кодгүйгээр өөрийн ресторан, кофе шопын вэб сайт, QR цэсээ 5 минутад үүсгэ.",
  },
};

export const viewport: Viewport = {
  themeColor: "#06060f",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const PLATFORM_FONTS: CSSProperties = {
  "--font-heading": fontStack("Inter"),
  "--font-body": fontStack("Inter"),
} as CSSProperties;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html data-scroll-behavior="smooth" lang="mn" className={FONT_CLASSNAMES} style={PLATFORM_FONTS} suppressHydrationWarning>
      <body className="min-h-svh antialiased">
        {children}
        <Toaster
          position="top-center"
          richColors
          toastOptions={{
            style: { background: "var(--surface)", color: "var(--text)", border: "1px solid var(--border)" },
          }}
        />
      </body>
    </html>
  );
}
