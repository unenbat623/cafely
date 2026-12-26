"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import { Camera, Check, ImagePlus, Link2, Loader2, Save, Sparkles, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { importImageFromUrl, uploadImage } from "@/actions/media";
import { prepareImage, prettyBytes } from "@/lib/imageCompress";
import { useShopSlug } from "./ShopProvider";
import StockPicker from "./StockPicker";
import type { MediaFile } from "@/lib/types";

/* --------------------------------------------------------------- Layout */

export function Card({
  title,
  desc,
  children,
  actions,
}: {
  title?: string;
  desc?: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <section className="card p-5 sm:p-6">
      {title ? (
        <header className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold">{title}</h2>
            {desc ? <p className="mt-1 text-sm muted-text">{desc}</p> : null}
          </div>
          {actions}
        </header>
      ) : null}
      {children}
    </section>
  );
}

export function Grid({ cols = 2, children }: { cols?: 1 | 2 | 3; children: React.ReactNode }) {
  const c = cols === 1 ? "" : cols === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3";
  return <div className={`grid gap-4 ${c}`}>{children}</div>;
}

/* --------------------------------------------------------------- Fields */

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-xs muted-text">{hint}</span> : null}
    </label>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`field ${props.className ?? ""}`} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`field resize-y ${props.className ?? ""}`} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`field ${props.className ?? ""}`} />;
}

export function Toggle({
  checked,
  onChange,
  label,
  desc,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  desc?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 rounded-[calc(var(--radius)*0.55)] border border-line px-4 py-3 text-left transition hover:border-brand/50"
    >
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {desc ? <span className="mt-0.5 block text-xs muted-text">{desc}</span> : null}
      </span>
      <span
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
          checked ? "bg-brand" : "bg-[color-mix(in_oklab,var(--text)_18%,transparent)]"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${checked ? "left-[1.375rem]" : "left-0.5"}`}
        />
      </span>
    </button>
  );
}

export function ColorInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : "#000000"}
          onChange={(e) => onChange(e.target.value)}
          className="h-11 w-14 shrink-0 cursor-pointer rounded-[calc(var(--radius)*0.4)] border border-line bg-transparent p-1"
          aria-label={label}
        />
        <input value={value} onChange={(e) => onChange(e.target.value)} className="field font-mono text-sm uppercase" />
      </div>
    </div>
  );
}

export function Range({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  suffix = "",
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="muted-text font-mono text-xs">
          {value}
          {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--brand)]"
      />
    </div>
  );
}

/* ------------------------------------------------------------ Save bar */

export function SaveBar({
  onSave,
  dirty,
  extra,
}: {
  onSave: () => Promise<void> | void;
  dirty: boolean;
  extra?: React.ReactNode;
}) {
  const [pending, start] = useTransition();
  return (
    <div className="sticky z-30 mt-6" style={{ bottom: "calc(var(--tabbar-h) + env(safe-area-inset-bottom, 0px) + 0.75rem)" }}>
      <div className="glass flex items-center justify-between gap-4 rounded-card border border-line p-3 shadow-lg">
        <span className="pl-2 text-sm muted-text">
          {dirty ? "Хадгалаагүй өөрчлөлт байна" : "Бүх өөрчлөлт хадгалагдсан"}
        </span>
        <div className="flex items-center gap-2">
          {extra}
          <button
            type="button"
            disabled={pending}
            onClick={() => start(async () => { await onSave(); })}
            className="btn btn-primary disabled:opacity-60"
          >
            {pending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            Хадгалах
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------- Image picker */

export function ImagePicker({
  value,
  onChange,
  label = "Зураг",
  aspect = "aspect-16/9",
  round = false,
  hint,
  searchHint,
  onBusy,
}: {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  aspect?: string;
  round?: boolean;
  hint?: string;
  searchHint?: string;
  onBusy?: (busy:boolean)=>void;
}) {
  const slug = useShopSlug();
  const fileRef = useRef<HTMLInputElement>(null);
  const camRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState("");
  const [libOpen, setLibOpen] = useState(false);
  const [stockOpen, setStockOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [urlOpen, setUrlOpen] = useState(false);
  const [url, setUrl] = useState("");

  const lock = useRef(false);
  const [failure,setFailure]=useState("");
  const fail=(message:string)=>{ setFailure(message);toast.error(message); };
  async function perform(job:()=>Promise<void>) {
    if (lock.current) return;
    lock.current=true;
    onBusy?.(true);
    setFailure("");
    try { await job(); }
    catch { fail("Зураг хадгалж чадсангүй. Сүлжээгээ шалгаад дахин оролдоно уу."); }
    finally { setBusy(""); lock.current=false; onBusy?.(false); }
  }
  const send = async (file: File) => {
    if (!file.size || file.size>32*1024*1024) return fail("Хоосон эсвэл 32 MB-аас том файл байна.");
    if (/svg/i.test(file.type) || /\.svg$/i.test(file.name)) return fail("SVG дэмжихгүй. JPG, PNG эсвэл WebP зураг сонгоно уу.");
    setBusy("Бэлдэж байна...");
    const prepared = await prepareImage(file);
    if (!prepared.converted && prepared.reason === "decode") {
      setBusy("");
      fail(
        /heic|heif/i.test(file.type + file.name)
          ? "iPhone-ийн HEIC зургийг энэ хөтөч уншиж чадсангүй. Утасны Тохиргоо → Камер → Формат → «Most Compatible» болгоод дахин оролдоно уу."
          : "Энэ файлыг зураг болгож уншиж чадсангүй",
      );
      return;
    }

    if (prepared.file.size > 4*1024*1024) return fail("Шахсаны дараа 4 MB-аас том байна. Жижиг зураг сонгоно уу.");
    setBusy(`Байршуулж байна · ${prettyBytes(prepared.file.size)}`);
    const fd = new FormData();
    fd.set("shopSlug", slug);
    fd.set("file", prepared.file);
    const res = await uploadImage(fd);
    setBusy("");

    if (res.ok) {
      onChange(res.file.url);
      toast.success(
        prepared.converted
          ? `Зураг байршлаа · ${prettyBytes(file.size)} → ${prettyBytes(prepared.file.size)}`
          : "Зураг байршлаа",
      );
    } else {
      fail(res.error);
    }
  };

  const fromUrl = async () => {
    if (!url.trim()) return;
    setBusy("Татаж байна...");
    const res = await importImageFromUrl(slug, url);
    setBusy("");
    if (res.ok) {
      onChange(res.file.url);
      setUrl("");
      setUrlOpen(false);
      toast.success("Холбоосоос татаж хадгаллаа");
    } else {
      fail(res.error);
    }
  };

  const pickFirstImage = (files: FileList | File[] | null | undefined) => {
    const list = files ? Array.from(files) : [];
    const img = list.find((f) => f.type.startsWith("image/")) ?? list[0];
    if (img) void perform(()=>send(img));
  };

  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium">{label}</span>

      <div
        tabIndex={0}
        onPaste={(e) => {
          const files = Array.from(e.clipboardData?.files ?? []);
          if (files.length) {
            e.preventDefault();
            pickFirstImage(files);
            return;
          }
          const text = e.clipboardData?.getData("text")?.trim();
          if (text && /^https?:\/\//i.test(text)) {
            e.preventDefault();
            setUrl(text);
            setUrlOpen(true);
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          pickFirstImage(e.dataTransfer?.files);
        }}
        className={`relative ${aspect} ${round ? "mx-auto max-w-40 rounded-full" : "rounded-[calc(var(--radius)*0.6)]"} overflow-hidden border-2 border-dashed outline-none transition ${
          dragging ? "border-brand bg-[color-mix(in_oklab,var(--brand)_14%,transparent)]" : "border-line bg-[color-mix(in_oklab,var(--text)_5%,transparent)]"
        } focus-visible:border-brand`}
      >
        {value ? (
          <Image src={value} alt="" fill unoptimized className="object-cover" />
        ) : (
          <span className="absolute inset-0 grid place-items-center px-3 text-center muted-text">
            <span>
              <ImagePlus size={26} className="mx-auto" />
              <span className="mt-1.5 block text-[11px] leading-tight">
                Чирж хаях · Ctrl+V буулгах
              </span>
            </span>
          </span>
        )}

        {busy ? (
          <span className="absolute inset-0 grid place-items-center gap-2 bg-black/60 text-center text-xs font-medium text-white">
            <span>
              <Loader2 className="mx-auto animate-spin" size={20} />
              <span className="mt-2 block">{busy}</span>
            </span>
          </span>
        ) : null}

        {dragging ? (
          <span className="pointer-events-none absolute inset-0 grid place-items-center bg-brand/25 text-sm font-semibold">
            Энд тавь
          </span>
        ) : null}
      </div>

      {failure && <p role="alert" className="mt-2 text-sm text-red-500">{failure}</p>}
      <fieldset disabled={!!busy} className="mt-2 flex min-w-0 flex-wrap gap-2">
        <button type="button" onClick={() => fileRef.current?.click()} className="btn btn-ghost !px-3 !py-2 text-xs">
          <Upload size={14} /> Зураг сонгох
        </button>
        <button type="button" onClick={() => camRef.current?.click()} className="btn btn-ghost !px-3 !py-2 text-xs sm:hidden">
          <Camera size={14} /> Зураг авах
        </button>
        <button type="button" onClick={() => setStockOpen(true)} className="btn btn-ghost !px-3 !py-2 text-xs">
          <Sparkles size={14} /> Үнэгүй зураг
        </button>
        <button type="button" onClick={() => setLibOpen(true)} className="btn btn-ghost !px-3 !py-2 text-xs">
          <ImagePlus size={14} /> Сангаас
        </button>
        <button type="button" onClick={() => setUrlOpen((v) => !v)} className="btn btn-ghost !px-3 !py-2 text-xs">
          <Link2 size={14} /> Холбоосоор
        </button>
        {value ? (
          <button type="button" onClick={() => onChange("")} className="btn btn-ghost !px-3 !py-2 text-xs text-red-400">
            <Trash2 size={14} /> Хасах
          </button>
        ) : null}
      </fieldset>

      {urlOpen ? (
        <div className="mt-2 flex gap-2">
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void perform(fromUrl);
              }
            }}
            placeholder="https://... зургийн холбоос"
            className="field text-xs"
            autoFocus
          />
          <button type="button" onClick={()=>perform(fromUrl)} disabled={!url.trim() || !!busy} className="btn btn-primary !px-4 !py-2 text-xs disabled:opacity-50">
            Татах
          </button>
        </div>
      ) : null}

      <p className="mt-1.5 text-xs muted-text">
        {hint ?? "JPG, PNG, WebP, GIF, AVIF · 32 MB хүртэл · шахсаны дараа 4 MB хүртэл"}
      </p>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          pickFirstImage(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={camRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => {
          pickFirstImage(e.target.files);
          e.target.value = "";
        }}
      />

      {stockOpen ? (
        <StockPicker
          initialQuery={searchHint ?? ""}
          onPick={(picked) => {
            onChange(picked);
            setStockOpen(false);
          }}
          onClose={() => setStockOpen(false)}
        />
      ) : null}

      {libOpen ? (
        <MediaLibrary
          onPick={(picked) => {
            onChange(picked);
            setLibOpen(false);
          }}
          onClose={() => setLibOpen(false)}
        />
      ) : null}
    </div>
  );
}

export function MediaLibrary({ onPick, onClose }: { onPick: (url: string) => void; onClose: () => void }) {
  const slug = useShopSlug();
  const [files, setFiles] = useState<MediaFile[] | null>(null);

  useEffect(() => {
    let alive = true;
    fetch(`/api/media?shop=${encodeURIComponent(slug)}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : []))
      .then((data: MediaFile[]) => alive && setFiles(data))
      .catch(() => alive && setFiles([]));
    return () => {
      alive = false;
    };
  }, [slug]);

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="sheet-panel card max-h-[88svh] w-full max-w-3xl overflow-hidden rounded-b-none rounded-t-3xl p-0 sm:max-h-[80vh] sm:rounded-card"
      >
        <div className="sheet-grabber sm:hidden" />
        <header className="flex items-center justify-between border-b border-line p-4">
          <h3 className="font-display font-bold">Зургийн сан</h3>
          <button type="button" onClick={onClose} className="btn btn-ghost !p-2" aria-label="Хаах">
            <X size={18} />
          </button>
        </header>
        <div className="max-h-[62vh] overflow-y-auto p-4">
          {files === null ? (
            <p className="py-10 text-center muted-text">Ачааллаж байна...</p>
          ) : files.length === 0 ? (
            <p className="py-10 text-center muted-text">Зураг байхгүй байна. Эхлээд байршуулна уу.</p>
          ) : (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
              {files.map((f) => (
                <button
                  key={f.name}
                  type="button"
                  onClick={() => onPick(f.url)}
                  className="group relative aspect-square overflow-hidden rounded-[calc(var(--radius)*0.5)] border border-line transition hover:border-brand"
                >
                  <Image src={f.url} alt={f.name} fill unoptimized className="object-cover" />
                  <span className="absolute inset-0 grid place-items-center bg-brand/70 opacity-0 transition group-hover:opacity-100">
                    <Check className="text-brand-fg" />
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
