# PR environments

Work on a feature branch based on current `main` and open a PR against `main`.
Staging Actions retains the existing required check names, but deploys separate
PR resources. For `#181`, the web is `pr-181.preview.foundly.cc`; the API is the
matching Preview of `foundly-server-staging`. The web proxies browser and SSR
API calls to it, so cookies remain on the web origin. The API Preview's
Hyperdrive points to the specific child Neon branch, never to the old shared
staging DB.

The preview workflow verifies the migrated database through a normal Better Auth
session and a server-rendered page. A PR from a fork cannot provision resources.
Each preview uses an independent secret namespace, Cloudflare Access, and a test
account. The automatic test login does not validate provider OAuth. Preview
deployments do not receive production OAuth, mail, billing, R2, or Token Manager
credentials.

## One-time setup

- Connect Neon GitHub integration to a dedicated **empty** preview project with
  default branch `preview-base`, not the production Neon project. Store the key
  scoped to that project as GitHub environment secret `NEON_PREVIEW_API_KEY`.
  Add environment variables `NEON_PREVIEW_PROJECT_ID` and
  `NEON_PREVIEW_PARENT_ID`.
- Enable the API parent's `workers.dev` Preview URLs and the web parent's
  **Preview traffic only** custom domain `preview.foundly.cc`. Neither step
  changes the existing live routes. Keep public access to the web Preview
  protected by a Cloudflare Access policy for `*.preview.foundly.cc` with an
  allowlist and a service-auth policy for CI. Set the Access issuer hostname as
  `PREVIEW_ACCESS_DOMAIN`, app audience as `PREVIEW_ACCESS_AUD`, and CI
  service-token secret pair as `PREVIEW_ACCESS_CLIENT_ID` /
  `PREVIEW_ACCESS_CLIENT_SECRET`.
- Configure GitHub environment `preview` for checked-in same-repository PR
  workflows and the trusted main cleanup workflow. Add `CLOUDFLARE_ACCOUNT_ID`,
  a preview-only deployment token with Workers and Hyperdrive write permission,
  and `PREVIEW_SEED_KEY` (at least 32 random characters). Do not copy a
  production deployment token or use the production Doppler config. Shared
  integration settings, if later needed, must come from a preview-specific
  Doppler config.
- On PR close, cleanup removes only the two named Worker Previews, their
  Hyperdrive and the matching Neon child branch. Expiry is a fallback for an
  abandoned Neon branch. The cleanup workflow uses the trusted base branch's
  code. It starts working once this workflow is on the default branch.
- Checks fail closed on an outdated release candidate, missing configuration,
  diverging migration history, or inaccessible Preview. If a PR edits
  already-applied Preview SQL, close and reopen it after cleanup to rebuild that
  PR's database; do not reset an unrelated branch.

## Production

The operating rollout still uses `main` and its independent migration job.
Destructive migrations require explicit GitHub environment approval on the exact
verified PR before merge. The public smoke check hits
`https://foundly.cc/v1/health`; it does not fall back to the API Worker's
private application route. The same command is checked before merging changes to
the health script, so runner egress restrictions are caught before release.
