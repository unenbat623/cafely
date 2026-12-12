# Release operations

## Runtime
Use Node 24 and the lockfile. Run npm ci, npm run lint, npm run typecheck, npm test, npm run build, npm run e2e and npm audit. Use npm run dev for local work. The Playwright server uses a local browser-test database. Use a disposable checkout without production environment files. Do not point test services at customer data.

Provision separate staging and production Turso databases and public Vercel Blob stores. Supply TURSO_DATABASE_URL (libsql://…turso.io), TURSO_AUTH_TOKEN, BLOB_READ_WRITE_TOKEN and SITE_URL (canonical HTTPS origin, no trailing slash). ROOT_DOMAIN is optional for subdomains. Set SEED_DEMO=0. Never configure demo passwords in hosted environments. Store secrets in the deployment secret manager. OPENVERSE_CLIENT_ID and OPENVERSE_CLIENT_SECRET or UNSPLASH_ACCESS_KEY are optional for stock search. Change no live variables until authorized.

## Database and smoke checks
1. Pause writes and take a consistent database snapshot and matched Blob inventory. Restore both into staging before testing a migration.
2. Review the additive SCHEMA statements in src/lib/db.ts. First database access batches schema creation in a Turso write batch or SQLite transaction. GET /api/health initializes the schema and tests SQL only. A 200 response does not establish Blob or payment connectivity. Use explicit versioned replacement migrations for future changes to existing triggers.
3. Verify tables, triggers, foreign keys, membership, row counts and stored settings. Review legacy users and subscriptions. Existing sessions require fresh login. No paid history is inferred for legacy shops.
4. Test two independent staging owners, a real staging Blob upload and deletion, publishing, reservation concurrency, QR target, account suspension and revocation. Bootstrap any admin using an audited operator-managed database change for a verified existing user. Never accept a role from a registration payload.
5. Monitor readiness, 5xx rate, login failure rate and storage errors. DB readiness failures emit an event without credentials. Redact identifiers, tokens, URLs and customer form fields before forwarding logs. External alerts and monitoring are pending.

## Backup and recovery
Schedule encrypted daily database backups plus a matching copy of each Blob object, pathname, checksum and timestamp to a separate restricted account. Record release SHA, schema and recovery point together. Back up before each migration. Agree retention, maximum data loss and recovery targets with the operator. Test restoration in a separate staging project. Validate foreign keys, shop counts and a sample of media hashes. If restoring to a different Blob hostname, reconcile stored URLs in media, items, settings and drafts on the isolated copy before switching traffic.

For rollback, freeze writes, snapshot current state and determine compatibility with the last known safe release. Never roll back to a build accepting unverified plan upgrades or default owner credentials. For incompatible schemas restore the matching database and objects in isolation, reconcile later writes, test and obtain approval to switch traffic. Revoke compromised credentials and sessions. Retain incident evidence. No backup jobs have been provisioned.

## Payment and recovery providers
The [QPay Quick QR invoice guide](https://developer.qpay.mn/mn/docs/quick-qr/post-v2-invoice) describes invoice creation and server confirmation through POST /v2/payment/check. Acquire official merchant credentials, merchant ID, authorized account and provider-confirmed endpoints for the agreed product. QPAY_MERCHANT_ID alone is insufficient. Implement the authenticated adapter, validate merchant, invoice, currency, payment ID, amount and settlement, and verify callback method and retries in a provider-approved environment. The current POST handler returns 503 until wired. Billing includes no functional checkout. A provisional 30-day term in the unused settlement trigger must be confirmed before enabling it. Use a verified sender and delivery provider for password recovery and configure short-lived links against the canonical origin.
