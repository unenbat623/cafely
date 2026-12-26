"use client";

import { useHours } from "@/lib/useHours";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu, Phone, QrCode, X, Globe } from "lucide-react";
import type { SiteSettings } from "@/lib/types";
import { dict, type Lang, pick } from "@/lib/i18n";
import { telHref } from "@/lib/utils";

type NavItem = { href: string; label: string };

export default function Header({
  site,
  lang,
  onLangChange,
  homeHref,
  menuHref,
}: {
  site: SiteSettings;
  lang: Lang;
  onLangChange: (l: Lang) => void;
  homeHref: string;
  menuHref: string;
}) {
  const t = dict(lang);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const status = useHours(site.hours);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const nav: NavItem[] = [
    site.sections.about && { href: "#about", label: t.about },
    site.sections.menu && { href: "#menu", label: t.menu },
    site.sections.gallery && site.gallery.length > 0 && { href: "#gallery", label: t.gallery },
    site.sections.location && { href: "#location", label: t.location },
    site.sections.reserve && site.reservation.enabled && { href: "#reserve", label: t.reserve },
  ].filter(Boolean) as NavItem[];

  return (
    <>
      {site.announcement.enabled && site.announcement.text ? (
        <div className="bg-brand text-brand-fg text-center text-sm font-medium py-2 px-4">{site.announcement.text}</div>
      ) : null}

      <header
        className={`sticky top-0 z-50 transition-all duration-300 ${
          scrolled ? "glass border-b border-line py-2" : "py-3 sm:py-4 border-b border-transparent"
        }`}
      >
        <div className="container-x flex items-center justify-between gap-4">
          <Link href={homeHref} className="flex items-center gap-3 min-w-0">
            {site.brand.logo ? (
              <Image
                src={site.brand.logo}
                alt={site.brand.name}
                width={44}
                height={44}
                className="h-11 w-11 rounded-full object-cover ring-1 ring-line"
                unoptimized
              />
            ) : (
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand text-brand-fg font-display text-lg font-bold">
                {site.brand.name.slice(0, 1)}
              </span>
            )}
            <span className="min-w-0">
              <span className="font-display block truncate text-lg font-bold leading-tight">
                {pick(lang, site.brand.name, site.brand.nameEn)}
              </span>
              <span className="hidden sm:flex items-center gap-1.5 text-[11px] muted-text">
                <span className={`h-1.5 w-1.5 rounded-full ${status.open ? "bg-emerald-400" : "bg-red-400"}`} />
                {status.open ? t.openNow : t.closedNow}
              </span>
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            {nav.map((n) => (
              <a
                key={n.href}
                href={n.href}
                className="rounded-pill px-3.5 py-2 text-sm font-medium transition hover:bg-[color-mix(in_oklab,var(--text)_8%,transparent)] hover:text-brand"
              >
                {n.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onLangChange(lang === "mn" ? "en" : "mn")}
              className="btn btn-ghost !px-3 !py-2 text-xs uppercase tracking-wider"
              aria-label="Language"
            >
              <Globe size={15} />
              {lang === "mn" ? "EN" : "МН"}
            </button>

            <Link href={menuHref} className="hidden sm:inline-flex btn btn-ghost !px-3.5 !py-2 text-sm" title={t.qrMenu}>
              <QrCode size={16} />
              <span className="hidden md:inline">{t.qrMenu}</span>
            </Link>

            {site.contact.phone ? (
              <a href={telHref(site.contact.phone)} className="hidden sm:inline-flex btn btn-primary !py-2.5">
                <Phone size={16} />
                <span className="hidden md:inline">{site.contact.phone}</span>
                <span className="md:hidden">{t.call}</span>
              </a>
            ) : null}

            <button
              type="button"
              onClick={() => setOpen(true)}
              className="lg:hidden btn btn-ghost !p-2.5"
              aria-label="Menu"
            >
              <Menu size={20} />
            </button>
          </div>
        </div>
      </header>

      {/* Гар утасны цэс */}
      <div
        className={`fixed inset-0 z-[60] lg:hidden transition ${open ? "visible" : "invisible"}`}
        aria-hidden={!open}
      >
        <div
          className={`absolute inset-0 bg-black/60 transition-opacity ${open ? "opacity-100" : "opacity-0"}`}
          onClick={() => setOpen(false)}
        />
        <aside
          className={`absolute right-0 top-0 h-full w-[82%] max-w-sm bg-surface border-l border-line p-6 transition-transform duration-300 ${
            open ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between mb-8">
            <span className="font-display text-lg font-bold">{pick(lang, site.brand.name, site.brand.nameEn)}</span>
            <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost !p-2" aria-label={t.close}>
              <X size={20} />
            </button>
          </div>

          <nav className="flex flex-col gap-1">
            {nav.map((n) => (
              <a
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className="rounded-[calc(var(--radius)*0.6)] px-4 py-3.5 text-base font-medium transition hover:bg-[color-mix(in_oklab,var(--text)_8%,transparent)]"
              >
                {n.label}
              </a>
            ))}
            <Link
              href={menuHref}
              onClick={() => setOpen(false)}
              className="rounded-[calc(var(--radius)*0.6)] px-4 py-3.5 text-base font-medium transition hover:bg-[color-mix(in_oklab,var(--text)_8%,transparent)] flex items-center gap-2"
            >
              <QrCode size={18} /> {t.qrMenu}
            </Link>
          </nav>

          <div className="mt-8 space-y-3">
            {site.contact.phone ? (
              <a href={telHref(site.contact.phone)} className="btn btn-primary w-full">
                <Phone size={17} /> {site.contact.phone}
              </a>
            ) : null}
            <p className="text-sm muted-text leading-relaxed">{pick(lang, site.contact.address, site.contact.addressEn)}</p>
          </div>
        </aside>
      </div>
    </>
  );
}
