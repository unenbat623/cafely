import handler from "vinext/server/fetch-handler";
import { env } from "cloudflare:workers";

// Make D1, R2 and Images available to src/lib/cloudflare.ts.
globalThis.__cafelyBindings = env as unknown as typeof globalThis.__cafelyBindings;

export default handler;
