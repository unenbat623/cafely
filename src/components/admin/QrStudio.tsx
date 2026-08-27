"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Copy, Download, Printer, QrCode } from "lucide-react";
import { useOrigin } from "@/lib/useLang";
import { Card, ColorInput, Field, Grid, Input, Range, Select } from "./ui";

type Target = "menu" | "home" | "custom";

export default function QrStudio({
  slug,
  brandName,
  tagline,
  primary,
}: {
  slug: string;
  brandName: string;
  tagline: string;
  primary: string;
}) {
  const origin = useOrigin();
  const [target, setTarget] = useState<Target>("menu");
  const [custom, setCustom] = useState("");
  const [size, setSize] = useState(600);
  const [margin, setMargin] = useState(2);
  const [dark, setDark] = useState("#111111");
  const [light, setLight] = useState("#ffffff");
  const [caption, setCaption] = useState("Цэсийг үзэхийн тулд уншуулна уу");

  const url = useMemo(() => {
    if (target === "custom") return custom;
    return `${origin}/s/${slug}${target === "menu" ? "/menu" : ""}`;
  }, [target, custom, origin, slug]);

  const qrSrc = useMemo(() => {
    if (!url) return "";
    const p = new URLSearchParams({
      data: url,
      size: String(size),
      margin: String(margin),
      dark,
      light,
    });
    return `/api/qr?${p.toString()}`;
  }, [url, size, margin, dark, light]);

  const download = async (format: "png" | "svg") => {
    const res = await fetch(`${qrSrc}&format=${format}`);
    if (!res.ok) {
      toast.error("Татаж чадсангүй");
      return;
    }
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `qr-${slug}-${target}.${format}`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="space-y-5">
      <header className="no-print">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">QR код</h1>
        <p className="mt-1 text-sm muted-text">
          Ширээн дээр тавих QR код үүсгээд хэвлэнэ. Уншуулсан хүн шууд таны цэсийг харна.
        </p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[1fr_22rem] lg:items-start">
        <Card title="Тохиргоо" desc="Өнгө, хэмжээ, хаягаа сонгоно">
          <Grid cols={2}>
            <Field label="Хаана очих">
              <Select value={target} onChange={(e) => setTarget(e.target.value as Target)}>
                <option value="menu">QR цэсний хуудас</option>
                <option value="home">Дэлгүүрийн нүүр хуудас</option>
                <option value="custom">Өөр холбоос</option>
              </Select>
            </Field>
            <Field label="Холбоос">
              <Input
                value={target === "custom" ? custom : url}
                onChange={(e) => setCustom(e.target.value)}
                disabled={target !== "custom"}
                placeholder="https://..."
              />
            </Field>
          </Grid>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <ColorInput label="QR-ийн өнгө" value={dark} onChange={setDark} />
            <ColorInput label="Дэвсгэр" value={light} onChange={setLight} />
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Range label="Хэмжээ" value={size} onChange={setSize} min={200} max={1600} step={20} suffix="px" />
            <Range label="Хүрээний зай" value={margin} onChange={setMargin} min={0} max={8} />
          </div>

          <div className="mt-4">
            <Field label="Хэвлэх картан дээрх бичиг">
              <Input value={caption} onChange={(e) => setCaption(e.target.value)} />
            </Field>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" onClick={() => download("png")} className="btn btn-primary !py-2.5 text-sm">
              <Download size={15} /> PNG татах
            </button>
            <button type="button" onClick={() => download("svg")} className="btn btn-ghost !py-2.5 text-sm">
              <Download size={15} /> SVG татах
            </button>
            <button type="button" onClick={() => window.print()} className="btn btn-ghost !py-2.5 text-sm">
              <Printer size={15} /> Карт хэвлэх
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(url);
                toast.success("Холбоос хуулагдлаа");
              }}
              className="btn btn-ghost !py-2.5 text-sm"
            >
              <Copy size={15} /> Холбоос хуулах
            </button>
          </div>

          <p className="mt-4 rounded-[calc(var(--radius)*0.5)] border border-line p-3 text-xs muted-text">
            💡 Утаснаас нээхийн тулд компьютер, утас хоёр нэг Wi-Fi сүлжээнд байх ёстой. Интернэтэд байршуулсны дараа
            жинхэнэ домэйноороо QR-ээ дахин үүсгээрэй — код нь дотроо холбоос агуулдаг тул хаяг өөрчлөгдвөл шинэчлэх шаардлагатай.
          </p>
        </Card>

        <div className="space-y-4">
          <Card title="Урьдчилан харах">
            <div className="grid place-items-center rounded-[calc(var(--radius)*0.6)] border border-line p-4" style={{ background: light }}>
              {qrSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qrSrc} alt="QR" className="h-auto w-full max-w-[260px]" />
              ) : (
                <QrCode size={64} className="muted-text" />
              )}
            </div>
            <p className="mt-3 break-all text-center text-xs muted-text">{url}</p>
          </Card>

          {/* Хэвлэх карт */}
          <div className="print-card mx-auto w-full max-w-[260px] rounded-2xl border-2 p-6 text-center" style={{ borderColor: primary, background: "#fff", color: "#111" }}>
            <p className="text-lg font-bold" style={{ color: primary }}>
              {brandName}
            </p>
            <p className="mt-1 text-[11px] opacity-70">{tagline}</p>
            {qrSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qrSrc} alt="QR" className="mx-auto my-4 h-auto w-full" />
            ) : null}
            <p className="text-xs font-medium">{caption}</p>
          </div>
        </div>
      </div>

      <style>{`
        @media print {
          body * { visibility: hidden; }
          .print-card, .print-card * { visibility: visible; }
          .print-card { position: fixed; inset: 0; margin: auto; width: 80mm; height: fit-content; }
        }
      `}</style>
    </div>
  );
}
