import { all, newId, run } from "./db";

export async function addStaff(shop: string, name: string) {
  const clean = name.trim().replace(/\s+/g," ");
  if (!clean || clean.length > 80) return;
  await run("INSERT INTO staff VALUES (?,?,?) ON CONFLICT(shop_id,name) DO NOTHING",
    [newId("worker-"),shop,clean]);
}

export async function clockIn(shop: string, staff: string) {
  await run(`INSERT INTO shifts(id,shop_id,staff_id,started)
    SELECT ?,shop_id,id,? FROM staff WHERE shop_id=? AND id=?
    ON CONFLICT DO NOTHING`, [newId("shift-"),Date.now(),shop,staff]);
}

export async function clockOut(shop: string, shift: string) {
  await run("UPDATE shifts SET ended=? WHERE shop_id=? AND id=? AND ended IS NULL",
    [Date.now(),shop,shift]);
}

export function roster(shop: string) {
  return all<{id:string;name:string;shift:string|null;started:number|null}>(`
    SELECT s.id,s.name,h.id shift,h.started FROM staff s LEFT JOIN shifts h
      ON h.staff_id=s.id AND h.shop_id=s.shop_id AND h.ended IS NULL
    WHERE s.shop_id=? ORDER BY s.name`, [shop]);
}

export function historyForMonth(shop:string, month:string) {
  return all<{id:string;name:string;started:number;ended:number}>(`
    SELECT h.id,s.name,h.started,h.ended FROM shifts h JOIN staff s ON s.id=h.staff_id
    WHERE h.shop_id=? AND h.ended IS NOT NULL
      AND strftime('%Y-%m',h.started/1000,'unixepoch','+8 hours')=?
    ORDER BY h.started DESC`, [shop,month]);
}

export const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;

export function attendanceCsv(rows: Awaited<ReturnType<typeof historyForMonth>>) {
  const local = new Intl.DateTimeFormat("sv-SE",{
    timeZone:"Asia/Ulaanbaatar",dateStyle:"short",timeStyle:"medium"
  });
  function cell(text:string) {
    const safe = /^[\s\u0000-\u001f]*[=+@-]/u.test(text) ? "'"+text : text;
    return '"'+safe.replaceAll('"','""')+'"';
  }
  const lines = rows.map(h=>[
    cell(h.name), cell(local.format(h.started)), cell(local.format(h.ended)),
    Math.floor((h.ended-h.started)/1000)
  ].join(","));
  return "\uFEFFАжилтан,Ирсэн (УБ),Явсан (УБ),Ажилласан секунд\r\n"+lines.join("\r\n")+"\r\n";
}
