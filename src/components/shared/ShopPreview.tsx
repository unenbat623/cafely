"use client";

import type { CSSProperties } from "react";
import { themeToCssVars, type ThemeConfig } from "@/lib/theme";
import { fontStack } from "@/lib/fonts";

export type PreviewData = {
  name: string;
  tagline?: string;
  heroTitle?: string;
  badge?: string;
  currency?: string;
  image?: string;
};

/**
 * Дэлгүүрийн сайтын жижигсгэсэн хувилбар.
 * Landing, dashboard, загвар сонголт гурвуулаа үүнийг ашиглана.
 */
export default function ShopPreview({
  theme,
  data,
  variant = "desktop",
  className,
}: {
  theme: ThemeConfig;
  data: PreviewData;
  variant?: "desktop" | "phone" | "card";
  className?: string;
}) {
  const vars = {
    ...themeToCssVars(theme),
    "--font-heading": fontStack(theme.headingFont),
    "--font-body": fontStack(theme.bodyFont),
    "--border": `color-mix(in oklab, ${theme.text} 14%, transparent)`,
  } as CSSProperties;

  const currency = data.currency ?? "₮";
  const phone = variant === "phone";
  const card = variant === "card";

  return (
    <div
      className={`overflow-hidden ${className ?? ""}`}
      style={{ ...vars, background: "var(--bg)", color: "var(--text)", fontFamily: "var(--font-body)" }}
    >
      {/* Толгой */}
      <div
        className={`flex items-center justify-between border-b ${phone ? "px-3 py-2.5" : "px-4 py-3"}`}
        style={{ borderColor: "var(--border)" }}
      >
        <span className="flex min-w-0 items-center gap-2">
          <span
            className={`grid shrink-0 place-items-center rounded-full font-bold ${phone ? "h-5 w-5 text-[9px]" : "h-6 w-6 text-[10px]"}`}
            style={{ background: "var(--brand)", color: "var(--brand-fg)", fontFamily: "var(--font-heading)" }}
          >
            {data.name.slice(0, 1)}
          </span>
          <span className={`truncate font-bold ${phone ? "text-[10px]" : "text-xs"}`} style={{ fontFamily: "var(--font-heading)" }}>
            {data.name}
          </span>
        </span>
        {!phone ? (
          <span className="flex items-center gap-2.5 text-[9px]" style={{ color: "var(--muted)" }}>
            <span>Цэс</span>
            <span>Байршил</span>
            <span
              className="rounded-full px-2.5 py-1 font-semibold"
              style={{ background: "var(--brand)", color: "var(--brand-fg)" }}
            >
              Залгах
            </span>
          </span>
        ) : (
          <span className="text-[9px]" style={{ color: "var(--muted)" }}>
            ☰
          </span>
        )}
      </div>

      {/* Hero */}
      <div
        className={phone ? "px-3 py-5" : card ? "px-4 py-5" : "px-5 py-7"}
        style={{
          background: data.image
            ? `linear-gradient(to top, var(--bg) 8%, color-mix(in oklab, var(--bg) 55%, transparent)), url(${data.image}) center/cover`
            : "linear-gradient(155deg, color-mix(in oklab, var(--brand) 26%, var(--bg)), var(--bg) 62%, color-mix(in oklab, var(--accent) 16%, var(--bg)))",
        }}
      >
        {data.badge ? (
          <span
            className="inline-block rounded-full border px-2.5 py-1 text-[8px]"
            style={{ borderColor: "var(--border)" }}
          >
            {data.badge}
          </span>
        ) : null}
        <div
          className={`mt-2 font-bold leading-tight ${phone ? "text-base" : card ? "text-lg" : "text-2xl"}`}
          style={{ fontFamily: "var(--font-heading)" }}
        >
          {data.heroTitle || data.name}
        </div>
        {data.tagline ? (
          <div className={`mt-1.5 ${phone ? "text-[9px]" : "text-[10px]"}`} style={{ color: "var(--muted)" }}>
            {data.tagline}
          </div>
        ) : null}
        <div className="mt-3 flex gap-1.5">
          <span
            className="rounded-full px-3 py-1.5 text-[9px] font-semibold"
            style={{ background: "var(--brand)", color: "var(--brand-fg)" }}
          >
            Цэс үзэх
          </span>
          <span className="rounded-full border px-3 py-1.5 text-[9px] font-semibold" style={{ borderColor: "var(--border)" }}>
            Захиалах
          </span>
        </div>
      </div>

      {/* Цэсний картууд */}
      <div className={`grid gap-2 ${phone ? "grid-cols-2 p-3" : "grid-cols-3 p-4"}`}>
        {(phone ? DEMO.slice(0, 2) : DEMO).map((d) => (
          <div
            key={d.name}
            className="overflow-hidden"
            style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "calc(var(--radius) * 0.7)" }}
          >
            <div
              className="grid aspect-4/3 place-items-center text-lg"
              style={{ background: "color-mix(in oklab, var(--brand) 14%, var(--surface))" }}
            >
              {d.emoji}
            </div>
            <div className="p-2">
              <div className="truncate text-[9px] font-semibold" style={{ fontFamily: "var(--font-heading)" }}>
                {d.name}
              </div>
              <div className="mt-0.5 text-[9px] font-bold" style={{ color: "var(--brand)" }}>
                {d.price.toLocaleString()}
                {currency}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const DEMO = [
  { name: "Капучино", price: 7500, emoji: "☕" },
  { name: "Латте", price: 8000, emoji: "🥛" },
  { name: "Чизкейк", price: 11000, emoji: "🍰" },
];
