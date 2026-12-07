# PR environments

Open a same-repository feature PR against current `main`. The **Build PR
Preview** workflow checks and builds that exact commit without infrastructure
credentials. The **Deploy PR Preview** workflow runs from the default branch
using the built artifact, not a checkout or shell scripts from the PR. Scrapper
checks and destructive migration review are independent in **Release checks**.

The Neon branch `pr-<number>` is created inside the existing **foundly** project
from `preview-base`. The seed was created using Neon's **schema only** option
and contains a dedicated empty `foundly_preview` database. It does not contain
production rows. The child uses the dedicated Preview role and its own password.
The official
[Neon branch action](https://github.com/neondatabase/create-branch-action) sets
the child name, parent, role, database, and expiry.

The matching Hyperdrive `foundly-preview-pr-<number>` uses that child's direct
Neon endpoint, not the production binding, following the official
[Neon Cloudflare example](https://github.com/neondatabase/preview-branches-with-cloudflare).
The Web Preview uses `https://pr-<number>.preview.foundly.cc`; it forwards API
requests to that PR's API Preview. Verify the public UI using the PR link. The
API smoke test confirms sign-in, a session, and a database-backed page. The test
account uses synthetic data; no production OAuth, mail, billing, R2, Token
Manager or Scrapper credentials are provided. Preview does not test OAuth.

On merge or close, the trusted cleanup workflow removes the named Web/API
Previews, dedicated Hyperdrive and exact Neon child. Neon expiry provides a
fallback for abandoned databases; the PR-close workflow also removes Hyperdrive
if the Neon child has already expired.

## One-time setup

- Configure GitHub environment `preview-provision` for **only the main branch**.
  Set its `CLOUDFLARE_ACCOUNT_ID` variable, `NEON_PREVIEW_API_KEY` scoped to the
  Foundly project, `CLOUDFLARE_API_TOKEN` scoped to the two Preview parent
  Workers, `CLOUDFLARE_HYPERDRIVE_TOKEN` with account Hyperdrive Write, and a
  separate random `PREVIEW_SEED_KEY` (at least 32 characters). Set
  `DOPPLER_TOKEN` to a staging-only service token. No production config is read.
  Do not expose a Foundly-project API key or a Hyperdrive Write token to a PR
  job.
- Keep the API parent's Preview-only `workers.dev` routes and the Web parent's
  **Preview traffic only** custom domain `preview.foundly.cc`. No Cloudflare
  Access or production route change is required.
- Retire the old **Staging** workflow. PR #181 has a one-time deployment job
  restricted to its manually verified PR database and Preview Workers. It
  provides the existing required check before GitHub can run the new trusted
  workflow from `main`. The new automation becomes active only after review and
  merge. Do not remove or bypass required checks to bootstrap it.

## Production

The operating rollout still uses `main` and its independent workflow.
Destructive migrations require explicit GitHub environment approval on the exact
verified PR before merge. After a production deployment, a reviewer checks
`https://foundly.cc/v1/health` for HTTP 200 with `ok: true`. Actions verify
active Worker versions without calling the public production health URL.
