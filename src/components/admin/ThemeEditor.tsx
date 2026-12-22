"use client";

import { useState, useTransition } from "react";
import ShopPreview, { type PreviewProduct } from "@/components/shared/ShopPreview";
import { toast } from "sonner";
import { Check, RefreshCw } from "lucide-react";
import { saveSettings } from "@/actions/shop";
import { PRESETS, presetLayout, type ThemeConfig } from "@/lib/theme";
import { FONT_OPTIONS, fontStack } from "@/lib/fonts";
import type { SiteSettings } from "@/lib/types";
import { useDraft } from "@/lib/useDraft";
import { useShopSlug } from "./ShopProvider";
import { Card, ColorInput, Field, Grid, Range, SaveBar, Select } from "./ui";

export default function ThemeEditor({ site, products }: { site: SiteSettings; products: PreviewProduct[] }) {
  const [width, setWidth] = useState(1280);
  const [sample, setSample] = useState(products.length === 0);
  const slug = useShopSlug();
  const { ready, draft, update, dirty, commit, setDraft } = useDraft<ThemeConfig>(site.theme);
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
    <fieldset disabled={!ready} aria-busy={!ready} className="min-w-0 space-y-5">
      <header>
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Загвар & өнгө</h1>
        <p className="mt-1 text-sm muted-text">Өөрийн газарт тохирсон өнгө, фонт, байрлалыг сонгоно уу.</p>
      </header>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 xl:sticky xl:top-20">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Урьдчилан харах</h2>
          <div className="flex gap-1">
            {[390,768,1280].map(size => <button key={size} type="button" aria-pressed={width === size}
              className={`btn !px-3 !py-2 text-xs ${width === size ? "btn-primary" : "btn-ghost"}`}
              onClick={() => setWidth(size)}>{size === 390 ? "Утас" : size === 768 ? "Таблет" : "Компьютер"}</button>)}
          </div>
        </div>
        <div className="mx-auto overflow-hidden rounded-xl border border-line" style={{maxWidth:width === 1280 ? "100%" : width === 768 ? "85%" : 390}}>
          <ShopPreview className={width === 390 ? "h-[480px]" : width === 768 ? "h-[420px]" : "h-[380px]"}
            variant={width === 390 ? "phone" : "desktop"} theme={draft}
            data={{name:site.brand.name, logo:site.brand.logo, tagline:site.hero.subtitle || site.brand.tagline,
              heroTitle:site.hero.title, badge:site.hero.badge, image:sample ? undefined : site.hero.image,
              currency:sample ? "₮" : site.currency, products:sample ? undefined : products}} />
        </div>
        <label className="mt-3 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={sample} onChange={e => setSample(e.target.checked)} />
          Жишээ зураг, цэсээр харах
        </label>
        <p className="mt-2 text-xs muted-text">{sample
          ? "Жишээ зураг, бүтээгдэхүүн таны сайтад хадгалагдахгүй."
          : "Нүүр хэсэг, цэсний тойм. Хадгалаад нийтлэхэд өөрчлөлт зочдод харагдана."}</p>
      </div>
      <Card title="Бэлэн загварууд" desc="Өнгө, фонт, нүүр хэсэг, цэсний байрлал солигдоно">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-2">
          {PRESETS.map((p) => {
            const active = draft.preset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={active} onClick={() => applyPreset(p.id)}
                className={`relative overflow-hidden rounded-[calc(var(--radius)*0.8)] border-2 p-3 text-left transition hover:-translate-y-0.5 ${
                  active ? "border-brand" : "border-line"
                }`}
                style={{ background: p.bg, color: p.text }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold" style={{fontFamily:fontStack(p.headingFont)}}>
                    {p.name}
                  </span>
                  {active ? <Check size={15} style={{ color: p.primary }} /> : null}
                </div>
                <div className="mt-2 flex gap-1">
                  {[p.primary, p.accent, p.surface, p.muted].map((c) => (
                    <span key={c} className="h-2 flex-1 rounded-md" style={{ background: c }} />
                  ))}
                </div>

              </button>
            );
          })}
        </div>
      </Card>

      </div>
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

      <SaveBar
        dirty={dirty}
        onSave={save}
        extra={
          <button type="button" onClick={() => applyPreset("espresso")} className="btn btn-ghost !py-2.5 text-sm">
            <RefreshCw size={15} /> Анхны загвар
          </button>
        }
      />
    </fieldset>
  );
}
