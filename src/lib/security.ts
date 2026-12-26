import { createHash } from "node:crypto";
import { cloudflare } from "./cloudflare";

export const digest = (value: string) => createHash("sha256").update(value).digest("hex");

export function validateServices(env: NodeJS.ProcessEnv) {
  const bindings = cloudflare();
  if (bindings) {
    if (!bindings.DB || !bindings.MEDIA || !bindings.IMAGES ||
        !/^https:\/\/[a-z0-9.-]+$/i.test(env.SITE_URL ?? "") || env.SEED_DEMO === "1") {
      throw new Error("Cloudflare requires DB, MEDIA and IMAGES bindings, HTTPS SITE_URL and disabled demo seeding");
    }
    return;
  }
  if (env.NODE_ENV !== "production" && !env.VERCEL) return;
  if (!/^libsql:\/\/[a-z0-9.-]+\.turso\.io$/i.test(env.TURSO_DATABASE_URL ?? "") ||
      !env.TURSO_AUTH_TOKEN?.trim() || !env.BLOB_READ_WRITE_TOKEN?.trim() ||
      !/^https:\/\/[a-z0-9.-]+$/i.test(env.SITE_URL ?? "") || env.SEED_DEMO === "1") {
    throw new Error("Production requires Turso, Blob, HTTPS SITE_URL and disabled demo seeding");
  }
}
