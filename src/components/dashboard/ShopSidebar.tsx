"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck, Clock, CookingPot, ExternalLink, FileText, Images, LayoutDashboard, MapPin,
  BarChart3, CreditCard, Palette, QrCode, Settings, UtensilsCrossed,
} from "lucide-react";

const NAV = [
  { seg: "", label: "Тойм", Icon: LayoutDashboard },
  { seg: "theme", label: "Дизайн & өнгө", Icon: Palette },
  { seg: "content", label: "Агуулга", Icon: FileText },
  { seg: "orders", label: "Хоолны захиалга", Icon: CookingPot },
  { seg: "sales", label: "Борлуулалт", Icon: BarChart3 },
  { seg: "menu", label: "Цэс", Icon: UtensilsCrossed },
  { seg: "gallery", label: "Зургийн цомог", Icon: Images },
  { seg: "contact", label: "Холбоо & байршил", Icon: MapPin },
  { seg: "reservations", label: "Ширээний захиалга", Icon: CalendarCheck, badge: true },
  { seg: "attendance", label: "Цаг бүртгэл", Icon: Clock },
  { seg: "qr", label: "QR код", Icon: QrCode },
  { seg: "payments", label: "Төлбөр & багц", Icon: CreditCard },
  { seg: "settings", label: "Дэлгүүрийн тохиргоо", Icon: Settings },
];

export default function ShopSidebar({
  slug,
  shopName,
  planName,
  newReservations,
}: {
  slug: string;
  shopName: string;
  planName: string;
  newReservations: number;
}) {
  const pathname = usePathname();
  const base = `/dashboard/${slug}`;

  const nav = (
    <nav className="flex flex-col gap-1">
      {NAV.map(({ seg, label, Icon, badge }) => {
        const href = seg ? `${base}/${seg}` : base;
        const active = seg ? pathname.startsWith(href) : pathname === base;
        return (
          <Link
            key={seg || "root"}
            href={href}
            className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
              active
                ? "bg-[linear-gradient(100deg,var(--brand),var(--accent))] text-white shadow-[0_10px_30px_-16px_var(--brand)]"
                : "muted-text hover:bg-[color-mix(in_oklab,var(--text)_8%,transparent)] hover:text-content"
            }`}
          >
            <Icon size={17} />
            <span className="flex-1">{label}</span>
            {badge && newReservations > 0 ? (
              <span className={`rounded-pill px-2 py-0.5 text-[11px] font-bold ${active ? "bg-black/25" : "bg-red-500 text-white"}`}>
                {newReservations}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  const head = (
    <div className="rounded-xl border border-line bg-[color-mix(in_oklab,var(--text)_4%,transparent)] p-3.5">
      <p className="truncate text-sm font-bold">{shopName}</p>
      <p className="mt-0.5 truncate text-xs muted-text">/s/{slug}</p>
      <div className="mt-3 flex items-center gap-2">
        <span className="rounded-pill bg-[color-mix(in_oklab,var(--brand)_18%,transparent)] px-2.5 py-1 text-[10px] font-bold uppercase text-brand">
          {planName}
        </span>
        <Link
          href={`/s/${slug}`}
          target="_blank"
          className="inline-flex items-center gap-1 text-[11px] muted-text transition hover:text-brand"
        >
          Сайт үзэх <ExternalLink size={11} />
        </Link>
      </div>
    </div>
  );

  return (
    <>
      <div className="sticky top-[3.6rem] z-40 flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-2.5 lg:hidden">
        <span className="min-w-0">
          <span className="block truncate text-sm font-bold">{shopName}</span>
          <span className="block truncate text-[11px] muted-text">/s/{slug} · {planName}</span>
        </span>
        <Link href={`/s/${slug}`} target="_blank" className="tap shrink-0 rounded-full border border-line px-3 text-xs" >
          <ExternalLink size={14} />
        </Link>
      </div>

      <aside className="sticky top-[3.75rem] hidden h-[calc(100svh-3.75rem)] w-72 shrink-0 flex-col border-r border-line p-4 lg:flex">
        {head}
        <div className="mt-4 flex-1 overflow-y-auto">{nav}</div>
      </aside>

    </>
  );
}
