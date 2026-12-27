import type { Hours } from "./types";

export const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

// Equal times mean a 24-hour shift starting at the configured opening time.
export function activeShift(hours: Hours, day: number, time: string) {
  const valid = (h: Hours[number]) => !h.closed && timePattern.test(h.open) && timePattern.test(h.close);
  const today = hours.find(h => h.day === day);
  const previous = hours.find(h => h.day === (day + 6) % 7);
  if (today && valid(today) && time >= today.open && (today.close <= today.open || time < today.close)) return today;
  if (previous && valid(previous) && previous.close <= previous.open && time < previous.close) return previous;
}

export function openState(hours: Hours, now = new Date()) {
  const local = new Date(now.valueOf() + 8 * 3600_000);
  const day = local.getUTCDay();
  const time = local.toISOString().slice(11,16);
  const today = hours.find(h => h.day === day);
  const active = activeShift(hours,day,time);
  const label = active
    ? active.open === active.close ? "24 цаг нээлттэй" : `Нээлттэй · ${active.close} хүртэл`
    : !today || today.closed ? "Амарч байна"
    : time < today.open ? `Хаалттай · ${today.open}-д нээнэ` : "Өнөөдөр хаасан";
  return {open: !!active, today, active, label};
}
