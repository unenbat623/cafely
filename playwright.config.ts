import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:3191";
export default defineConfig({
  testDir: "./e2e",
  timeout: 180000,
  use: { baseURL, channel: process.env.CI ? undefined : "chrome", screenshot: "only-on-failure" },
  webServer: {
    command: "npm run dev -- --webpack --hostname 127.0.0.1 -p 3191",
    url: baseURL,
    env: { CAFELY_BROWSER_TEST: "1", TURSO_DATABASE_URL: "", TURSO_AUTH_TOKEN: "", BLOB_READ_WRITE_TOKEN: "", DATABASE_FILE: "./data/browser-test.db", SEED_DEMO: "0", SITE_URL: baseURL },
  },
});
