"use client";

import { useState } from "react";
import { preload } from "react-dom";
import { getImageProps } from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { DEFAULT_THEME, PRESETS } from "@/lib/theme";
import ShopPreview from "@/components/shared/ShopPreview";

const heroImage = getImageProps({src:"/demo/hero.jpg", width:360, height:180, alt:""}).props.src;

export default function Hero() {
  preload(heroImage, {as:"image",fetchPriority:"high"});
  const [index, select] = useState(0);
  const preset = PRESETS[index];
  const change = (delta: number) => select(i => (i + delta + PRESETS.length) % PRESETS.length);
  return (
    <section className="container-x grid items-center gap-12 pb-16 pt-32 sm:pt-40 lg:grid-cols-[0.9fr_1.1fr] lg:pb-28">
      <div>
        <p className="mb-5 text-sm font-semibold text-brand">Ресторан, кофе шопын удирдлага</p>
        <h1 className="font-display text-[clamp(2rem,4.3vw,3.8rem)] font-bold leading-[1.1] tracking-tight">
          Вэб сайт, QR цэсээ нэг дор удирдаарай
        </h1>
        <p className="mt-6 max-w-lg text-base leading-relaxed muted-text sm:text-lg">
          12 загвараас сонгож, хоолны зураг, үнэ, ажиллах цагаа оруулаарай. Цэсээ шинэчлэх бүрд QR кодоо дахин хэвлэх шаардлагагүй.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/register" className="btn btn-gradient">Үнэгүй эхлэх <ArrowRight size={17}/></Link>
          <Link href="#templates" className="btn btn-ghost">Загварууд үзэх</Link>
        </div>
      </div>
      <div id="preview" className="min-w-0">
        <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-xl">
          <div className="flex items-center justify-between gap-2 border-b border-line p-3">
            <button className="btn btn-ghost" aria-label="Өмнөх загвар" onClick={() => change(-1)}><ChevronLeft size={16}/></button>
            <span aria-live="polite" className="text-sm font-semibold">{preset.name} · {index + 1}/{PRESETS.length}</span>
            <button className="btn btn-ghost" aria-label="Дараах загвар" onClick={() => change(1)}><ChevronRight size={16}/></button>
          </div>
          <ShopPreview className="h-[370px]" theme={{ ...DEFAULT_THEME, ...preset, preset: preset.id }}
            data={{ name: "Aroma Coffee", image: heroImage, heroTitle: "Шинэхэн кофе, дулаан өглөө", badge: "Загварын жишээ" }} />
        </div>
        <Link className="mt-5 flex items-center justify-center gap-2 text-sm font-semibold text-brand" href={`/register?preset=${preset.id}`}>{preset.name} загвараар эхлэх <ArrowRight size={15}/></Link>
      </div>
    </section>
  );
}
