import type { Database } from "@foundly/db";
import { createCloudflareCustomHostnames } from "@foundly/cloudflare/custom-hostnames";
import {
  deleteCustomDomain,
  listDisconnectingCustomDomains,
  markUnentitledCustomDomainsDisconnecting,
  postponeCustomDomainCleanup,
} from "@foundly/db/repositories/custom-domains";
import { subscriptionAccessStatuses } from "@foundly/subscription/entitlement";
import type { CronEnv } from "./env";

const job = "weekly-custom-domain-cleanup";
// Keep room below the Workers Free limit of 50 external requests per run.
const maxRemovals = 30;

export const runCustomDomainCleanup = async (
  database: Database | undefined,
  settings: CronEnv,
) => {
  const {
    CUSTOM_DOMAIN_CLOUDFLARE_ZONE_ID: zoneId,
    CUSTOM_DOMAIN_CLOUDFLARE_API_TOKEN: apiToken,
  } = settings;
  if (database === undefined)
    return { job, ok: true, usedDatabase: false, skipped: "dry-run" };
  if (zoneId === undefined || apiToken === undefined)
    return { job, ok: true, usedDatabase: false, skipped: "not-configured" };

  const cloudflare = createCloudflareCustomHostnames(
    { zoneId, apiToken },
    fetch,
  );
  const marked = await markUnentitledCustomDomainsDisconnecting(
    database,
    new Date(),
    subscriptionAccessStatuses,
  );
  const candidates = await listDisconnectingCustomDomains(
    database,
    maxRemovals + 1,
  );
  const batch = candidates.slice(0, maxRemovals);
  let removed = 0;
  let failed = 0;

  for (const { id, cloudflareHostnameId } of batch) {
    if (cloudflareHostnameId === null) continue;
    try {
      await cloudflare.remove(cloudflareHostnameId);
      await deleteCustomDomain(database, id, "disconnecting");
      removed += 1;
    } catch (error) {
      failed += 1;
      console.error("Custom domain cleanup will be retried.", { id, error });
      await postponeCustomDomainCleanup(database, id);
    }
  }

  return {
    job,
    ok: failed === 0,
    usedDatabase: true,
    marked,
    removed,
    failed,
    deferred: candidates.length > maxRemovals,
  };
};
