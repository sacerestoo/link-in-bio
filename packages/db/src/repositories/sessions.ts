import { and, eq, gt } from "drizzle-orm";
import type { Database } from "../client";
import { session } from "../schema/auth";

export const activeSessions = (db: Database, userId: string) =>
  db
    .select({
      id: session.id,
      createdAt: session.createdAt,
      expiresAt: session.expiresAt,
    })
    .from(session)
    .where(and(eq(session.userId, userId), gt(session.expiresAt, new Date())));
export const revokeSessions = async (
  db: Database,
  userId: string,
  target: string,
) => {
  const removed = await db
    .delete(session)
    .where(
      and(
        eq(session.userId, userId),
        target === "all" ? undefined : eq(session.id, target),
      ),
    )
    .returning({ id: session.id });
  return removed.length > 0;
};
