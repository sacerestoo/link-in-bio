# apps/token-manager

- A private Cloudflare Worker that owns provider token Durable Objects.
- Keep encrypted persistence, expiry handling and provider token lifecycle in
  this app. Put provider-specific credentials, token requests and response
  parsing in `src/providers/<provider>/`; register each adapter in
  `src/providers/registry.ts`. `src/token-manager.ts` owns only the shared
  Durable Object lifecycle. Server Workers call its Durable Object through a
  cross-Worker binding and must never receive the encryption key.
- Keep the plaintext token cache on the Durable Object instance only; never
  cache provider tokens in Worker module globals. Use its alarm for proactive
  refresh and request-time refresh as the fallback.
- `src/index.ts` exports the Durable Object class. Its Worker HTTP entrypoint is
  intentionally not a public API.
- Compose provider setting schemas into `src/env.ts`; use Doppler `foundly/dev`
  with the `TOKEN_MANAGER__` prefix for local settings.
- Deploy one production Token Manager Worker, `twitch-token-manager`. Its
  `TokenManager` class is a SQLite-backed Durable Object created by migration
  `v1`; keep the class name intact to preserve stored tokens. The staging Server
  uses this production namespace; do not add a staging Token Manager.
- Run the Worker on `http://localhost:3003`; start it alongside `apps/server` so
  the server's local cross-Worker Durable Object binding can resolve.
