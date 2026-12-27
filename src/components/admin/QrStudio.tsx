"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Copy, Download, Loader2, Printer, QrCode } from "lucide-react";
import { qrDestination } from "@/lib/qrLinks";
import { useOrigin } from "@/lib/useLang";
import { Card, ColorInput, Field, Grid, Input, Range, Select } from "./ui";

type Target = "menu" | "home" | "custom";
type Template = "minimal" | "framed" | "bold";
type LogoMode = "none" | "brand" | "emoji";

const TEMPLATES: Array<{ id: Template; name: string; hint: string }> = [
  { id: "minimal", name: "Энгийн", hint: "Цэвэрхэн, хамгийн бага бэх" },
  { id: "framed", name: "Хүрээтэй", hint: "Булангийн чимэглэлтэй" },
  { id: "bold", name: "Тод", hint: "Өнгөт толгойтой" },
];

const PER_PAGE = [1, 2, 4, 6, 8];

export default function QrStudio({
  slug,
  brandName,
  tagline,
  primary,
  canonical,
  logoUrl,
}: {
  slug: string;
  brandName: string;
  tagline: string;
  primary: string;
  canonical?: string;
  logoUrl?: string;
}) {
  const current = useOrigin();
  const origin = (canonical || current).replace(/\/+$/, "");

  const [target, setTarget] = useState<Target>("menu");
  const [custom, setCustom] = useState("");
  const [size, setSize] = useState(800);
  const [margin, setMargin] = useState(4);
  const [dark, setDark] = useState("#111111");
  const [light, setLight] = useState("#ffffff");
  const [logoMode, setLogoMode] = useState<LogoMode>("none");
  const [emoji, setEmoji] = useState("☕");

  const [template, setTemplate] = useState<Template>("framed");
  const [caption, setCaption] = useState("Цэсийг үзэхийн тулд уншуулна уу");
  const [tables, setTables] = useState(false);
  const [tableCount, setTableCount] = useState(8);
  const [perPage, setPerPage] = useState(4);

  const [selected, selectTable] = useState(0);
  const [renderedKey, setRenderedKey] = useState("");
  const [rendered, setCards] = useState<Array<{ label: string; url: string; img: string }>>([]);
  const [loading, setBusy] = useState(true);

  const baseUrl = useMemo(() => {
    if (target === "custom") return qrDestination(custom);
    return qrDestination(`${origin}/s/${slug}${target === "menu" ? "/menu" : ""}`);
  }, [target, custom, origin, slug]);

  const renderKey = JSON.stringify([baseUrl,size,margin,dark,light,tables,tableCount,logoMode,emoji,logoUrl,brandName]);
  const busy = loading || renderKey !== renderedKey;
  const cards = busy ? [] : rendered;
  const index = tables ? Math.min(selected,tableCount-1) : 0;
  const card = cards[index];
  const hasLogo = logoMode !== "none";
  const ec = hasLogo ? "H" : "M";

  const logoFor = useCallback((): Logo | null => {
    if (logoMode === "brand" && logoUrl) return { kind: "image", value: logoUrl };
    if (logoMode === "brand") return { kind: "text", value: brandName.slice(0, 1).toUpperCase() };
    if (logoMode === "emoji") return { kind: "text", value: emoji || "☕" };
    return null;
  }, [logoMode, logoUrl, brandName, emoji]);

  /* -------------------------------------------------- QR зургуудыг үүсгэх */

  useEffect(() => {
    let cancelled = false;

    const list = tables
      ? Array.from({ length: Math.min(40, Math.max(1, tableCount)) }, (_, i) => ({
          label: `Ширээ ${i + 1}`,
          url: qrDestination(baseUrl,i+1),
        }))
      : [{ label: "", url: baseUrl }];

    const timer = setTimeout(async () => {
      if (!baseUrl || list.some(item=>!item.url)) {
        setRenderedKey(renderKey);
        setCards([]);
        setBusy(false);
        return;
      }
      setBusy(true);
      try {
        const out: Array<{ label: string; url: string; img: string }> = [];
        for (const item of list) {
          const img = await renderQr(item.url, { px: size, margin, dark, light, ec, logo: logoFor() });
          if (cancelled) return;
          out.push({ ...item, img });
        }
        if (!cancelled) setCards(out);
      } catch {
        if (!cancelled) {
          setCards([]);
          toast.error("QR үүсгэсэнгүй. Өнгөний ялгаа болон холбоосоо шалгана уу.");
        }
      } finally {
        if (!cancelled) { setRenderedKey(renderKey); setBusy(false); }
      }
    }, 260);

    return () => { clearTimeout(timer); cancelled = true; };
  }, [baseUrl, size, margin, dark, light, ec, tables, tableCount, logoFor, renderKey]);

  /* -------------------------------------------------------------- Үйлдэл */

  const downloadPng = () => {
    const first = card;
    if (!first) return;
    const a = document.createElement("a");
    a.href = first.img;
    a.download = `qr-${slug}${first.label ? "-" + first.label.replace(/\s+/g, "-").toLowerCase() : ""}.png`;
    a.click();
  };

  const downloadSvg = async () => {
    if (!card) return;
    const p = new URLSearchParams({ data: card.url, size: String(size), margin: String(margin), dark, light, ec, format: "svg" });
    const res = await fetch(`/api/qr?${p}`);
    if (!res.ok) return toast.error("Татаж чадсангүй");
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `qr-${slug}${tables ? "-"+(index+1) : ""}.svg`;
    a.click();
    URL.revokeObjectURL(a.href);
    if (hasLogo) toast.info("SVG хувилбарт голын лого ороогүй — PNG-г ашиглана уу");
  };

  const cols = perPage === 1 ? 1 : perPage <= 4 ? 2 : 2;
  const rows = Math.ceil(perPage / cols);

  return (
    <div className="space-y-5">
      <header className="no-print">
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">QR код үүсгэх</h1>
        <p className="mt-1.5 text-sm muted-text">
          Ширээн дээр тавих QR код, картаа энд бэлдэж, шууд хэвлэнэ. Зочин уншуулмагц таны цэс нээгдэнэ.
        </p>
      </header>

      <div className="no-print grid gap-5 lg:grid-cols-[1fr_22rem] lg:items-start">
        <div className="space-y-5">
          <Card title="Хаашаа очих вэ" desc="QR уншуулсан хүн энэ хаяг руу орно">
            <Grid cols={2}>
              <Field label="Хуудас">
                <Select value={target} onChange={(e) => setTarget(e.target.value as Target)}>
                  <option value="menu">Цэсний хуудас (санал болгоно)</option>
                  <option value="home">Дэлгүүрийн нүүр хуудас</option>
                  <option value="custom">Өөр холбоос</option>
                </Select>
              </Field>
              <Field label="Холбоос">
                <Input
                  value={target === "custom" ? custom : baseUrl}
                  onChange={(e) => setCustom(e.target.value)}
                  disabled={target !== "custom"}
                  placeholder="https://..."
                />
              </Field>
            </Grid>
            {target==="custom" && custom && !baseUrl && <p role="alert" className="mt-2 text-sm">HTTP эсвэл HTTPS холбоос оруулна уу.</p>}
            {baseUrl && ["localhost","127.0.0.1","[::1]"].includes(new URL(baseUrl).hostname) &&
              <p className="mt-3 text-sm text-brand">Туршилтын хаяг. Өөр утаснаас нээгдэхгүй тул хэвлэхээс өмнө нийтийн домэйноо тохируулна уу.</p>}
          </Card>

          <Card title="QR-ийн харагдац">
            <Grid cols={2}>
              <ColorInput label="QR-ийн өнгө" value={dark} onChange={setDark} />
              <ColorInput label="Дэвсгэр" value={light} onChange={setLight} />
            </Grid>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <Range label="Нягтрал" value={size} onChange={setSize} min={300} max={2000} step={50} suffix="px" />
              <Range label="Хүрээний зай" value={margin} onChange={setMargin} min={4} max={6} />
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Голын тэмдэг" hint="Лого тавихад алдаа засах түвшин автоматаар өснө">
                <Select value={logoMode} onChange={(e) => setLogoMode(e.target.value as LogoMode)}>
                  <option value="brand">{logoUrl ? "Дэлгүүрийн лого" : "Нэрний эхний үсэг"}</option>
                  <option value="emoji">Эможи</option>
                  <option value="none">Байхгүй</option>
                </Select>
              </Field>
              {logoMode === "emoji" ? (
                <Field label="Эможи">
                  <Input value={emoji} maxLength={4} onChange={(e) => setEmoji(e.target.value)} className="text-center text-lg" />
                </Field>
              ) : null}
            </div>

            {dark === light ? (
              <p className="mt-4 rounded-xl bg-amber-500/12 px-4 py-2.5 text-sm text-amber-400">
                QR болон дэвсгэрийн өнгө ижил байна — уншигдахгүй.
              </p>
            ) : null}
          </Card>

          <Card title="Хэвлэх карт">
            <span className="mb-2 block text-sm font-medium">Загвар</span>
            <div className="grid grid-cols-3 gap-2.5">
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTemplate(t.id)}
                  className={`rounded-xl border-2 p-3 text-left transition active:scale-[0.98] ${
                    template === t.id ? "border-brand bg-[color-mix(in_oklab,var(--brand)_10%,transparent)]" : "border-line hover:border-brand/50"
                  }`}
                >
                  <span className="block text-sm font-semibold">{t.name}</span>
                  <span className="mt-0.5 block text-[11px] muted-text">{t.hint}</span>
                </button>
              ))}
            </div>

            <div className="mt-5">
              <Field label="Картан дээрх бичиг">
                <Input value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={60} />
              </Field>
            </div>

            <button
              type="button"
              aria-pressed={tables}
              onClick={() => setTables((v) => !v)}
              className="mt-4 flex w-full items-center justify-between gap-4 rounded-xl border border-line px-4 py-3 text-left transition hover:border-brand/50"
            >
              <span>
                <span className="block text-sm font-medium">Ширээ бүрт тусдаа QR</span>
                <span className="mt-0.5 block text-xs muted-text">
                  Холбоост ширээний дугаар нэмэгдэнэ (?table=3) — дараа нь захиалга хаанаас ирснийг мэдэх боломжтой
                </span>
              </span>
              <span
                className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                  tables ? "bg-brand" : "bg-[color-mix(in_oklab,var(--text)_18%,transparent)]"
                }`}
              >
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${tables ? "left-[1.375rem]" : "left-0.5"}`} />
              </span>
            </button>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {tables ? (
                <Field label="Ширээний тоо" hint="Дээд тал нь 40">
                  <Input
                    type="number"
                    min={1}
                    max={40}
                    value={tableCount}
                    onChange={(e) => setTableCount(Math.min(40, Math.max(1, Math.trunc(Number(e.target.value)) || 1)))}
                  />
                </Field>
              ) : null}
              <Field label="A4 хуудсанд хэдэн карт">
                <Select value={perPage} onChange={(e) => setPerPage(Number(e.target.value))}>
                  {PER_PAGE.map((n) => (
                    <option key={n} value={n}>
                      {n} ширхэг
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          </Card>
        </div>

        {/* ------------------------------------------------ Урьдчилан харах */}
        <div className="space-y-4 lg:sticky lg:top-24">
          <Card title="Урьдчилан харах" desc={tables ? `${cards.length} карт бэлэн` : undefined}>
            {tables && <Field label="Татах ширээ">
              <Select value={index} onChange={e=>selectTable(Number(e.target.value))}>
                {Array.from({length:tableCount},(_,i)=><option key={i} value={i}>Ширээ {i+1}</option>)}
              </Select>
            </Field>}
            <div className="relative mx-auto max-w-[17rem]">
              {busy ? (
                <div className="grid aspect-3/4 place-items-center rounded-2xl border border-line">
                  <Loader2 className="animate-spin muted-text" />
                </div>
              ) : card ? (
                <QrCard
                  template={template}
                  brandName={brandName}
                  tagline={tagline}
                  caption={caption}
                  primary={primary}
                  light={light}
                  img={card.img}
                  label={card.label}
                />
              ) : (
                <div className="grid aspect-3/4 place-items-center rounded-2xl border border-line muted-text">
                  <QrCode size={40} />
                </div>
              )}
            </div>
            <p className="mt-3 break-all text-center text-xs muted-text">{card?.url || (busy ? "QR бэлтгэж байна…" : "Холбоос болон өнгөө шалгана уу")}</p>
          </Card>

          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={downloadPng} disabled={busy || !cards.length} className="btn btn-gradient !py-3 text-sm disabled:opacity-50">
              <Download size={15} /> PNG
            </button>
            <button type="button" onClick={downloadSvg} disabled={busy || !cards.length} className="btn btn-ghost !py-3 text-sm disabled:opacity-50">
              <Download size={15} /> SVG
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              disabled={busy || !cards.length}
              className="btn btn-ghost col-span-2 !py-3 text-sm disabled:opacity-50"
            >
              <Printer size={15} /> {tables ? `${cards.length} карт хэвлэх` : "Карт хэвлэх"}
            </button>
            <button
              type="button"
              disabled={!card}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(card.url);
                  toast.success("Холбоос хуулагдлаа");
                } catch { window.prompt("Холбоос хуулах", card.url); }
              }}
              className="btn btn-ghost col-span-2 !py-3 text-sm"
            >
              <Copy size={15} /> Холбоос хуулах
            </button>
          </div>

          <p className="rounded-xl border border-line p-3 text-xs muted-text">
            💡 Хэвлэхдээ «Background graphics» тохиргоог асаагаарай. Интернэтэд байршуулсны дараа жинхэнэ
            домэйноороо QR-ээ дахин үүсгэнэ — код дотроо холбоос агуулдаг тул хаяг өөрчлөгдвөл шинэчлэх шаардлагатай.
          </p>
        </div>
      </div>

      {/* ---------------------------------------------------- Хэвлэх хуудас */}
      <div className="qr-sheet" aria-hidden="true">
        <div className="qr-grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
          {cards.map((c, i) => (
            <div key={i} className="qr-cell" style={{ height: `calc((277mm - ${(rows - 1) * 6}mm) / ${rows})` }}>
              <QrCard
                template={template}
                brandName={brandName}
                tagline={tagline}
                caption={caption}
                primary={primary}
                light={light}
                img={c.img}
                label={c.label}
                print
              />
            </div>
          ))}
        </div>
      </div>

      <style>{`
        .qr-sheet { display: none; }
        @media print {
          body * { visibility: hidden !important; }
          .qr-sheet, .qr-sheet * { visibility: visible !important; }
          .qr-sheet {
            display: block !important;
            position: absolute;
            inset: 0;
            width: 100%;
            background: #fff;
          }
          .qr-grid { display: grid; gap: 6mm; }
          .qr-cell { break-inside: avoid; page-break-inside: avoid; }
          @page { size: A4; margin: 10mm; }
        }
      `}</style>
    </div>
  );
}

/* --------------------------------------------------------------- Картууд */

function QrCard({
  template,
  brandName,
  tagline,
  caption,
  primary,
  light,
  img,
  label,
  print = false,
}: {
  template: Template;
  brandName: string;
  tagline: string;
  caption: string;
  primary: string;
  light: string;
  img: string;
  label?: string;
  print?: boolean;
}) {
  const frame =
    template === "bold"
      ? { border: `2px solid ${primary}`, background: "#fff" }
      : template === "framed"
        ? { border: `2px solid ${primary}`, background: light }
        : { border: "1px solid #e5e5e5", background: "#fff" };

  return (
    <div
      className="flex h-full w-full flex-col overflow-hidden rounded-2xl text-center"
      style={{ ...frame, color: "#111" }}
    >
      {template === "bold" ? (
        <div className="px-3 py-2" style={{ background: primary, color: readable(primary) }}>
          <p className={`font-bold leading-tight ${print ? "text-[11pt]" : "text-sm"}`}>{brandName}</p>
          {tagline ? <p className={`opacity-80 ${print ? "text-[7pt]" : "text-[10px]"}`}>{tagline}</p> : null}
        </div>
      ) : (
        <div className="px-3 pt-3">
          <p className={`font-bold leading-tight ${print ? "text-[11pt]" : "text-sm"}`} style={{ color: primary }}>
            {brandName}
          </p>
          {tagline ? <p className={`opacity-60 ${print ? "text-[7pt]" : "text-[10px]"}`}>{tagline}</p> : null}
        </div>
      )}

      <div className="relative flex min-h-0 flex-1 items-center justify-center p-3">
        {template === "framed" ? <Corners color={primary} /> : null}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img} alt="QR" className="h-full max-h-full w-auto max-w-full object-contain" />
      </div>

      <div className="px-3 pb-3">
        {label ? (
          <p
            className={`mx-auto mb-1.5 w-fit rounded-full px-3 py-0.5 font-bold ${print ? "text-[8pt]" : "text-[11px]"}`}
            style={{ background: primary, color: readable(primary) }}
          >
            {label}
          </p>
        ) : null}
        <p className={`font-medium leading-snug ${print ? "text-[8pt]" : "text-[11px]"}`}>{caption}</p>
      </div>
    </div>
  );
}

function Corners({ color }: { color: string }) {
  const base = "absolute h-4 w-4";
  return (
    <>
      <span className={`${base} left-1 top-1 border-l-2 border-t-2`} style={{ borderColor: color }} />
      <span className={`${base} right-1 top-1 border-r-2 border-t-2`} style={{ borderColor: color }} />
      <span className={`${base} bottom-1 left-1 border-b-2 border-l-2`} style={{ borderColor: color }} />
      <span className={`${base} bottom-1 right-1 border-b-2 border-r-2`} style={{ borderColor: color }} />
    </>
  );
}

/* ------------------------------------------------------ QR + лого зурах */

type Logo = { kind: "image"; value: string } | { kind: "text"; value: string };

async function renderQr(
  text: string,
  opts: { px: number; margin: number; dark: string; light: string; ec: string; logo: Logo | null },
): Promise<string> {
  const params = new URLSearchParams({
    data: text,
    size: String(opts.px),
    margin: String(opts.margin),
    dark: opts.dark,
    light: opts.light,
    ec: opts.ec,
  });
  const res = await fetch(`/api/qr?${params}`);
  if (!res.ok) throw new Error("qr");
  const blob = await res.blob();
  const bitmap = await createImageBitmap(blob);

  const px = opts.px;
  const canvas = document.createElement("canvas");
  canvas.width = px;
  canvas.height = px;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.drawImage(bitmap, 0, 0, px, px);
  bitmap.close?.();

  if (opts.logo) {
    const box = px * 0.24;
    const pad = box * 1.18;
    const x = (px - pad) / 2;
    ctx.fillStyle = opts.light;
    roundRect(ctx, x, x, pad, pad, pad * 0.24);
    ctx.fill();

    if (opts.logo.kind === "image") {
      try {
        const img = await loadImage(opts.logo.value);
        const r = box * 0.5;
        ctx.save();
        ctx.beginPath();
        ctx.arc(px / 2, px / 2, r, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(img, px / 2 - r, px / 2 - r, r * 2, r * 2);
        ctx.restore();
      } catch {
        drawText(ctx, "☕", px, box);
      }
    } else {
      drawText(ctx, opts.logo.value, px, box);
    }
  }

  return canvas.toDataURL("image/png");
}

function drawText(ctx: CanvasRenderingContext2D, text: string, px: number, box: number) {
  ctx.fillStyle = "#111111";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `600 ${Math.round(box * 0.78)}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
  ctx.fillText(text, px / 2, px / 2 + box * 0.04);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function readable(hex: string) {
  const c = hex.replace("#", "");
  const full = c.length === 3 ? c.split("").map((x) => x + x).join("") : c;
  const n = parseInt(full.slice(0, 6) || "000000", 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.45 ? "#101010" : "#ffffff";
}
