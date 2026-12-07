import { createDatabase } from "@foundly/db";
import { listSitemapPages } from "@foundly/db/repositories/page";
import { handleSchema } from "@foundly/domain/page";
import { Hono } from "hono";
import * as v from "valibot";
import type { ServerBindings } from "../env";

export const sitemapRoute = new Hono<{ Bindings: ServerBindings }>().get(
  "/pages",
  async (c) => {
    const database = createDatabase(c.env.HYPERDRIVE.connectionString);
    const pages = await listSitemapPages(database);
    return c.json(
      pages
        .filter(({ handle }) => v.is(handleSchema, handle))
        .map(({ handle, updatedAt }) => ({
          handle,
          updatedAt: updatedAt.toISOString(),
        })),
    );
  },
);
