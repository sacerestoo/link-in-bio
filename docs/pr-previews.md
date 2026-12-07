# PR environments

Work on a feature branch based on current `main` and open a PR against `main`.
Staging Actions retains the existing required check names, but deploys separate
PR resources. For `#181`, the web is `pr-181.preview.foundly.cc`; the API is the
matching Preview of `foundly-server-staging`. The web proxies browser and SSR
API calls to it, so cookies remain on the web origin. The API Preview uses its
own Neon connection string; production keeps its existing Hyperdrive.

CI verifies the API Preview through a normal Better Auth session and a Neon page
lookup. Validate the public Web Preview and server rendering using the PR link;
GitHub-hosted requests to the public hostname can receive an edge 403. A PR from
a fork cannot provision resources. Preview web pages and the test account are
public. Use synthetic data only. The API accepts traffic from the matching
Preview web proxy. The automatic test login does not validate provider OAuth.
Preview deployments do not receive production OAuth, mail, billing, R2, or Token
Manager credentials.

## One-time setup

- Connect Neon GitHub integration to a dedicated **empty** preview project with
  default branch `preview-base`, not the production Neon project. Store the key
  scoped to that project as GitHub environment secret `NEON_PREVIEW_API_KEY`.
  Add environment variables `NEON_PREVIEW_PROJECT_ID` and
  `NEON_PREVIEW_PARENT_ID`.
- Enable the API parent's `workers.dev` Preview URLs and the web parent's
  **Preview traffic only** custom domain `preview.foundly.cc`. Neither step
  changes the existing live routes. No Cloudflare Zero Trust plan is required.
- Configure GitHub environment `preview` for checked-in same-repository PR
  workflows and trusted main cleanup. Set `CLOUDFLARE_ACCOUNT_ID`,
  `CLOUDFLARE_API_TOKEN` scoped to the two existing staging Workers only, and
  `PREVIEW_SEED_KEY` (at least 32 random characters). Do not copy a production
  deployment token or use the production Doppler config.
- On PR close, cleanup removes only the two named Worker Previews and the
  matching Neon child branch. Expiry is a fallback for an abandoned Neon branch.
  The cleanup workflow uses the trusted base branch's code. It starts working
  once this workflow is on the default branch.
- Checks fail closed on an outdated release candidate, missing configuration,
  diverging migration history, or inaccessible Preview. If a PR edits
  already-applied Preview SQL, close and reopen it after cleanup to rebuild that
  PR's database; do not reset an unrelated branch.

## Production

The operating rollout still uses `main` and its independent migration job.
Destructive migrations require explicit GitHub environment approval on the exact
verified PR before merge. After a production deployment, a reviewer opens
`https://foundly.cc/v1/health` and checks for HTTP 200 with `ok: true`.
Automated deploys verify active Worker versions; they do not request a public or
workers.dev production health URL.
