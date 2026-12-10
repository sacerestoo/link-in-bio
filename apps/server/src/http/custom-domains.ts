import type { Database } from "@foundly/db";
import {
  beginCustomDomainDisconnect,
  claimCustomDomainRefresh,
  deleteCustomDomain,
  findCustomDomain,
  reserveCustomDomain,
  saveCustomDomainProviderId,
  setCustomDomainStatus,
} from "@foundly/db/repositories/custom-domains";
import { customDomainSchema } from "@foundly/domain/custom-domain";
import { handleSchema } from "@foundly/domain/page";
import { sValidator } from "@hono/standard-validator";
import { Hono } from "hono";
import { defineMiddleware } from "hono/handler";
import { HTTPException } from "hono/http-exception";
import * as v from "valibot";
import {
  CloudflareCustomHostnameRejection,
  createCloudflareCustomHostnames,
} from "../cloudflare-custom-hostnames";
import { customDomainCnameTarget, hasFoundlyCname } from "../custom-domain-dns";
import { readServerEnv, type ServerBindings, type ServerEnv } from "../env";
import { requireSession } from "../middleware";
import { readOwnedPage } from "../owned-page";

type Domain = NonNullable<Awaited<ReturnType<typeof findCustomDomain>>>;
type Cloudflare = ReturnType<typeof createCloudflareCustomHostnames>;
const manualCheckSeconds = 30;
const pageNotFound = "Page not found.";

const getCloudflare = (env: ServerEnv) =>
  env.CUSTOM_DOMAIN_CLOUDFLARE_ZONE_ID !== undefined &&
  env.CUSTOM_DOMAIN_CLOUDFLARE_API_TOKEN !== undefined
    ? createCloudflareCustomHostnames({
        zoneId: env.CUSTOM_DOMAIN_CLOUDFLARE_ZONE_ID,
        apiToken: env.CUSTOM_DOMAIN_CLOUDFLARE_API_TOKEN,
      })
    : undefined;

const unavailable = (cause?: unknown) =>
  new HTTPException(503, { message: "Custom domains are unavailable.", cause });

const requirePro = (hasAccessGranted: boolean): void => {
  if (!hasAccessGranted)
    throw new HTTPException(403, { message: "Custom domains require Pro." });
};

const publicDomain = (
  domain: Pick<Domain, "hostname" | "status"> | undefined,
  dnsReady: boolean | null = null,
  cloudflareReady: boolean | null = null,
) =>
  domain === undefined
    ? null
    : {
        hostname: domain.hostname,
        status: domain.status,
        dnsReady,
        cloudflareReady,
      };

const domainResponse = (
  hasAccessGranted: boolean,
  domain: ReturnType<typeof publicDomain>,
) => ({ hasAccessGranted, cnameTarget: customDomainCnameTarget, domain });

const checkStatus = async (
  database: Database,
  pageId: string,
  domain: Domain,
  cloudflare: Cloudflare,
  refresh: boolean,
) => {
  const { id, hostname, cloudflareHostnameId, status } = domain;
  if (cloudflareHostnameId === null || status === "disconnecting")
    return publicDomain(domain);

  const [provider, dnsReady] = await Promise.all([
    refresh
      ? cloudflare.refresh(cloudflareHostnameId)
      : cloudflare.get(cloudflareHostnameId),
    hasFoundlyCname(hostname),
  ]).catch((cause: unknown) => {
    throw unavailable(cause);
  });
  const nextStatus =
    provider.activeAtCloudflare && dnsReady ? "active" : "pending";

  if (
    nextStatus !== status &&
    !(await setCustomDomainStatus(database, id, status, nextStatus))
  )
    return publicDomain(await findCustomDomain(database, pageId));

  // A disconnect or page deletion may have won while Cloudflare/DNS were checked.
  const current = await findCustomDomain(database, pageId);
  if (current?.id !== id || current.status !== nextStatus)
    return publicDomain(current);
  return publicDomain(current, dnsReady, provider.activeAtCloudflare);
};

const validateHandle = sValidator(
  "param",
  v.object({ handle: handleSchema }),
  (result) => {
    if (!result.success)
      throw new HTTPException(400, {
        message: result.error.map((issue) => issue.message).join(" "),
      });
  },
);
const validateDomain = sValidator(
  "json",
  v.strictObject({ hostname: customDomainSchema }),
  (result) => {
    if (!result.success)
      throw new HTTPException(400, {
        message: result.error.map((issue) => issue.message).join(" "),
      });
  },
);
const routePath = "/:handle/custom-domain";

const protectDomainRequest = defineMiddleware<{ Bindings: ServerBindings }>(
  async (c, next) => {
    c.header("Cache-Control", "no-store");
    const origin = c.req.header("Origin");
    if (
      c.req.method !== "GET" &&
      origin !== undefined &&
      origin !== new URL(readServerEnv(c.env).BETTER_AUTH_URL).origin
    )
      throw new HTTPException(403, { message: "Untrusted origin." });
    await next();
  },
);

export const customDomainsRoute = new Hono<{ Bindings: ServerBindings }>()
  .use(routePath, protectDomainRequest)
  .use(`${routePath}/check`, protectDomainRequest)
  .get(routePath, requireSession, validateHandle, async (c) => {
    const { id, hasAccessGranted } = c.get("session").user;
    const { database, pageId } = await readOwnedPage(
      c.env,
      id,
      c.req.valid("param").handle,
      pageNotFound,
    );
    const domain = await findCustomDomain(database, pageId);
    const cloudflare =
      hasAccessGranted && domain !== undefined
        ? getCloudflare(readServerEnv(c.env))
        : undefined;
    const result =
      cloudflare !== undefined && domain !== undefined
        ? await checkStatus(database, pageId, domain, cloudflare, false)
        : publicDomain(domain);
    return c.json(domainResponse(hasAccessGranted, result));
  })
  .post(
    routePath,
    requireSession,
    validateHandle,
    validateDomain,
    async (c) => {
      const { id, hasAccessGranted } = c.get("session").user;
      const { database, pageId } = await readOwnedPage(
        c.env,
        id,
        c.req.valid("param").handle,
        pageNotFound,
      );
      requirePro(hasAccessGranted);
      const { hostname } = c.req.valid("json");
      const cloudflare = getCloudflare(readServerEnv(c.env));
      if (cloudflare === undefined) throw unavailable();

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
          message:
            "This page or hostname already has a custom domain connection.",
        });

      let providerId: string;
      try {
        ({ id: providerId } = await cloudflare.register(hostname));
      } catch (cause) {
        // Don't relinquish a hostname after a timeout: Cloudflare may have created it.
        if (cause instanceof CloudflareCustomHostnameRejection)
          await deleteCustomDomain(database, reservation, "pending");
        throw unavailable(cause);
      }

      if (
        !(await saveCustomDomainProviderId(database, reservation, providerId))
      )
        throw unavailable();
      return c.json(
        domainResponse(
          hasAccessGranted,
          publicDomain({ hostname, status: "pending" }, false),
        ),
        201,
      );
    },
  )
  .post(`${routePath}/check`, requireSession, validateHandle, async (c) => {
    const { id, hasAccessGranted } = c.get("session").user;
    const { database, pageId } = await readOwnedPage(
      c.env,
      id,
      c.req.valid("param").handle,
      pageNotFound,
    );
    requirePro(hasAccessGranted);
    const domain = await findCustomDomain(database, pageId);
    if (domain === undefined)
      throw new HTTPException(404, {
        message: "No custom domain is connected.",
      });
    if (
      domain.status === "disconnecting" ||
      domain.cloudflareHostnameId === null
    )
      throw new HTTPException(409, {
        message: "This custom domain is not ready to recheck.",
      });

    const cloudflare = getCloudflare(readServerEnv(c.env));
    if (cloudflare === undefined) throw unavailable();
    const now = new Date();
    if (
      !(await claimCustomDomainRefresh(
        database,
        domain.id,
        now,
        new Date(now.getTime() - manualCheckSeconds * 1_000),
      ))
    ) {
      c.header("Retry-After", String(manualCheckSeconds));
      throw new HTTPException(429, {
        message: "Wait 30 seconds before checking again.",
      });
    }
    return c.json(
      domainResponse(
        hasAccessGranted,
        await checkStatus(database, pageId, domain, cloudflare, true),
      ),
    );
  })
  .delete(routePath, requireSession, validateHandle, async (c) => {
    const { id } = c.get("session").user;
    const { database, pageId } = await readOwnedPage(
      c.env,
      id,
      c.req.valid("param").handle,
      pageNotFound,
    );
    const domain = await beginCustomDomainDisconnect(database, pageId);
    if (domain === undefined || domain.cloudflareHostnameId === null) {
      if ((await findCustomDomain(database, pageId)) !== undefined)
        throw new HTTPException(409, {
          message: "This custom domain registration is still being confirmed.",
        });
      return c.body(null, 204);
    }

    const cloudflare = getCloudflare(readServerEnv(c.env));
    if (cloudflare === undefined) throw unavailable();
    await cloudflare
      .remove(domain.cloudflareHostnameId)
      .catch((cause: unknown) => {
        throw unavailable(cause);
      });
    await deleteCustomDomain(database, domain.id, "disconnecting");
    return c.body(null, 204);
  });
