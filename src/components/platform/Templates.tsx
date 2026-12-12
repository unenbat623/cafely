"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowUpRight, Check } from "lucide-react";
import { DEFAULT_THEME, PRESETS, presetLayout } from "@/lib/theme";
import ShopPreview from "@/components/shared/ShopPreview";

const DATA = {
  name: "Aroma Coffee",
  tagline: "Шинэхэн шарсан кофе",
  heroTitle: "Өдрийг сайхан кофеор",
};

export default function Templates() {
  const [active, setActive] = useState(PRESETS[0].id);
  const preset = PRESETS.find((p) => p.id === active) ?? PRESETS[0];
  const theme = { ...DEFAULT_THEME, ...preset, ...presetLayout(preset.id), preset: preset.id };

  return (
    <section id="templates" className="section-pad relative overflow-hidden">
      <div className="orb orb-b float-y right-[-12rem] top-20 h-96 w-96 opacity-20" />
      <div className="container-x relative">
        <div className="mx-auto max-w-2xl text-center">
          <span className="eyebrow">Дизайн загвар</span>
          <h2 className="font-display mt-5 text-3xl font-extrabold uppercase leading-tight sm:text-5xl">
            Нэг товшилтоор <span className="gradient-text">бүтэн шинэ төрх</span>
          </h2>
          <p className="mt-4 text-base leading-relaxed muted-text">
            12 бэлэн загвараас сонгоод, дараа нь өнгө, фонт бүрийг өөрийн брэндэд тааруулж болно.
          </p>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1fr_22rem] lg:items-start">
          {/* Том урьдчилан харах */}
          <motion.div
            key={preset.id}
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45 }}
            className="glow-border order-2 overflow-hidden rounded-2xl border border-line elev-3 ring-soft lg:order-1"
          >
            <div className="flex items-center justify-between border-b border-line bg-surface px-4 py-2.5">
              <span className="flex items-center gap-2 text-sm font-semibold">
                <span className="text-base">{preset.emoji}</span> {preset.name}
              </span>
              <div className="flex items-center gap-3">
                <span className="flex gap-1">
                  {[preset.primary, preset.accent, preset.surface, preset.muted].map((c) => (
                    <span key={c} className="h-4 w-4 rounded-full border border-line" style={{ background: c }} />
                  ))}
                </span>
                <Link
                  href={`/register?preset=${preset.id}`}
                  className="btn btn-gradient !px-3.5 !py-2 text-xs"
                >
                  Энэ загвараар эхлэх <ArrowUpRight size={13} />
                </Link>
              </div>
            </div>
            <div className="aspect-16/10">
              <ShopPreview theme={theme} data={DATA} className="h-full" />
            </div>
          </motion.div>

          {/* Сонголтууд */}
          <div className="order-1 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:order-2 lg:grid-cols-2">
            {PRESETS.map((p) => {
              const on = p.id === active;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActive(p.id)}
                  className={`group relative overflow-hidden rounded-xl border p-3 text-left transition duration-[var(--dur)] [transition-timing-function:var(--ease-out-quint)] hover:-translate-y-0.5 hover:elev-2 active:scale-[0.98] ${
                    on ? "border-brand elev-2" : "border-line hover:border-brand/50"
                  }`}
                  style={{ background: p.bg, color: p.text }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold">
                      {p.emoji} {p.name}
                    </span>
                    {on ? <Check size={13} style={{ color: p.primary }} /> : null}
                  </div>
                  <div className="mt-2.5 flex gap-1">
                    {[p.primary, p.accent, p.surface, p.muted].map((c) => (
                      <span key={c} className="h-4 flex-1 rounded" style={{ background: c }} />
                    ))}
                  </div>
                  <div className="mt-2 truncate text-[10px] opacity-90">{p.headingFont}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
