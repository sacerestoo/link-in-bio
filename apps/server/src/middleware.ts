import { defineMiddleware } from "hono/handler";
import { HTTPException } from "hono/http-exception";
import { isIP } from "node:net";
import { getAuth, type Auth } from "./auth";
import { isServerDevelopment, type ServerBindings } from "./env";
import { enforceRateLimit } from "./rate-limit";

type Session = NonNullable<Awaited<ReturnType<Auth["api"]["getSession"]>>>;

type SessionEnv = {
  Bindings: ServerBindings;
  Variables: { session: Session };
};

type OptionalSessionEnv = {
  Bindings: ServerBindings;
  Variables: { session: Session | null };
};

const readSession = (headers: Headers, bindings: ServerBindings) =>
  getAuth(bindings).api.getSession({ headers });

export const requireSession = defineMiddleware<SessionEnv>(async (c, next) => {
  const session = await readSession(c.req.raw.headers, c.env);
  if (session === null)
    throw new HTTPException(401, { message: "Unauthorized" });

  const method = c.req.method;
  if (
    method !== "GET" &&
    method !== "HEAD" &&
    method !== "OPTIONS" &&
    c.req.header("Origin") !== new URL(c.env.BETTER_AUTH_URL).origin
  )
    throw new HTTPException(403, { message: "Untrusted origin." });

  c.set("session", session);
  await next();
});

export const requireSessionUnlessDevelopment =
  defineMiddleware<OptionalSessionEnv>(async (c, next) => {
    if (isServerDevelopment()) {
      c.set("session", null);
      await next();
      return;
    }

    const session = await readSession(c.req.raw.headers, c.env);
    if (session === null)
      throw new HTTPException(401, { message: "Unauthorized" });

    c.set("session", session);
    await next();
  });

export const limitMetadata = defineMiddleware<OptionalSessionEnv>(
  async (c, next) => {
    const session = c.get("session");
    if (session !== null)
      await enforceRateLimit(c.env.METADATA_RATE_LIMITER, session.user.id);
    await next();
  },
);

export const limitUpload = defineMiddleware<SessionEnv>(async (c, next) => {
  await enforceRateLimit(c.env.UPLOAD_RATE_LIMITER, c.get("session").user.id);
  await next();
});

export const limitOtp = defineMiddleware<{ Bindings: ServerBindings }>(
  async (c, next) => {
    if (!isServerDevelopment()) {
      // Only the web Worker forwards public traffic to the private API Worker.
      // Use the Cloudflare ingress header it forwards, never a client IP list.
      const ip = c.req.header("CF-Connecting-IP");
      await enforceRateLimit(
        c.env.OTP_RATE_LIMITER,
        ip !== undefined && isIP(ip) !== 0 ? ip : undefined,
      );
    }
    await next();
  },
);

export const optionalSession = defineMiddleware<OptionalSessionEnv>(
  async (c, next) => {
    c.set("session", await readSession(c.req.raw.headers, c.env));
    await next();
  },
);
