"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarCheck, Home, MapPin, Phone, UtensilsCrossed } from "lucide-react";
import type { SiteSettings } from "@/lib/types";
import { dict, type Lang } from "@/lib/i18n";
import { telHref } from "@/lib/utils";

type Tab = {
  id: string;
  label: string;
  Icon: typeof Home;
  href: string;
  external?: boolean;
};

/** Апп маягийн доод навигаци — зөвхөн гар утсанд */
export default function MobileTabBar({ site, lang, slug }: { site: SiteSettings; lang: Lang; slug: string }) {
  const t = dict(lang);
  const [active, setActive] = useState("top");

  const tabs: Tab[] = [
    { id: "top", label: t.today === "Өнөөдөр" ? "Нүүр" : "Home", Icon: Home, href: "#top" },
    site.sections.menu ? { id: "menu", label: t.menu, Icon: UtensilsCrossed, href: "#menu" } : null,
    site.sections.location ? { id: "location", label: t.location, Icon: MapPin, href: "#location" } : null,
    site.sections.reserve && site.reservation.enabled
      ? { id: "reserve", label: t.reserve, Icon: CalendarCheck, href: "#reserve" }
      : null,
    site.contact.phone ? { id: "call", label: t.call, Icon: Phone, href: telHref(site.contact.phone), external: true } : null,
  ].filter(Boolean) as Tab[];

  useEffect(() => {
    const ids = tabs.filter((x) => !x.external && x.id !== "top").map((x) => x.id);
    const nodes = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (!nodes.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
        else if (window.scrollY < 200) setActive("top");
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: [0, 0.25, 0.5] },
    );
    nodes.forEach((n) => io.observe(n));

    const onScroll = () => {
      if (window.scrollY < 200) setActive("top");
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [site.sections.menu, site.sections.location, site.sections.reserve]);

  if (tabs.length < 2) return null;

  return (
    <nav
      className="glass fixed inset-x-0 bottom-0 z-50 border-t border-line md:hidden no-print"
      style={{ paddingBottom: "max(env(safe-area-inset-bottom, 0px), 0.35rem)" }}
      aria-label="Доод цэс"
    >
      <ul className="mx-auto flex max-w-lg items-stretch">
        {tabs.map(({ id, label, Icon, href, external }) => {
          const on = active === id;
          const content = (
            <span className="tap-pop flex w-full flex-col items-center gap-1 px-1 pb-2 pt-2.5">
              <span
                className={`grid h-8 w-14 place-items-center rounded-full transition ${
                  on ? "bg-[color-mix(in_oklab,var(--brand)_20%,transparent)] text-brand" : "muted-text"
                }`}
              >
                <Icon size={19} strokeWidth={on ? 2.4 : 1.9} />
              </span>
              <span className={`text-[10px] font-medium leading-none ${on ? "text-brand" : "muted-text"}`}>{label}</span>
            </span>
          );

          return (
            <li key={id} className="flex-1">
              {external ? (
                <a href={href} className="block" aria-label={label}>
                  {content}
                </a>
              ) : (
                <Link href={href === "#top" ? `/s/${slug}` : href} scroll className="block" aria-label={label}>
                  {content}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
