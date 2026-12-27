"use client";

import { useHours } from "@/lib/useHours";

import { useState } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import { ArrowRight, Clock, ExternalLink, Mail, MapPin, Navigation, Phone, X } from "lucide-react";
import type { MenuItem, SiteSettings } from "@/lib/types";
import { DAYS, dict, type Lang, pick } from "@/lib/i18n";
import { formatPrice, mapEmbedUrl, mapsDirectionsUrl, telHref } from "@/lib/utils";
import { glyphFor } from "@/lib/glyph";
import { Reveal, SectionHead } from "./shared";

/* ---------------------------------------------------------- Онцлогууд */

export function Features({ site }: { site: SiteSettings }) {
  if (!site.features.length) return null;
  return (
    <section className="container-x -mt-6 relative z-10">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {site.features.map((f, i) => (
          <Reveal key={f.title + i} delay={i * 0.06}>
            <div className="card h-full p-5 transition hover:border-brand/50">
              <span className="text-2xl">{f.icon}</span>
              <h3 className="font-display mt-3 text-base font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm leading-relaxed muted-text">{f.text}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------- Бидний тухай */

export function About({ site, lang }: { site: SiteSettings; lang: Lang }) {
  const t = dict(lang);
  return (
    <section id="about" className="section-pad">
      <div className="container-x grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <Reveal>
          <div className="relative aspect-4/3 overflow-hidden rounded-card border border-line">
            {site.about.image ? (
              <Image src={site.about.image} alt={site.about.title} fill unoptimized className="object-cover" />
            ) : (
              <div className="art card-q absolute inset-0">
                <span className="art-glyph">🏠</span>
              </div>
            )}
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <SectionHead eyebrow={t.about} title={site.about.title || t.about} center={false} />
          <p className="mt-6 text-base leading-relaxed muted-text sm:text-lg">
            {pick(lang, site.about.text, site.about.textEn)}
          </p>
          {site.about.stats.length ? (
            <div className="mt-8 grid grid-cols-3 gap-4">
              {site.about.stats.map((s) => (
                <div key={s.label} className="card p-4 text-center">
                  <div className="font-display text-2xl font-bold text-brand sm:text-3xl">{s.value}</div>
                  <div className="mt-1 text-xs muted-text sm:text-sm">{s.label}</div>
                </div>
              ))}
            </div>
          ) : null}
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------- Онцлох */

export function Featured({
  items,
  currency,
  lang,
}: {
  items: MenuItem[];
  currency: string;
  lang: Lang;
}) {
  const t = dict(lang);
  if (!items.length) return null;
  return (
    <section className="section-pad bg-[color-mix(in_oklab,var(--surface)_55%,var(--bg))] border-y border-line">
      <div className="container-x">
        <SectionHead eyebrow={t.popular} title={t.featured} />
        <div className="mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 no-scrollbar lg:grid lg:grid-cols-3 lg:overflow-visible">
          {items.map((it, i) => (
            <motion.article
              key={it.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5, delay: i * 0.06 }}
              className="card card-q sheen group w-[78vw] shrink-0 snap-center overflow-hidden transition hover:-translate-y-1 hover:border-brand/45 hover:elev-3 sm:w-[46vw] lg:w-auto"
            >
              <div className="relative aspect-16/11 overflow-hidden">
                {it.image ? (
                  <Image
                    src={it.image}
                    alt={it.name}
                    fill
                    unoptimized
                    className="object-cover transition duration-700 [transition-timing-function:var(--ease-out-expo)] group-hover:scale-[1.07]"
                  />
                ) : (
                  <div className="art absolute inset-0">
                    <span className="art-glyph transition duration-700 [transition-timing-function:var(--ease-out-expo)] group-hover:scale-110">
                      {glyphFor(it.name, it.tags)}
                    </span>
                  </div>
                )}
              </div>
              <div className="p-5">
                <h3 className="font-display text-xl font-semibold">{pick(lang, it.name, it.nameEn)}</h3>
                {it.description ? (
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed muted-text">
                    {pick(lang, it.description, it.descriptionEn)}
                  </p>
                ) : null}
                <p className="mt-4 text-lg font-bold tabular-nums text-brand">{formatPrice(it.price, currency)}</p>
              </div>
            </motion.article>
          ))}
        </div>
        <div className="mt-8 text-center">
          <a href="#menu" className="btn btn-ghost">
            {t.viewMenu} <ArrowRight size={16} />
          </a>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------- Цомог */

export function Gallery({ site, lang }: { site: SiteSettings; lang: Lang }) {
  const t = dict(lang);
  const [zoom, setZoom] = useState<string | null>(null);
  if (!site.gallery.length) return null;

  return (
    <section id="gallery" className="section-pad">
      <div className="container-x">
        <SectionHead eyebrow={t.gallery} title={pick(lang, "Бидний орчин", "Our space")} />
        <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {site.gallery.map((g, i) => (
            <motion.button
              key={g.url + i}
              type="button"
              onClick={() => setZoom(g.url)}
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.4, delay: Math.min(i, 8) * 0.04 }}
              className={`group relative overflow-hidden rounded-card border border-line ${
                i % 6 === 0 ? "row-span-2 aspect-1/2" : "aspect-square"
              }`}
            >
              <Image src={g.url} alt={g.caption || ""} fill unoptimized className="object-cover transition duration-700 [transition-timing-function:var(--ease-out-expo)] group-hover:scale-110" />
              {g.caption ? (
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-3 text-left text-xs text-white opacity-0 transition group-hover:opacity-100">
                  {g.caption}
                </span>
              ) : null}
            </motion.button>
          ))}
        </div>
      </div>

      {zoom ? (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-black/85 p-4 fade" onClick={() => setZoom(null)}>
          <button type="button" className="absolute right-5 top-5 text-white" aria-label={t.close}>
            <X size={28} />
          </button>
          <div className="relative h-[80vh] w-full max-w-4xl">
            <Image src={zoom} alt="" fill unoptimized className="object-contain" />
          </div>
        </div>
      ) : null}
    </section>
  );
}

/* --------------------------------------------------- Цаг & Байршил */

export function HoursAndLocation({ site, lang }: { site: SiteSettings; lang: Lang }) {
  const t = dict(lang);
  const status = useHours(site.hours);
  const today = status.today?.day;
  const showHours = site.sections.hours;
  const showLocation = site.sections.location;
  if (!showHours && !showLocation) return null;

  return (
    <section id="location" className="section-pad bg-[color-mix(in_oklab,var(--surface)_55%,var(--bg))] border-y border-line">
      <div className="container-x">
        <SectionHead eyebrow={t.contact} title={showLocation ? t.location : t.hours} />
        <div className="mt-10 grid gap-6 lg:grid-cols-5">
          {showHours ? (
            <Reveal className="lg:col-span-2">
              <div className="card h-full p-6">
                <h3 className="font-display flex items-center gap-2 text-xl font-bold">
                  <Clock size={20} className="text-brand" /> {t.hours}
                </h3>
                <span
                  className={`mt-3 inline-flex items-center gap-2 rounded-pill px-3 py-1.5 text-xs font-semibold ${
                    status.open ? "bg-emerald-500/15 text-emerald-400" : "bg-red-500/15 text-red-400"
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${status.open ? "bg-emerald-400" : "bg-red-400"}`} />
                  {status.open ? t.openNow : t.closedNow}
                </span>

                <ul className="mt-5 space-y-1">
                  {[...site.hours]
                    .sort((a, b) => ((a.day + 6) % 7) - ((b.day + 6) % 7))
                    .map((h) => (
                      <li
                        key={h.day}
                        className={`flex items-center justify-between rounded-[calc(var(--radius)*0.5)] px-3 py-2 text-sm ${
                          h.day === today ? "bg-[color-mix(in_oklab,var(--brand)_16%,transparent)] font-semibold" : ""
                        }`}
                      >
                        <span>{DAYS[lang][h.day]}</span>
                        <span className={h.closed ? "text-red-400" : "muted-text"}>
                          {h.closed ? (lang === "en" ? "Closed" : "Амарна") : `${h.open} – ${h.close}`}
                        </span>
                      </li>
                    ))}
                </ul>

                <div className="mt-6 space-y-3 border-t border-line pt-5 text-sm">
                  {site.contact.phone ? (
                    <a href={telHref(site.contact.phone)} className="flex items-center gap-3 hover:text-brand transition">
                      <Phone size={16} className="text-brand" /> {site.contact.phone}
                    </a>
                  ) : null}
                  {site.contact.phone2 ? (
                    <a href={telHref(site.contact.phone2)} className="flex items-center gap-3 hover:text-brand transition">
                      <Phone size={16} className="text-brand" /> {site.contact.phone2}
                    </a>
                  ) : null}
                  {site.contact.email ? (
                    <a href={`mailto:${site.contact.email}`} className="flex items-center gap-3 hover:text-brand transition">
                      <Mail size={16} className="text-brand" /> {site.contact.email}
                    </a>
                  ) : null}
                  {site.contact.address ? (
                    <p className="flex items-start gap-3 muted-text">
                      <MapPin size={16} className="mt-0.5 shrink-0 text-brand" />
                      {pick(lang, site.contact.address, site.contact.addressEn)}
                    </p>
                  ) : null}
                </div>
              </div>
            </Reveal>
          ) : null}

          {showLocation ? (
            <Reveal delay={0.1} className={showHours ? "lg:col-span-3" : "lg:col-span-5"}>
              <div className="card h-full overflow-hidden">
                <iframe
                  src={mapEmbedUrl(site)}
                  title="Google Maps"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-[320px] w-full border-0 sm:h-[440px]"
                  allowFullScreen
                />
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line p-4">
                  <p className="text-sm muted-text">{pick(lang, site.contact.address, site.contact.addressEn)}</p>
                  <a href={mapsDirectionsUrl(site)} target="_blank" rel="noreferrer noopener" className="btn btn-primary !py-2.5">
                    <Navigation size={16} /> {t.directions}
                    <ExternalLink size={13} className="opacity-70" />
                  </a>
                </div>
              </div>
            </Reveal>
          ) : null}
        </div>
      </div>
    </section>
  );
}
