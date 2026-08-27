"use client";

import { useActionState, useEffect, useRef, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { toast } from "sonner";
import { AlertTriangle, Check, Download, ExternalLink, Link2, RefreshCw, Trash2, Upload } from "lucide-react";
import {
  changePlanAction, deleteShopAction, importSettingsAction, renameSlugAction, resetSettingsAction,
} from "@/actions/shop";
import type { ActionState } from "@/actions/auth";
import { PLANS, planById, type PlanId } from "@/lib/plans";
import { slugify } from "@/lib/slug";
import type { Category, MenuItem, SiteSettings } from "@/lib/types";
import { Card, Field, Input } from "@/components/admin/ui";

function SlugSubmit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn btn-gradient !py-2.5 text-sm disabled:opacity-60">
      {pending ? "Солиж байна..." : "Хаяг солих"} <Link2 size={15} />
    </button>
  );
}

export default function ShopSettingsPanel({
  slug,
  shopName,
  plan,
  backup,
}: {
  slug: string;
  shopName: string;
  plan: PlanId;
  backup: { settings: SiteSettings; categories: Category[]; items: MenuItem[] };
}) {
  const [slugState, slugAction] = useActionState<ActionState, FormData>(renameSlugAction, {});
  const fileRef = useRef<HTMLInputElement>(null);
  const [, start] = useTransition();

  useEffect(() => {
    if (slugState.error) toast.error(slugState.error);
  }, [slugState]);

  const exportJson = () => {
    const data = { version: 2, exportedAt: new Date().toISOString(), shop: { slug, name: shopName }, ...backup };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${slug}-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () =>
      start(async () => {
        const res = await importSettingsAction(slug, String(reader.result));
        if (res.error) toast.error(res.error);
        else toast.success(res.message ?? "Импортлолоо");
      });
    reader.readAsText(file);
  };

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">Дэлгүүрийн тохиргоо</h1>
        <p className="mt-1.5 text-sm muted-text">Хаяг, багц, нөөцлөлт болон бусад үйлдлүүд.</p>
      </header>

      <Card title="Вэб хаяг" desc="Зочид энэ хаягаар таны сайтад орно">
        <form action={slugAction} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="slug" value={slug} />
          <div className="min-w-56 flex-1">
            <Field label="Дэлгүүрийн хаяг">
              <div className="flex items-center gap-1.5">
                <span className="shrink-0 text-sm muted-text">/s/</span>
                <Input
                  name="next"
                  defaultValue={slug}
                  required
                  minLength={3}
                  pattern="[a-z0-9-]+"
                  onChange={(e) => {
                    e.currentTarget.value = slugify(e.currentTarget.value);
                  }}
                  className="font-mono"
                />
              </div>
            </Field>
          </div>
          <SlugSubmit />
        </form>
        <a
          href={`/s/${slug}`}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex items-center gap-2 text-sm text-brand hover:underline"
        >
          Одоогийн сайт: /s/{slug} <ExternalLink size={13} />
        </a>
        <p className="mt-2 text-xs muted-text">
          Анхаар: хаягаа солибол хуучин холбоос, хэвлэсэн QR код ажиллахаа болино.
        </p>
      </Card>

      <Card title="Багц" desc={`Одоогийн багц: ${planById(plan).name}`}>
        <div className="grid gap-3 sm:grid-cols-3">
          {PLANS.map((p) => {
            const active = p.id === plan;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  if (active) return;
                  start(async () => {
                    const res = await changePlanAction(slug, p.id);
                    if (res.error) toast.error(res.error);
                    else toast.success(res.message ?? "Багц солигдлоо");
                  });
                }}
                className={`rounded-xl border-2 p-4 text-left transition ${
                  active ? "border-brand bg-[color-mix(in_oklab,var(--brand)_10%,transparent)]" : "border-line hover:border-brand/50"
                }`}
              >
                <span className="flex items-center justify-between">
                  <span className="font-display font-bold">{p.name}</span>
                  {active ? <Check size={15} className="text-brand" /> : null}
                </span>
                <span className="mt-1 block text-sm muted-text">{p.priceLabel} / {p.period}</span>
                <span className="mt-2 block text-xs muted-text">
                  {p.maxItems === 2000 ? "Хязгааргүй" : p.maxItems} бүтээгдэхүүн
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs muted-text">
          Энэ демо дээр багцаа шууд сольж туршиж болно. Бодит төлбөрийн систем холбогдоогүй.
        </p>
      </Card>

      <Card title="Нөөцлөлт" desc="Тохиргоо, цэсийг JSON файлаар татаж хадгална">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={exportJson} className="btn btn-gradient !py-2.5 text-sm">
            <Download size={15} /> Татах
          </button>
          <button type="button" onClick={() => fileRef.current?.click()} className="btn btn-ghost !py-2.5 text-sm">
            <Upload size={15} /> Файлаас сэргээх
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) importJson(f);
              e.target.value = "";
            }}
          />
        </div>
        <p className="mt-3 text-xs muted-text">Сэргээхэд сайтын тохиргоо солигдоно. Цэсний өгөгдөл хэвээр үлдэнэ.</p>
      </Card>

      <Card title="Аюултай бүс">
        <div className="space-y-3">
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-amber-400">
              <RefreshCw size={15} /> Тохиргоог анхны байдалд буцаах
            </p>
            <p className="mt-1.5 text-xs muted-text">Өнгө, текст, зураг, хаяг анхны утга руугаа буцна. Цэс хэвээр үлдэнэ.</p>
            <button
              type="button"
              onClick={() => {
                if (!confirm("Бүх тохиргоог анхны байдалд буцаах уу?")) return;
                start(async () => {
                  const res = await resetSettingsAction(slug);
                  if (res.error) toast.error(res.error);
                  else toast.success(res.message ?? "Буцаалаа");
                });
              }}
              className="btn btn-ghost mt-3 !py-2 text-xs"
            >
              Анхны байдалд буцаах
            </button>
          </div>

          <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-red-400">
              <AlertTriangle size={15} /> Дэлгүүрийг устгах
            </p>
            <p className="mt-1.5 text-xs muted-text">
              Сайт, цэс, зураг, захиалга бүгд бүрмөсөн устана. Энэ үйлдлийг буцаах боломжгүй.
            </p>
            <button
              type="button"
              onClick={() => {
                if (!confirm(`"${shopName}" дэлгүүрийг бүрмөсөн устгах уу?`)) return;
                if (!confirm("Итгэлтэй байна уу? Бүх өгөгдөл эргэж сэргэхгүй.")) return;
                start(async () => {
                  await deleteShopAction(slug);
                });
              }}
              className="btn mt-3 !py-2 text-xs"
              style={{ background: "#ef4444", color: "#fff" }}
            >
              <Trash2 size={14} /> Дэлгүүрийг устгах
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}
