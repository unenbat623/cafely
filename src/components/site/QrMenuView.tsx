"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Globe, LayoutGrid, List, Phone } from "lucide-react";
import type { Category, MenuItem, SiteSettings } from "@/lib/types";
import { dict, pick } from "@/lib/i18n";
import { useLang } from "@/lib/useLang";
import { openState, telHref } from "@/lib/utils";
import MenuList from "./MenuList";
import PwaSetup from "@/components/platform/PwaSetup";

export default function QrMenuView({
  site,
  categories,
  items,
  slug,
  table = "",
}: {
  site: SiteSettings;
  categories: Category[];
  items: MenuItem[];
  slug: string;
  table?: string;
}) {
  const [lang, changeLang] = useLang();
  const [layout, setLayout] = useState<"grid" | "list">(site.theme.menuLayout === "grid" ? "grid" : "list");
  const t = dict(lang);
  const status = openState(site.hours);

  return (
    <div className="min-h-svh" style={{ paddingBottom: "calc(5.5rem + env(safe-area-inset-bottom, 0px))" }}>
      <header className="relative overflow-hidden border-b border-line" style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}>
        {site.hero.image ? (
          <>
            <Image src={site.hero.image} alt="" fill unoptimized className="object-cover opacity-30" />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[var(--bg)]" />
          </>
        ) : null}

        <div className="container-x relative py-6">
          <div className="flex items-center justify-between gap-3">
            <Link href={`/s/${slug}`} className="btn btn-ghost !px-3 !py-2 text-sm">
              <ArrowLeft size={16} /> <span className="hidden sm:inline">{t.backToSite}</span>
            </Link>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLayout(layout === "grid" ? "list" : "grid")}
                className="btn btn-ghost !p-2.5"
                aria-label="Layout"
              >
                {layout === "grid" ? <List size={17} /> : <LayoutGrid size={17} />}
              </button>
              <button
                type="button"
                onClick={() => changeLang(lang === "mn" ? "en" : "mn")}
                className="btn btn-ghost !px-3 !py-2 text-xs uppercase tracking-wider"
              >
                <Globe size={14} /> {lang === "mn" ? "EN" : "МН"}
              </button>
            </div>
          </div>

          <div className="mt-6 flex flex-col items-center text-center">
            {site.brand.logo ? (
              <Image
                src={site.brand.logo}
                alt={site.brand.name}
                width={72}
                height={72}
                unoptimized
                className="h-18 w-18 rounded-full object-cover ring-2 ring-brand/50 elev-2"
              />
            ) : (
              <span className="font-display grid h-16 w-16 place-items-center rounded-full bg-[linear-gradient(140deg,var(--brand),var(--accent))] text-2xl font-bold text-brand-fg elev-2">
                {site.brand.name.slice(0, 1)}
              </span>
            )}
            <h1 className="font-display mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
              {pick(lang, site.brand.name, site.brand.nameEn)}
            </h1>
            <p className="mt-2 text-sm muted-text">{pick(lang, site.brand.tagline, site.brand.taglineEn)}</p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <span
                className={`inline-flex items-center gap-2 rounded-pill px-3.5 py-1.5 text-xs font-semibold ${
                  status.open ? "bg-emerald-500/15 text-emerald-400" : "bg-red-500/15 text-red-400"
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${status.open ? "bg-emerald-400" : "bg-red-400"}`} />
                {status.label}
              </span>
              {table ? (
                <span className="inline-flex items-center gap-1.5 rounded-pill bg-brand px-3.5 py-1.5 text-xs font-bold text-brand-fg">
                  {lang === "en" ? "Table" : "Ширээ"} {table}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      <main className="container-x pt-4">
        <MenuList
          categories={categories}
          items={items}
          currency={site.currency}
          lang={lang}
          layout={layout}
          stickyTabs
        />
      </main>

      {site.contact.phone ? (
        <div
          className="fixed inset-x-0 bottom-0 z-40 glass border-t border-line px-3 pt-3 no-print"
          style={{ paddingBottom: "max(env(safe-area-inset-bottom, 0px), 0.75rem)" }}
        >
          <div className="container-x flex gap-3">
            <a href={telHref(site.contact.phone)} className="btn btn-primary flex-1 !py-3.5">
              <Phone size={18} /> {t.callNow}
            </a>
            <Link href={`/s/${slug}#reserve`} className="btn btn-ghost !py-3.5">
              {t.reserve}
            </Link>
          </div>
        </div>
      ) : null}

      <PwaSetup label={site.brand.name} scope={`/s/${slug}`} />
    </div>
  );
}
