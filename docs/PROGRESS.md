# Cafely delivery record
Base 0c75f3b. Local branches audit/baseline, hardening/tenant and release/verification form a single commit chain. No push, merge or deployment. Current recommendation is to hold release.

|Phase|Implemented and checked|Remaining|
|---|---|---|
|0|Source inventory, risks, route samples, baseline and acceptance gates|Original authenticated screens were not exhaustively exercised before edits|
|1|Session digests, attempt counters, recovery primitives, tenant queries, triggers, import pinning, raster decode, CSP, production guard|See SECURITY_REPORT.md for migration, staging and abuse controls|
|2|Platform tokens, self-hosted fonts, light and dark defaults, reduced motion|Full component library, dark contrast and focus audits|
|3|Interactive template selector, real QR example, responsive pricing, optimized hero|Check all CTA wording, conversion performance and marketing claims|
|4|Owner switcher, breadcrumbs, live counts and 30-day booking totals|Dedicated analytics, standalone media navigation, skeletons and detailed empty states|
|5|Settings drafts, publication, ordered blocks, layout defaults, constrained theme preview and unload warning|New shops still have a live shell. Menu changes publish immediately. Full-device interactive preview, draft history, internal navigation protection and complete template review remain|
|6|Duplicate products, guarded limits, QR contrast and margin checks, canonical URL and PNG decode|Detailed allergens, bulk operations, real-device logos, SVG and printed table-card verification|
|7|Half-hour availability, guest limits, duplicate check, status history, no-show, owner search and date filter|Full calendar, overlapping booking durations, seat allocation, status transition policy and notifications|
|8|Prices unchanged. Direct upgrades removed. Invoice records, provider interface, reconciliation and disabled callback|No checkout or verified merchant implementation. Lifecycle and existing paid entitlement reconciliation incomplete|
|9|Admin role check, account and restaurant overview, suspension, session revocation, audit history, stored byte count and health endpoint|Privileged browser QA, management beyond first 200 owners, admin subscription and support tools|
|10|Measured landing page and checked six routes at all target widths|Field INP, device and keyboard tests, offline and full performance review|
|11|Seven local tests and a browser scenario. See TEST_REPORT.md|Full action coverage, visual regression assertions, cloud integration and concurrency suites|
|12|GitHub Actions, environment documentation and operational procedures|Remote execution, production monitoring, actual backup schedule and rollback rehearsal|
|13|Twelve reviewed captures, overflow and hydration fixes|Exhaustive control matrix, all templates, real mobile devices and admin screens|

## Decisions to confirm
- Enforced the advertised reservation restriction for Free. Basic is required for the booking test and is seeded only in the browser test DB. Plan prices remain 0, 39,000 and 89,000 MNT. The Pro product limit follows the existing 2,000 implementation. Shops per owner use the largest current entitlement with 1, 3 and 20 as limits, retaining the existing global ceiling. Review accounts over these limits before upgrading.
- Available start times use Ulaanbaatar UTC+8 in half-hour increments. Pending and confirmed reservations count against maxGuests at the same start time. This does not account for dinner duration or table turnover.
- Files are re-encoded to static WebP. GIF animation is lost. Remote image imports require HTTPS and public IPv4. The dashboard editor width settings preview a sample.
- A hosted runtime requires Turso and Blob. Production payment handling and password delivery are intentionally unavailable pending integration.
