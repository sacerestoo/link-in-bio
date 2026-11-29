# apps/web

- TanStack Start is the web app under `src/`. Routes live in `src/routes/`,
  route-independent behavior lives in `src/features/`, and app wiring lives in
  `src/lib/`. Server-side work uses Start Server Functions.
- `wrangler.jsonc` points to `src/server.ts`, which wraps Start's handler with
  Sentry and forwards `/v1/*` through the `SERVER` service binding.
- `/v1/*` requests go through the `SERVER` service binding to `apps/server`. API
  route handlers and server auth wiring live in that Worker.
  `src/lib/auth-client.ts` configures the browser Better Auth client.
- `src/lib/api-client.ts` defines browser and Worker API clients. Browser
  requests still use `/v1/*` on the web origin; `createServerApiClient` is
  called only from `.server.ts` modules.
- `src/lib/env.ts` validates web settings. Server settings are in
  `apps/server/src/env.ts`.
- Local Start dev: `vp dev` on http://localhost:3000. Put local settings in
  `apps/web/.env.local` (gitignored), names from `apps/web/.env.example`; server
  settings go in `apps/server/.env.local`.

## UI conventions

- Use `Link` from `@tanstack/react-router` with `to` and `params`; do not add
  framework-shaped Link or Image adapters.
- Use `PermissionGate` instead of a ternary expression to conditionally render
  React components.
