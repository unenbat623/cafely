import { all, get } from "./db";

const UB = 8 * 3600_000, DAY = 86400_000;
/** Midnight in Ulaanbaatar, `days` calendar days including today. */
export const rangeStart = (days: number, now = Date.now()) => Math.floor((now + UB) / DAY) * DAY - UB - (days - 1) * DAY;

/** Completed (handed over) orders only, in one currency, grouped by Ulaanbaatar time. */
export async function salesReport(shop: string, days: number, currency: string, now = Date.now()) {
  const args = [shop, rangeStart(days, now), currency];
  const where = "shop_id=? AND status='done' AND created>=? AND currency=?";
  const [sum, byDay, byHour, items] = await Promise.all([
    get<{ orders: number; revenue: number }>(`SELECT count(*) orders,coalesce(sum(total),0) revenue FROM food_orders WHERE ${where}`, args),
    all<{ day: string; orders: number; revenue: number }>(`SELECT date((created+${UB})/1000,'unixepoch') day,count(*) orders,sum(total) revenue
      FROM food_orders WHERE ${where} GROUP BY day`, args),
    all<{ hour: number; orders: number }>(`SELECT CAST(strftime('%H',(created+${UB})/1000,'unixepoch') AS INTEGER) hour,count(*) orders
      FROM food_orders WHERE ${where} GROUP BY hour ORDER BY hour`, args),
    all<{ name: string; qty: number; revenue: number }>(`SELECT json_extract(l.value,'$.name') name,sum(json_extract(l.value,'$.qty')) qty,
      sum(json_extract(l.value,'$.qty')*json_extract(l.value,'$.price')) revenue
      FROM food_orders, json_each(food_orders.lines) l WHERE ${where}
      GROUP BY json_extract(l.value,'$.id'),name ORDER BY qty DESC,revenue DESC LIMIT 10`, args),
  ]);
  const found = new Map(byDay.map(d => [d.day, d]));
  return {
    orders: Number(sum?.orders ?? 0), revenue: Number(sum?.revenue ?? 0), byHour, items,
    byDay: Array.from({ length: days }, (_, i) => {
      const day = new Date(rangeStart(days, now) + UB + i * DAY).toISOString().slice(0, 10);
      return { day, orders: Number(found.get(day)?.orders ?? 0), revenue: Number(found.get(day)?.revenue ?? 0) };
    }),
  };
}
