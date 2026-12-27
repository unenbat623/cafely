"use client";

import { useMemo, useState, useTransition } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { Copy, ChevronDown, ChevronUp, Eye, EyeOff, Pencil, Plus, Search, Star, Trash2 } from "lucide-react";
import { removeItem, reorderItem, toggleItem } from "@/actions/menu";
import type { ActionState } from "@/actions/auth";
import type { Category, MenuItem } from "@/lib/types";
import { TAG_LABEL } from "@/lib/types";
import { formatPrice } from "@/lib/utils";
import { glyphFor } from "@/lib/glyph";
import { useShopSlug } from "./ShopProvider";
import CategoryPanel from "./CategoryPanel";
import ItemDialog from "./ItemDialog";
import { Card, Input } from "./ui";

export default function MenuManager({
  categories,
  items,
  currency,
}: {
  categories: Category[];
  items: MenuItem[];
  currency: string;
}) {
  const slug = useShopSlug();
  const [activeCat, setActiveCat] = useState("all");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [, start] = useTransition();

  const act = (fn: () => Promise<ActionState>) =>
    start(async () => {
      const res = await fn();
      if (res.error) toast.error(res.error);
      else if (res.message) toast.success(res.message);
    });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((i) => {
      if (activeCat !== "all" && i.categoryId !== activeCat) return false;
      if (!q) return true;
      return [i.name, i.nameEn, i.description].some((v) => v.toLowerCase().includes(q));
    });
  }, [items, activeCat, query]);

  const blank = (): MenuItem => ({
    id: "",
    categoryId: activeCat === "all" ? (categories[0]?.id ?? "") : activeCat,
    name: "",
    nameEn: "",
    description: "",
    descriptionEn: "",
    price: 0,
    oldPrice: 0,
    image: "",
    options: [],
    tags: [],
    featured: false,
    available: true,
    sort: 0,
  });

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Цэс удирдах</h1>
          <p className="mt-1 text-sm muted-text">
            {categories.length} ангилал · {items.length} бүтээгдэхүүн
          </p>
        </div>
        <button type="button" onClick={() => setEditing(blank())} className="btn btn-primary !py-2.5 text-sm">
          <Plus size={16} /> Бүтээгдэхүүн нэмэх
        </button>
      </header>

      <div className="grid gap-5 lg:grid-cols-[20rem_1fr] lg:items-start">
        <CategoryPanel categories={categories} activeId={activeCat} onSelect={setActiveCat} />

        <Card
          title={activeCat === "all" ? "Бүх бүтээгдэхүүн" : categories.find((c) => c.id === activeCat)?.name}
          desc={`${filtered.length} илэрц`}
        >
          <div className="relative mb-4">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 muted-text" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Нэрээр хайх..." className="!pl-10" />
          </div>

          {filtered.length === 0 ? (
            <p className="py-12 text-center text-sm muted-text">Бүтээгдэхүүн олдсонгүй</p>
          ) : (
            <ul className="space-y-2">
              {filtered.map((it, i) => (
                <li
                  key={it.id}
                  className="flex flex-wrap items-center gap-3 rounded-[calc(var(--radius)*0.6)] border border-line p-2.5 transition duration-[var(--dur)] hover:border-brand/40 sm:flex-nowrap"
                >
                  <div className="card-q relative h-14 w-14 shrink-0 overflow-hidden rounded-[calc(var(--radius)*0.45)]">
                    {it.image ? (
                      <Image src={it.image} alt="" fill unoptimized className="object-cover" />
                    ) : (
                      <span className="art absolute inset-0">
                        <span className="art-glyph">{glyphFor(it.name, it.tags)}</span>
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={`truncate text-sm font-semibold ${it.available ? "" : "line-through opacity-60"}`}>
                        {it.name}
                      </span>
                      {it.featured ? <Star size={13} className="shrink-0 fill-brand text-brand" /> : null}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs muted-text">
                      <span className="font-medium tabular-nums text-brand">{formatPrice(it.price, currency)}</span>
                      {it.oldPrice > it.price ? <span className="line-through">{formatPrice(it.oldPrice, currency)}</span> : null}
                      {activeCat === "all" ? <span>· {categories.find((c) => c.id === it.categoryId)?.name}</span> : null}
                      {it.tags.map((t) => (
                        <span key={t} className="rounded-pill bg-[color-mix(in_oklab,var(--brand)_16%,transparent)] px-2 py-0.5">
                          {TAG_LABEL[t]?.emoji ?? ""} {TAG_LABEL[t]?.mn ?? t}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center">
                    <button
                      type="button"
                      onClick={() => act(() => reorderItem(slug, it.id, -1))}
                      disabled={i === 0}
                      className="grid h-9 w-9 place-items-center rounded-lg transition hover:bg-[color-mix(in_oklab,var(--text)_10%,transparent)] disabled:opacity-25"
                      aria-label="Дээш"
                    >
                      <ChevronUp size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => act(() => reorderItem(slug, it.id, 1))}
                      disabled={i === filtered.length - 1}
                      className="grid h-9 w-9 place-items-center rounded-lg transition hover:bg-[color-mix(in_oklab,var(--text)_10%,transparent)] disabled:opacity-25"
                      aria-label="Доош"
                    >
                      <ChevronDown size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => act(() => toggleItem(slug, it.id, "featured"))}
                      className="grid h-9 w-9 place-items-center rounded-lg transition hover:bg-[color-mix(in_oklab,var(--text)_10%,transparent)]"
                      title="Онцлох"
                    >
                      <Star size={15} className={it.featured ? "fill-brand text-brand" : ""} />
                    </button>
                    <button
                      type="button"
                      onClick={() => act(() => toggleItem(slug, it.id, "available"))}
                      className="grid h-9 w-9 place-items-center rounded-lg transition hover:bg-[color-mix(in_oklab,var(--text)_10%,transparent)]"
                      title={it.available ? "Дууссан болгох" : "Дахин зарах"}
                    >
                      {it.available ? <Eye size={15} /> : <EyeOff size={15} className="text-red-400" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(it)}
                      className="grid h-9 w-9 place-items-center rounded-lg transition hover:bg-[color-mix(in_oklab,var(--text)_10%,transparent)]"
                      aria-label="Засах"
                    >
                      <Pencil size={15} />
                    </button>
                    <button type="button" aria-label="Хуулбарлах" title="Хуулбарлах" className="btn btn-ghost !p-2"
                      onClick={() => setEditing({ ...it, id: "", sort: 0, name: it.name + " (2)" })}>
                      <Copy size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`"${it.name}"-г устгах уу?`)) act(() => removeItem(slug, it.id));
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
          )}
        </Card>
      </div>

      {editing ? <ItemDialog item={editing} categories={categories} onClose={() => setEditing(null)} /> : null}
    </div>
  );
}
