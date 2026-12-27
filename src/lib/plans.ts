export type PlanId = "free" | "basic" | "pro";

export type Plan = {
  id: PlanId;
  name: string;
  price: number;
  priceLabel: string;
  period: string;
  tagline: string;
  highlight?: boolean;
  maxItems: number;
  maxGallery: number;
  features: string[];
  missing?: string[];
};

export const PLANS: Plan[] = [
  {
    id: "free",
    name: "Эхлэл",
    price: 0,
    priceLabel: "0₮",
    period: "үнэгүй",
    tagline: "Жижиг кофе шоп, шинэ бизнест",
    maxItems: 30,
    maxGallery: 8,
    features: [
      "1 дэлгүүр",
      "30 хүртэл бүтээгдэхүүн",
      "12 бэлэн дизайн загвар",
      "QR цэс + PNG/SVG татах",
      "Монгол / Англи хос хэл",
      "Хямдрал, шошго, онцлох цэс",
      "Google Maps, сошиал холбоос",
      "Гар утсанд бүрэн тохирсон",
    ],
    missing: ["Ширээний онлайн захиалга", "Өөрийн домэйн"],
  },
  {
    id: "basic",
    name: "Бизнес",
    price: 39000,
    priceLabel: "39,000₮",
    period: "сар",
    tagline: "Ажиллаж буй ресторан, кафед",
    highlight: true,
    maxItems: 200,
    maxGallery: 40,
    features: [
      "Бүх Эхлэл багцын боломж",
      "200 хүртэл бүтээгдэхүүн",
      "Ширээний онлайн захиалга",
      "Зургийн цомог (40 хүртэл)",
      "И-мэйл дэмжлэг",
    ],
    missing: ["Өөрийн домэйн"],
  },
  {
    id: "pro",
    name: "Про",
    price: 89000,
    priceLabel: "89,000₮",
    period: "сар",
    tagline: "Сүлжээ ресторан, олон салбартай",
    maxItems: 2000,
    maxGallery: 200,
    features: [
      "Бүх Бизнес багцын боломж",
      "2000 хүртэл бүтээгдэхүүн",
      "Өөрийн домэйн холбох (удахгүй)",
      "Олон салбар / олон дэлгүүр",
      "Тэргүүн ээлжийн дэмжлэг",
      "Тохиргооны нөөцлөлт",
    ],
  },
];

export const planById = (id: string): Plan => PLANS.find((p) => p.id === id) ?? PLANS[0];
