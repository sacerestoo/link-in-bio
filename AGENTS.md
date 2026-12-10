# foundly

Codex reads this file and the nested `AGENTS.md` files in `apps/*` and
`packages/*`. Follow the nearest one as well as this one.

## The v1 branch

- `v1` on origin is the previous foundly (link-in-bio) implementation, frozen at
  the commit `main` pointed to before this rebuild. It is read-only reference:
  do not merge, rebase onto, or cherry-pick from it, and never push to it.
- From `v1`, copy only three things:
  - UI copy and text (labels, headings, messages, placeholders);
  - layout and element placement;
  - visual design (colors, spacing, typography, sizes, states).
- Everything else is designed again from scratch in this repository: features,
  responsibilities, module boundaries, data flow and architecture. Do not port
  v1's code structure, APIs, state handling or data model, even when v1 has
  working code for it. There is no data migration from v1.
- Read v1 without checking it out:
  - `git fetch origin v1` to update the reference;
  - `git ls-tree -r --name-only origin/v1 -- <dir>` to find files;
  - `git show origin/v1:<path>` to read one file;
  - `git grep <pattern> origin/v1 -- <dir>` to search.

## Workspace layout

Vite+ (`vp`) monorepo on Bun workspaces (isolated linker), Node `>=22.18`.

| Path                    | Role                                                                       |
| ----------------------- | -------------------------------------------------------------------------- |
| `apps/web`              | TanStack Start on Cloudflare Workers, routes `/v1/*` to the server Worker  |
| `apps/server`           | Hono API and Better Auth on its own Cloudflare Worker                      |
| `apps/token-manager`    | Provider token Durable Objects on an isolated Cloudflare Worker            |
| `apps/live-visitors`    | Site-wide live visitor count, one Durable Object bound from the web Worker |
| `apps/cron`             | Cloudflare Worker, weekly media cleanup Sundays at 07:00 UTC (16:00 KST)   |
| `apps/scrapper`         | Python URL metadata API, deployed on Vercel                                |
| `packages/db`           | Drizzle schema, repositories and client. Restricted to server and cron     |
| `packages/domain`       | Business rules and schemas grouped by domain                               |
| `packages/subscription` | Server-side Creem and subscription integrations                            |
| `packages/cloudflare`   | Cloudflare API integrations shared by the server and Cron Workers          |
| `packages/analytics`    | Browser analytics and consent storage; UI stays in the web app             |
| `packages/contracts`    | API contracts, provider URL rules/resolver and icon URL construction       |
| `packages/ui`           | shadcn components, `cn`, hooks and the Tailwind stylesheet                 |
| `packages/shared`       | Types and valibot schemas shared by apps and packages                      |
| `tooling/`              | Lint plugins, architecture checks and their tests                          |

- Add a workspace package only by also adding it to
  `tooling/architecture/project.ts`; `bun run check:architecture` rejects
  unapproved packages, stray `package.json` files and extra config files.
- Each workspace package defines its own `lint`, `test` and `typecheck` scripts
  (and `build`, `dev`, `typegen` for JavaScript apps), so `vp run -r <task>`
  reaches all of them. `apps/scrapper` is Python, uses `uv` for app tasks, and
  has no generated types. Shared lint and format settings live only in the root
  `vite.config.ts`; never add a `lint` or `fmt` block to a package config.
- Declare every workspace import in that package's `package.json`
  (`"@foundly/x": "workspace:*"`). Bun's isolated linker leaves undeclared
  imports unresolved, and dependency-cruiser fails on an unresolved `@foundly/*`
  import.

## Import boundaries

- `packages/db` (and `drizzle-orm`, `pg`) may be imported only from
  `apps/server/src/**` and `apps/cron/src/**`. Web code, `packages/ui`,
  `packages/subscription` and `packages/shared` do not import the database
  layer.
- `packages/ui` must never import `packages/db`, `packages/subscription`, or app
  code.
- `apps/server/src/auth.ts` assembles Better Auth configuration and builds the
  request-scoped auth instance from Worker bindings and the server database.
  Keep provider, email, hook and subscription settings in focused modules under
  `apps/server/src/`.
- `packages/subscription` holds server-side Creem and subscription integrations.
  It accesses subscription records through Better Auth's adapter and never
  imports `packages/db` or app code.
- `packages/contracts` owns the Scrapper request and response shapes, including
  provider-specific `provider_data`, plus provider URL target rules, their
  resolver and provider icon URL construction. The server imports the resolver;
  web imports the icon helper. Web renderers consume Scrapper responses as-is;
  do not copy Scrapper fields into a second provider schema.
- `packages/shared` imports no other workspace code. Packages never import
  `apps/*`; apps do not import each other's runtime code. Web may import the
  server Hono app type for its API client, and server may import the
  token-manager class type for its external Durable Object binding.
- `packages/domain` owns business constraints and domain errors. It may depend
  on `packages/shared`, but `packages/shared` never imports domain code.
- Inside `apps/web`: `src/routes/` holds TanStack Start route modules,
  `src/features/` holds route-independent behavior, and `src/lib/` holds app
  wiring. `src/` also holds the Start Worker entry. Features do not import route
  modules or other features; feature UI never imports `packages/db` or
  `packages/subscription`.

## TanStack Start and Workers

- Web routes live under `apps/web/src/routes/` and server-side work uses
  TanStack Start Server Functions. Follow the official TanStack Start and
  Cloudflare Workers documentation when adding framework features.
- `apps/web/wrangler.jsonc` uses `apps/web/src/server.ts` as the Worker entry.
  It wraps Start's request handler with Sentry and forwards `/v1/*` through its
  `SERVER` service binding.
- Root `bun run dev` starts web on port 3000, server on port 3001 and the token
  manager on port 3003 as separate local Workers; their bindings connect them.
- Start Scrapper separately with `bun run dev:scrapper` and Cron with
  `bun run dev:cron` from the monorepo root.
- Put domain Hono routers in `apps/server/src/http/<domain>.ts`. Route handlers
  coordinate domain logic and call `packages/db` repositories directly; focused
  external-integration helpers live directly in `apps/server/src/`. Do not add a
  service layer. The API app composes routers in `apps/server/src/app.ts`. API
  route handlers do not belong under the web app.
- `apps/server/src/auth.ts` owns the Better Auth configuration and server
  database adapter. Web's `src/lib/api-client.ts` defines browser and Worker API
  clients; `createServerApiClient` is called only from `.server.ts` modules.
- `apps/token-manager/src/` owns provider credential issuance, encryption and
  Durable Object storage. The server Worker calls its `TokenManager` class
  through a cross-Worker Durable Object binding.
- Bindings and plain vars live in each app's `wrangler.jsonc`.
  `vp run -r typegen` writes `worker-configuration.d.ts` (gitignored) from it.
- Read Worker settings through `readWebEnv()` (`apps/web/src/lib/env.ts`),
  `readServerEnv()` (`apps/server/src/env.ts`), `readCronEnv()`
  (`apps/cron/src/env.ts`) and `readTokenManagerEnv()`
  (`apps/token-manager/src/env.ts`). The page query may read only
  `VITE_R2_PUBLIC_URL` directly because it is shared with the browser bundle.
  Bento map content may read `VITE_MAPBOX_ACCESS_TOKEN` directly because the
  public token is consumed by the browser map. The `env-access/no-direct-env`
  rule rejects other direct environment reads, except app env files,
  `*.config.ts` and `tooling/`.
- Keep fake examples next to their use: Neon Local and Drizzle Kit settings in
  the root `.env.example`, web settings in `apps/web/.env.example`, server
  settings in `apps/server/.env.example`, token-manager settings in
  `apps/token-manager/.env.example`, and cron settings in
  `apps/cron/.env.example`. Store real local values in Doppler `foundly/dev`;
  keep `NEON_API_KEY` under the `ROOT__` prefix only.
- To add an app setting, update its env schema and matching `.env.example`; for
  a plain Worker value, also update `wrangler.jsonc` vars. Use the
  Doppler-backed Bun commands for local development; no dotenv file is required.
  Production Worker settings live in Doppler `foundly/prd` under the `WEB__`,
  `SERVER__`, `CRON__` and `TOKEN_MANAGER__` prefixes. GitHub Actions
  authenticates with a scoped `DOPPLER_TOKEN` from the GitHub `production`
  environment and never reads per-app GitHub secrets. It validates Worker
  settings against the env examples and passes each Worker only its own settings
  with `wrangler deploy --secrets-file`. `bun run check:env` fails when schemas
  and examples drift. Never commit a real secret.

## Database migrations and data preservation

- Preserve existing production data when changing the database schema. If a
  change requires moving or transforming existing values, include explicit
  backfill or data migration SQL in `packages/db/src/migrations/` in the same
  PR. Do not rely on manual local changes or copy development or staging data
  into production.
- Verify the checked-in migration on staging with representative existing
  records. Check that the expected rows were migrated without missing or
  incorrect values and that the application works afterward. Record the
  verification results and recovery considerations in the PR.
- Keep changes compatible with the current production app during rollout. When
  replacing a column, add the replacement, backfill and verify the data, then
  switch the app. Remove the old column in a later release. Do not delete or
  overwrite existing values or remove a column without prior approval.
- Keep column drops out of the first PR. Prepare and push a separate
  `cleanup/...` branch based on that PR, with only the cleanup changes, and
  record the branch name in the first PR. Open the cleanup PR as a draft
  targeting `dev` only after the first PR deploys to production. Verify the
  migration and confirm nothing uses the old column before approving deletion.
  Never auto-approve or auto-merge the cleanup.
- Before applying an approved destructive migration to production, test it
  against a production-like copy and confirm a recovery point. Staging success
  alone does not prove that production data will migrate safely.
- CI rejects direct column/table drops and truncation outside cleanup-only
  changes. Use a same-repository `cleanup/...` PR into `dev`, then a separate
  `dev -> main` release PR with only DB schema and migration files. Keep the old
  column until production and the intended rollback version no longer depend on
  it. Review indirect or dynamic SQL separately.

## Release PR writing

- Write the title and body of Foundly `dev -> main` PRs in Korean. Follow
  `.github/pull_request_template.md` and base the description on the full PR
  diff.
- Use four bullets in the migration and recovery section:
  - **Registered migrations:** List each new migration under
    `packages/db/src/migrations` that is registered in the Drizzle journal as
    `filename` followed by what it does. If none were added, say so. Do not list
    unregistered SQL drafts as applied or deployable migrations.
  - **Backward compatibility:** Mark ✅ required, ❌ not required, or not
    applicable, using Korean labels. Give one sentence explaining whether the
    old app needs a compatibility measure during rollout. Use not applicable
    when the PR adds no migration.
  - **Follow-up PR:** State what to verify first and what to change afterward,
    such as removing the old column after verifying the production backfill and
    confirming that nothing still uses it. List any SQL draft here. Say none if
    no follow-up is needed.
  - **Recovery:** State what to roll back or restore and what to verify first.
    Mark unverified recovery paths as such; never imply recovery is guaranteed.
    Say not applicable when this PR has no migration to recover from.

## Code conventions

- Type aliases, interfaces, and generic type parameters must use PascalCase.
- Before declaring a type, look for an existing type and reuse or compose it.
  For an external API without a suitable exported type, infer it from the API,
  such as `ReturnType<typeof createAuth>`.
- Keep trivial one-use wrappers inline. Extract a function when it is shared,
  names a meaningful operation, or owns non-trivial behavior.
- Function-valued callback parameters and component props must use the `on`
  prefix.
- Preserve the route and state owner the request names. Before adding a route,
  query parameter, prop, helper, or second lookup, confirm the flow needs it.
- No re-export barrels in app code; packages expose modules through their
  `package.json` `exports` map instead of `index.ts` barrels.

## Static enforcement

Every rule below fails `bun run check` (pre-commit and CI). Add a rule here only
with its enforcer and a test that proves it catches a violation.

| Rule                                                                                                | Enforcer                                                                                                 | Test                                                    |
| --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `packages/db`, `drizzle-orm`, `pg` only from server and cron                                        | oxlint `no-restricted-imports` (`tooling/lint/web-app.ts`) and dependency-cruiser                        | `lint-config.test.ts`, `dependency-rules.test.ts`       |
| `packages/ui` never imports `packages/db`, `packages/subscription`, or app code                     | dependency-cruiser `ui-not-to-database`, `ui-only-to-shared` + oxlint                                    | `dependency-rules.test.ts`                              |
| Packages never import apps; app runtime code stays separate; `shared` imports no workspace code     | dependency-cruiser                                                                                       | `dependency-rules.test.ts`                              |
| Every `@foundly/*` import resolves (declared dependency)                                            | dependency-cruiser `workspace-imports-must-resolve`                                                      | `dependency-rules.test.ts`                              |
| Provider definition files and registered IDs match `providers/index.ts`                             | `scripts/sync-provider-data-contract.ts`                                                                 | `tooling/provider-definition-files.test.ts`             |
| Approved workspace packages, root folders, one config file per expected path                        | `tooling/architecture/check.ts`                                                                          | `check.test.ts`                                         |
| `pgTable`/`pgEnum` only in `packages/db/src/schema/<domain>.ts`; each registered in `client.ts`     | oxlint (`drizzle-orm/pg-core`) and `tooling/web-app/db-schema.ts`                                        | `lint-config.test.ts`, `db-schema.test.ts`              |
| Contracts derive from tables only in `features/<domain>/contracts.ts`, with `pick`                  | oxlint (`drizzle-valibot`), `boundary/contract-explicit-pick`, `boundary/contract-from-contracts-module` | `boundary-rules.test.ts`                                |
| No raw body reads in Hono routes and feature `api.ts` modules                                       | `boundary/no-raw-body-read`                                                                              | `boundary-rules.test.ts`, `lint-config.test.ts`         |
| No re-export barrels                                                                                | `boundary/no-re-export`                                                                                  | `boundary-rules.test.ts`                                |
| TanStack route modules are imported only by the generated router tree or route tests                | dependency-cruiser `route-only-from-routes`                                                              | `dependency-rules.test.ts`                              |
| Web uses TanStack Start with Vite Plus and Cloudflare; no compatibility adapters or tests in `src/` | `tooling/web-app/tanstack-start.ts`                                                                      | `tanstack-start.test.ts`                                |
| Client boundaries stay in UI folders; success effects use mutation callbacks                        | `web-app/client-directive-placement`, `web-app/no-success-flag-effect`                                   | `web-app-rules.test.ts`                                 |
| Env reads only in approved env readers and public browser settings                                  | `env-access/no-direct-env`                                                                               | `env-access.test.ts`, `lint-config.test.ts`             |
| Function-valued callback parameters and component props use the `on` prefix                         | `codebase/callback-on-prefix`                                                                            | `naming/__tests__/rules.test.ts`, `lint-config.test.ts` |
| `fetch` only in `features/<domain>/api.ts`, server, token-manager and cron Worker code              | oxlint `no-restricted-globals`                                                                           | `lint-config.test.ts`                                   |
| Naming (PascalCase types, hook names, kebab files), no `.js` sources, test file names               | `codebase/*`, `react-codebase/*`, `testing/*`, `unicorn/filename-case`                                   | `naming/__tests__`, `testing.test.ts`                   |
| React Compiler and TanStack Query rules                                                             | oxlint `react`, `@tanstack/query`, `query/*`                                                             | `query.test.ts`                                         |
| Feature `queryOptions` and custom `useQuery` hooks in `features/<domain>/queries.ts`                | `query/canonical-query-*`; architecture `featureSubdirectories`                                          | `query.test.ts`, `check.test.ts`                        |
| No standalone `*QueryKey` helpers in feature `queries.ts`                                           | `query/no-query-key-helper-functions`                                                                    | `query.test.ts`                                         |
| No `queryClient.setQueryData` calls in `apps/web/src/routes/**`                                     | `query/no-page-set-query-data`                                                                           | `query.test.ts`                                         |
| Tailwind class candidates use canonical forms in web and UI sources                                 | `tooling/check-tailwind-canonical-classes.ts`; `bun run check`                                           | `tooling/check-tailwind-canonical-classes.test.ts`      |
| Type errors anywhere                                                                                | `vp check` (type-aware lint with `typeCheck`) and `vp run -r typecheck`                                  | —                                                       |

Reviewed by hand: whether a picked field set is right for a contract, whether an
action's authorization is correct, and whether a new route, helper or lookup is
needed.

## Promise failure handling

- Await or return a Promise so its caller can handle failure. Do not leave a
  Promise rejection without an owner.
- Handle failures at the boundary that can respond. User-triggered failures must
  show useful feedback and must not continue success-only actions.
- Catch only to report, recover, or convert an error.
- `void` only marks a Promise as intentionally detached; it does not handle
  failure.

## Bug fixes

- Never guess at a bug's cause. Reproduce it in the real app (browser for UI,
  `curl` for `/v1/*`, `wrangler dev --test-scheduled` for cron), fix it from
  evidence, then verify the same reproduction again.

## Commit checks

- Run only the full Scrapper live suite against the exact commit’s deployed
  Vercel Preview. Do not add a separate subset smoke test or PR report section.

- Keep commit hooks enabled. Do not use `VP_GIT_HOOKS=0`, `HUSKY=0`, or
  `git commit --no-verify` to get a commit through.
- Use the repository's top-level `.vite-hooks` for every app. Scrapper's Ruff
  auto-fix and validation run through these hooks; do not install app-local Git
  hooks.
- If a hook fails, fix its formatting, lint, type, or architecture errors, then
  retry the commit.
- Do not push directly to `main`. A verified release PR is the production
  release decision. Automatic production deploys remain off until the required
  `Verify staging and migration approval` and `Verify Scrapper Preview` checks
  protect `main` and the dedicated production migrator has been validated
  against the existing journal.
- The production workflow runs pending migrations before any Worker deployment.
  Use Doppler `foundly/prd` with `ROOT__PRODUCTION_DATABASE_URL` for the scoped
  `foundly_production_ddl` role. Never substitute the app account or the staging
  connection. Review recovery before merging the release PR. The protected
  `main` merge replaces separate environment approval: production verifies the
  same-repository merged PR, the exact SQL, and staging success for its head
  commit. Do not enter hashes manually or bypass these checks.
