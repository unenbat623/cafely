# Cafely verification · 12 December 2026

Local macOS arm64, Node 24.22.3, npm 11.6.2, Next.js 16.5.1 and Chrome 158. No production accounts, payments or external database writes.

|Check|Result|
|---|---|
|Clean install|npm ci --offline --no-audit passed after populating the npm cache|
|Lint, strict typecheck, production build|Passed with npm run lint, npm run typecheck and npm run build|
|npm audit|0 known findings at scan time. Baseline 18. The Vercel CLI config dependency overrides nested Zod to 4.6.7. Verify Blob operations in staging.|
|Node tests|7 passed. In-memory SQLite, password hashing, recovery, deployment checks, image rejection and conversion, private addresses, category and item boundaries, plan limits, ordering, media, booking capacity, suspension and unverified payments.|
|Node coverage|85.89% lines, 83.93% branches and 85.81% functions for loaded src/lib/*.ts modules. Does not include unimported modules, browser or action coverage. Whole-project 80% target is unverified.|
|Playwright|One multi-step Chrome scenario passed in 40.8s, 44.3s with setup. Development server, isolated browser-test.db and local image storage, no Turso or Blob credentials.|
|Viewport checks|Document width checked at 320, 375, 390, 768, 1024, 1440 and 1920 on landing, pricing, dashboard overview, public site, QR menu and studio. Fixed pricing grid, QR section and long title overflow.|
|Lab performance|Final localhost production landing page scored 99 performance, 100 accessibility, 100 best practices and 100 SEO. LCP 2.03s, CLS 0.0067. Lighthouse 13.8.0 mobile simulated throttling. INP and field data unmeasured.|

Run coverage with `node --import tsx --experimental-test-coverage --test-coverage-include='src/lib/*.ts' --test tests/*.test.ts`. See [lab measurements](lighthouse.json) for all three iterations. First measurement followed initial implementation. The final sample followed self-hosting, hero image optimization and preloading. No authenticated production metrics.

The browser registered two owners, edited branding, uploaded a hero, published, created a category and product with an image, decoded an API PNG with jsQR, opened the menu and confirmed Free hides bookings. The test assigned Basic directly in the isolated fixture, selected an available time, submitted a request, confirmed it and reloaded. A second owner received a media 403 and dashboard redirect. It checked anonymous login, the example, owner routes, health, the disabled callback, admin rejection and public manifest/icon responses. No uncaught page error in the main test page. The browser reported a possible eager image loading improvement. No real payment or notification was attempted.

## Reviewed viewport captures
|Page|Desktop|Mobile|
|---|---|---|
|Landing|[1440](screenshots/landing1440.png)|[390](screenshots/landing390.png)|
|Pricing|[1440](screenshots/pricing1440.png)|[390](screenshots/pricing390.png)|
|Dashboard|[1440](screenshots/dashboard1440.png)|[390](screenshots/dashboard390.png)|
|Public restaurant|[1440](screenshots/site1440.png)|[390](screenshots/site390.png)|
|Menu|[1440](screenshots/menu1440.png)|[390](screenshots/menu390.png)|
|QR studio|[1440](screenshots/studio1440.png)|[390](screenshots/studio390.png)|

Screenshots show isolated example data. They cover the first viewport and were reviewed as a contact sheet. They are not pixel regression assertions. Exhaustive controls, keyboard and screen reader review, offline behavior, installed PWA, real device scan reliability, authenticated admin UI, concurrent Turso access, remote CI and provider integrations remain unverified.

## PR #3 risk hardening — 2026-12-26

Local disposable checkout of PR #3 at 68568889, Node 24.24.0:

| Check | Local result |
| --- | --- |
| npm ci | PASS |
| npm test | 20/20 PASS |
| npm run typecheck | PASS |
| npm run lint | PASS |
| npm run build | PASS |
| npm audit --audit-level=high | 0 vulnerabilities |
| npm run e2e | 4/4 PASS (Chromium 158, dev server, isolated SQLite) |

The new checks cover immutable order replay, rejected UUIDs, stable rate scopes,
10/50/100 concurrent SQLite order writes, tenant isolation, pending session
recovery before and after storage, deleted-media claims, legacy SQLite snapshot
upgrade and restore, public directory visibility, robots and sitemap.
The initial browser launch failed because the preinstalled Chromium executable
was missing; the full successful rerun used a temporary Chromium executable
outside the repository, without changing project dependencies.

Not yet verified: hosted Turso/Blob/HTTPS production runtime, real-device Safari
and Android, remote concurrency, hosted backup/restore, map review accuracy, and
new-head GitHub Actions. Follow DEPLOYMENT.md and RELEASE_CHECKLIST.md; this local
report does not approve deployment or merge.

## Cloudflare integration — 2026-12-26

This integration retains the existing Cloudflare Worker/D1/R2/Images architecture
and incorporates the QR and media hardening, with a new additive D1 migration and
a Cloudflare CI job. Evidence is local and isolated: clean npm installation,
20 unit/integration tests, lint, typecheck, Next build, Cloudflare build, dependency
audit (0 vulnerabilities after pinning the affected transitive fflate dependency),
D1 migration application/schema parity, preserved legacy row, 10 concurrent
orders, R2 upload/deletion/stale-edit protection and Images conversion. The built
Worker smoke uses synthetic local bindings, not the live account.
Live D1 data migration, separate Cloudflare staging, matched backup/restore,
real-device testing, hosted concurrency and deployment remain release gates.
