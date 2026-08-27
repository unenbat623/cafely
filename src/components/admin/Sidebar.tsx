"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck, ExternalLink, FileText, Images, LayoutDashboard, LogOut, MapPin,
  Menu, Palette, QrCode, Settings, UtensilsCrossed, X,
} from "lucide-react";
import { logoutAction } from "@/actions/auth";

const NAV = [
  { href: "/admin", label: "Хяналтын самбар", Icon: LayoutDashboard },
  { href: "/admin/theme", label: "Загвар & өнгө", Icon: Palette },
  { href: "/admin/content", label: "Нүүр хуудасны агуулга", Icon: FileText },
  { href: "/admin/menu", label: "Цэс удирдах", Icon: UtensilsCrossed },
  { href: "/admin/gallery", label: "Зургийн цомог", Icon: Images },
  { href: "/admin/contact", label: "Холбоо & байршил", Icon: MapPin },
  { href: "/admin/reservations", label: "Ширээний захиалга", Icon: CalendarCheck, badge: true },
  { href: "/admin/qr", label: "QR код", Icon: QrCode },
  { href: "/admin/account", label: "Тохиргоо", Icon: Settings },
];

export default function Sidebar({
  brandName,
  logo,
  newReservations,
}: {
  brandName: string;
  logo: string;
  newReservations: number;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const nav = (
    <nav className="flex flex-col gap-1">
      {NAV.map(({ href, label, Icon, badge }) => {
        const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-3 rounded-[calc(var(--radius)*0.7)] px-3.5 py-2.5 text-sm font-medium transition ${
              active
                ? "bg-brand text-brand-fg"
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

  return (
    <>
      {/* Гар утасны толгой */}
      <div className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3 lg:hidden">
        <span className="font-display truncate font-bold">{brandName}</span>
        <button type="button" onClick={() => setOpen(true)} className="btn btn-ghost !p-2" aria-label="Цэс">
          <Menu size={20} />
        </button>
      </div>

      {/* Desktop */}
      <aside className="sticky top-0 hidden h-svh w-72 shrink-0 flex-col border-r border-line bg-surface p-4 lg:flex">
        <Brand brandName={brandName} logo={logo} />
        <div className="mt-6 flex-1 overflow-y-auto">{nav}</div>
        <Bottom />
      </aside>

      {/* Mobile drawer */}
      <div className={`fixed inset-0 z-50 lg:hidden ${open ? "visible" : "invisible"}`}>
        <div
          className={`absolute inset-0 bg-black/60 transition-opacity ${open ? "opacity-100" : "opacity-0"}`}
          onClick={() => setOpen(false)}
        />
        <aside
          className={`absolute left-0 top-0 flex h-full w-[80%] max-w-xs flex-col border-r border-line bg-surface p-4 transition-transform duration-300 ${
            open ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-start justify-between">
            <Brand brandName={brandName} logo={logo} />
            <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost !p-2" aria-label="Хаах">
              <X size={18} />
            </button>
          </div>
          <div className="mt-6 flex-1 overflow-y-auto">{nav}</div>
          <Bottom />
        </aside>
      </div>
    </>
  );
}

function Brand({ brandName, logo }: { brandName: string; logo: string }) {
  return (
    <div className="flex items-center gap-3">
      {logo ? (
        <Image src={logo} alt="" width={40} height={40} unoptimized className="h-10 w-10 rounded-xl object-cover" />
      ) : (
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand text-lg">☕</span>
      )}
      <span className="min-w-0">
        <span className="block truncate text-sm font-bold">{brandName}</span>
        <span className="block text-xs muted-text">Админ самбар</span>
      </span>
    </div>
  );
}

function Bottom() {
  return (
    <div className="mt-4 space-y-2 border-t border-line pt-4">
      <Link href="/" target="_blank" className="btn btn-ghost w-full !justify-start !py-2.5 text-sm">
        <ExternalLink size={16} /> Сайтыг үзэх
      </Link>
      <form action={logoutAction}>
        <button type="submit" className="btn btn-ghost w-full !justify-start !py-2.5 text-sm text-red-400">
          <LogOut size={16} /> Гарах
        </button>
      </form>
    </div>
  );
}
