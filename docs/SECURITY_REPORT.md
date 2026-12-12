# Security review

## Controls implemented
- Production database initialization checks Turso URL and token, Blob token, HTTPS SITE_URL and disabled demo seeding. Local demo creation requires explicit opt-in and credentials. Demo creation uses a SQLite write transaction. No login credential hint or credential log.
- Random 32-byte session cookie, HttpOnly, SameSite=Lax, Secure in production, absolute 30-day TTL. Only SHA-256 digests are stored. Credential changes revoke sessions and recovery tokens. Existing sessions require a fresh login after migration. Recovery is library-only pending verified delivery.
- SQL attempt counters cover normalized identities and Vercel forwarded IP or a shared fallback. Fifteen-minute windows allow ten login attempts or four registrations per identity. Verify proxy header trust and distributed abuse controls in staging.
- Per-page dashboard checks, scoped mutations, SQL triggers for item membership and counts, public filtering of hidden items and suspended owners. Admin authorization reads the role from the session's database user on every request. Account access changes append an event and revoke sessions on suspension.
- Media accepts bounded static raster output only. IPv4 HTTPS imports resolve each hop, reject nonpublic addresses and connect directly with TLS server name. Three redirects, four MiB input and output, 24 million decoded pixels. SVG uploads are rejected. The platform still generates escaped app icons and QR SVGs.
- Proxy supplies per-request script nonces. Restrictions on embedding, form targets and object content supplement framework origin checks. Public page caching excludes redirects and private responses. Session-dependent platform pages are outside the worker's navigation allowlist.

## Release risks
High priority until verified
- Review existing demo accounts, historical credential logs, existing SVG uploads and legacy paid plans before enabling access. No production data was accessed or modified. Local checks do not prove past installations are safe.
- No live Turso transaction, Blob isolation, proxy header, DNS redirect or restore exercise. Add staging tests for provider-specific behavior. Registration still spans multiple writes. Review failed signup recovery and concurrency before launch.
- No merchant adapter or end-to-end payment verification. Callback returns HTTP 503. No credential delivery provider or public recovery flow. Do not advertise paid activation or password reset.

Medium priority
- Continue runtime validation review of legacy actions, theme settings, profile and stock search inputs. Test CSP across subdomains, offline modes and third-party maps. Add rate budgets for public QR and availability requests. Current attempt windows can affect other users on shared networks.
- Session password derivation still runs synchronously. Add load tests. Review media cleanup failures, access log retention and monitoring redaction. No external penetration test performed.
