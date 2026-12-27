import Link from "next/link";
import Logo from "./Logo";

const COLS = [
  {
    title: "Бүтээгдэхүүн",
    links: [
      { href: "/business#features", label: "Боломжууд" },
      { href: "/business#templates", label: "Дизайн загварууд" },
      { href: "/pricing", label: "Үнийн санал" },
      { href: "/business#preview", label: "Жишээ сайт" },
    ],
  },
  {
    title: "Бүртгэл",
    links: [
      { href: "/register", label: "Дэлгүүр үүсгэх" },
      { href: "/login", label: "Нэвтрэх" },
      { href: "/dashboard", label: "Удирдлагын самбар" },
    ],
  },
  {
    title: "Тусламж",
    links: [
      { href: "/business#how", label: "Хэрхэн ажилладаг" },
      { href: "/business#faq", label: "Түгээмэл асуулт" },
      { href: "mailto:hello@cafely.mn", label: "hello@cafely.mn" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-line bg-[color-mix(in_oklab,var(--surface)_45%,var(--bg))]">
      <div className="orb orb-a -left-40 -top-40 h-96 w-96 opacity-20" />
      <div className="container-x relative grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed muted-text">
            Ресторан, кофе шопуудад зориулсан вэб сайт бүтээгч. Кодгүйгээр, минутын дотор.
          </p>
        </div>

        {COLS.map((col) => (
          <div key={col.title}>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider">{col.title}</h3>
            <ul className="space-y-2.5 text-sm">
              {col.links.map((l) => (
                <li key={l.href + l.label}>
                  <Link href={l.href} className="muted-text transition hover:text-brand">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="hairline">
        <div className="container-x flex flex-col items-center justify-between gap-3 py-5 text-xs muted-text sm:flex-row">
          <p>© {new Date().getFullYear()} Cafely. Бүх эрх хуулиар хамгаалагдсан.</p>
          <p>Made with ☕ in Mongolia</p>
        </div>
      </div>
    </footer>
  );
}
