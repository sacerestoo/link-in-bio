import type { EvlogVariables } from "evlog/hono";
import { createDatabase } from "@foundly/db";
import {
  activeSessions,
  revokeSessions,
} from "@foundly/db/repositories/sessions";
import { sValidator } from "@hono/standard-validator";
import { Hono } from "hono";
import { deleteCookie } from "hono/cookie";
import { HTTPException } from "hono/http-exception";
import * as v from "valibot";
import type { ServerBindings } from "../env";
import { requireSession } from "../middleware";

const rejectInvalid = (result: { success: boolean }) => {
  if (!result.success)
    throw new HTTPException(400, { message: "Invalid session selection." });
};
const cookieName = (secure: boolean) =>
  secure ? "__Host-better-auth.session_token" : "better-auth.session_token";

export const sessionsRoute = new Hono<{
  Bindings: ServerBindings;
  Variables: EvlogVariables["Variables"];
}>()
  .get("/", requireSession, async (c) => {
    const { user, session } = c.get("session");
    const sessions = await activeSessions(
      createDatabase(c.env.HYPERDRIVE.connectionString),
      user.id,
    );
    return c.json({
      sessions: sessions.map((row) => ({
        ...row,
        current: row.id === session.id,
      })),
    });
  })
  .post(
    "/revoke",
    requireSession,
    sValidator(
      "json",
      v.object({
        target: v.pipe(v.string(), v.minLength(1), v.maxLength(128)),
      }),
      rejectInvalid,
    ),
    async (c) => {
      const { user, session } = c.get("session");
      const body = c.req.valid("json");
      if (Date.now() - session.createdAt.getTime() >= 300000)
        return c.json({ message: "Sign in again to end sessions." }, 403);
      if (
        !(await revokeSessions(
          createDatabase(c.env.HYPERDRIVE.connectionString),
          user.id,
          body.target,
        ))
      )
        throw new HTTPException(404);
      const signedOut = body.target === "all" || body.target === session.id;
      if (signedOut) {
        const secure = c.env.BETTER_AUTH_URL.startsWith("https:");
        deleteCookie(c, cookieName(secure), {
          secure,
          httpOnly: true,
          sameSite: "Lax",
          path: "/",
        });
      }
      return c.json({ signedOut });
    },
  );
