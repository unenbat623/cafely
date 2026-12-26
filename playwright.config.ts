import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:3191";
export default defineConfig({
  testDir: "./e2e",
  timeout: 180000,
  // All tests share one dev server. When one test compiles a new route, the dev
  // server's hot reload refreshes every open page and aborts other tests' navigations.
  workers: 1,
  globalSetup: "./e2e/warmup.mjs",
  // A cold CI dev server can still reload a page mid-test; one retry absorbs that.
  retries: process.env.CI ? 1 : 0,
  use: { baseURL, channel: process.env.CI || process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? undefined : "chrome",
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? {executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH} : undefined,
    screenshot: "only-on-failure" },
  webServer: {
    command: "npm run dev -- --webpack --hostname 127.0.0.1 -p 3191",
    url: baseURL,
    env: { CAFELY_BROWSER_TEST: "1", DIRECTORY_SHOW_UNVERIFIED: "1", TURSO_DATABASE_URL: "", TURSO_AUTH_TOKEN: "", BLOB_READ_WRITE_TOKEN: "", DATABASE_FILE: "./data/browser-test.db", SEED_DEMO: "0", SITE_URL: baseURL },
  },
});
