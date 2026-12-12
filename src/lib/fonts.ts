export const FONT_CLASSNAMES = "platform-fonts";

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
