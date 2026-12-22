export function qrDestination(raw:string, table?:number) {
  try {
    const url = new URL(raw.trim());
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) return "";
    if (table !== undefined) {
      if (!Number.isInteger(table) || table < 1 || table > 999) return "";
      url.searchParams.set("table",String(table));
    }
    return url.href.length <= 1200 ? url.href : "";
  } catch { return ""; }
}
