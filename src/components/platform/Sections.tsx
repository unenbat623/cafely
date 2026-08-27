"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight, CalendarCheck, Globe, Images, LayoutDashboard, MapPin,
  Palette, QrCode, Smartphone, Sparkles, UtensilsCrossed, Zap,
} from "lucide-react";

function Reveal({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------ Боломжууд */

const FEATURES = [
  { Icon: Palette, title: "12 дизайн загвар", text: "Espresso, Matcha, Noir Gold... Нэг товшилтоор бүтэн төрх солино. Дараа нь өнгө, фонт бүрийг өөрөө тааруулна." },
  { Icon: UtensilsCrossed, title: "Цэсний бүрэн удирдлага", text: "Ангилал, үнэ, зураг, тайлбар, хямдрал, шошго. Дууссан бол нэг товчоор нуух." },
  { Icon: QrCode, title: "QR цэс", text: "Ширээн дээр тавих QR код үүсгээд PNG, SVG-ээр татах, шууд хэвлэх. Зочин утсаараа уншуулаад цэсийг харна." },
  { Icon: MapPin, title: "Google Maps", text: "Координат эсвэл embed кодоор байршлаа тавь. Зочин 'Замын заавар' дарж шууд ирнэ." },
  { Icon: CalendarCheck, title: "Ширээний захиалга", text: "Онлайн захиалгын форм. Ирсэн хүсэлт админ самбарт шууд гарч, шинэ, баталгаажсан, ирсэн гэж ялгана." },
  { Icon: Globe, title: "Монгол / Англи", text: "Цэс, тайлбар бүрийг хоёр хэлээр. Зочин нэг товчоор хэлээ солино." },
  { Icon: Smartphone, title: "Гар утсанд төгс", text: "Бүх хуудас утас, таблет, компьютерт адилхан цэвэрхэн. Хөвөгч 'Залгах' товчтой." },
  { Icon: Images, title: "Зургийн цомог", text: "Орчны зургаа олноор нь байршуулж, дарааллыг чирж өөрчил." },
  { Icon: Zap, title: "Хурдан & SEO", text: "Server-side rendering, Google-д индекслэгдэх метадата, нээлттэй графикийн зураг." },
];

export function Features() {
  return (
    <section id="features" className="section-pad relative">
      <div className="container-x">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="eyebrow">Боломжууд</span>
          <h2 className="font-display mt-5 text-3xl font-extrabold uppercase leading-tight sm:text-5xl">
            Ресторанд хэрэгтэй <span className="gradient-text">бүх зүйл</span>
          </h2>
          <p className="mt-4 text-base leading-relaxed muted-text">
            Тусдаа програмист, дизайнер хөлслөх шаардлагагүй. Бүгд нэг самбараас.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={(i % 3) * 0.07}>
              <div className="group card sheen relative h-full overflow-hidden p-6 hover:-translate-y-1 hover:border-brand/50 hover:elev-3">
                <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--brand)_40%,transparent),transparent_70%)] opacity-0 transition duration-[var(--dur-slow)] group-hover:opacity-100" />
                <span className="relative grid h-11 w-11 place-items-center rounded-xl bg-[linear-gradient(140deg,color-mix(in_oklab,var(--brand)_26%,transparent),color-mix(in_oklab,var(--accent)_14%,transparent))] text-brand ring-1 ring-[color-mix(in_oklab,var(--brand)_28%,transparent)] transition duration-[var(--dur)] group-hover:scale-110">
                  <f.Icon size={20} />
                </span>
                <h3 className="font-display relative mt-4 text-lg font-bold tracking-tight">{f.title}</h3>
                <p className="relative mt-2 text-sm leading-relaxed muted-text">{f.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------- Хэрхэн ажилладаг */

const STEPS = [
  { n: "01", title: "Бүртгүүлж дэлгүүрээ үүсгэ", text: "И-мэйл, нэр, газрынхаа нэрийг бичихэд л хангалттай. Секундын дотор өөрийн хаягтай болно." },
  { n: "02", title: "Загвар, цэсээ тохируул", text: "Бэлэн дизайн сонгож, өнгө фонтоо өөрчил. Цэсээ нэмж, зураг, үнээ оруул." },
  { n: "03", title: "QR-аа хэвлээд эхэл", text: "Холбоосоо сошиалдаа тавь, QR-аа ширээн дээр байрлуул. Зочид шууд цэсийг чинь харна." },
];

export function HowItWorks() {
  return (
    <section id="how" className="section-pad relative overflow-hidden border-y border-line bg-[color-mix(in_oklab,var(--surface)_38%,var(--bg))]">
      <div className="orb orb-a float-y left-[-10rem] top-10 h-80 w-80 opacity-20" />
      <div className="container-x relative">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="eyebrow">Хэрхэн ажилладаг</span>
          <h2 className="font-display mt-5 text-3xl font-extrabold uppercase leading-tight sm:text-5xl">
            Гурван алхам, <span className="gradient-text">дуусчихлаа</span>
          </h2>
        </Reveal>

        <div className="relative mt-14 grid gap-5 lg:grid-cols-3">
          <div className="pointer-events-none absolute left-0 right-0 top-16 hidden h-px bg-[linear-gradient(90deg,transparent,color-mix(in_oklab,var(--brand)_60%,transparent),transparent)] lg:block" />
          {STEPS.map((s, i) => (
            <Reveal key={s.n} delay={i * 0.1}>
              <div className="card relative h-full p-7 transition hover:-translate-y-1 hover:border-brand/40 hover:elev-2">
                <span className="font-display grid h-12 w-12 place-items-center rounded-xl bg-[linear-gradient(135deg,var(--brand),var(--accent))] text-lg font-extrabold text-white elev-2">
                  {s.n}
                </span>
                <h3 className="font-display mt-5 text-xl font-bold">{s.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed muted-text">{s.text}</p>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.2} className="mt-10 text-center">
          <Link href="/register" className="btn btn-gradient !px-7 !py-3.5">
            Одоо эхлэх <ArrowRight size={17} />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- Онцлох */

export function Spotlight() {
  return (
    <section className="section-pad">
      <div className="container-x space-y-20">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <span className="eyebrow">
              <QrCode size={13} /> QR цэс
            </span>
            <h3 className="font-display mt-5 text-2xl font-extrabold leading-tight sm:text-4xl">
              Ширээн дээрх QR — цаасан цэсийг орлоно
            </h3>
            <p className="mt-4 leading-relaxed muted-text">
              Цэс өөрчлөгдөх бүрд шинээр хэвлэх шаардлагагүй. Админаас үнээ засмагц зочны утсанд шууд шинэчлэгдэнэ.
              QR кодоо өөрийн өнгөөр үүсгээд PNG, SVG-ээр татах, эсвэл шууд карт болгож хэвлэнэ.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm">
              {["Өнгө, хэмжээгээ өөрөө сонгоно", "PNG / SVG татах", "Ширээний карт болгож хэвлэх", "Дууссан хоолыг шууд нуух"].map((t) => (
                <li key={t} className="flex items-center gap-2.5">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-brand/15 text-brand">✓</span>
                  {t}
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="card relative grid place-items-center overflow-hidden p-10">
              <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_20%,color-mix(in_oklab,var(--brand)_22%,transparent),transparent_70%)]" />
              <div className="relative w-56 rounded-2xl border-2 border-brand/60 bg-white p-5 text-center text-black shadow-2xl">
                <p className="text-sm font-extrabold text-[color:var(--brand)]">Aroma Coffee</p>
                <p className="mt-0.5 text-[10px] opacity-60">Шинэхэн шарсан кофе</p>
                <div className="my-4 grid grid-cols-11 gap-[2px]" aria-hidden="true">
                  {Array.from({ length: 121 }, (_, k) => (
                    <span
                      key={k}
                      className="aspect-square rounded-[1px]"
                      style={{ background: qrCell(k) ? "#111" : "transparent" }}
                    />
                  ))}
                </div>
                <p className="text-[11px] font-medium">Цэсийг үзэхийн тулд уншуулна уу</p>
              </div>
            </div>
          </Reveal>
        </div>

        <div className="grid items-center gap-10 lg:grid-cols-2">
          <Reveal className="lg:order-2">
            <span className="eyebrow">
              <LayoutDashboard size={13} /> Админ самбар
            </span>
            <h3 className="font-display mt-5 text-2xl font-extrabold leading-tight sm:text-4xl">
              Бүх зүйлээ өөрөө удирдана
            </h3>
            <p className="mt-4 leading-relaxed muted-text">
              Үнэ өөрчлөх, шинэ хоол нэмэх, зураг солих, ажиллах цагаа шинэчлэх — бүгд хэдхэн товшилт.
              Хийсэн өөрчлөлт тань сайт дээр шууд харагдана.
            </p>
            <Link href="/register" className="btn btn-gradient mt-7 !px-6 !py-3">
              Самбарыг үзэх <ArrowRight size={16} />
            </Link>
          </Reveal>

          <Reveal delay={0.1} className="lg:order-1">
            <div className="card overflow-hidden p-0">
              <div className="flex items-center gap-2 border-b border-line px-4 py-3">
                <Sparkles size={14} className="text-brand" />
                <span className="text-xs font-semibold">Цэс удирдах</span>
              </div>
              <div className="space-y-2 p-4">
                {[
                  { name: "Капучино", price: "7,500₮", tag: "Эрэлттэй" },
                  { name: "Авокадо тост", price: "16,500₮", tag: "Онцлох" },
                  { name: "Тирамису", price: "12,000₮", tag: "" },
                  { name: "Ароома бургер", price: "26,000₮", tag: "Халуун ногоотой" },
                ].map((r) => (
                  <div key={r.name} className="flex items-center gap-3 rounded-xl border border-line p-2.5">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[color-mix(in_oklab,var(--brand)_14%,transparent)]">
                      🍽️
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{r.name}</span>
                      <span className="text-xs text-brand">{r.price}</span>
                    </span>
                    {r.tag ? (
                      <span className="shrink-0 rounded-pill bg-[color-mix(in_oklab,var(--brand)_16%,transparent)] px-2.5 py-1 text-[10px]">
                        {r.tag}
                      </span>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function qrCell(k: number) {
  const x = k % 11;
  const y = Math.floor(k / 11);
  const finder = (cx: number, cy: number) => Math.abs(x - cx) <= 1 && Math.abs(y - cy) <= 1;
  if (finder(1, 1) || finder(9, 1) || finder(1, 9)) return true;
  return (x * 7 + y * 5 + ((x * y) % 3)) % 3 === 0;
}

/* ------------------------------------------------------------------ FAQ */

const FAQS = [
  { q: "Програмчлалын мэдлэг хэрэгтэй юу?", a: "Огт шаардахгүй. Бүх зүйл товшиж сонгох, бичих замаар хийгддэг. Facebook хуудас удирдаж чаддаг хүн энийг ч гарцаагүй чадна." },
  { q: "Хэдэн дэлгүүр үүсгэж болох вэ?", a: "Нэг бүртгэл дээр олон салбар, олон газрын сайт үүсгэж болно. Эхлэл багцад 1 дэлгүүр, Про багцад олон салбар дэмжинэ." },
  { q: "Өөрийн домэйн холбож болох уу?", a: "Про багцад өөрийн домэйн (жишээ нь mycafe.mn) холбох боломжтой. Эхлэл, Бизнес багцад cafely.mn/s/таны-нэр гэсэн үнэгүй хаяг өгнө." },
  { q: "QR код яаж ажилладаг вэ?", a: "Админаас QR-аа үүсгэж татаад ширээн дээрээ тавина. Зочин утсаараа уншуулахад таны цэс шууд нээгдэнэ. Цэсээ өөрчлөхөд QR-ыг дахин хэвлэх шаардлагагүй." },
  { q: "Цэсээ монгол, англи хоёр хэлээр тавьж болох уу?", a: "Болно. Хоол бүрийн нэр, тайлбарыг хоёр хэлээр бичихэд зочин нэг товчоор хэлээ сольж харна." },
  { q: "Мэдээлэл маань хаана хадгалагдах вэ?", a: "Таны бүх өгөгдөл манай сервер дээр найдвартай хадгалагдана. Хүссэн үедээ тохиргоогоо JSON файлаар татаж нөөцлөх боломжтой." },
];

export function Faq() {
  return (
    <section id="faq" className="section-pad border-t border-line">
      <div className="container-x max-w-3xl">
        <Reveal className="text-center">
          <span className="eyebrow">Түгээмэл асуулт</span>
          <h2 className="font-display mt-5 text-3xl font-extrabold uppercase leading-tight sm:text-4xl">
            Асуух зүйл байна уу?
          </h2>
        </Reveal>

        <div className="mt-10 space-y-3">
          {FAQS.map((f, i) => (
            <Reveal key={f.q} delay={i * 0.05}>
              <details className="card group overflow-hidden p-0 transition hover:border-brand/40 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-left font-semibold transition hover:text-brand">
                  {f.q}
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line text-lg leading-none transition duration-[var(--dur)] [transition-timing-function:var(--ease-spring)] group-open:rotate-45 group-open:border-brand group-open:text-brand">
                    +
                  </span>
                </summary>
                <p className="px-5 pb-5 text-sm leading-relaxed muted-text">{f.a}</p>
              </details>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ CTA */

export function CtaBand() {
  return (
    <section className="section-pad">
      <div className="container-x">
        <Reveal>
          <div className="glow-border relative overflow-hidden rounded-3xl border border-line p-10 text-center sm:p-16">
            <div className="absolute inset-0 bg-[linear-gradient(135deg,color-mix(in_oklab,var(--brand)_28%,transparent),transparent_55%,color-mix(in_oklab,var(--accent)_22%,transparent))]" />
            <div className="orb orb-a float-y left-1/4 top-[-6rem] h-64 w-64 opacity-40" />
            <div className="relative">
              <h2 className="font-display text-3xl font-extrabold uppercase leading-tight sm:text-5xl">
                Өнөөдөр эхэлье
              </h2>
              <p className="mx-auto mt-4 max-w-lg leading-relaxed muted-text">
                Бүртгүүлээд 5 минутын дотор өөрийн сайт, QR цэстэй болно. Эхлэл багц үүрд үнэгүй.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link href="/register" className="btn btn-gradient !px-8 !py-4 text-base">
                  Үнэгүй дэлгүүр үүсгэх <ArrowRight size={18} />
                </Link>
                <Link href="/pricing" className="btn btn-ghost !px-8 !py-4 text-base">
                  Үнийн санал үзэх
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
