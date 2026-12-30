# Release gate · hold
- [x] Baseline recorded and code changes on local branches.
- [x] Clean installation, lint, TypeScript, seven tests, production build and Chrome journey pass locally.
- [x] Review twelve representative captures and measure landing page in Lighthouse.
- [x] Disable unverified upgrades, local production storage fallback and automatic production demo creation.
- [ ] Run the workflow on GitHub, inspect secret scanning and resolve any findings before merge.
- [ ] Verify backups, migration, restoration and rollback against an isolated staging copy.
- [ ] Review legacy accounts, billing, active media, tenant data and credentials. Resolve remaining security risks in SECURITY_REPORT.md.
- [ ] Exercise admin, session expiry, cross-account attempts, redirects, uploads, signed-in cache isolation and concurrent writes in hosted staging.
- [ ] Confirm commercial limits, capacity model and subscription term with the operator.
- [ ] Integrate and independently verify payment and recovery providers. Test idempotency, expiry, refunds, upgrades, downgrades, grace periods and reconciliation.
- [ ] Complete feature gaps listed in PROGRESS.md. Verify each visible action, keyboard, reduced motion, screen readers, PWA, supported devices and INP.
- [ ] Verify production readiness probes, alerts, log redaction, support ownership and incident procedures.
- [ ] Obtain explicit approval before merging or deploying.

## PR #3 hardening (check after fresh CI)
- [ ] Re-run CI on the new PR head (including lost-reply and pre-write abort E2E).
- [ ] Run hosted release:smoke on a disposable HTTPS staging origin.
- [ ] Confirm map reviews; unverified imports must stay hidden in production.
- [ ] Complete hosted two-owner/Blob/QR/mobile/concurrency and restore acceptance in DEPLOYMENT.md.
- [ ] Tune order rate limits against pilot traffic; alert on repeated rejections and kitchen load.

## Cloudflare release gate
- [ ] GitHub Cloudflare job (worker build, isolated D1/R2/Images, actual Worker smoke, and local recovery rehearsal) passes on the integrated head.
- [ ] Identify separate staging Worker/D1/R2/Images; verify backup and restore on isolated resources.
- [ ] Confirm live D1 migration order and existing media/tenant data, then obtain explicit deployment approval.
