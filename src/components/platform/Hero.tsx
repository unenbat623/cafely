"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Play, Sparkles } from "lucide-react";
import { DEFAULT_THEME, PRESETS } from "@/lib/theme";
import ShopPreview from "@/components/shared/ShopPreview";
import HeroCanvas from "./HeroCanvas";

const PREVIEW = {
  name: "Aroma Coffee",
  tagline: "Шинэхэн шарсан кофе, гэрийн амттай хоол",
  heroTitle: "Өдрийг сайхан кофеор эхлүүл",
  badge: "Улаанбаатар · 2015 оноос",
};

const STATS = [
  { value: "12", label: "бэлэн дизайн" },
  { value: "5 мин", label: "нээхэд хангалттай" },
  { value: "0₮", label: "эхлэхэд" },
];

export default function Hero() {
  const [i, setI] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setI((v) => (v + 1) % PRESETS.length), 4200);
    return () => clearInterval(id);
  }, []);

  const preset = PRESETS[i];
  const theme = { ...DEFAULT_THEME, ...preset, preset: preset.id };

  return (
    <section className="relative overflow-hidden pb-20 pt-32 sm:pt-40">
      <div className="absolute inset-0 grid-bg" />
      <div className="orb orb-a float-y -left-32 top-0 h-[30rem] w-[30rem] opacity-35" />
      <div className="orb orb-b float-x right-[-10rem] top-24 h-[26rem] w-[26rem] opacity-25" />
      <div className="orb orb-c bottom-0 left-1/3 h-72 w-72 opacity-20" />

      {/* WebGL дэвсгэр — дэмжигдэхгүй бол дээрх CSS давхаргууд үлдэнэ */}
      <HeroCanvas
        colors={{ a: preset.primary, b: preset.accent }}
        className="pointer-events-none absolute inset-x-0 top-[-6rem] h-[46rem] [mask-image:radial-gradient(70%_60%_at_50%_40%,#000_35%,transparent_78%)]"
      />

      <div className="container-x relative">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mx-auto max-w-3xl text-center"
        >
          <span className="eyebrow">
            <Sparkles size={13} /> Ресторан & кофе шопод зориулав
          </span>

          <h1 className="font-display mt-6 text-[2.15rem] font-extrabold uppercase leading-[0.95] tracking-tight [text-wrap:balance] xs:text-[2.6rem] sm:text-6xl lg:text-7xl">
            Өөрийн газрын
            <br />
            вэб сайтыг{" "}
            <span className="gradient-text">5 минутад</span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed muted-text sm:text-lg">
            Код бичихгүйгээр. Бэлэн дизайн загвараа сонгоод, өнгө, фонт, цэсээ өөрчил. QR цэс, Google Maps,
            ширээний захиалга — бүгд багтсан.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link href="/register" className="btn btn-gradient group !px-7 !py-3.5 text-base active:scale-[0.97]">
              Үнэгүй эхлэх{" "}
              <ArrowRight size={18} className="transition-transform duration-[var(--dur)] group-hover:translate-x-1" />
            </Link>
            <Link href="/s/aroma" className="btn btn-ghost !px-7 !py-3.5 text-base active:scale-[0.97]">
              <Play size={16} /> Жишээ сайт үзэх
            </Link>
          </div>

          <p className="mt-5 text-xs muted-text">Кредит карт шаардахгүй · Монгол хэл дээр · Гар утсанд бүрэн тохирсон</p>
        </motion.div>

        {/* Амьд урьдчилан харах */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto mt-16 max-w-5xl"
        >
          <div className="absolute -inset-x-10 -top-10 bottom-0 -z-10 rounded-[3rem] bg-[radial-gradient(60%_60%_at_50%_0%,color-mix(in_oklab,var(--brand)_35%,transparent),transparent_70%)]" />

          {/* Хөтчийн хүрээ */}
          <div className="glow-border overflow-hidden rounded-2xl border border-line bg-surface elev-3 ring-soft">
            <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
              <span className="flex gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-red-400/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-yellow-400/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-green-400/70" />
              </span>
              <span className="mx-auto flex items-center gap-1.5 rounded-md bg-[color-mix(in_oklab,var(--text)_7%,transparent)] px-3 py-1 text-[11px] muted-text">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400/80" />
                cafely.mn/s/aroma
              </span>
              <span className="hidden rounded-pill border border-line px-2.5 py-1 text-[10px] font-semibold sm:block">
                {preset.emoji} {preset.name}
              </span>
            </div>

            <div className="relative aspect-16/10 sm:aspect-16/9">
              <AnimatePresence mode="wait">
                <motion.div
                  key={preset.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.5 }}
                  className="absolute inset-0"
                >
                  <ShopPreview theme={theme} data={PREVIEW} className="h-full" />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Утасны хүрээ */}
          <div className="absolute -bottom-8 -right-2 hidden w-44 rounded-[1.6rem] border-4 border-[color-mix(in_oklab,var(--text)_16%,var(--bg))] bg-surface elev-3 sm:block lg:-right-10 lg:w-52">
            <span className="absolute left-1/2 top-1.5 z-10 h-1 w-10 -translate-x-1/2 rounded-full bg-[color-mix(in_oklab,var(--text)_28%,transparent)]" />
            <div className="relative aspect-9/19 overflow-hidden rounded-[1.2rem]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={preset.id + "-phone"}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.5 }}
                  className="absolute inset-0"
                >
                  <ShopPreview theme={theme} data={PREVIEW} variant="phone" className="h-full" />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </motion.div>

        {/* Тоон үзүүлэлт */}
        <div className="mx-auto mt-24 grid max-w-2xl grid-cols-3 gap-4 sm:mt-20">
          {STATS.map((s) => (
            <div key={s.label} className="text-center">
              <div className="font-display text-2xl font-extrabold sm:text-4xl">{s.value}</div>
              <div className="mt-1 text-xs muted-text sm:text-sm">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
