import { resolve4 } from "node:dns/promises";
import { get } from "node:https";
import { isIPv4 } from "node:net";
import sharp from "sharp";
import { cloudflare } from "./cloudflare";

export const MAX_BYTES = 4 * 1024 * 1024;

export function publicAddress(address: string) {
  if (!isIPv4(address)) return false;
  const [a, b, c] = address.split(".").map(Number);
  return a > 0 && a < 224 && a !== 10 && a !== 127 &&
    !(a === 100 && b >= 64 && b <= 127) &&
    !(a === 169 && b === 254) && !(a === 172 && b >= 16 && b <= 31) &&
    !(a === 192 && (b === 0 || b === 168 || (b === 88 && c === 99))) &&
    !(a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) &&
    !(a === 203 && b === 0 && c === 113);
}

export async function downloadImage(url: URL, redirects = 3, signal = AbortSignal.timeout(12000)): Promise<Buffer> {
  if (url.protocol !== "https:" || url.port || url.username || url.password ||
      url.href.length > 2048 || redirects < 0 || !/^[a-z0-9.-]+$/i.test(url.hostname)) throw Error("Invalid destination");
  const addresses = await resolve4(url.hostname);
  if (!addresses.length || !addresses.every(publicAddress)) throw Error("Invalid address");
  if (cloudflare()) return downloadOnWorkers(url, redirects, signal);
  // Connect to the checked address directly. Retain the DNS name for TLS and Host.
  const response = await new Promise<import("node:http").IncomingMessage>((resolve, reject) => {
    get({
      hostname: addresses[0], servername: url.hostname, agent: false, signal,
      path: url.pathname + url.search, headers: { host: url.hostname, accept: "image/*" },
    }, resolve).on("error", reject);
  });
  if (response.statusCode !== 200) {
    response.destroy();
    if (response.headers.location && [301,302,303,307,308].includes(response.statusCode ?? 0)) {
      return downloadImage(new URL(response.headers.location, url), redirects - 1, signal);
    }
    throw Error("Download failed");
  }
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of response) {
    total += chunk.length;
    if (total > MAX_BYTES) throw Error("Oversized image");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

/** Workers cannot reach private networks, so fetch by name is safe after the checks above. */
async function downloadOnWorkers(url: URL, redirects: number, signal: AbortSignal): Promise<Buffer> {
  const response = await fetch(url, { redirect: "manual", signal, headers: { accept: "image/*", "user-agent": "Cafely" } });
  const location = response.headers.get("location");
  if (location && [301,302,303,307,308].includes(response.status)) {
    await response.body?.cancel();
    return downloadImage(new URL(location, url), redirects - 1, signal);
  }
  if (response.status !== 200 || !response.body) throw Error("Download failed");
  const chunks: Uint8Array[] = [];
  let total = 0;
  const reader = response.body.getReader();
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    total += part.value.length;
    if (total > MAX_BYTES) { await reader.cancel(); throw Error("Oversized image"); }
    chunks.push(part.value);
  }
  return Buffer.concat(chunks);
}

async function toWebp(bytes: Buffer) {
  const images = cloudflare()?.IMAGES;
  if (!images) {
    return sharp(bytes, { limitInputPixels: 24_000_000, failOn: "warning" })
      .rotate().resize(2000, 2000, { fit: "inside", withoutEnlargement: true }).webp({ quality: 86 }).toBuffer();
  }
  const output = await images.input(new Blob([new Uint8Array(bytes)]).stream())
    .transform({ width: 2000, height: 2000, fit: "scale-down" })
    .output({ format: "image/webp", quality: 86 });
  return Buffer.from(await output.response().arrayBuffer());
}

export async function raster(bytes: Buffer) {
  if (!bytes.length || bytes.length > MAX_BYTES) throw Error("Invalid size");
  const magic = bytes.subarray(0, 12).toString("hex");
  if (!/^(ffd8ff|89504e470d0a1a0a|47494638(37|39)61|52494646.{8}57454250|.{8}6674797061766966)/.test(magic)) {
    throw Error("Invalid signature");
  }
  const result = await toWebp(bytes);
  if (result.length > MAX_BYTES) throw Error("Oversized result");
  return result;
}
