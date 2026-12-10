import { createDatabase, type Database } from "@foundly/db";
import { findOwnedPageId } from "@foundly/db/repositories/page";
import { HTTPException } from "hono/http-exception";
import type { ServerBindings } from "./env";

export const requireOwnedPageId = async (
  database: Database,
  userId: string,
  handle: string,
  notFoundMessage = "Page not found",
): Promise<string> => {
  const pageId = await findOwnedPageId(database, userId, handle);
  if (pageId === undefined)
    throw new HTTPException(404, { message: notFoundMessage });
  return pageId;
};

export const readOwnedPage = async (
  bindings: Pick<ServerBindings, "HYPERDRIVE">,
  userId: string,
  handle: string,
  notFoundMessage?: string,
) => {
  const database = createDatabase(bindings.HYPERDRIVE.connectionString);
  const pageId = await requireOwnedPageId(
    database,
    userId,
    handle,
    notFoundMessage,
  );
  return { database, pageId };
};
