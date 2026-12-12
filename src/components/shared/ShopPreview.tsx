"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import { themeToCssVars, type ThemeConfig } from "@/lib/theme";
import { fontStack } from "@/lib/fonts";
import styles from "./ShopPreview.module.css";

export type PreviewProduct = { name: string; price: number; image: string; available?: boolean };
export type PreviewData = {
  name: string;
  tagline?: string;
  heroTitle?: string;
  badge?: string;
  currency?: string;
  image?: string;
  logo?: string;
  products?: PreviewProduct[];
};

const examples: PreviewProduct[] = [
  { name: "Капучино", price: 7500, image: "/demo/cappuccino.jpg" },
  { name: "Авокадо тост", price: 16500, image: "/demo/avocado.jpg" },
  { name: "Чизкейк", price: 11000, image: "/demo/cheesecake.jpg" },
];

const exampleCovers: Record<string, string> = {
  latte: "latte", noir: "espresso", sakura: "cheesecake", ocean: "iced-latte",
  sunset: "pancake", forest: "matcha", vintage: "croissant", midnight: "tiramisu",
};

function Photo({ src, alt, sizes, priority }: { src: string; alt: string; sizes: string; priority?: boolean }) {
  return <Image src={src} alt={alt} fill sizes={sizes} preload={priority} unoptimized={!src.startsWith("/demo/")} className="object-cover" />;
}

export default function ShopPreview({ theme, data, variant = "desktop", className, priority }: {
  theme: ThemeConfig;
  data: PreviewData;
  variant?: "desktop" | "phone" | "card";
  className?: string;
  priority?: boolean;
}) {
  const products = data.products ?? examples;
  const hero = data.image ?? `/demo/${exampleCovers[theme.preset] ?? "hero"}.jpg`;
  const layout = theme.menuLayout;
  const vars = {
    ...themeToCssVars(theme),
    "--font-heading": fontStack(theme.headingFont),
    "--font-body": fontStack(theme.bodyFont),
    "--border": "color-mix(in oklab, var(--text) 14%, transparent)",
    "--cover": theme.heroStyle === "minimal" ? "31%" : (26 + theme.heroHeight * .19) + "%",
    "--inset": Math.max(3, (1600 - theme.container) / 90) + "%",
  } as CSSProperties;
  return (
    <div style={vars} className={`${styles.frame} ${className ?? ""}`} data-preview={theme.preset}>
      <div className={styles.bar}>
        <span className={styles.mark}>{data.logo ? <Photo src={data.logo} alt="" sizes="36px"/> : data.name.slice(0,1)}</span>
        <strong>{data.name}</strong>
        <span className={styles.label}>{data.products ? "Цэс" : "Жишээ цэс"}</span>
      </div>
      <div className={styles.hero} data-style={theme.heroStyle}>
        {hero && theme.heroStyle !== "minimal" && (
          <div className={styles.cover}>
            <Photo src={hero} priority={priority} alt="" sizes="(max-width: 640px) 90vw, 720px"/>
          </div>
        )}
        <div className={styles.copy}>
          {data.badge && <small>{data.badge}</small>}
          <strong>{data.heroTitle || data.name}</strong>
          {data.tagline && <span>{data.tagline}</span>}
        </div>
      </div>
      <div className={styles.heading}>Цэс <span /></div>
      {products.length ? (
        <div className={styles.menu} data-layout={layout}>
          {products.slice(0, variant === "phone" ? 2 : 3).map((dish,i) => (
            <div key={i} className={styles.dish}>
              {layout !== "compact" && dish.image && (
                <div className={styles.photo}>
                  <Photo src={dish.image} alt={dish.name} sizes={layout === "grid" ? "(max-width:640px) 28vw, 260px" : "96px"}/>
                </div>
              )}
              <div className={styles.title}>{dish.name}</div>
              <div className={styles.price}>
                {dish.available === false ? "Дууссан" : dish.price.toLocaleString("en-US") + (data.currency ?? "₮")}
              </div>
            </div>
          ))}
        </div>
      ) : <div className={styles.empty}>Цэсэнд бүтээгдэхүүн нэмэхэд энд харагдана.</div>}
    </div>
  );
}
