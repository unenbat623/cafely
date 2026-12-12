import type { SiteSettings } from "./types";

export const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(" ");

export function formatPrice(value: number, currency = "₮"): string {
  return new Intl.NumberFormat("mn-MN", { maximumFractionDigits: 0 }).format(value) + currency;
}

export function telHref(phone: string) {
  return "tel:" + phone.replace(/[^\d+]/g, "");
}

/** Одоо нээлттэй эсэх (сервер/клиент хоёуланд) */
export function openState(hours: SiteSettings["hours"], now = new Date()) {
  now = new Date(now.valueOf() + 8 * 3600_000);
  const day = now.getUTCDay();
  const today = hours.find((h) => h.day === day);
  const minutes = now.getUTCHours() * 60 + now.getUTCMinutes();
  const toMin = (s: string) => {
    const [h, m] = s.split(":").map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  if (!today || today.closed) return { open: false, today, label: "Амарч байна" };
  const start = toMin(today.open);
  let end = toMin(today.close);
  if (end <= start) end += 24 * 60; // шөнө дунд давсан тохиолдол
  const isOpen = minutes >= start && minutes < end;
  return {
    open: isOpen,
    today,
    label: isOpen ? `Нээлттэй · ${today.close} хүртэл` : `Хаалттай · ${today.open}-д нээнэ`,
  };
}

export function mapsSearchUrl(s: SiteSettings) {
  const { lat, lng, address } = s.contact;
  return lat && lng
    ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

export function mapsDirectionsUrl(s: SiteSettings) {
  const { lat, lng, address } = s.contact;
  const dest = lat && lng ? `${lat},${lng}` : encodeURIComponent(address);
  return `https://www.google.com/maps/dir/?api=1&destination=${dest}`;
}

export function mapEmbedUrl(s: SiteSettings) {
  if (s.contact.mapEmbed) {
    const m = /src="([^"]+)"/.exec(s.contact.mapEmbed);
    const url = m ? m[1] : s.contact.mapEmbed;
    if (/^https:\/\/(www|maps)\.google\.com\/maps(?:[/?]|$)/.test(url)) return url;
  }
  const { lat, lng, mapZoom, address } = s.contact;
  const q = lat && lng ? `${lat},${lng}` : address;
  return `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=${mapZoom}&output=embed`;
}

export const slugId = (prefix: string) => prefix + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
