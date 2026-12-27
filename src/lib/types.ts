import { timePattern } from "./hours";
import { regions } from "./regions";
import { z } from "zod";
import { optionGroups } from "./options";
import { DEFAULT_THEME, type ThemeConfig } from "./theme";

/* ----------------------------------------------------------- Site схемүүд */

export const themeSchema = z.object({
  preset: z.string().max(40).default("espresso"),
  mode: z.enum(["light", "dark"]).default("dark"),
  primary: z.string().regex(/^#[0-9a-f]{6}$/i),
  accent: z.string().regex(/^#[0-9a-f]{6}$/i),
  bg: z.string().regex(/^#[0-9a-f]{6}$/i),
  surface: z.string().regex(/^#[0-9a-f]{6}$/i),
  text: z.string().regex(/^#[0-9a-f]{6}$/i),
  muted: z.string().regex(/^#[0-9a-f]{6}$/i),
  headingFont: z.string().max(60),
  bodyFont: z.string().max(60),
  radius: z.coerce.number().min(0).max(40),
  container: z.coerce.number().min(960).max(1600),
  menuLayout: z.enum(["grid", "list", "compact"]).default("grid"),
  heroStyle: z.enum(["image", "split", "minimal"]).default("image"),
  heroHeight: z.coerce.number().min(40).max(100),
  heroOverlay: z.coerce.number().min(0).max(95),
});

const blocks = ["features","about","featured","menu","gallery","hours","reserve"] as const;
export const siteSchema = z.object({
  order: z.array(z.enum(blocks)).length(blocks.length).refine(a => new Set(a).size === blocks.length).default([...blocks]),
  brand: z.object({
    name: z.string().min(1).max(80),
    nameEn: z.string().max(80).default(""),
    tagline: z.string().max(200).default(""),
    taglineEn: z.string().max(200).default(""),
    logo: z.string().max(400).default(""),
  }),
  theme: themeSchema,
  hero: z.object({
    image: z.string().max(400).default(""),
    badge: z.string().max(80).default(""),
    title: z.string().max(160).default(""),
    titleEn: z.string().max(160).default(""),
    subtitle: z.string().max(400).default(""),
    subtitleEn: z.string().max(400).default(""),
    ctaPrimary: z.string().max(40).default("Цэс үзэх"),
    ctaSecondary: z.string().max(40).default("Ширээ захиалах"),
  }),
  about: z.object({
    title: z.string().max(120).default(""),
    text: z.string().max(3000).default(""),
    textEn: z.string().max(3000).default(""),
    image: z.string().max(400).default(""),
    stats: z.array(z.object({ value: z.string().max(20), label: z.string().max(60) })).max(6).default([]),
  }),
  features: z
    .array(z.object({ icon: z.string().max(8), title: z.string().max(60), text: z.string().max(160) }))
    .max(12)
    .default([]),
  contact: z.object({
    confirmedHours: z.boolean().default(false),
    directoryDistrict: z.enum(["", ...regions]).default(""),
    phone: z.string().max(40).default(""),
    phone2: z.string().max(40).default(""),
    email: z.string().max(120).default(""),
    address: z.string().max(300).default(""),
    addressEn: z.string().max(300).default(""),
    lat: z.coerce.number().min(-90).max(90).default(0),
    lng: z.coerce.number().min(-180).max(180).default(0),
    mapZoom: z.coerce.number().min(3).max(21).default(16),
    mapEmbed: z.string().max(2000).default(""),
  }),
  social: z.object({
    facebook: z.string().max(300).default(""),
    instagram: z.string().max(300).default(""),
    tiktok: z.string().max(300).default(""),
    youtube: z.string().max(300).default(""),
    messenger: z.string().max(300).default(""),
  }),
  hours: z
    .array(
      z.object({
        day: z.coerce.number().int().min(0).max(6),
        open: z.string().regex(timePattern, "Нээх цагаа оруулна уу"),
        close: z.string().regex(timePattern, "Хаах цагаа оруулна уу"),
        closed: z.coerce.boolean(),
      }),
    )
    .length(7).refine(rows => new Set(rows.map(h=>h.day)).size === 7, "Долоо хоногийн өдөр давхардсан байна"),
  gallery: z.array(z.object({ url: z.string().max(400), caption: z.string().max(120).default("") })).max(200).default([]),
  sections: z.object({
    features: z.boolean().default(true),
    about: z.boolean().default(true),
    featured: z.boolean().default(true),
    menu: z.boolean().default(true),
    gallery: z.boolean().default(true),
    hours: z.boolean().default(true),
    location: z.boolean().default(true),
    reserve: z.boolean().default(true),
  }),
  reservation: z.object({
    enabled: z.boolean().default(true),
    title: z.string().max(80).default("Ширээ захиалах"),
    note: z.string().max(300).default(""),
    maxGuests: z.coerce.number().int().min(1).max(200).default(20),
  }),
  announcement: z.object({
    enabled: z.boolean().default(false),
    text: z.string().max(200).default(""),
  }),
  seo: z.object({
    title: z.string().max(120).default(""),
    description: z.string().max(300).default(""),
    keywords: z.string().max(300).default(""),
  }),
  currency: z.string().max(6).default("₮"),
});

export type SiteSettings = z.infer<typeof siteSchema>;
export type Hours = SiteSettings["hours"];

/* ----------------------------------------------------------- Цэсний схем */

export const categorySchema = z.object({
  id: z.string().max(40),
  name: z.string().min(1).max(80),
  nameEn: z.string().max(80).default(""),
  icon: z.string().max(8).default(""),
  sort: z.coerce.number().int().default(0),
  visible: z.boolean().default(true),
});

export const ITEM_TAGS = ["popular", "new", "spicy", "vegan", "gluten-free", "cold", "hot"] as const;
export type ItemTag = (typeof ITEM_TAGS)[number];

export const TAG_LABEL: Record<string, { mn: string; en: string; emoji: string }> = {
  popular: { mn: "Эрэлттэй", en: "Popular", emoji: "🔥" },
  new: { mn: "Шинэ", en: "New", emoji: "✨" },
  spicy: { mn: "Халуун ногоотой", en: "Spicy", emoji: "🌶️" },
  vegan: { mn: "Цагаан хоолтон", en: "Vegan", emoji: "🌱" },
  "gluten-free": { mn: "Глютенгүй", en: "Gluten free", emoji: "🌾" },
  cold: { mn: "Хүйтэн", en: "Cold", emoji: "🧊" },
  hot: { mn: "Халуун", en: "Hot", emoji: "♨️" },
};

export const itemSchema = z.object({
  id: z.string().max(40),
  categoryId: z.string().max(40),
  name: z.string().min(1).max(120),
  nameEn: z.string().max(120).default(""),
  description: z.string().max(400).default(""),
  descriptionEn: z.string().max(400).default(""),
  price: z.coerce.number().min(0).max(100_000_000),
  oldPrice: z.coerce.number().min(0).max(100_000_000).default(0),
  image: z.string().max(400).default(""),
  tags: z.array(z.string().max(20)).max(6).default([]),
  featured: z.boolean().default(false),
  available: z.boolean().default(true),
  sort: z.coerce.number().int().default(0),
  options: optionGroups.default([]),
});

export type Category = z.infer<typeof categorySchema>;
export type MenuItem = z.infer<typeof itemSchema>;

export const reservationSchema = z.object({
  name: z.string().min(2, "Нэрээ бүрэн бичнэ үү").max(80),
  phone: z.string().min(6, "Утасны дугаараа зөв бичнэ үү").max(30),
  date: z.iso.date(),
  time: z.iso.time({ precision: -1 }),
  guests: z.coerce.number().int().min(1).max(200).default(2),
  note: z.string().max(500).default(""),
});

export type Reservation = z.infer<typeof reservationSchema> & {
  id: string;
  createdAt: number;
  history?: string[];
  status: "new" | "confirmed" | "done" | "cancelled" | "no_show";
};

export type MediaFile = { id: string; name: string; url: string; size: number; createdAt: number };

/* ------------------------------------------------------- Анхны тохиргоо */

export const DAY_NAMES_MN = ["Ням", "Даваа", "Мягмар", "Лхагва", "Пүрэв", "Баасан", "Бямба"];
export const DAY_NAMES_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const DEFAULT_SITE: SiteSettings = {
  order: [...blocks],
  brand: {
    name: "Aroma Coffee & Kitchen",
    nameEn: "Aroma Coffee & Kitchen",
    tagline: "Шинэхэн шарсан кофе, гэрийн амттай хоол",
    taglineEn: "Freshly roasted coffee & homemade food",
    logo: "",
  },
  theme: DEFAULT_THEME as ThemeConfig,
  hero: {
    image: "",
    badge: "Улаанбаатар · 2015 оноос",
    title: "Өдрийг сайхан кофеор эхлүүл",
    titleEn: "Start your day with great coffee",
    subtitle: "Дэлхийн шилдэг тариалангийн шош, өөрсдийн шарлагын газар, гар аргаар бэлтгэсэн амттангууд.",
    subtitleEn: "Single-origin beans, our own roastery, handcrafted desserts.",
    ctaPrimary: "Цэс үзэх",
    ctaSecondary: "Ширээ захиалах",
  },
  about: {
    title: "Бидний тухай",
    text: "Бид 2015 оноос хойш зочиддоо чанартай кофе, шинэхэн хоолоор үйлчилж байна. Өдөр бүр шинээр шарсан шош, гараар хийсэн талх, нарийн боов, найрсаг үйлчилгээ — энэ бол бидний амлалт.",
    textEn: "Since 2015 we have served quality coffee and fresh food. Daily roasted beans, handmade pastries and friendly service.",
    image: "",
    stats: [],
  },
  features: [
    { icon: "☕", title: "Өөрсдийн шарлага", text: "Долоо хоног бүр шинэхэн шарсан шош" },
    { icon: "🥐", title: "Гар хийцийн боов", text: "Өглөө бүр шинээр баагдана" },
    { icon: "📶", title: "Үнэгүй Wi-Fi", text: "Ажиллах, уулзахад тохиромжтой" },
    { icon: "🅿️", title: "Зогсоол", text: "Барилгын урд талд үнэгүй" },
  ],
  contact: {
    confirmedHours: false,
    directoryDistrict: "",
    phone: "+976 9911 2233",
    phone2: "",
    email: "hello@aroma.mn",
    address: "Сүхбаатар дүүрэг, 1-р хороо, Их сургуулийн гудамж 12, Улаанбаатар",
    addressEn: "Ikh Surguuliin St 12, Sukhbaatar District, Ulaanbaatar",
    lat: 47.9186,
    lng: 106.9176,
    mapZoom: 16,
    mapEmbed: "",
  },
  social: { facebook: "https://facebook.com/", instagram: "https://instagram.com/", tiktok: "", youtube: "", messenger: "" },
  hours: [
    { day: 0, open: "10:00", close: "21:00", closed: false },
    { day: 1, open: "08:00", close: "22:00", closed: false },
    { day: 2, open: "08:00", close: "22:00", closed: false },
    { day: 3, open: "08:00", close: "22:00", closed: false },
    { day: 4, open: "08:00", close: "22:00", closed: false },
    { day: 5, open: "08:00", close: "23:00", closed: false },
    { day: 6, open: "09:00", close: "23:00", closed: false },
  ],
  gallery: [],
  sections: { features: true, about: true, featured: true, menu: true, gallery: true, hours: true, location: true, reserve: true },
  reservation: { enabled: true, title: "Ширээ захиалах", note: "Захиалгыг баталгаажуулахын тулд бид тантай утсаар холбогдоно.", maxGuests: 20 },
  announcement: { enabled: false, text: "🎉 Өглөөний цэс 08:00-11:00 цагт 20% хямдралтай!" },
  seo: { title: "", description: "", keywords: "кофе шоп, ресторан, Улаанбаатар, coffee, cafe" },
  currency: "₮",
};
