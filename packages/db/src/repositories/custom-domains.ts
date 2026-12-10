import {
  and,
  asc,
  eq,
  gt,
  inArray,
  isNotNull,
  isNull,
  lte,
  ne,
  notExists,
  or,
  sql,
} from "drizzle-orm";
import type { Database } from "../client";
import { creem_subscription } from "../schema/auth";
import { customDomains } from "../schema/custom-domains";
import { pages } from "../schema/pages";

type CustomDomain = typeof customDomains.$inferSelect;
type RoutableStatus = Exclude<CustomDomain["status"], "disconnecting">;

const domainFields = {
  id: customDomains.id,
  hostname: customDomains.hostname,
  cloudflareHostnameId: customDomains.cloudflareHostnameId,
  status: customDomains.status,
};

export const findCustomDomain = (database: Database, pageId: string) =>
  database.query.customDomains.findFirst({
    columns: {
      id: true,
      hostname: true,
      cloudflareHostnameId: true,
      status: true,
      createdAt: true,
    },
    where: (domain, { eq: equals }) => equals(domain.pageId, pageId),
  });

export const reserveCustomDomain = async (
  database: Database,
  pageId: string,
  hostname: string,
): Promise<string | undefined> => {
  const [reservation] = await database
    .insert(customDomains)
    .values({ pageId, hostname })
    .onConflictDoNothing()
    .returning({ id: customDomains.id });
  return reservation?.id;
};

export const saveCustomDomainProviderId = async (
  database: Database,
  id: string,
  cloudflareHostnameId: string,
) => {
  const [domain] = await database
    .update(customDomains)
    .set({ cloudflareHostnameId })
    .where(
      and(
        eq(customDomains.id, id),
        eq(customDomains.status, "pending"),
        isNull(customDomains.cloudflareHostnameId),
      ),
    )
    .returning({ id: customDomains.id });
  return domain !== undefined;
};

export const setCustomDomainStatus = async (
  database: Database,
  id: string,
  previous: RoutableStatus,
  status: RoutableStatus,
) => {
  const [domain] = await database
    .update(customDomains)
    .set({ status })
    .where(
      and(
        eq(customDomains.id, id),
        eq(customDomains.status, previous),
        isNotNull(customDomains.pageId),
      ),
    )
    .returning({ id: customDomains.id });
  return domain !== undefined;
};

export const claimCustomDomainRefresh = async (
  database: Database,
  id: string,
  now: Date,
  previousCheckCutoff: Date,
) => {
  const [domain] = await database
    .update(customDomains)
    .set({ lastCheckedAt: now })
    .where(
      and(
        eq(customDomains.id, id),
        ne(customDomains.status, "disconnecting"),
        isNotNull(customDomains.pageId),
        or(
          isNotNull(customDomains.cloudflareHostnameId),
          lte(customDomains.createdAt, previousCheckCutoff),
        ),
        or(
          isNull(customDomains.lastCheckedAt),
          lte(customDomains.lastCheckedAt, previousCheckCutoff),
        ),
      ),
    )
    .returning({ id: customDomains.id });
  return domain !== undefined;
};

export const beginCustomDomainDisconnect = async (
  database: Database,
  pageId: string,
) => {
  const [domain] = await database
    .update(customDomains)
    .set({ status: "disconnecting" })
    .where(
      and(
        eq(customDomains.pageId, pageId),
        isNotNull(customDomains.cloudflareHostnameId),
      ),
    )
    .returning(domainFields);
  return domain;
};

export const deleteCustomDomain = async (
  database: Database,
  id: string,
  status: "pending" | "disconnecting",
): Promise<void> => {
  await database
    .delete(customDomains)
    .where(
      and(
        eq(customDomains.id, id),
        eq(customDomains.status, status),
        status === "pending"
          ? isNull(customDomains.cloudflareHostnameId)
          : undefined,
      ),
    );
};

export const markUnentitledCustomDomainsDisconnecting = async (
  database: Database,
  now: Date,
  access: Readonly<{
    unconditional: readonly string[];
    withinPaidPeriod: readonly string[];
  }>,
): Promise<number> => {
  const subscription = creem_subscription;
  const status = sql<string>`lower(${subscription.status})`;
  const ownerStillHasAccess = database
    .select({ id: subscription.id })
    .from(pages)
    .innerJoin(subscription, eq(subscription.referenceId, pages.userId))
    .where(
      and(
        eq(pages.id, customDomains.pageId),
        or(
          inArray(status, access.unconditional),
          and(
            inArray(status, access.withinPaidPeriod),
            gt(subscription.periodEnd, now),
          ),
        ),
      ),
    );

  const result = await database
    .update(customDomains)
    .set({ status: "disconnecting" })
    .where(
      and(
        ne(customDomains.status, "disconnecting"),
        // An ID-less reservation could still be registering. It cannot be served.
        isNotNull(customDomains.cloudflareHostnameId),
        notExists(ownerStillHasAccess),
      ),
    );
  return result.rowCount ?? 0;
};

export const listDisconnectingCustomDomains = (
  database: Database,
  limit: number,
) =>
  database
    .select({
      id: customDomains.id,
      cloudflareHostnameId: customDomains.cloudflareHostnameId,
    })
    .from(customDomains)
    .where(
      and(
        eq(customDomains.status, "disconnecting"),
        isNotNull(customDomains.cloudflareHostnameId),
      ),
    )
    .orderBy(asc(customDomains.updatedAt), asc(customDomains.id))
    .limit(limit);

export const postponeCustomDomainCleanup = async (
  database: Database,
  id: string,
): Promise<void> => {
  // Send failures to the back of the queue so existing bad records cannot starve newer ones.
  await database
    .update(customDomains)
    .set({ updatedAt: new Date() })
    .where(
      and(eq(customDomains.id, id), eq(customDomains.status, "disconnecting")),
    );
};
