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

const dayNames = ["Ня","Да","Мя","Лх","Пү","Ба","Бя"];
/** Reads the wording scripts/places.py writes, e.g. "Да-Ба 09:00-22:00; Бя-Ня 10:00-00:00". */
export function parseOpening(text: string): Hours | undefined {
  const hours: Hours = dayNames.map((_,day) => ({day, open:"00:00", close:"00:00", closed:true}));
  for (const rule of text.split(";")) {
    const [,days,range] = rule.trim().match(/^(?:([А-Яа-яү-]+) )?(24 цаг|амарна|\d\d:\d\d-\d\d:\d\d)$/) ?? [];
    if (!range) return;
    const [from,to = from] = days ? days.split("-").map(d => dayNames.indexOf(d)) : [0,6];
    if (from < 0 || to < 0) return;
    const [open,end] = range === "24 цаг" ? ["00:00","00:00"] : range.split("-");
    const close = end === "24:00" ? "00:00" : end;
    if (range !== "амарна" && !(timePattern.test(open) && timePattern.test(close))) return;
    // Typical 12-hour clock mistakes: closing at noon instead of midnight, or opening late at night.
    if (range !== "амарна" && (close === "12:00" || open >= "20:00")) return;
    for (let day = from;; day = (day + 1) % 7) {
      hours[day] = range === "амарна" ? {...hours[day], closed:true} : {day, open, close, closed:false};
      if (day === to) break;
    }
  }
  return hours;
}
