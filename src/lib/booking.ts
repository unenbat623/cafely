import type { Hours } from "./types";

export function acceptsSlot(hours: Hours, date: string, time: string, now = Date.now()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return false;
  const day = new Date(date + "T00:00:00Z");
  if (!Number.isFinite(day.valueOf()) || day.toISOString().slice(0, 10) !== date ||
      Date.parse(date + "T" + time + ":00+08:00") <= now) return false;
  const today = hours.find(h => h.day === day.getUTCDay());
  const previous = hours.find(h => h.day === (day.getUTCDay() + 6) % 7);
  if (previous && !previous.closed && previous.open > previous.close && time < previous.close) return true;
  return !!today && !today.closed && time >= today.open && (today.close < today.open || time < today.close);
}

export function slotsFor(hours: Hours, date: string, now = Date.now()) {
  const slots: string[] = [];
  for (let i = 0; i < 48; i++) {
    const time = String(Math.floor(i / 2)).padStart(2, "0") + (i % 2 ? ":30" : ":00");
    if (acceptsSlot(hours, date, time, now)) slots.push(time);
  }
  return slots;
}
