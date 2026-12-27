# Wire payment integration — release gate

Status: implemented with synthetic tests only. Not enabled in production.
Official merchant API: https://docs.wire.mn/docs/quickstart
Dashboard: https://app.wire.mn

## Accounts and routing

- Cafely's Basic/Pro 30-day payments use a **Cafely-owned** Wire merchant
  project. Its project key belongs in the Worker secret store.
- Each cafe must have its own approved merchant project and settlement account.
  A cafe owner connects its project key on Dashboard → Төлбөр & багц.
  It is encrypted with the existing CREDENTIAL_KEY vault, never rendered in
  public pages or logged. One exact key cannot be shared between cafes or with
  Cafely billing. Separate project ownership and correct settlement must be
  verified by the merchant; multiple keys can belong to the same project.
- This is direct merchant integration, not Wire's separately approved platform
  module, not split payouts, and not an automatic recurring debit. Wire's
  hosted checkout presents the operators activated on the relevant project.
- QPay remains the default. A cafe chooses one provider at a time. Open
  invoices/claims block switching or credential changes. Do not switch
  platform billing while any QPay invoice is unresolved, including expired
  ones: freeze billing, reconcile payment status in QPay, and obtain documented
  cancellation or settlement before manual resolution. Never delete records
  merely to unblock checkout.

## Merchant onboarding (owner only)

1. Sign in to https://app.wire.mn and complete phone/ДАН identity verification.
2. Create the project, activate the applicable operator and complete the
   operator's approval, agreement and bank settlement configuration.
3. Generate a server-side key. Do not send secrets via chat, Git, email, or
   screenshots. Wire does not offer sandbox keys; automated testing must use
   mocked responses and isolated local data.
4. Confirm correct project ownership and payout destination in the dashboard.
   A successful authenticated read does not prove that a connector or bank
   account has been activated.

## Cloudflare release

Keep WIRE_BILLING_ENABLED and WIRE_SHOPS_ENABLED unset or 0 whilst deploying.
Use a verified HTTPS SITE_URL (canonical origin, no path) and back up D1 plus
R2 before applying migrations. Run the existing local test and Worker checks.
Apply 0005_wire_payments.sql after the earlier migrations on an isolated D1
instance first. Check /api/health. Deploy the compatible Worker before enabling
either feature; never restore an older writer over open payment attempts.

Use Cloudflare's encrypted Worker secrets (dashboard or interactive
`wrangler secret put NAME`), **not** plain config variables, for
WIRE_API_KEY (Cafely merchant project), WIRE_WEBHOOK_SECRET and CREDENTIAL_KEY.
Preserve the existing vault key; changing it makes saved accounts unreadable.
Register the billing project's signed events endpoint in the Wire dashboard:
`https://YOUR-CANONICAL-ORIGIN/api/webhooks/wire`.
Subscribe to payment_intent.succeeded and payment_intent.canceled; persist
the endpoint secret securely before running its dashboard verification ping.
If using an IP allowlist, confirm Wire's published addresses in its current
webhook guide: https://docs.wire.mn/docs/guides/webhooks.
The endpoint authenticates the raw HMAC, rejects stale timestamps, and
retrieves the actual intent using the merchant key before granting a plan.
Cafe order status is reconciled by authenticated polling on the ticket,
kitchen and payments screens; no customer-project webhook setup is assumed.
Do not expose checkout links in access logs or analytics.

Enable WIRE_BILLING_ENABLED=1 and/or WIRE_SHOPS_ENABLED=1 only for the approved
rollout after the following gates (flags can be disabled to stop new checkout
creation; retain secrets to reconcile existing attempts):

- [ ] CI unit, type, lint, Worker build, local D1 and browser suite green.
- [ ] Hosted isolated staging, test merchant ownership, customer return URLs,
  dashboard verification ping and signed callback checked.
- [ ] Owner approves an explicitly scoped small real-money acceptance
  transaction separately; confirm operator fees and correct settlement account.
- [ ] Observe both a successful and abandoned checkout and confirm that order
  or plan is updated only after the authenticated API confirms it.
- [ ] Confirm duplicate clicks, wrong amount, invalid signature, cancellation,
  network failures and recovery; retain payment evidence and merchant balance.
- [ ] Operator approves production D1 migration, backup, rollout and rollback.

## Recovery and limitations

Wire requests use stored immutable intent reference, amount, key fingerprint,
return URL and expiry. The same idempotency key and body are reused after a
lost reply; only a provider-confirmed cancellation allows another attempt.
If an attempt has no stored intent ID and retry cannot recover it (e.g. long
outage, lost response beyond provider retry window, expired intent creation),
escalate to Wire support; do not manually set it paid or clear the claim.
Resolve any QPay claim with the original merchant and sender invoice reference,
never by blindly switching the provider. No automatic refunds: confirm
settlement and handle cancellation/refund in the merchant dashboard with a
record; the ticket directs canceled paid orders to the cafe. Do not rotate
keys or remove projects while unresolved payments exist. A live-only API
means the mocked integration cannot establish real operator compatibility.
