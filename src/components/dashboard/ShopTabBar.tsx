"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck, Clock, CookingPot, ExternalLink, FileText, Images, LayoutDashboard, MapPin,
  BarChart3, CreditCard, MoreHorizontal, Palette, QrCode, Settings, Store, UtensilsCrossed, X,
} from "lucide-react";

const MAIN = [
  { seg: "", label: "Тойм", Icon: LayoutDashboard },
  { seg: "orders", label: "Хоол", Icon: CookingPot },
  { seg: "menu", label: "Цэс", Icon: UtensilsCrossed },
  { seg: "reservations", label: "Ширээ", Icon: CalendarCheck, badge: true },
];

const MORE = [
  { seg: "sales", label: "Борлуулалт", Icon: BarChart3 },
  { seg: "payments", label: "Төлбөр & багц", Icon: CreditCard },
  { seg: "theme", label: "Дизайн", Icon: Palette },
  { seg: "content", label: "Агуулга", Icon: FileText },
  { seg: "gallery", label: "Зургийн цомог", Icon: Images },
  { seg: "contact", label: "Холбоо & байршил", Icon: MapPin },
  { seg: "attendance", label: "Цаг бүртгэл", Icon: Clock },
  { seg: "qr", label: "QR код", Icon: QrCode },
  { seg: "settings", label: "Дэлгүүрийн тохиргоо", Icon: Settings },
];

/** Апп маягийн доод навигаци — dashboard-ын гар утасны хувилбар */
export default function ShopTabBar({ slug, newReservations }: { slug: string; newReservations: number }) {
  const pathname = usePathname();
  const [sheet, setSheet] = useState(false);
  const base = `/dashboard/${slug}`;

  useEffect(() => {
    document.body.style.overflow = sheet ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [sheet]);

  const isMore = MORE.some((m) => pathname.startsWith(`${base}/${m.seg}`));

  return (
    <>
      <nav
        className="glass fixed inset-x-0 bottom-0 z-50 border-t border-line lg:hidden"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom, 0px), 0.35rem)" }}
        aria-label="Доод цэс"
      >
        <ul className="flex items-stretch">
          {MAIN.map(({ seg, label, Icon, badge }) => {
            const href = seg ? `${base}/${seg}` : base;
            const on = seg ? pathname.startsWith(href) : pathname === base;
            return (
              <li key={seg || "root"} className="flex-1">
                <Link href={href} className="block" aria-label={label}>
                  <span className="tap-pop flex flex-col items-center gap-1 px-1 pb-2 pt-2.5">
                    <span
                      className={`relative grid h-8 w-14 place-items-center rounded-full transition ${
                        on ? "bg-[color-mix(in_oklab,var(--brand)_20%,transparent)] text-brand" : "muted-text"
                      }`}
                    >
                      <Icon size={19} strokeWidth={on ? 2.4 : 1.9} />
                      {badge && newReservations > 0 ? (
                        <span className="absolute right-2.5 top-0.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-[var(--bg)]" />
                      ) : null}
                    </span>
                    <span className={`text-[10px] font-medium leading-none ${on ? "text-brand" : "muted-text"}`}>{label}</span>
                  </span>
                </Link>
              </li>
            );
          })}

          <li className="flex-1">
            <button type="button" onClick={() => setSheet(true)} className="block w-full" aria-label="Илүү">
              <span className="tap-pop flex flex-col items-center gap-1 px-1 pb-2 pt-2.5">
                <span
                  className={`grid h-8 w-14 place-items-center rounded-full transition ${
                    isMore ? "bg-[color-mix(in_oklab,var(--brand)_20%,transparent)] text-brand" : "muted-text"
                  }`}
                >
                  <MoreHorizontal size={19} strokeWidth={isMore ? 2.4 : 1.9} />
                </span>
                <span className={`text-[10px] font-medium leading-none ${isMore ? "text-brand" : "muted-text"}`}>Илүү</span>
              </span>
            </button>
          </li>
        </ul>
      </nav>

      {sheet ? (
        <div className="fixed inset-0 z-[70] flex items-end lg:hidden" role="dialog" aria-modal="true">
          <div className="sheet-backdrop absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSheet(false)} />
          <div
            className="sheet-panel relative w-full rounded-t-3xl border-t border-line bg-surface"
            style={{ paddingBottom: "max(env(safe-area-inset-bottom, 0px), 1rem)" }}
          >
            <div className="sheet-grabber" />
            <div className="flex items-center justify-between px-5 pb-2 pt-2">
              <h2 className="font-display text-base font-bold">Бусад хэсгүүд</h2>
              <button type="button" onClick={() => setSheet(false)} className="tap -mr-2 muted-text" aria-label="Хаах">
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 p-4 pt-2">
              {MORE.map(({ seg, label, Icon }) => (
                <Link
                  key={seg}
                  href={`${base}/${seg}`}
                  onClick={() => setSheet(false)}
                  className="flex items-center gap-3 rounded-xl border border-line px-3.5 py-3.5 text-sm font-medium transition active:scale-[0.98]"
                >
                  <Icon size={17} className="shrink-0 text-brand" />
                  <span className="truncate">{label}</span>
                </Link>
              ))}
            </div>

            <div className="hairline mx-4 grid grid-cols-2 gap-2 pt-3">
              <Link
                href={`/s/${slug}`}
                target="_blank"
                onClick={() => setSheet(false)}
                className="btn btn-ghost !py-3 text-sm"
              >
                <ExternalLink size={15} /> Сайт үзэх
              </Link>
              <Link href="/dashboard" onClick={() => setSheet(false)} className="btn btn-ghost !py-3 text-sm">
                <Store size={15} /> Дэлгүүр солих
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
