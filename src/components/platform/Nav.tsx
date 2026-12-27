"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, LayoutDashboard, Menu, X } from "lucide-react";
import Logo from "./Logo";

const LINKS = [
  { href: "/business#features", label: "Боломжууд" },
  { href: "/business#templates", label: "Загварууд" },
  { href: "/business#how", label: "Хэрхэн ажилладаг" },
  { href: "/pricing", label: "Үнийн санал" },
];

export default function Nav({ userName }: { userName?: string | null }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-1 pt-3 sm:px-4">
      <div
        className={`container-x flex items-center justify-between gap-1 sm:gap-4 rounded-2xl px-1 py-2.5 transition-all duration-300 sm:px-5 ${
          scrolled ? "glass-panel shadow-[0_18px_50px_-30px_#000]" : "border border-transparent"
        }`}
      >
        <Logo />

        <nav className="hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-pill px-3.5 py-2 text-sm font-medium muted-text transition hover:bg-[color-mix(in_oklab,var(--text)_8%,transparent)] hover:text-content"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {userName ? (
            <Link href="/dashboard" className="btn btn-gradient !px-2 !py-2.5 text-xs sm:!px-4 sm:text-sm">
              <LayoutDashboard size={16} /> Миний самбар
            </Link>
          ) : (
            <>
              <Link href="/login" className="hidden btn btn-ghost !py-2.5 text-sm sm:inline-flex">
                Нэвтрэх
              </Link>
              <Link href="/register" className="btn btn-gradient !px-2 !py-2.5 text-xs sm:!px-4 sm:text-sm">
                Дэлгүүр үүсгэх <ArrowRight size={15} />
              </Link>
            </>
          )}
          <button type="button" onClick={() => setOpen(true)} className="btn btn-ghost !p-2.5 lg:hidden" aria-label="Цэс">
            <Menu size={18} />
          </button>
        </div>
      </div>

      <div className={`fixed inset-0 z-[60] lg:hidden ${open ? "visible" : "invisible"}`}>
        <div
          className={`absolute inset-0 bg-black/70 transition-opacity ${open ? "opacity-100" : "opacity-0"}`}
          onClick={() => setOpen(false)}
        />
        <aside
          className={`absolute right-0 top-0 h-full w-[82%] max-w-sm border-l border-line bg-surface p-6 transition-transform duration-300 ${
            open ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="mb-8 flex items-center justify-between">
            <Logo />
            <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost !p-2" aria-label="Хаах">
              <X size={18} />
            </button>
          </div>
          <nav className="flex flex-col gap-1">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-4 py-3.5 font-medium transition hover:bg-[color-mix(in_oklab,var(--text)_8%,transparent)]"
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="mt-8 space-y-2">
            {userName ? (
              <Link href="/dashboard" className="btn btn-gradient w-full">
                Миний самбар
              </Link>
            ) : (
              <>
                <Link href="/register" className="btn btn-gradient w-full">
                  Дэлгүүр үүсгэх
                </Link>
                <Link href="/login" className="btn btn-ghost w-full">
                  Нэвтрэх
                </Link>
              </>
            )}
          </div>
        </aside>
      </div>
    </header>
  );
}
