"use client";

import { matchesSearch, searchIndex } from "@/lib/search";
import { useMemo, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { Search, X } from "lucide-react";
import type { Category, MenuItem } from "@/lib/types";
import { TAG_LABEL } from "@/lib/types";
import { dict, type Lang, pick } from "@/lib/i18n";
import { formatPrice } from "@/lib/utils";
import { glyphFor } from "@/lib/glyph";
import { Pill } from "./shared";

type Layout = "grid" | "list" | "compact";

export default function MenuList({
  categories,
  items,
  currency,
  lang,
  layout = "grid",
  showSearch = true,
  stickyTabs = false,
  controls,
}: {
  categories: Category[];
  items: MenuItem[];
  currency: string;
  lang: Lang;
  layout?: Layout;
  showSearch?: boolean;
  stickyTabs?: boolean;
  controls?: (item:MenuItem)=>React.ReactNode;
}) {
  const t = dict(lang);
  const [active, setActive] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [detail, setDetail] = useState<MenuItem | null>(null);

  const visibleCats = useMemo(() => categories.filter((c) => c.visible), [categories]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      if (active !== "all" && it.categoryId !== active) return false;
      if (!q) return true;
      return matchesSearch(searchIndex([it.name, it.nameEn, it.description, it.descriptionEn]), q);
    });
  }, [items, active, query]);

  const grouped = useMemo(() => {
    return visibleCats
      .map((c) => ({ category: c, list: filtered.filter((i) => i.categoryId === c.id) }))
      .filter((g) => g.list.length > 0);
  }, [visibleCats, filtered]);

  return (
    <div>
      <div
        className={`${stickyTabs ? "sticky top-0 z-30 glass -mx-4 px-4 py-3 border-b border-line" : "mb-8"} ${
          stickyTabs ? "mb-6" : ""
        }`}
      >
        {showSearch ? (
          <div className="relative mb-3 max-w-md mx-auto">
            <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 muted-text pointer-events-none" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.search}
              className="field !pl-10 !rounded-pill"
              aria-label={t.search}
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 muted-text hover:text-brand"
                aria-label={t.close}
              >
                <X size={16} />
              </button>
            ) : null}
          </div>
        ) : null}

        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 sm:justify-center-safe">
          <Pill active={active === "all"} onClick={() => setActive("all")}>
            {t.all}
          </Pill>
          {visibleCats.map((c) => (
            <Pill key={c.id} active={active === c.id} onClick={() => setActive(c.id)}>
              {c.icon ? <span className="mr-1.5">{c.icon}</span> : null}
              {pick(lang, c.name, c.nameEn)}
            </Pill>
          ))}
        </div>
      </div>

      {grouped.length === 0 ? (
        <p className="py-16 text-center muted-text">{t.noResults}</p>
      ) : (
        <div className="space-y-12">
          {grouped.map(({ category, list }) => (
            <section key={category.id} id={`cat-${category.id}`}>
              <h3 className="font-display mb-5 flex items-center gap-2.5 text-2xl font-bold">
                {category.icon ? <span className="text-xl">{category.icon}</span> : null}
                {pick(lang, category.name, category.nameEn)}
                <span className="dotted-line" />
                <span className="text-sm font-normal muted-text">{list.length}</span>
              </h3>

              {layout === "grid" ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {list.map((it, i) => (
                    <div key={it.id} className="card flex min-w-0 flex-col overflow-hidden !rounded-3xl transition hover:-translate-y-1 hover:border-brand/50">
                      <GridCard item={it} currency={currency} lang={lang} index={i} onOpen={setDetail} />
                      {controls && it.available && <div className="mt-auto px-4 pb-4">{controls(it)}</div>}
                    </div>
                  ))}
                </div>
              ) : (
                <div className={layout === "compact" ? "space-y-2" : "space-y-3"}>
                  {list.map((it, i) => (
                    <div key={it.id} className="space-y-2">
                    <RowCard
                      item={it}
                      currency={currency}
                      lang={lang}
                      index={i}
                      compact={layout === "compact"}
                      onOpen={setDetail}
                    />
                    {controls?.(it)}
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      )}

      <AnimatePresence>
        {detail ? <ItemDialog item={detail} controls={controls} currency={currency} lang={lang} onClose={() => setDetail(null)} /> : null}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ карт */

function Tags({ tags, lang }: { tags: string[]; lang: Lang }) {
  if (!tags.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {tags.map((tag) => {
        const meta = TAG_LABEL[tag];
        return (
          <span
            key={tag}
            className="rounded-pill border border-line bg-[color-mix(in_oklab,var(--brand)_14%,transparent)] px-2.5 py-1 text-[11px] font-medium"
          >
            {meta ? `${meta.emoji} ${lang === "en" ? meta.en : meta.mn}` : tag}
          </span>
        );
      })}
    </div>
  );
}

function Thumb({ item, className, eager=false }: { item: MenuItem; className?: string; eager?:boolean }) {
  const [broken,setBroken]=useState("");
  if (item.image && item.image!==broken) {
    return <Image loading={eager?"eager":"lazy"} onError={()=>setBroken(item.image)} src={item.image} alt={item.name} fill unoptimized className={`object-cover ${className ?? ""}`} />;
  }
  return (
    <div className="art absolute inset-0">
      <span className={`art-glyph ${className ?? ""}`}>{glyphFor(item.name, item.tags)}</span>
    </div>
  );
}

function GridCard({
  item,
  currency,
  lang,
  index,
  onOpen,
}: {
  item: MenuItem;
  currency: string;
  lang: Lang;
  index: number;
  onOpen: (i: MenuItem) => void;
}) {
  const t = dict(lang);
  return (
    <motion.button
      type="button"
      onClick={() => onOpen(item)}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.45, delay: Math.min(index, 6) * 0.04 }}
      className={`group flex w-full flex-col overflow-hidden text-left ${
        item.available ? "" : "opacity-60"
      }`}
    >
      <div className="relative aspect-[5/4] w-full overflow-hidden">
        <Thumb item={item} eager={index<2} className="transition duration-700 [transition-timing-function:var(--ease-out-expo)] group-hover:scale-[1.07]" />
        {!item.available ? (
          <span className="absolute inset-0 grid place-items-center bg-black/55 text-sm font-semibold text-white">
            {t.soldOut}
          </span>
        ) : null}
        {item.oldPrice > item.price ? (
          <span className="absolute left-3 top-3 z-[2] rounded-pill bg-red-500 px-2.5 py-1 text-[11px] font-bold text-white elev-2">
            -{Math.round((1 - item.price / item.oldPrice) * 100)}%
          </span>
        ) : null}
      </div>
      <div className="w-full p-4">
        <div className="flex flex-wrap items-start justify-between gap-2 wrap-anywhere">
          <h4 className="font-display text-lg font-bold leading-snug tracking-tight">{pick(lang, item.name, item.nameEn)}</h4>
          <div className="text-right shrink-0">
            <span className="block font-semibold tabular-nums text-brand">{formatPrice(item.price, currency)}</span>
            {item.oldPrice > item.price ? (
              <span className="block text-xs muted-text line-through">{formatPrice(item.oldPrice, currency)}</span>
            ) : null}
          </div>
        </div>
        {item.description ? (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed muted-text">
            {pick(lang, item.description, item.descriptionEn)}
          </p>
        ) : null}
        <div className="mt-3">
          <Tags tags={item.tags} lang={lang} />
        </div>
      </div>
    </motion.button>
  );
}

function RowCard({
  item,
  currency,
  lang,
  index,
  compact,
  onOpen,
}: {
  item: MenuItem;
  currency: string;
  lang: Lang;
  index: number;
  compact: boolean;
  onOpen: (i: MenuItem) => void;
}) {
  const t = dict(lang);
  return (
    <motion.button
      type="button"
      onClick={() => onOpen(item)}
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.35, delay: Math.min(index, 8) * 0.03 }}
      className={`card group flex w-full items-center gap-4 p-3 text-left hover:-translate-y-0.5 hover:border-brand/45 hover:elev-2 ${
        item.available ? "" : "opacity-60"
      }`}
    >
      {!compact ? (
        <div className="card-q relative h-20 w-20 shrink-0 overflow-hidden rounded-[calc(var(--radius)*0.55)]">
          <Thumb item={item} eager={index<2} className="transition duration-700 [transition-timing-function:var(--ease-out-expo)] group-hover:scale-110" />
        </div>
      ) : null}
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="font-display truncate text-base font-semibold">{pick(lang, item.name, item.nameEn)}</span>
          <span className="dotted-line" />
          <span className="shrink-0 font-semibold tabular-nums text-brand">{formatPrice(item.price, currency)}</span>
        </div>
        {item.description ? (
          <p className="mt-1 line-clamp-1 text-sm muted-text">{pick(lang, item.description, item.descriptionEn)}</p>
        ) : null}
        {item.tags.length || !item.available ? (
          <div className="mt-2 flex items-center gap-2">
            <Tags tags={item.tags} lang={lang} />
            {!item.available ? <span className="text-[11px] font-semibold text-red-400">{t.soldOut}</span> : null}
          </div>
        ) : null}
      </div>
    </motion.button>
  );
}

function ItemDialog({
  controls,
  item,
  currency,
  lang,
  onClose,
}: {
  item: MenuItem;
  currency: string;
  lang: Lang;
  controls?: (item:MenuItem)=>React.ReactNode;
  onClose: () => void;
}) {
  const t = dict(lang);
  return (
    <motion.div
      className="fixed inset-0 z-[70] grid place-items-end sm:place-items-center p-0 sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-black/65 backdrop-blur-sm" />
      <motion.div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        initial={{ y: 40, opacity: 0, scale: 0.98 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 30, opacity: 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 30 }}
        className="sheet-panel relative max-h-[92svh] w-full max-w-lg overflow-y-auto overflow-x-hidden rounded-t-3xl border border-line bg-surface sm:rounded-card"
      >
        <div className="card-q relative aspect-16/10">
          <Thumb item={item} />
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-black/55 text-white backdrop-blur transition hover:bg-black/75"
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-5 pb-[max(env(safe-area-inset-bottom,0px),1.25rem)] sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <h3 className="font-display text-2xl font-bold leading-tight">{pick(lang, item.name, item.nameEn)}</h3>
            <div className="text-right shrink-0">
              <span className="block text-xl font-bold tabular-nums text-brand">{formatPrice(item.price, currency)}</span>
              {item.oldPrice > item.price ? (
                <span className="block text-sm muted-text line-through">{formatPrice(item.oldPrice, currency)}</span>
              ) : null}
            </div>
          </div>
          {item.description ? (
            <p className="mt-3 leading-relaxed muted-text">{pick(lang, item.description, item.descriptionEn)}</p>
          ) : null}
          <div className="mt-4">
            <Tags tags={item.tags} lang={lang} />
          </div>
          {controls && item.available && <div className="mt-4">{controls(item)}</div>}
          {!item.available ? (
            <p className="mt-4 rounded-[calc(var(--radius)*0.5)] bg-red-500/12 px-4 py-2.5 text-sm font-medium text-red-400">
              {t.soldOut}
            </p>
          ) : null}
        </div>
      </motion.div>
    </motion.div>
  );
}
