import { defineMiddleware } from "hono/handler";
import { HTTPException } from "hono/http-exception";
import { getAuth, type Auth } from "./auth";
import { isServerDevelopment, type ServerBindings } from "./env";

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

  c.set("session", session);
  await next();
});

export const requireSessionUnlessDevelopment = defineMiddleware<{
  Bindings: ServerBindings;
}>(async (c, next) => {
  if (isServerDevelopment()) {
    await next();
    return;
  }

  if ((await readSession(c.req.raw.headers, c.env)) === null)
    throw new HTTPException(401, { message: "Unauthorized" });

  await next();
});

export const optionalSession = defineMiddleware<OptionalSessionEnv>(
  async (c, next) => {
    c.set("session", await readSession(c.req.raw.headers, c.env));
    await next();
  },
);
