# Cafely Cloudflare release automation

This workflow automates the build, migration, deploy and smoke sequence, not
financial activation. Production never deploys on push or pull_request. After
initial staging provisioning and explicit opt-in, successful CI on main pushes
automatically deploys to isolated staging; pull requests never auto-deploy.
The existing CI runs on commits and pull requests with no Cloudflare credentials.

## One-time operator setup

1. In [Cloudflare user API tokens](https://dash.cloudflare.com/profile/api-tokens),
   create a dedicated **custom** token, scoped only to the Cafely account.
   For provisioning isolated staging plus migration/deploy, select the
   available account permissions for:
   - Account Settings: Read
   - Workers Scripts: Edit (must permit creating the identified staging Worker)
   - D1: Edit (must permit creating and migrating the identified staging database)
   - Workers R2 Storage: Edit (must permit creating the staging bucket and its synthetic fixture)
   Use an appropriately short expiry. Do not use a Global API Key, DNS or
   billing permissions. If the account supports granular resource-level
   permissions, narrow the token further to the relevant resources after
   provisioning. Do not upgrade a plan or authorize paid resources to use
   this workflow; check current limits before consenting to staging creation.
2. This GitHub repository is currently public. In
   [Settings → Environments](https://github.com/unenbat623/cafely/settings/environments),
   explicitly create the `staging` environment. Under Deployment branches
   and tags, select only the branch `main` (not tags). Under Environment
   secrets, add `CLOUDFLARE_STAGING_TOKEN`. Do not create a repository-level
   token secret. If a previous repository-level `CLOUDFLARE_API_TOKEN` was
   added, remove it; rotate any credential that was exposed. **Do not** send
   tokens in chat, email, a commit, or a screenshot. The deploy step alone
   receives its environment token, not the candidate build or tests.
3. Before any production promotion, separately create the `production`
   environment, restrict it to the `main` branch (not tags), configure
   reviewer approval if supported, and add a dedicated
   `CLOUDFLARE_PRODUCTION_TOKEN` as an environment secret. Prefer separate
   resource-scoped tokens when supported; account-scoped tokens do not
   themselves guarantee staging isolation. Restrict main writes and review
   changes to release workflows. Prevent bypass of environment protections
   when feasible. Disable any independent Cloudflare Git automatic production
   deployment before merging application changes that require D1 migrations;
   otherwise it could deploy before migration.
4. Existing Cloudflare production Worker secrets (including WIRE_API_KEY and
   WIRE_WEBHOOK_SECRET) remain in Cloudflare. Never put those live Wire
   credentials in the GitHub staging workflow. Do not change CREDENTIAL_KEY.

## Stage the Wire release

After this workflow is merged into main and its normal CI passes, open
[Actions → Cafely Cloudflare release](https://github.com/unenbat623/cafely/actions/workflows/cloudflare-release.yml).
Choose **Run workflow** on main. Set `revision` to the exact reviewed PR head
SHA (currently `6901716f1da96414822d72b222fa46d9dff3de4d` for PR #7; check
the PR has not moved). On the first run, approve `provision_staging` only
if the separate resources can be created within your intended Cloudflare
usage/plan. Keep `production=false` and leave both production inputs blank.

The pipeline requires successful normal CI for the exact SHA, builds and tests
without Cloudflare access, then migrates and deploys an isolated Worker using:

- Worker: cafely-release-staging
- D1 name: cafely-release-staging (UUID looked up or created separately)
- R2 bucket: cafely-release-staging-media
- URL: https://cafely-release-staging.batbaatarunenbat20.workers.dev

The resource identities are checked and distinct from production. No real
customer records or Wire credentials are copied. The staging URL is public;
use disposable test data only and do not advertise the URL. The job performs
hosted D1 health, public routing, canonical URL, anonymous-admin rejection,
signed/forged synthetic webhook checks (if the Wire migration is present),
and a synthetic R2 object round-trip. The random staging signing secret is
replaced each run; never register the live Wire project's endpoint on this
staging Worker. Local tests use isolated fixtures. Live gateway settlement,
real mobile acceptance and full disaster recovery remain separate gates.

## Enable automatic staging deployments

After the first manual staging release has passed, add the repository Actions
**variable** (not secret) `CAFELY_AUTO_STAGE` with value `true` in
[Settings → Variables](https://github.com/unenbat623/cafely/settings/variables/actions).
Successful verification of a push to the current main SHA then triggers the
same staging pipeline. It cannot provision resources or promote production.
A stale SHA, pull request, fork workflow, or failed verification cannot trigger
a release. Remove the variable or set it to `false` to pause auto-staging.

## Production promotion (first disabled Wire release only)

1. Verify staged candidate output and review any unresolved CI/live issues.
   Before merging payment changes, disable any independent production
   auto-deploy in Cloudflare. Integrate the reviewed changes into main and
   allow the exact merged SHA's existing CI to complete.
2. Freeze writes if needed and obtain a verified, matched D1/R2 backup
   (restorable data + recovery record), following DEPLOYMENT.md. A D1 Time
   Travel bookmark alone is not an independent database backup or an R2
   backup. Do not upload production data or credentials as GitHub artifacts.
   It is the operator's responsibility to validate the matching backup and
   retain a non-secret reference. This workflow does not create that external
   backup.
3. Run the workflow again on main; leave revision empty (exact main SHA).
   Set production=true, enter `DEPLOY CAFELY WITH WIRE DISABLED` in
   production_confirmation and the verified non-secret backup identifier in
   backup_reference. Provision staging only if separately needed.
4. The workflow repeats hosted staging on the same immutable build. The
   production job requires staging success, the exact main SHA, both Wire
   secrets if the Wire migration is present, an explicit confirmation, and
   a backup reference. It records the current D1 bookmark and active Worker
   deployment ID, migrates before deploying, and runs hosted smoke.
   Existing Worker secrets and unrelated dashboard variables are preserved.
   Both Wire flags are set to 0 and a currently active Wire configuration
   causes a fail-closed stop. This is not an ongoing live-payment deploy path.
5. In Wire dashboard, **verify the already registered production webhook**
   after the production release is healthy. The signed ping should receive
   HTTP 204. Then independently verify the merchant project/operator,
   settlement account and a separately authorized real-money pilot.
   See WIRE.md on the Wire branch. Only enable checkout flags after those
   acceptance gates; the workflow intentionally cannot enable them.

If any check fails, stop. Do not retry blindly, restore a production D1
bookmark or roll back the Worker automatically. Inspect the recorded
recovery references, reconcile later writes, and obtain explicit approval
for a verified recovery as described in DEPLOYMENT.md.

## Limits

The token is account-scoped and can modify the permitted resources; it must
be held only in a protected deployment environment, never as a repository-level
secret, and revoked or
rotated when no longer required. The workflow is not a sandbox for
arbitrary untrusted commits: deploy only inspected repository revisions that
have passed CI. The release controller is taken from main while candidate
builds run without deployment credentials. Actual hosted Cloudflare execution
cannot be validated until the operator adds the token and runs the workflow.
