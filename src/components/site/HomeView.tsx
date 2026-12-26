"use client";

import Link from "next/link";
import { Fragment } from "react";
import type { Category, MenuItem, SiteSettings } from "@/lib/types";
import { dict } from "@/lib/i18n";
import { useLang } from "@/lib/useLang";
import Header from "./Header";
import Hero from "./Hero";
import MenuList from "./MenuList";
import ReserveForm from "./ReserveForm";
import Footer from "./Footer";
import MobileTabBar from "./MobileTabBar";
import PwaSetup from "@/components/platform/PwaSetup";
import FloatingCall from "./FloatingCall";
import { About, Featured, Features, Gallery, HoursAndLocation } from "./Sections";
import { SectionHead } from "./shared";

export default function HomeView({
  ordersEnabled,
  site,
  categories,
  items,
  featured,
  slug,
}: {
  ordersEnabled?:boolean;
  site: SiteSettings;
  categories: Category[];
  items: MenuItem[];
  featured: MenuItem[];
  slug: string;
}) {
  const [lang, changeLang] = useLang();
  const t = dict(lang);

  const blocks = {
    features: site.sections.features && <Features site={site} />,
    about: site.sections.about && <About site={site} lang={lang} />,
    featured: site.sections.featured && <Featured items={featured} currency={site.currency} lang={lang} />,
    gallery: site.sections.gallery && <Gallery site={site} lang={lang} />,
    hours: <HoursAndLocation site={site} lang={lang} />,
    reserve: site.sections.reserve && site.reservation.enabled && <ReserveForm site={site} lang={lang} slug={slug} />,
    menu: site.sections.menu && (
          <section id="menu" className="section-pad">
            <div className="container-x">
              <SectionHead eyebrow={t.menu} title={t.viewMenu} sub={site.brand.tagline} />
              {ordersEnabled && <div className="mt-5 text-center">
                <Link className="btn btn-primary" href={`/s/${slug}/menu`}>{lang==="mn"?"Хоол, ундаа захиалах":"Order food & drinks"}</Link>
              </div>}
              <div className="mt-10">
                <MenuList
                  categories={categories}
                  items={items}
                  currency={site.currency}
                  lang={lang}
                  layout={site.theme.menuLayout}
                />
              </div>
            </div>
          </section>
    ),
  };
  return (
    <div className="min-h-svh pb-tabbar md:pb-0" id="top">
      <Header site={site} lang={lang} onLangChange={changeLang} homeHref={`/s/${slug}`} menuHref={`/s/${slug}/menu`} />

      <main>
        <Hero slug={slug} site={site} lang={lang} />

        {site.order.map(key => <Fragment key={key}>{blocks[key]}</Fragment>)}
      </main>

      <Footer site={site} lang={lang} menuHref={`/s/${slug}/menu`} />

      <MobileTabBar site={site} lang={lang} slug={slug} />
      <div className="hidden md:block">
        <FloatingCall phone={site.contact.phone} label={t.callNow} />
      </div>
      <PwaSetup label={site.brand.name} scope={`/s/${slug}`} />
    </div>
  );
}
