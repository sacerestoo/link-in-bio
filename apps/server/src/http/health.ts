import type { HealthStatus } from "@foundly/domain/health";
import { Hono } from "hono";

export const healthRoute = new Hono().get("/", (c) =>
  c.json({
    ok: true,
    time: new Date().toISOString(),
  } satisfies HealthStatus),
);
