"use client";

import { useHours } from "@/lib/useHours";

import Image from "next/image";
import { motion } from "motion/react";
import { ArrowRight, Clock, MapPin, Phone } from "lucide-react";
import type { SiteSettings } from "@/lib/types";
import { dict, type Lang, pick } from "@/lib/i18n";
import { mapsDirectionsUrl, telHref } from "@/lib/utils";

export default function Hero({ site, lang, slug }: { slug: string; site: SiteSettings; lang: Lang }) {
  const t = dict(lang);
  const status = useHours(site.hours);
  const style = site.theme.heroStyle;
  const title = pick(lang, site.hero.title, site.hero.titleEn) || pick(lang, site.brand.name, site.brand.nameEn);
  const subtitle = pick(lang, site.hero.subtitle, site.hero.subtitleEn);

  const cta = (
    <div className="flex flex-wrap gap-3">
      <a href={site.sections.menu ? "#menu" : `/s/${slug}/menu`} className="btn btn-primary !px-7 !py-3.5 text-base active:scale-[0.97]">
        {site.hero.ctaPrimary || t.viewMenu}
        <ArrowRight size={18} />
      </a>
      {site.sections.reserve && site.reservation.enabled ? (
        <a href="#reserve" className="btn btn-ghost !px-7 !py-3.5 text-base backdrop-blur-sm">
          {site.hero.ctaSecondary || t.reserve}
        </a>
      ) : site.contact.phone ? (
        <a href={telHref(site.contact.phone)} className="btn btn-ghost !px-7 !py-3.5 text-base backdrop-blur-sm">
          <Phone size={17} /> {t.callNow}
        </a>
      ) : null}
    </div>
  );

  const meta = (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
      <span className="inline-flex items-center gap-2">
        <span className={`h-2 w-2 rounded-full ${status.open ? "bg-emerald-400 pulse-ring" : "bg-red-400"}`} />
        <Clock size={15} className="opacity-70" />
        {status.open ? t.openNow : t.closedNow}
        {status.active ? (
          <span className="muted-text">
            · {status.active.open}–{status.active.close}
          </span>
        ) : null}
      </span>
      {site.contact.address ? (
        <a
          href={mapsDirectionsUrl(site)}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex items-center gap-2 hover:text-brand transition"
        >
          <MapPin size={15} className="opacity-70" />
          <span className="line-clamp-1 max-w-[18rem]">{pick(lang, site.contact.address, site.contact.addressEn)}</span>
        </a>
      ) : null}
    </div>
  );

  const heading = (
    <>
      {site.hero.badge ? (
        <motion.span
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-block rounded-pill border border-line bg-[color-mix(in_oklab,var(--text)_10%,transparent)] px-4 py-1.5 text-xs font-medium tracking-wide backdrop-blur-sm"
        >
          {site.hero.badge}
        </motion.span>
      ) : null}
      <motion.h1
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
        className="font-display mt-5 text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold leading-[1.05] text-balance [overflow-wrap:anywhere]"
      >
        {title}
      </motion.h1>
      {subtitle ? (
        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.18 }}
          className="mt-5 max-w-xl text-base sm:text-lg leading-relaxed opacity-90"
        >
          {subtitle}
        </motion.p>
      ) : null}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.28 }}
        className="mt-8 space-y-6"
      >
        {cta}
        {meta}
      </motion.div>
    </>
  );

  if (style === "split") {
    return (
      <section className="container-x grid grid-cols-1 items-center gap-10 lg:grid-cols-2 py-14 sm:py-20">
        <div>{heading}</div>
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="relative aspect-4/5 sm:aspect-square lg:aspect-4/5 overflow-hidden rounded-card border border-line"
        >
          {site.hero.image ? (
            <Image src={site.hero.image} alt={title} fill loading="eager" fetchPriority="high" unoptimized className="object-cover" />
          ) : (
            <Placeholder />
          )}
        </motion.div>
      </section>
    );
  }

  if (style === "minimal") {
    return (
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_0%,color-mix(in_oklab,var(--brand)_28%,transparent),transparent_70%)]" />
        <div className="container-x relative py-20 sm:py-28 text-center flex flex-col items-center [&_.btn]:mx-auto">
          <div className="max-w-3xl mx-auto [&>*]:mx-auto flex flex-col items-center">{heading}</div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative isolate flex items-end" style={{ minHeight: "var(--hero-h)" }}>
      <div className="absolute inset-0 -z-10">
        {site.hero.image ? (
          <Image src={site.hero.image} alt={title} fill loading="eager" fetchPriority="high" unoptimized className="object-cover" />
        ) : (
          <Placeholder />
        )}
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(to top, var(--bg) 2%, color-mix(in oklab, var(--bg) calc(var(--hero-overlay) * 100%), transparent) 55%, color-mix(in oklab, var(--bg) 35%, transparent) 100%)`,
          }}
        />
      </div>
      <div className="container-x pb-16 pt-32 sm:pb-24 sm:pt-40">
        <div className="max-w-2xl">{heading}</div>
      </div>
    </section>
  );
}

function Placeholder() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[radial-gradient(120%_100%_at_15%_0%,color-mix(in_oklab,var(--brand)_40%,transparent),transparent_58%),radial-gradient(90%_90%_at_95%_20%,color-mix(in_oklab,var(--accent)_28%,transparent),transparent_55%),var(--bg)]">
      <span
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(to right, var(--text) 1px, transparent 1px), linear-gradient(to bottom, var(--text) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          maskImage: "radial-gradient(ellipse 70% 60% at 50% 40%, #000, transparent)",
        }}
      />
      <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 select-none text-[26vw] leading-none opacity-[0.14] blur-[1px] sm:text-[15rem]">
        ☕
      </span>
    </div>
  );
}
