# apps/live-visitors

- A Cloudflare Worker that hosts one SQLite-backed Durable Object for the
  site-wide live visitor count. It has no public HTTP or WebSocket route.
- The web Worker binds `LIVE_VISITORS` to this script's `LiveVisitors` class
  (same pattern as the server's `TOKEN_MANAGER` binding) and forwards
  same-origin `GET /api/live-visitors/ws` upgrades to the object named `site`.
- The Durable Object uses the WebSocket Hibernation API (`ctx.acceptWebSocket`,
  `ctx.getWebSockets()`, `webSocketClose` / `webSocketError`,
  `ctx.setWebSocketAutoResponse`). A client is counted only after it identifies
  a tab session. A reload of the same tab replaces the previous socket so the
  count stays at one. It broadcasts `{ "count": N }` for identified sockets in
  the `OPEN` state, completes the close handshake in both close and error
  handlers, and drops sockets that stop pinging.
- Run it locally with `bun run dev` so the web Worker's cross-script binding can
  resolve.
