import { get, run } from "./db";
import { digest } from "./security";

const WINDOW_MS = 5 * 60_000;

/** Stable scopes, independent of a caller's order UUID. Shared shop/pickup
 * buckets bound distributed abuse while allowing busy kitchens to operate. */
export async function allowFoodAttempt(shop:string,destination:string,guest:string,ip:string|null,now=Date.now()) {
  const buckets: [string,number][] = [
    [`shop:${shop}:guest:${guest}`,15],
    ...(ip ? [[`shop:${shop}:ip:${ip}`,60] as [string,number]] : []),
    [`shop:${shop}:destination:${destination}`,destination==="pickup" ? 200 : 30],
    [`shop:${shop}`,500],
  ];
  await run("DELETE FROM attempts WHERE until_ms <= ?",[now]);
  for (const [key,limit] of buckets) {
    const row=await get<{hits:number}>(`INSERT INTO attempts VALUES (?,?,1)
      ON CONFLICT(key) DO UPDATE SET
        hits=CASE WHEN until_ms<=? THEN 1 ELSE min(hits+1,?) END,
        until_ms=CASE WHEN until_ms<=? THEN excluded.until_ms ELSE until_ms END
      RETURNING hits`,[digest("food-order:"+key),now+WINDOW_MS,now,limit+1,now]);
    if (!row || Number(row.hits)>limit) return false;
  }
  return true;
}
