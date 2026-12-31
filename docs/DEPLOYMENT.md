# Release operations

## Cloudflare Workers — primary hosting

The Cloudflare branch uses the Vinext Worker build and the DB (D1), MEDIA (R2)
and IMAGES bindings in wrangler.jsonc. The old Vercel/Turso adapters are
compatibility paths, not a prerequisite for Workers. Never run remote
migration/deploy from CI or against the configured live bindings as a test.

- `npm run cf:build` builds the Worker.
- `npm run cf:check` applies the versioned D1 migrations inside an ephemeral
  local emulator, checks schema parity and existing data, exercises orders and
  the R2/Images media lifecycle, and 10/50/100 concurrent order writes.
- `npm run cf:smoke` uses the built Worker with synthetic local bindings,
  covering health, public pages, QR, robots/sitemap, anonymous access and R2.
- `npm run cf:recovery` exercises Wrangler local D1 export/import between two
  independently persisted synthetic databases and R2 inventories. It verifies
  application rows, schema objects, foreign keys, reservation history, R2 bytes
  and metadata, and deletion/tenant guards. The test uses disposable local paths
  and never loads the live config; it is not a hosted restore or a backup job.
- `0001_schema.sql` is the historical baseline; apply
  `0002_pr3_hardening.sql`, `0003_pilot.sql` and `0004_google_places.sql`
  in order before serving the current pilot build. Do not edit
  applied migrations or redeploy an older writer that bypasses deletion guards.
- Use a separate staging Worker, D1 database and R2 bucket. Back up the live D1
  database and matched R2 objects; verify row counts, media hashes, schema,
  account isolation, map review state, concurrency and mobile flows in staging.
- D1 migrations are explicit; the Worker does not auto-migrate on first request.
  The default wrangler config points to live resources: `cf:migrate` and
  `cf:deploy` are production actions and must not be run as smoke checks.
- Use an HTTPS SITE_URL for each environment, SEED_DEMO=0, and a separate
  environment/config with staging bindings. Do not reuse production credentials.
- Vercel status is legacy for Cloudflare releases; do not treat an old Vercel
  preview as evidence of this Worker build.

The following Vercel/Turso operations remain applicable only if retaining that
hosting adapter. For Cloudflare, substitute the isolated D1/R2 staging services
and the Worker build/check commands above.

## Runtime
Use Node 24 and the lockfile. Run npm ci, npm run lint, npm run typecheck, npm test, npm run build, npm run e2e and npm audit. Use npm run dev for local work. The Playwright server uses a local browser-test database. Use a disposable checkout without production environment files. Do not point test services at customer data.

Provision separate staging and production Turso databases and public Vercel Blob stores. Supply TURSO_DATABASE_URL (libsql://…turso.io), TURSO_AUTH_TOKEN, BLOB_READ_WRITE_TOKEN and SITE_URL (canonical HTTPS origin, no trailing slash). ROOT_DOMAIN is optional for subdomains. Set SEED_DEMO=0. Never configure demo passwords in hosted environments. Store secrets in the deployment secret manager. OPENVERSE_CLIENT_ID and OPENVERSE_CLIENT_SECRET or UNSPLASH_ACCESS_KEY are optional for stock search. Change no live variables until authorized.

## Database and smoke checks
1. Pause writes and take a consistent database snapshot and matched Blob inventory. Restore both into staging before testing a migration.
2. Review the additive SCHEMA statements in src/lib/db.ts. First database access batches schema creation in a Turso write batch or SQLite transaction. GET /api/health checks the required order/deletion schema. D1 must have its versioned migrations applied. A 200 response does not establish Blob/R2 or payment connectivity. Use explicit versioned replacement migrations for future changes to existing triggers.
3. Verify tables, triggers, foreign keys, membership, row counts and stored settings. Review legacy users and subscriptions. Existing sessions require fresh login. No paid history is inferred for legacy shops.
4. Test two independent staging owners, a real staging Blob upload and deletion, publishing, reservation concurrency, QR target, account suspension and revocation. Bootstrap any admin using an audited operator-managed database change for a verified existing user. Never accept a role from a registration payload.
5. Monitor readiness, 5xx rate, login failure rate and storage errors. DB readiness failures emit an event without credentials. Redact identifiers, tokens, URLs and customer form fields before forwarding logs. External alerts and monitoring are pending.

## Backup and recovery
Schedule encrypted daily database backups plus a matching copy of each Blob object, pathname, checksum and timestamp to a separate restricted account. Record release SHA, schema and recovery point together. Back up before each migration. Agree retention, maximum data loss and recovery targets with the operator. Test restoration in a separate staging project. Validate foreign keys, shop counts and a sample of media hashes. If restoring to a different Blob hostname, reconcile stored URLs in media, items, settings and drafts on the isolated copy before switching traffic.

For rollback, freeze writes, snapshot current state and determine compatibility with the last known safe release. Never roll back to a build accepting unverified plan upgrades or default owner credentials. For incompatible schemas restore the matching database and objects in isolation, reconcile later writes, test and obtain approval to switch traffic. Revoke compromised credentials and sessions. Retain incident evidence. No backup jobs have been provisioned.

## Payment and recovery providers
The [QPay Quick QR invoice guide](https://developer.qpay.mn/mn/docs/quick-qr/post-v2-invoice) describes invoice creation and server confirmation through POST /v2/payment/check. Acquire official merchant credentials, merchant ID, authorized account and provider-confirmed endpoints for the agreed product. QPAY_MERCHANT_ID alone is insufficient. Implement the authenticated adapter, validate merchant, invoice, currency, payment ID, amount and settlement, and verify callback method and retries in a provider-approved environment. The current POST handler returns 503 until wired. Billing includes no functional checkout. A provisional 30-day term in the unused settlement trigger must be confirmed before enabling it. Use a verified sender and delivery provider for password recovery and configure short-lived links against the canonical origin.

## PR #3 release acceptance

Open-data places are public with a "not verified by Cafely" note. An administrator
can hide a place or save a verified Google Maps link in /admin/maps; do not mark
records verified solely because an API returned a candidate.

Order submission limits use fixed five-minute windows: 15 requests per guest
cookie per shop, 60 per trusted Cloudflare/Vercel IP per shop, 30 per table (200 for pickup),
500 per shop. The guest cookie is not an authentication credential. Anonymous
ordering remains susceptible to distributed abuse; monitor rejects, cancellation
and turnover and tune these limits with actual restaurants before a wider rollout.
Only exact persisted request snapshots can replay; definitively rejected IDs remain
rejected. Keep rejection records until there is an approved retention policy.
Do not purge unresolved client order IDs silently.

Media deletion creates a durable claim before removing the object. A failed
Blob delete leaves the claim and catalog entry for retry; stale saves are rejected
even after successful removal. Preserve media_deletions in backups and do not
roll back to a writer that can bypass those claims while accepting traffic.

### Staging acceptance commands

1. Provision an isolated Turso database, a separate Blob store and HTTPS origin
   (never production credentials or customer data). Restore the matched snapshot.
2. Run npm ci, npm test, npm run typecheck, npm run lint, npm run build.
3. Boot npm run start with the legitimate staging environment. No test override
   bypasses the existing production service guard.
4. Run npm run release:smoke -- https://YOUR-STAGING-ORIGIN PUBLISHED_TEST_SHOP
   (read-only checks: database health, both public routes, QR menu, sitemap,
   robots, anonymous report export, admin and kitchen authentication).
5. Use two disposable owners. Upload a Blob, link it to a menu item and draft,
   verify deletion is refused; remove references and verify deletion and stale-edit
   rejection. Verify cross-shop order status, attendance, admin and media access.
6. On a real iPhone/Safari and Android/Chrome, scan table QR, submit, interrupt
   the reply both before/after storage, reload, retry and verify exactly one
   ticket. Verify live pricing, paused shop, cancellation, status transitions,
   receipt and keyboard interactions. In staging test 10/50/100 concurrent
   writes (distinct guest sessions) and measure completion, duplicates, latency and
   database/service errors against the rate-limit assumptions. Do not load-test
   production.
7. Rehearse a frozen-write snapshot/restore with Turso and matched Blob files;
   compare counts and hashes before accepting writes. Verify the current release
   SHA and schema on the restored instance before switching traffic. Restore
   monitoring/alerts separately. Obtain the operator's explicit merge and deploy
   approval. Build and SQLite acceptance alone do not replace these gates.

## Wire payments

See [Wire merchant onboarding and release gates](WIRE.md). Both Wire flags
are disabled by default; no production payment, credential or migration is
required for local tests.
