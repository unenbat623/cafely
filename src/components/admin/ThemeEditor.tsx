"use client";

import { useState, useTransition, type CSSProperties } from "react";
import { toast } from "sonner";
import { Check, RefreshCw } from "lucide-react";
import { saveSettings } from "@/actions/shop";
import { PRESETS, presetLayout, themeToCssVars, type ThemeConfig } from "@/lib/theme";
import { FONT_OPTIONS, fontStack } from "@/lib/fonts";
import type { SiteSettings } from "@/lib/types";
import { useDraft } from "@/lib/useDraft";
import { useShopSlug } from "./ShopProvider";
import { Card, ColorInput, Field, Grid, Range, SaveBar, Select } from "./ui";

export default function ThemeEditor({ site }: { site: SiteSettings }) {
  const [width, setWidth] = useState(1280);
  const slug = useShopSlug();
  const { draft, update, dirty, commit, setDraft } = useDraft<ThemeConfig>(site.theme);
  const [, startTransition] = useTransition();

  const applyPreset = (id: string) => {
    const p = PRESETS.find((x) => x.id === id);
    if (!p) return;
    setDraft((d) => ({
      ...d,
      ...presetLayout(p.id),
      preset: p.id,
      mode: p.mode,
      primary: p.primary,
      accent: p.accent,
      bg: p.bg,
      surface: p.surface,
      text: p.text,
      muted: p.muted,
      headingFont: p.headingFont,
      bodyFont: p.bodyFont,
    }));
  };

  const save = async () => {
    const res = await saveSettings(slug, { theme: draft });
    if (res.error) {
      toast.error(res.error);
      return;
    }
    commit(draft);
    toast.success("Загвар хадгалагдлаа");
    startTransition(() => {});
  };

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Загвар & өнгө</h1>
        <p className="mt-1 text-sm muted-text">Өөрийн газарт тохирсон өнгө, фонт, байрлалыг сонгоно уу.</p>
      </header>

      <Card title="Бэлэн загварууд" desc="Нэг товшилтоор бүх өнгө, фонт солигдоно">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {PRESETS.map((p) => {
            const active = draft.preset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                className={`relative overflow-hidden rounded-[calc(var(--radius)*0.8)] border-2 p-3 text-left transition hover:-translate-y-0.5 ${
                  active ? "border-brand" : "border-line"
                }`}
                style={{ background: p.bg, color: p.text }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">
                    {p.emoji} {p.name}
                  </span>
                  {active ? <Check size={15} style={{ color: p.primary }} /> : null}
                </div>
                <div className="mt-3 flex gap-1.5">
                  {[p.primary, p.accent, p.surface, p.muted].map((c) => (
                    <span key={c} className="h-6 flex-1 rounded-md" style={{ background: c }} />
                  ))}
                </div>
                <div className="mt-3 text-[11px] opacity-70">{p.headingFont}</div>
              </button>
            );
          })}
        </div>
      </Card>

      <Card title="Өнгөний тохиргоо" desc="Бэлэн загварыг өөрийн брэндэд тааруулж болно">
        <Grid cols={3}>
          <ColorInput label="Үндсэн (brand)" value={draft.primary} onChange={(v) => update((d) => void (d.primary = v))} />
          <ColorInput label="Онцлох (accent)" value={draft.accent} onChange={(v) => update((d) => void (d.accent = v))} />
          <ColorInput label="Дэвсгэр" value={draft.bg} onChange={(v) => update((d) => void (d.bg = v))} />
          <ColorInput label="Карт" value={draft.surface} onChange={(v) => update((d) => void (d.surface = v))} />
          <ColorInput label="Текст" value={draft.text} onChange={(v) => update((d) => void (d.text = v))} />
          <ColorInput label="Бүдэг текст" value={draft.muted} onChange={(v) => update((d) => void (d.muted = v))} />
        </Grid>
        <div className="mt-4">
          <Field label="Өнгөний горим">
            <Select value={draft.mode} onChange={(e) => update((d) => void (d.mode = e.target.value as "light" | "dark"))}>
              <option value="dark">Бараан (dark)</option>
              <option value="light">Цайвар (light)</option>
            </Select>
          </Field>
        </div>
      </Card>

      <Card title="Фонт" desc="Бүх фонт кирилл үсэг дэмжинэ">
        <Grid cols={2}>
          <Field label="Гарчгийн фонт">
            <Select
              value={draft.headingFont}
              onChange={(e) => update((d) => void (d.headingFont = e.target.value))}
              style={{ fontFamily: fontStack(draft.headingFont) }}
            >
              {FONT_OPTIONS.map((f) => (
                <option key={f.name} value={f.name}>
                  {f.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Үндсэн текстийн фонт">
            <Select
              value={draft.bodyFont}
              onChange={(e) => update((d) => void (d.bodyFont = e.target.value))}
              style={{ fontFamily: fontStack(draft.bodyFont) }}
            >
              {FONT_OPTIONS.map((f) => (
                <option key={f.name} value={f.name}>
                  {f.name}
                </option>
              ))}
            </Select>
          </Field>
        </Grid>
        <div className="mt-4 rounded-[calc(var(--radius)*0.6)] border border-line p-5">
          <p className="text-2xl font-bold" style={{ fontFamily: fontStack(draft.headingFont) }}>
            Шинэхэн шарсан кофе
          </p>
          <p className="mt-2 text-sm muted-text" style={{ fontFamily: fontStack(draft.bodyFont) }}>
            Өдөр бүр шинээр бэлтгэсэн амттан, найрсаг үйлчилгээ. The quick brown fox jumps over the lazy dog.
          </p>
        </div>
      </Card>

      <Card title="Байрлал & хэлбэр">
        <Grid cols={2}>
          <Field label="Нүүр дэлгэцийн загвар">
            <Select value={draft.heroStyle} onChange={(e) => update((d) => void (d.heroStyle = e.target.value as ThemeConfig["heroStyle"]))}>
              <option value="image">Том зурагтай (image)</option>
              <option value="split">Хоёр талт (split)</option>
              <option value="minimal">Энгийн (minimal)</option>
            </Select>
          </Field>
          <Field label="Цэсний харагдац">
            <Select value={draft.menuLayout} onChange={(e) => update((d) => void (d.menuLayout = e.target.value as ThemeConfig["menuLayout"]))}>
              <option value="grid">Хүснэгт — зурагтай карт</option>
              <option value="list">Жагсаалт — жижиг зурагтай</option>
              <option value="compact">Нягт — зураггүй</option>
            </Select>
          </Field>
        </Grid>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <Range label="Булангийн дугуйрал" value={draft.radius} onChange={(v) => update((d) => void (d.radius = v))} min={0} max={36} suffix="px" />
          <Range label="Хуудасны өргөн" value={draft.container} onChange={(v) => update((d) => void (d.container = v))} min={960} max={1600} step={20} suffix="px" />
          <Range label="Нүүр зургийн өндөр" value={draft.heroHeight} onChange={(v) => update((d) => void (d.heroHeight = v))} min={40} max={100} suffix="%" />
          <Range label="Зургийн бараан давхарга" value={draft.heroOverlay} onChange={(v) => update((d) => void (d.heroOverlay = v))} min={0} max={95} suffix="%" />
        </div>
      </Card>

      <Card title="Урьдчилан харах" desc="Өнгө, фонтын жишээ">
        <div className="mb-4 flex flex-wrap gap-2">
          {[390, 768, 1280].map(size => <button key={size} type="button" aria-pressed={width === size}
            className={width === size ? "btn btn-primary" : "btn btn-ghost"} onClick={() => setWidth(size)}>{size}px</button>)}
        </div>
        <div className="mx-auto" style={{ maxWidth: width }}><Preview theme={draft} site={site} /></div>
      </Card>

      <SaveBar
        dirty={dirty}
        onSave={save}
        extra={
          <button type="button" onClick={() => applyPreset("espresso")} className="btn btn-ghost !py-2.5 text-sm">
            <RefreshCw size={15} /> Анхны загвар
          </button>
        }
      />
    </div>
  );
}

function Preview({ theme, site }: { theme: ThemeConfig; site: SiteSettings }) {
  const vars = {
    ...themeToCssVars(theme),
    "--font-heading": fontStack(theme.headingFont),
    "--font-body": fontStack(theme.bodyFont),
    "--border": "color-mix(in oklab, " + theme.text + " 14%, transparent)",
  } as CSSProperties;

  return (
    <div className="overflow-hidden rounded-[calc(var(--radius)*0.8)] border border-line" style={vars}>
      <div style={{ background: "var(--bg)", color: "var(--text)", fontFamily: "var(--font-body)" }}>
        <div className="flex items-center justify-between border-b px-5 py-3.5" style={{ borderColor: "var(--border)" }}>
          <span className="flex items-center gap-2">
            <span
              className="grid h-8 w-8 place-items-center rounded-full text-sm font-bold"
              style={{ background: "var(--brand)", color: "var(--brand-fg)", fontFamily: "var(--font-heading)" }}
            >
              {site.brand.name.slice(0, 1)}
            </span>
            <span className="text-sm font-bold" style={{ fontFamily: "var(--font-heading)" }}>
              {site.brand.name}
            </span>
          </span>
          <span className="flex items-center gap-3 text-xs" style={{ color: "var(--muted)" }}>
            <span>Цэс</span>
            <span>Байршил</span>
            <span
              className="rounded-full px-3 py-1.5 text-[11px] font-semibold"
              style={{ background: "var(--brand)", color: "var(--brand-fg)" }}
            >
              Залгах
            </span>
          </span>
        </div>

        <div className="px-5 py-8" style={{ background: "linear-gradient(160deg, color-mix(in oklab, var(--brand) 22%, var(--bg)), var(--bg) 65%)" }}>
          <span
            className="inline-block rounded-full border px-3 py-1 text-[11px]"
            style={{ borderColor: "var(--border)" }}
          >
            {site.hero.badge || "Улаанбаатар"}
          </span>
          <h3 className="mt-3 text-2xl font-bold sm:text-3xl" style={{ fontFamily: "var(--font-heading)" }}>
            {site.hero.title || site.brand.name}
          </h3>
          <p className="mt-2 max-w-md text-sm" style={{ color: "var(--muted)" }}>
            {site.hero.subtitle || site.brand.tagline}
          </p>
          <div className="mt-5 flex gap-2">
            <span
              className="rounded-full px-4 py-2 text-xs font-semibold"
              style={{ background: "var(--brand)", color: "var(--brand-fg)" }}
            >
              {site.hero.ctaPrimary || "Цэс үзэх"}
            </span>
            <span className="rounded-full border px-4 py-2 text-xs font-semibold" style={{ borderColor: "var(--border)" }}>
              {site.hero.ctaSecondary || "Захиалах"}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 p-5">
          {["Капучино", "Латте", "Чизкейк"].map((n, i) => (
            <div
              key={n}
              className="overflow-hidden"
              style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)" }}
            >
              <div
                className="aspect-4/3 grid place-items-center text-2xl"
                style={{ background: "color-mix(in oklab, var(--brand) 14%, var(--surface))" }}
              >
                {["☕", "🥛", "🍰"][i]}
              </div>
              <div className="p-3">
                <div className="text-xs font-semibold" style={{ fontFamily: "var(--font-heading)" }}>
                  {n}
                </div>
                <div className="mt-1 text-xs font-bold" style={{ color: "var(--brand)" }}>
                  {[7500, 8000, 11000][i].toLocaleString()}
                  {site.currency}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
