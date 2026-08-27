"use client";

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
  site,
  categories,
  items,
  featured,
  slug,
}: {
  site: SiteSettings;
  categories: Category[];
  items: MenuItem[];
  featured: MenuItem[];
  slug: string;
}) {
  const [lang, changeLang] = useLang();
  const t = dict(lang);

  return (
    <div className="min-h-svh pb-tabbar md:pb-0" id="top">
      <Header site={site} lang={lang} onLangChange={changeLang} homeHref={`/s/${slug}`} menuHref={`/s/${slug}/menu`} />

      <main>
        <Hero site={site} lang={lang} />

        {site.sections.features ? <Features site={site} /> : null}
        {site.sections.about ? <About site={site} lang={lang} /> : null}
        {site.sections.featured ? <Featured items={featured} currency={site.currency} lang={lang} /> : null}

        {site.sections.menu ? (
          <section id="menu" className="section-pad">
            <div className="container-x">
              <SectionHead eyebrow={t.menu} title={t.viewMenu} sub={site.brand.tagline} />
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
        ) : null}

        {site.sections.gallery ? <Gallery site={site} lang={lang} /> : null}
        <HoursAndLocation site={site} lang={lang} />
        {site.sections.reserve && site.reservation.enabled ? <ReserveForm site={site} lang={lang} slug={slug} /> : null}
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
