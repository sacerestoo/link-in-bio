import { and, eq, isNotNull, isNull, lte, ne, or } from "drizzle-orm";
import type { Database } from "../client";
import { customDomains } from "../schema/custom-domains";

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
