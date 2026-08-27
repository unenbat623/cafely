import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import Logo from "./Logo";

export default function AuthShell({
  title,
  subtitle,
  children,
  footer,
  bullets,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
  bullets: string[];
}) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[1fr_minmax(0,32rem)]">
      {/* Зүүн тал — дүрслэл */}
      <aside className="relative hidden overflow-hidden border-r border-line bg-[color-mix(in_oklab,var(--surface)_40%,var(--bg))] lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="absolute inset-0 grid-bg opacity-60" />
        <div className="orb orb-a float-y -left-24 top-10 h-96 w-96" />
        <div className="orb orb-b float-x bottom-0 right-[-6rem] h-80 w-80 opacity-40" />

        <div className="relative">
          <Logo />
        </div>

        <div className="relative max-w-md">
          <h2 className="font-display text-4xl font-extrabold uppercase leading-[1.05]">
            Ресторанаа <span className="gradient-text">онлайн болго</span>
          </h2>
          <ul className="mt-8 space-y-3.5">
            {bullets.map((b) => (
              <li key={b} className="flex items-start gap-3">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand/20 text-brand">
                  <Check size={12} strokeWidth={3} />
                </span>
                <span className="text-sm leading-relaxed">{b}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs muted-text">© {new Date().getFullYear()} Cafely</p>
      </aside>

      {/* Баруун тал — форм */}
      <main className="relative flex flex-col justify-center px-5 py-10 sm:px-10">
        <div className="orb orb-a right-[-8rem] top-[-6rem] h-64 w-64 opacity-25 lg:hidden" />
        <div className="relative mx-auto w-full max-w-sm">
          <div className="lg:hidden">
            <Logo />
          </div>

          <Link
            href="/"
            className="mt-8 inline-flex items-center gap-2 text-sm muted-text transition hover:text-brand lg:mt-0"
          >
            <ArrowLeft size={15} /> Нүүр хуудас
          </Link>

          <h1 className="font-display mt-6 text-3xl font-extrabold">{title}</h1>
          <p className="mt-2 text-sm muted-text">{subtitle}</p>

          <div className="mt-8">{children}</div>

          <div className="mt-8 text-center text-sm muted-text">{footer}</div>
        </div>
      </main>
    </div>
  );
}
