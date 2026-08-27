import {
  Playfair_Display, Cormorant_Garamond, Lora, Oswald,
  Montserrat, Inter, Manrope, Rubik, Comfortaa, Nunito,
} from "next/font/google";

/** Бүх фонт кирилл дэмжинэ. preload: false — зөвхөн сонгосон фонт нь татагдана. */
const playfair = Playfair_Display({ subsets: ["latin", "cyrillic"], display: "swap", preload: false, variable: "--f-playfair" });
const cormorant = Cormorant_Garamond({ subsets: ["latin", "cyrillic"], display: "swap", preload: false, weight: ["300", "400", "500", "600", "700"], variable: "--f-cormorant" });
const lora = Lora({ subsets: ["latin", "cyrillic"], display: "swap", preload: false, variable: "--f-lora" });
const oswald = Oswald({ subsets: ["latin", "cyrillic"], display: "swap", preload: false, variable: "--f-oswald" });
const montserrat = Montserrat({ subsets: ["latin", "cyrillic"], display: "swap", preload: false, variable: "--f-montserrat" });
const inter = Inter({ subsets: ["latin", "cyrillic"], display: "swap", preload: false, variable: "--f-inter" });
const manrope = Manrope({ subsets: ["latin", "cyrillic"], display: "swap", preload: false, variable: "--f-manrope" });
const rubik = Rubik({ subsets: ["latin", "cyrillic"], display: "swap", preload: false, variable: "--f-rubik" });
const comfortaa = Comfortaa({ subsets: ["latin", "cyrillic"], display: "swap", preload: false, variable: "--f-comfortaa" });
const nunito = Nunito({ subsets: ["latin", "cyrillic"], display: "swap", preload: false, variable: "--f-nunito" });

export const FONT_CLASSNAMES = [
  playfair, cormorant, lora, oswald, montserrat, inter, manrope, rubik, comfortaa, nunito,
]
  .map((f) => f.variable)
  .join(" ");

/** Админ дээр харагдах фонтын жагсаалт */
export const FONT_OPTIONS = [
  { name: "Playfair Display", cssVar: "--f-playfair", kind: "serif" },
  { name: "Cormorant Garamond", cssVar: "--f-cormorant", kind: "serif" },
  { name: "Lora", cssVar: "--f-lora", kind: "serif" },
  { name: "Oswald", cssVar: "--f-oswald", kind: "display" },
  { name: "Comfortaa", cssVar: "--f-comfortaa", kind: "display" },
  { name: "Montserrat", cssVar: "--f-montserrat", kind: "sans" },
  { name: "Inter", cssVar: "--f-inter", kind: "sans" },
  { name: "Manrope", cssVar: "--f-manrope", kind: "sans" },
  { name: "Rubik", cssVar: "--f-rubik", kind: "sans" },
  { name: "Nunito", cssVar: "--f-nunito", kind: "sans" },
] as const;

const FALLBACK: Record<string, string> = {
  serif: "Georgia, 'Times New Roman', serif",
  display: "system-ui, sans-serif",
  sans: "system-ui, -apple-system, sans-serif",
};

export function fontStack(name: string): string {
  const f = FONT_OPTIONS.find((o) => o.name === name) ?? FONT_OPTIONS[6];
  return `var(${f.cssVar}), ${FALLBACK[f.kind]}`;
}
