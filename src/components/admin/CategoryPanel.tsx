"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { ChevronDown, ChevronUp, Eye, EyeOff, Pencil, Plus, Trash2, X } from "lucide-react";
import { removeCategory, reorderCategory, saveCategory } from "@/actions/menu";
import type { ActionState } from "@/actions/auth";
import type { Category } from "@/lib/types";
import { useShopSlug } from "./ShopProvider";
import { Card, Field, Grid, Input } from "./ui";

export default function CategoryPanel({
  categories,
  activeId,
  onSelect,
}: {
  categories: Category[];
  activeId: string;
  onSelect: (id: string) => void;
}) {
  const slug = useShopSlug();
  const [editing, setEditing] = useState<Category | null>(null);
  const [, start] = useTransition();

  const act = (fn: () => Promise<ActionState>) =>
    start(async () => {
      const res = await fn();
      if (res.error) toast.error(res.error);
      else if (res.message) toast.success(res.message);
    });

  return (
    <Card
      title="Ангиллууд"
      desc="Дараалал, харагдах эсэхийг энд удирдана"
      actions={
        <button
          type="button"
          onClick={() => setEditing({ id: "", name: "", nameEn: "", icon: "", sort: 0, visible: true })}
          className="btn btn-primary !px-3 !py-2 text-xs"
        >
          <Plus size={14} /> Ангилал
        </button>
      }
    >
      <ul className="space-y-2">
        <li>
          <button
            type="button"
            onClick={() => onSelect("all")}
            className={`w-full rounded-[calc(var(--radius)*0.6)] border px-4 py-2.5 text-left text-sm font-medium transition ${
              activeId === "all" ? "border-brand bg-[color-mix(in_oklab,var(--brand)_14%,transparent)]" : "border-line"
            }`}
          >
            Бүх бүтээгдэхүүн
          </button>
        </li>
        {categories.map((c, i) => (
          <li
            key={c.id}
            className={`flex items-center gap-1 rounded-[calc(var(--radius)*0.6)] border px-2 py-1.5 transition ${
              activeId === c.id ? "border-brand bg-[color-mix(in_oklab,var(--brand)_14%,transparent)]" : "border-line"
            }`}
          >
            <button type="button" onClick={() => onSelect(c.id)} className="flex min-w-0 flex-1 items-center gap-2 px-2 py-1.5 text-left">
              <span className="text-base">{c.icon || "•"}</span>
              <span className="min-w-0">
                <span className={`block truncate text-sm font-medium ${c.visible ? "" : "line-through opacity-60"}`}>{c.name}</span>
                {c.nameEn ? <span className="block truncate text-xs muted-text">{c.nameEn}</span> : null}
              </span>
            </button>

            <div className="flex shrink-0 items-center">
              <button
                type="button"
                onClick={() => act(() => reorderCategory(slug, c.id, -1))}
                disabled={i === 0}
                className="grid h-9 w-9 place-items-center rounded-lg transition hover:bg-[color-mix(in_oklab,var(--text)_10%,transparent)] disabled:opacity-25"
                aria-label="Дээш"
              >
                <ChevronUp size={15} />
              </button>
              <button
                type="button"
                onClick={() => act(() => reorderCategory(slug, c.id, 1))}
                disabled={i === categories.length - 1}
                className="grid h-9 w-9 place-items-center rounded-lg transition hover:bg-[color-mix(in_oklab,var(--text)_10%,transparent)] disabled:opacity-25"
                aria-label="Доош"
              >
                <ChevronDown size={15} />
              </button>
              <button
                type="button"
                onClick={() => act(() => saveCategoryVisibility(slug, c))}
                className="grid h-9 w-9 place-items-center rounded-lg transition hover:bg-[color-mix(in_oklab,var(--text)_10%,transparent)]"
                aria-label="Харагдац"
              >
                {c.visible ? <Eye size={15} /> : <EyeOff size={15} className="text-red-400" />}
              </button>
              <button
                type="button"
                onClick={() => setEditing(c)}
                className="grid h-9 w-9 place-items-center rounded-lg transition hover:bg-[color-mix(in_oklab,var(--text)_10%,transparent)]"
                aria-label="Засах"
              >
                <Pencil size={15} />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirm(`"${c.name}" ангиллыг доторх бүх бүтээгдэхүүнтэй нь устгах уу?`)) act(() => removeCategory(slug, c.id));
                }}
                className="grid h-9 w-9 place-items-center rounded-lg text-red-400 transition hover:bg-red-500/10"
                aria-label="Устгах"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </li>
        ))}
      </ul>

      {editing ? <CategoryDialog category={editing} onClose={() => setEditing(null)} /> : null}
    </Card>
  );
}

/** Харагдац солих — server action-д FormData хэлбэрээр дамжуулна */
async function saveCategoryVisibility(slug: string, c: Category): Promise<ActionState> {
  const fd = new FormData();
  fd.set("shopSlug", slug);
  fd.set("id", c.id);
  fd.set("name", c.name);
  fd.set("nameEn", c.nameEn);
  fd.set("icon", c.icon);
  fd.set("sort", String(c.sort));
  fd.set("visible", c.visible ? "false" : "true");
  return saveCategory({}, fd);
}

function CategoryDialog({ category, onClose }: { category: Category; onClose: () => void }) {
  const slug = useShopSlug();
  const [state, action] = useActionState<ActionState, FormData>(saveCategory, {});

  useEffect(() => {
    if (state.ok) {
      toast.success(state.message ?? "Хадгаллаа");
      onClose();
    } else if (state.error) {
      toast.error(state.error);
    }
  }, [state, onClose]);

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <form
        action={action}
        onClick={(e) => e.stopPropagation()}
        className="sheet-panel card max-h-[92svh] w-full max-w-md space-y-4 overflow-y-auto rounded-b-none rounded-t-3xl p-5 pt-2 sm:rounded-card sm:p-6" style={{ paddingBottom: "max(env(safe-area-inset-bottom, 0px), 1.25rem)" }}
      >
        <div className="sheet-grabber sm:hidden" />
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold">{category.id ? "Ангилал засах" : "Шинэ ангилал"}</h3>
          <button type="button" onClick={onClose} className="btn btn-ghost !p-2" aria-label="Хаах">
            <X size={17} />
          </button>
        </div>

        <input type="hidden" name="shopSlug" value={slug} readOnly />
        <input type="hidden" name="id" defaultValue={category.id} />
        <input type="hidden" name="sort" defaultValue={category.sort} />
        <input type="hidden" name="visible" defaultValue={category.visible ? "true" : "false"} />

        <Grid cols={2}>
          <Field label="Нэр (монгол) *">
            <Input name="name" required defaultValue={category.name} autoFocus />
          </Field>
          <Field label="Нэр (англи)">
            <Input name="nameEn" defaultValue={category.nameEn} />
          </Field>
        </Grid>
        <Field label="Эмоджи" hint="Жишээ: ☕ 🍰 🍝">
          <Input name="icon" maxLength={4} defaultValue={category.icon} className="!w-24 text-center text-lg" />
        </Field>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn btn-ghost">
            Болих
          </button>
          <button type="submit" className="btn btn-primary">
            Хадгалах
          </button>
        </div>
      </form>
    </div>
  );
}
