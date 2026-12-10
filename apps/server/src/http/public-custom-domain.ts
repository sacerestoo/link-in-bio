import { createDatabase } from "@foundly/db";
import { findPageInfoByCustomHostname } from "@foundly/db/repositories/page";
import { customDomainSchema } from "@foundly/domain/custom-domain";
import { pageResponseSchema } from "@foundly/domain/page";
import { sValidator } from "@hono/standard-validator";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import * as v from "valibot";
import type { ServerBindings } from "../env";

export const publicCustomDomainRoute = new Hono<{
  Bindings: ServerBindings;
}>().get(
  "/profile",
  sValidator("query", v.object({ hostname: customDomainSchema }), (result) => {
    if (!result.success)
      throw new HTTPException(404, { message: "Page not found." });
  }),
  async (c) => {
    const { hostname } = c.req.valid("query");
    const database = createDatabase(c.env.HYPERDRIVE.connectionString);
    const page = await findPageInfoByCustomHostname(database, hostname);
    if (page === undefined)
      throw new HTTPException(404, { message: "Page not found." });

    return c.json(
      v.parse(pageResponseSchema, {
        ...page,
        updatedAt: page.updatedAt.toISOString(),
        isOwner: false,
      }),
      200,
      { "Cache-Control": "no-store" },
    );
  },
);
