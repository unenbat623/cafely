import { all, run } from "./db";

/** Browsers hand out endpoints on these services only; anything else could aim our requests elsewhere. */
export function isPushEndpoint(value: string) {
  try {
    const u = new URL(value);
    return value.length <= 1000 && u.protocol === "https:" && !u.port && !u.username && !u.password &&
      (u.hostname === "fcm.googleapis.com" || /\.(push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/.test(u.hostname));
  } catch { return false; }
}

export const pushKey = () => process.env.VAPID_PRIVATE_KEY && process.env.SITE_URL ? process.env.VAPID_PUBLIC_KEY || null : null;

const b64 = (value: string | ArrayBuffer) => Buffer.from(value as string).toString("base64url");

export async function vapidHeader(endpoint: string, now = Date.now()) {
  const publicKey = pushKey()!;
  const point = Buffer.from(publicKey, "base64url"); // 0x04 || x || y
  const key = await crypto.subtle.importKey("jwk", {
    kty: "EC", crv: "P-256", d: process.env.VAPID_PRIVATE_KEY!,
    x: point.subarray(1, 33).toString("base64url"), y: point.subarray(33, 65).toString("base64url"),
  }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const body = b64(JSON.stringify({ typ: "JWT", alg: "ES256" })) + "." +
    b64(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: process.env.SITE_URL }));
  const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(body));
  return `vapid t=${body}.${b64(signature)}, k=${publicKey}`;
}

/**
 * Wake every device subscribed to this shop. The push carries no data: the service
 * worker asks /api/push/pending, so order details never pass through a push service.
 */
export async function notifyShop(shop: string) {
  if (!pushKey()) return;
  const rows = await all<{ endpoint: string }>("SELECT endpoint FROM push_subscriptions WHERE shop_id=? LIMIT 20", [shop]);
  await Promise.all(rows.map(async ({ endpoint }) => {
    try {
      const res = await fetch(endpoint, {
        method: "POST", signal: AbortSignal.timeout(8000), redirect: "manual",
        headers: { Authorization: await vapidHeader(endpoint), TTL: "900", Urgency: "high" },
      });
      if (res.status === 404 || res.status === 410) await run("DELETE FROM push_subscriptions WHERE endpoint=?", [endpoint]);
      else if (!res.ok) console.error(JSON.stringify({ level: "error", event: "push_failed", status: res.status }));
    } catch { console.error(JSON.stringify({ level: "error", event: "push_unreachable" })); }
  }));
}
