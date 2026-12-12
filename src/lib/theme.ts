export type ThemeMode = "light" | "dark";

export type ThemeConfig = {
  preset: string;
  mode: ThemeMode;
  primary: string;
  accent: string;
  bg: string;
  surface: string;
  text: string;
  muted: string;
  headingFont: string;
  bodyFont: string;
  radius: number;
  container: number;
  menuLayout: "grid" | "list" | "compact";
  heroStyle: "image" | "split" | "minimal";
  heroHeight: number;
  heroOverlay: number;
};

export type Preset = { id: string; name: string; emoji: string } & Omit<
  ThemeConfig,
  "preset" | "radius" | "container" | "menuLayout" | "heroStyle" | "heroHeight" | "heroOverlay"
>;

/** Бэлэн загварууд — админаас нэг товшилтоор солино */
export const PRESETS: Preset[] = [
  {
    id: "espresso", name: "Espresso", emoji: "☕", mode: "dark",
    primary: "#C88A46", accent: "#E7B96B", bg: "#12100E", surface: "#1C1916",
    text: "#F6F0E8", muted: "#A2937F", headingFont: "Playfair Display", bodyFont: "Inter",
  },
  {
    id: "latte", name: "Latte", emoji: "🥛", mode: "light",
    primary: "#8B5E34", accent: "#C9954F", bg: "#FBF7F1", surface: "#FFFFFF",
    text: "#241C15", muted: "#7A6A59", headingFont: "Playfair Display", bodyFont: "Inter",
  },
  {
    id: "matcha", name: "Matcha", emoji: "🍵", mode: "light",
    primary: "#3F7D4E", accent: "#8FBF6B", bg: "#F5F8F2", surface: "#FFFFFF",
    text: "#17251A", muted: "#5F7263", headingFont: "Cormorant Garamond", bodyFont: "Manrope",
  },
  {
    id: "noir", name: "Noir Gold", emoji: "🖤", mode: "dark",
    primary: "#D4AF37", accent: "#F0DFA0", bg: "#0A0A0B", surface: "#151517",
    text: "#F4F4F5", muted: "#9A9AA2", headingFont: "Cormorant Garamond", bodyFont: "Montserrat",
  },
  {
    id: "sakura", name: "Sakura", emoji: "🌸", mode: "light",
    primary: "#D4607F", accent: "#F2A2B8", bg: "#FFF7F9", surface: "#FFFFFF",
    text: "#2E1B22", muted: "#8A6B75", headingFont: "Comfortaa", bodyFont: "Nunito",
  },
  {
    id: "ocean", name: "Ocean", emoji: "🌊", mode: "dark",
    primary: "#2FA6A0", accent: "#6FD7CF", bg: "#08161A", surface: "#0F2229",
    text: "#EAF6F5", muted: "#87A5A6", headingFont: "Montserrat", bodyFont: "Rubik",
  },
  {
    id: "sunset", name: "Sunset", emoji: "🌅", mode: "dark",
    primary: "#E2683C", accent: "#F5A65B", bg: "#17100E", surface: "#221715",
    text: "#FCEFE7", muted: "#AC9084", headingFont: "Oswald", bodyFont: "Inter",
  },
  {
    id: "forest", name: "Forest", emoji: "🌲", mode: "dark",
    primary: "#5C8D5A", accent: "#9CCB7E", bg: "#0E1410", surface: "#161F19",
    text: "#EDF4EC", muted: "#8CA089", headingFont: "Lora", bodyFont: "Manrope",
  },
  {
    id: "berry", name: "Berry", emoji: "🍇", mode: "dark",
    primary: "#8E5BD1", accent: "#C09BF0", bg: "#120E1A", surface: "#1B1526",
    text: "#F2ECFA", muted: "#9C90B0", headingFont: "Montserrat", bodyFont: "Rubik",
  },
  {
    id: "nordic", name: "Nordic", emoji: "❄️", mode: "light",
    primary: "#2F3E4E", accent: "#6E8CA8", bg: "#F4F6F8", surface: "#FFFFFF",
    text: "#141A20", muted: "#67757F", headingFont: "Montserrat", bodyFont: "Inter",
  },
  {
    id: "vintage", name: "Vintage", emoji: "📻", mode: "light",
    primary: "#A8532B", accent: "#D6A45C", bg: "#F7F1E6", surface: "#FFFBF4",
    text: "#2A1F16", muted: "#7E6B57", headingFont: "Lora", bodyFont: "Nunito",
  },
  {
    id: "midnight", name: "Midnight", emoji: "🌙", mode: "dark",
    primary: "#4F7BF7", accent: "#8FB0FF", bg: "#0B0F1A", surface: "#141A2A",
    text: "#EEF2FB", muted: "#8B96AE", headingFont: "Oswald", bodyFont: "Manrope",
  },
];

export const DEFAULT_THEME: ThemeConfig = {
  preset: "espresso",
  mode: "dark",
  primary: "#C88A46",
  accent: "#E7B96B",
  bg: "#12100E",
  surface: "#1C1916",
  text: "#F6F0E8",
  muted: "#A2937F",
  headingFont: "Playfair Display",
  bodyFont: "Inter",
  radius: 18,
  container: 1180,
  menuLayout: "grid",
  heroStyle: "image",
  heroHeight: 92,
  heroOverlay: 62,
};

/** ThemeConfig -> inline CSS хувьсагчид */
export function themeToCssVars(t: ThemeConfig): Record<string, string> {
  return {
    "--bg": t.bg,
    "--surface": t.surface,
    "--text": t.text,
    "--muted": t.muted,
    "--brand": t.primary,
    "--accent": t.accent,
    "--radius": `${t.radius}px`,
    "--container": `${t.container}px`,
    "--hero-h": `${t.heroHeight}svh`,
    "--hero-overlay": `${t.heroOverlay / 100}`,
    "--brand-fg": readableOn(t.primary),
    "--accent-fg": readableOn(t.accent),
  };
}

/** Дэвсгэр өнгөнд тохирох уншигдахуйц текстийн өнгө */
export function readableOn(hex: string): string {
  const c = hex.replace("#", "");
  const full = c.length === 3 ? c.split("").map((x) => x + x).join("") : c;
  const n = parseInt(full.slice(0, 6) || "000000", 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return L > 0.179 ? "#000000" : "#FFFFFF";
}

const layouts: Record<string, [ThemeConfig["heroStyle"], ThemeConfig["menuLayout"], number, number]> = {
  espresso: ["image","grid",18,84], latte: ["split","grid",24,76],
  matcha: ["minimal","list",16,54], noir: ["image","list",0,94],
  sakura: ["split","list",32,72], ocean: ["image","compact",10,80],
  sunset: ["split","grid",8,90], forest: ["image","grid",4,68],
  berry: ["minimal","grid",28,60], nordic: ["minimal","compact",2,48],
  vintage: ["split","compact",0,70], midnight: ["image","list",24,75],
};
export function presetLayout(id: string) {
  const [heroStyle,menuLayout,radius,heroHeight] = layouts[id] ?? layouts.espresso;
  return {heroStyle,menuLayout,radius,heroHeight};
}
