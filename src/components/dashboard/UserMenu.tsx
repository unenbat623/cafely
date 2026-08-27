"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, LogOut, Plus, Settings, Store } from "lucide-react";
import { logoutAction } from "@/actions/auth";
import Logo from "@/components/platform/Logo";

export default function UserMenu({ name, email }: { name: string; email: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <header className="sticky top-0 z-50 border-b border-line glass">
      <div className="container-x flex items-center justify-between gap-4 py-3">
        <div className="flex items-center gap-6">
          <Logo href="/dashboard" />
          <Link href="/dashboard" className="hidden text-sm font-medium muted-text transition hover:text-content sm:block">
            Миний дэлгүүрүүд
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/dashboard/new" className="btn btn-gradient !py-2.5 text-sm">
            <Plus size={15} /> <span className="hidden sm:inline">Шинэ дэлгүүр</span>
          </Link>

          <div ref={ref} className="relative">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="btn btn-ghost !gap-2 !px-2.5 !py-2 text-sm"
            >
              <span className="grid h-7 w-7 place-items-center rounded-full bg-[linear-gradient(135deg,var(--brand),var(--accent))] text-xs font-bold text-white">
                {name.slice(0, 1).toUpperCase()}
              </span>
              <span className="hidden max-w-24 truncate sm:block">{name}</span>
              <ChevronDown size={14} className={`transition ${open ? "rotate-180" : ""}`} />
            </button>

            {open ? (
              <div className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-xl border border-line bg-surface shadow-2xl">
                <div className="border-b border-line px-4 py-3">
                  <p className="truncate text-sm font-semibold">{name}</p>
                  <p className="truncate text-xs muted-text">{email}</p>
                </div>
                <div className="p-1.5">
                  <Link
                    href="/dashboard"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm transition hover:bg-[color-mix(in_oklab,var(--text)_8%,transparent)]"
                  >
                    <Store size={15} /> Миний дэлгүүрүүд
                  </Link>
                  <Link
                    href="/dashboard/account"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm transition hover:bg-[color-mix(in_oklab,var(--text)_8%,transparent)]"
                  >
                    <Settings size={15} /> Хувийн тохиргоо
                  </Link>
                  <form action={logoutAction}>
                    <button
                      type="submit"
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-red-400 transition hover:bg-red-500/10"
                    >
                      <LogOut size={15} /> Гарах
                    </button>
                  </form>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
