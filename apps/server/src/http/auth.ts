import type { EvlogVariables } from "evlog/hono";
import { Hono } from "hono";
import type { ServerBindings } from "../env";
import { getAuth } from "../auth";
import { browserAuthResponse } from "../auth-response";
import { limitOtp, requireSession } from "../middleware";
import { sessionsRoute } from "./sessions";

export const authRoute = new Hono<{
  Bindings: ServerBindings;
  Variables: EvlogVariables["Variables"];
}>()
  .use("*", async (c, next) => {
    await next();
    c.res = await browserAuthResponse(c.res);
  })
  .route("/sessions", sessionsRoute)
  .use("*", async (c, next) => {
    if (c.req.header("cookie") !== undefined && c.req.method === "POST") {
      const current = await getAuth(c.env).api.getSession({
        headers: c.req.raw.headers,
      });
      if (current) c.get("log").set({ actorId: current.user.id });
    }
    return next();
  })
  .get("/session", requireSession, (c) => {
    const { user } = c.get("session");
    return c.json({ user });
  })
  .get("/error", (c) => {
    if (c.req.query("error") === "signup_disabled") {
      return Promise.resolve(c.redirect("/sign-up"));
    }
    return getAuth(c.env).handler(c.req.raw);
  })
  .post("/email-otp/send-verification-otp", limitOtp, (c) =>
    getAuth(c.env).handler(c.req.raw),
  )
  .all("/*", (c) => getAuth(c.env).handler(c.req.raw));
