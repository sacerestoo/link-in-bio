import type { Database } from "@foundly/db";
import {
  CloudflareCustomHostnameRejection,
  createCloudflareCustomHostnames,
} from "@foundly/cloudflare/custom-hostnames";
import {
  deleteCustomDomain,
  type findCustomDomain,
  reserveCustomDomain,
  saveCustomDomainProviderId,
} from "@foundly/db/repositories/custom-domains";
import { HTTPException } from "hono/http-exception";
import type { ServerEnv } from "./env";
import {
  customDomainCnameTarget,
  hasFoundlyCname,
  hasRegistrationProof,
  registrationProof,
} from "./custom-domain-dns";

export type Domain = NonNullable<Awaited<ReturnType<typeof findCustomDomain>>>;
export type Cloudflare = ReturnType<typeof createCloudflareCustomHostnames>;

export const getCloudflare = (env: ServerEnv) =>
  env.CUSTOM_DOMAIN_CLOUDFLARE_ZONE_ID !== undefined &&
  env.CUSTOM_DOMAIN_CLOUDFLARE_API_TOKEN !== undefined
    ? createCloudflareCustomHostnames(
        {
          zoneId: env.CUSTOM_DOMAIN_CLOUDFLARE_ZONE_ID,
          apiToken: env.CUSTOM_DOMAIN_CLOUDFLARE_API_TOKEN,
        },
        fetch,
      )
    : undefined;

export const unavailable = (cause?: unknown) =>
  new HTTPException(503, { message: "Custom domains are unavailable.", cause });

export const publicDomain = (
  domain:
    | Pick<Domain, "id" | "hostname" | "status" | "cloudflareHostnameId">
    | undefined,
  dnsReady: boolean | null = null,
  cloudflareReady: boolean | null = null,
  verificationRequired = false,
) =>
  domain === undefined
    ? null
    : {
        hostname: domain.hostname,
        status: domain.status,
        dnsReady,
        cloudflareReady,
        recovery:
          domain.status === "pending" && domain.cloudflareHostnameId === null
            ? verificationRequired
              ? {
                  type: "verify" as const,
                  ...registrationProof(domain.hostname, domain.id),
                }
              : { type: "retry" as const }
            : null,
      };

export const domainResponse = (
  hasAccessGranted: boolean,
  domain: ReturnType<typeof publicDomain>,
) => ({ hasAccessGranted, cnameTarget: customDomainCnameTarget, domain });

export const recoverRegistration = async (
  database: Database,
  domain: Domain,
  cloudflare: Cloudflare,
) => {
  const { hostname, id } = domain;
  const existing = await cloudflare
    .findExact(hostname)
    .catch((cause: unknown) => {
      throw unavailable(cause);
    });
  // Never attach a hostname that existed before this Foundly reservation.
  if (
    existing !== undefined &&
    !(
      existing.createdAt !== undefined &&
      Date.parse(existing.createdAt) >= domain.createdAt.getTime()
    )
  )
    throw new HTTPException(409, {
      message: "This hostname already had a connection. It was not changed.",
    });
  if (existing !== undefined) {
    const hasProof = await hasRegistrationProof(
      registrationProof(hostname, id),
    ).catch((cause: unknown) => {
      throw unavailable(cause);
    });
    if (!hasProof) return publicDomain(domain, null, null, true);
  }

  const provider =
    existing ??
    (await cloudflare.register(hostname).catch((cause: unknown) => {
      throw unavailable(cause);
    }));
  if (!(await saveCustomDomainProviderId(database, id, provider.id)))
    throw unavailable();
  return publicDomain({ ...domain, cloudflareHostnameId: provider.id });
};

export const connectCustomDomain = async (
  database: Database,
  pageId: string,
  hostname: string,
  cloudflare: Cloudflare,
) => {
  if (
    await hasFoundlyCname(hostname).catch((cause: unknown) => {
      throw unavailable(cause);
    })
  )
    throw new HTTPException(409, {
      message:
        "Remove the existing Foundly CNAME before connecting this domain.",
    });

  const reservation = await reserveCustomDomain(database, pageId, hostname);
  if (reservation === undefined)
    throw new HTTPException(409, {
      message: "This page or hostname already has a custom domain connection.",
    });

  const existing = await cloudflare
    .findExact(hostname)
    .catch(async (cause: unknown) => {
      await deleteCustomDomain(database, reservation, "pending");
      throw unavailable(cause);
    });
  if (existing !== undefined) {
    await deleteCustomDomain(database, reservation, "pending");
    throw new HTTPException(409, {
      message: "This hostname already has a connection.",
    });
  }

  const pending = {
    id: reservation,
    hostname,
    status: "pending" as const,
    cloudflareHostnameId: null,
  };
  let providerId: string;
  try {
    ({ id: providerId } = await cloudflare.register(hostname));
  } catch (cause) {
    if (cause instanceof CloudflareCustomHostnameRejection) {
      await deleteCustomDomain(database, reservation, "pending");
      throw unavailable(cause);
    }
    return { domain: publicDomain(pending), status: 202 as const };
  }

  const saved = await saveCustomDomainProviderId(
    database,
    reservation,
    providerId,
  ).catch(() => false);
  if (!saved) return { domain: publicDomain(pending), status: 202 as const };
  return {
    domain: publicDomain({ ...pending, cloudflareHostnameId: providerId }),
    status: 201 as const,
  };
};
