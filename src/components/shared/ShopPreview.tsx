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

const DISHES = [
  { name: "Капучино", price: 7500, glyph: "☕", tag: "Эрэлттэй" },
  { name: "Латте", price: 8000, glyph: "🥛", tag: "" },
  { name: "Чизкейк", price: 11000, glyph: "🍰", tag: "Шинэ" },
];

const CHIPS = ["Бүгд", "Кофе", "Амттан", "Хоол"];

/**
 * Дэлгүүрийн сайтын жижигсгэсэн, гэхдээ жинхэнэ шиг харагдах хувилбар.
 * Landing, dashboard карт, загвар сонголт, засварлагч дөрвүүлээ үүнийг ашиглана.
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
    "--border": `color-mix(in oklab, ${theme.text} 13%, transparent)`,
  } as CSSProperties;

  const currency = data.currency ?? "₮";
  const phone = variant === "phone";
  const dishes = phone ? DISHES.slice(0, 2) : DISHES;

  return (
    <div
      className={`flex flex-col overflow-hidden ${className ?? ""}`}
      style={{ ...vars, background: "var(--bg)", color: "var(--text)", fontFamily: "var(--font-body)" }}
    >
      {/* ---------------------------------------------------------- Толгой */}
      <div
        className={`flex shrink-0 items-center justify-between border-b ${phone ? "px-3 py-2.5" : "px-4 py-3"}`}
        style={{ borderColor: "var(--border)" }}
      >
        <span className="flex min-w-0 items-center gap-2">
          <span
            className={`grid shrink-0 place-items-center rounded-full font-bold ${phone ? "h-5 w-5 text-[9px]" : "h-6 w-6 text-[10px]"}`}
            style={{
              background: "linear-gradient(140deg, var(--brand), var(--accent))",
              color: "var(--brand-fg)",
              fontFamily: "var(--font-heading)",
            }}
          >
            {data.name.slice(0, 1)}
          </span>
          <span
            className={`truncate font-bold tracking-tight ${phone ? "text-[10px]" : "text-xs"}`}
            style={{ fontFamily: "var(--font-heading)" }}
          >
            {data.name}
          </span>
        </span>

        {phone ? (
          <span className="flex flex-col gap-[3px]" aria-hidden="true">
            <span className="block h-px w-3.5" style={{ background: "var(--muted)" }} />
            <span className="block h-px w-3.5" style={{ background: "var(--muted)" }} />
            <span className="block h-px w-2.5" style={{ background: "var(--muted)" }} />
          </span>
        ) : (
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
        )}
      </div>

      {/* ------------------------------------------------------------ Hero */}
      <div
        className={`relative shrink-0 overflow-hidden ${phone ? "px-3 py-4" : "px-5 py-6"}`}
        style={
          data.image
            ? { background: `linear-gradient(to top, var(--bg) 6%, color-mix(in oklab, var(--bg) 52%, transparent)), url(${data.image}) center/cover` }
            : {
                background:
                  "radial-gradient(120% 100% at 12% 0%, color-mix(in oklab, var(--brand) 30%, transparent), transparent 60%)," +
                  "radial-gradient(90% 90% at 100% 20%, color-mix(in oklab, var(--accent) 20%, transparent), transparent 55%)," +
                  "var(--bg)",
              }
        }
      >
        <span
          className="pointer-events-none absolute inset-x-0 bottom-0 h-8"
          style={{ background: "linear-gradient(to top, var(--bg), transparent)" }}
        />

        <div className="relative">
          {data.badge ? (
            <span
              className="inline-flex items-center gap-1 rounded-full border px-2 py-[3px] text-[8px] font-medium tracking-wide backdrop-blur-sm"
              style={{ borderColor: "var(--border)", background: "color-mix(in oklab, var(--text) 8%, transparent)" }}
            >
              <span className="h-1 w-1 rounded-full" style={{ background: "var(--brand)" }} />
              {data.badge}
            </span>
          ) : null}

          <div
            className={`mt-2 font-bold leading-[1.08] tracking-tight ${phone ? "text-[15px]" : "text-2xl"}`}
            style={{ fontFamily: "var(--font-heading)" }}
          >
            {data.heroTitle || data.name}
          </div>

          {data.tagline ? (
            <div className={`mt-1.5 max-w-[26ch] leading-snug ${phone ? "text-[9px]" : "text-[10px]"}`} style={{ color: "var(--muted)" }}>
              {data.tagline}
            </div>
          ) : null}

          <div className="mt-3 flex items-center gap-1.5">
            <span
              className="rounded-full px-3 py-1.5 text-[9px] font-semibold"
              style={{
                background: "linear-gradient(120deg, var(--brand), color-mix(in oklab, var(--accent) 70%, var(--brand)))",
                color: "var(--brand-fg)",
                boxShadow: "0 8px 18px -10px var(--brand)",
              }}
            >
              Цэс үзэх
            </span>
            <span
              className="rounded-full border px-3 py-1.5 text-[9px] font-semibold backdrop-blur-sm"
              style={{ borderColor: "var(--border)" }}
            >
              Захиалах
            </span>
          </div>

          <div className="mt-3 flex items-center gap-3 text-[8px]" style={{ color: "var(--muted)" }}>
            <span className="inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: "#34d399" }} />
              Нээлттэй · 22:00 хүртэл
            </span>
            {!phone ? <span>★ 4.8 · Google</span> : null}
          </div>
        </div>
      </div>

      {/* ------------------------------------------------ Ангиллын шүүлтүүр */}
      <div className={`flex shrink-0 gap-1.5 ${phone ? "px-3 pt-2.5" : "px-5 pt-3"}`}>
        {(phone ? CHIPS.slice(0, 3) : CHIPS).map((c, i) => (
          <span
            key={c}
            className="rounded-full px-2.5 py-1 text-[8px] font-medium"
            style={
              i === 0
                ? { background: "var(--brand)", color: "var(--brand-fg)" }
                : { border: "1px solid var(--border)", color: "var(--muted)" }
            }
          >
            {c}
          </span>
        ))}
      </div>

      {/* -------------------------------------------------- Цэсний картууд */}
      <div className={`grid min-h-0 flex-1 gap-2 ${phone ? "grid-cols-2 p-3" : "grid-cols-3 p-5 pt-3"}`}>
        {dishes.map((d) => (
          <div
            key={d.name}
            className="card-q flex min-h-0 flex-col overflow-hidden"
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: "calc(var(--radius) * 0.75)",
              boxShadow: "0 2px 6px -3px rgb(0 0 0 / 0.5)",
            }}
          >
            <div className="art relative min-h-0 flex-1" style={{ aspectRatio: "4 / 3" }}>
              <span className="art-glyph">{d.glyph}</span>
              {d.tag ? (
                <span
                  className="absolute left-1.5 top-1.5 z-[2] rounded-full px-1.5 py-[2px] text-[7px] font-bold"
                  style={{ background: "var(--brand)", color: "var(--brand-fg)" }}
                >
                  {d.tag}
                </span>
              ) : null}
            </div>

            <div className="shrink-0 p-2">
              <div className="truncate text-[9px] font-semibold tracking-tight" style={{ fontFamily: "var(--font-heading)" }}>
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
