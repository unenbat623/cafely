"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, ArrowRight, Check } from "lucide-react";
import { createShopAction } from "@/actions/shop";
import type { ActionState } from "@/actions/auth";
import { DEFAULT_THEME, PRESETS, presetLayout } from "@/lib/theme";
import { slugify } from "@/lib/slug";
import ShopPreview from "@/components/shared/ShopPreview";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn btn-gradient w-full !py-3.5 disabled:opacity-60">
      {pending ? "Үүсгэж байна..." : "Дэлгүүр үүсгэх"}
      <ArrowRight size={17} />
    </button>
  );
}

export default function CreateShopForm() {
  const [state, action] = useActionState<ActionState, FormData>(createShopAction, {});
  const [name, setName] = useState("");
  const [presetId, setPresetId] = useState("espresso");
  const [tagline, setTagline] = useState("");
  const [sample, setSample] = useState(false);

  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];
  const theme = { ...DEFAULT_THEME, ...preset, ...presetLayout(preset.id), preset: preset.id };
  const slug = slugify(name) || "myshop";

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_26rem] lg:items-start">
      <form action={action} className="card space-y-5 p-6 sm:p-8">
        <input type="hidden" name="preset" value={presetId} />
        <input type="hidden" name="sample" value={sample ? "on" : "off"} />

        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">Газрын нэр *</span>
          <input
            name="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="field !text-base"
            placeholder="Aroma Coffee & Kitchen"
            autoFocus
          />
          <span className="mt-1.5 block text-xs muted-text">
            Хаяг: <span className="font-mono text-brand">/s/{slug}</span>
          </span>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">Товч уриа</span>
          <input
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            className="field"
            placeholder="Шинэхэн шарсан кофе, гэрийн амттай хоол"
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">Утас</span>
            <input name="phone" className="field" placeholder="9911 2233" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">Хаяг</span>
            <input name="address" className="field" placeholder="СБД, Их сургуулийн гудамж 12" />
          </label>
        </div>

        <div>
          <span className="mb-2.5 block text-sm font-medium">Дизайн загвар</span>
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPresetId(p.id)}
                className={`relative overflow-hidden rounded-xl border-2 p-2.5 text-left transition hover:-translate-y-0.5 ${
                  presetId === p.id ? "border-brand" : "border-line hover:border-brand/50"
                }`}
                style={{ background: p.bg, color: p.text }}
              >
                <span className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="truncate">
                    {p.emoji} {p.name}
                  </span>
                  {presetId === p.id ? <Check size={11} style={{ color: p.primary }} strokeWidth={3} /> : null}
                </span>
                <span className="mt-2 flex gap-1">
                  {[p.primary, p.accent, p.surface].map((c) => (
                    <span key={c} className="h-4 flex-1 rounded" style={{ background: c }} />
                  ))}
                </span>
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSample((v) => !v)}
          className="flex w-full items-center justify-between gap-4 rounded-xl border border-line px-4 py-3 text-left transition hover:border-brand/50"
        >
          <span>
            <span className="block text-sm font-medium">Жишээ цэс суулгах</span>
            <span className="mt-0.5 block text-xs muted-text">Зохиомол 16 бүтээгдэхүүн, үнэ зочдод шууд харагдана. Нээхээсээ өмнө заавал солино.</span>
          </span>
          <span
            className={`relative h-6 w-11 shrink-0 rounded-full transition ${
              sample ? "bg-brand" : "bg-[color-mix(in_oklab,var(--text)_18%,transparent)]"
            }`}
          >
            <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${sample ? "left-[1.375rem]" : "left-0.5"}`} />
          </span>
        </button>

        {state.error ? (
          <p className="flex items-center gap-2 rounded-xl bg-red-500/12 px-4 py-2.5 text-sm text-red-400">
            <AlertCircle size={15} /> {state.error}
          </p>
        ) : null}

        <Submit />
      </form>

      <div className="lg:sticky lg:top-24">
        <p className="mb-3 text-sm font-semibold">Урьдчилан харах</p>
        <div className="glow-border overflow-hidden rounded-2xl border border-line ring-soft">
          <div className="aspect-16/12">
            <ShopPreview
              theme={theme}
              data={{ products: sample ? undefined : [], image: sample ? undefined : "", name: name || "Таны газрын нэр", tagline: tagline || "Товч уриа энд харагдана", heroTitle: name || "Таны газрын нэр" }}
              className="h-full"
            />
          </div>
        </div>
        <p className="mt-3 text-xs muted-text">
          Дараа нь өнгө, фонт, зураг бүрийг өөрчилж болно. Энэ бол зөвхөн эхлэлийн цэг.
        </p>
      </div>
    </div>
  );
}
