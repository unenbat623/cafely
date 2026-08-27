"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import { Check, ImagePlus, Loader2, Save, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { uploadImage } from "@/actions/media";
import { useShopSlug } from "./ShopProvider";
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
}: {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  aspect?: string;
}) {
  const slug = useShopSlug();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [libOpen, setLibOpen] = useState(false);

  const upload = async (file: File) => {
    setBusy(true);
    const fd = new FormData();
    fd.set("shopSlug", slug);
    fd.set("file", file);
    const res = await uploadImage(fd);
    setBusy(false);
    if (res.ok) {
      onChange(res.file.url);
      toast.success("Зураг байршлаа");
    } else {
      toast.error(res.error);
    }
  };

  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <div className={`relative ${aspect} overflow-hidden rounded-[calc(var(--radius)*0.6)] border border-line bg-[color-mix(in_oklab,var(--text)_5%,transparent)]`}>
        {value ? (
          <Image src={value} alt="" fill unoptimized className="object-cover" />
        ) : (
          <span className="absolute inset-0 grid place-items-center muted-text">
            <ImagePlus size={28} />
          </span>
        )}
        {busy ? (
          <span className="absolute inset-0 grid place-items-center bg-black/50">
            <Loader2 className="animate-spin text-white" />
          </span>
        ) : null}
      </div>

      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" onClick={() => inputRef.current?.click()} className="btn btn-ghost !px-3 !py-2 text-xs">
          <Upload size={14} /> Байршуулах
        </button>
        <button type="button" onClick={() => setLibOpen(true)} className="btn btn-ghost !px-3 !py-2 text-xs">
          <ImagePlus size={14} /> Сангаас
        </button>
        {value ? (
          <button type="button" onClick={() => onChange("")} className="btn btn-ghost !px-3 !py-2 text-xs text-red-400">
            <Trash2 size={14} /> Хасах
          </button>
        ) : null}
      </div>

      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="эсвэл зургийн URL"
        className="field mt-2 text-xs"
      />

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) upload(f);
          e.target.value = "";
        }}
      />

      {libOpen ? (
        <MediaLibrary
          onPick={(url) => {
            onChange(url);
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
