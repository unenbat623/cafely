# Cafely baseline · 0c75f3b
Reviewed tracked inventory, routing, configuration, data access and mutation flows. This is a source review, not a penetration test.

|Risk|Evidence and impact|
|---|---|
|Critical|db.ts seeds a known owner on empty production databases, logs credentials and login displays them. Existing installations require manual credential review.|
|Critical|shop.ts accepts an owner-selected plan without a payment record. Pricing promises unlimited items despite a 2000 cap.|
|Critical|data.ts interpolates a client-provided toggle column. Item category references lack tenant binding. Dashboard child reads rely on layout authorization.|
|High|media.ts follows arbitrary redirects, buffers before limiting, trusts MIME and permits active SVG.|
|High|Session tokens stored verbatim. No attempt budget. Vercel defaults to temporary SQLite and local file writes.|
|High|Menu limits depend on empty client IDs. Settings import lacks gallery enforcement. Reservation submission lacks time, capacity and duplicate checks.|
|High|Personalized landing HTML eligible for service worker reuse. Public pages load items from hidden categories.|
|Medium|No CI, automated suite, migration ledger, health probe, provider verification, separate platform console or measured recovery procedure.|
|Medium|QR input silently truncated. Hero auto-rotates over WebGL. Default restaurant content claims unverified ratings. No lab or keyboard baseline.|
|Low|README describes old storage and demo behavior. Ten Google font families introduce build network dependencies.|

App Router renders platform, authentication, owner and public pages. React client editors call server actions. SQLite and Turso share SQL, local uploads and Blob share metadata. Slug proxy supports subdomains. Public layouts generate metadata and manifests. Existing dashboard includes settings, theme, menu, reservation and QR tools. Review scope does not establish complete control coverage.

## Baseline evidence
On macOS arm64, Node 24.22.3, npm 11.6.2, Next 16.3.3. Clean dependency installation succeeded after network retries. ESLint and tsc --noEmit passed. The webpack production build passed with font retries. Startup used local SQLite with SEED_DEMO=0. The production server returned 200 for /, /pricing, /register and /login. Anonymous dashboard, account and new shop requests redirected (307). Parallel child reads also logged authorization exceptions. Unseeded /s/aroma and /s/aroma/menu returned 404. Anonymous media returned 401 and missing QR input 400. No project test command was present. No baseline Lighthouse run on the original commit. npm audit found 2 critical, 9 high and 7 moderate dependency findings. Authenticated route coverage was added after the baseline.
