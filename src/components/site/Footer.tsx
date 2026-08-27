"use client";

import Link from "next/link";
import { MapPin, Phone, Mail, QrCode, Navigation } from "lucide-react";
import type { SiteSettings } from "@/lib/types";
import { dict, type Lang, pick } from "@/lib/i18n";
import { mapsDirectionsUrl, telHref } from "@/lib/utils";
import { SocialLinks } from "./shared";

export default function Footer({ site, lang, menuHref }: { site: SiteSettings; lang: Lang; menuHref: string }) {
  const t = dict(lang);
  return (
    <footer className="border-t border-line bg-[color-mix(in_oklab,var(--surface)_60%,var(--bg))]">
      <div className="container-x grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <h3 className="font-display text-2xl font-bold">{pick(lang, site.brand.name, site.brand.nameEn)}</h3>
          <p className="mt-3 max-w-sm leading-relaxed muted-text">{pick(lang, site.brand.tagline, site.brand.taglineEn)}</p>
          <div className="mt-6">
            <p className="mb-3 text-sm font-semibold">{t.followUs}</p>
            <SocialLinks social={site.social} />
          </div>
        </div>

        <div>
          <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider">{t.contact}</h4>
          <ul className="space-y-3 text-sm muted-text">
            {site.contact.phone ? (
              <li>
                <a href={telHref(site.contact.phone)} className="flex items-start gap-2.5 transition hover:text-brand">
                  <Phone size={15} className="mt-0.5 shrink-0 text-brand" /> {site.contact.phone}
                </a>
              </li>
            ) : null}
            {site.contact.email ? (
              <li>
                <a href={`mailto:${site.contact.email}`} className="flex items-start gap-2.5 transition hover:text-brand">
                  <Mail size={15} className="mt-0.5 shrink-0 text-brand" /> {site.contact.email}
                </a>
              </li>
            ) : null}
            {site.contact.address ? (
              <li className="flex items-start gap-2.5">
                <MapPin size={15} className="mt-0.5 shrink-0 text-brand" />
                {pick(lang, site.contact.address, site.contact.addressEn)}
              </li>
            ) : null}
          </ul>
        </div>

        <div>
          <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider">{t.menu}</h4>
          <ul className="space-y-2.5 text-sm">
            <li>
              <Link href={menuHref} className="inline-flex items-center gap-2 muted-text transition hover:text-brand">
                <QrCode size={15} /> {t.qrMenu}
              </Link>
            </li>
            <li>
              <a
                href={mapsDirectionsUrl(site)}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-2 muted-text transition hover:text-brand"
              >
                <Navigation size={15} /> {t.directions}
              </a>
            </li>
            <li>
              <a href="#menu" className="muted-text transition hover:text-brand">
                {t.menu}
              </a>
            </li>
            <li>
              <a
                href="https://cafely.mn"
                className="muted-text transition hover:text-brand"
                title="Энэ сайтыг Cafely дээр бүтээв"
              >
                Powered by Cafely
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="container-x flex flex-col items-center justify-between gap-3 py-5 text-xs muted-text sm:flex-row">
          <p>
            © {new Date().getFullYear()} {pick(lang, site.brand.name, site.brand.nameEn)}. {t.rights}.
          </p>
          <p>Made with ☕ in Mongolia</p>
        </div>
      </div>
    </footer>
  );
}
