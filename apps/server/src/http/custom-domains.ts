import type { Database } from "@foundly/db";
import {
  beginCustomDomainDisconnect,
  claimCustomDomainRefresh,
  deleteCustomDomain,
  findCustomDomain,
  setCustomDomainStatus,
} from "@foundly/db/repositories/custom-domains";
import { customDomainSchema } from "@foundly/domain/custom-domain";
import { handleSchema } from "@foundly/domain/page";
import { sValidator } from "@hono/standard-validator";
import { Hono } from "hono";
import { defineMiddleware } from "hono/handler";
import { HTTPException } from "hono/http-exception";
import * as v from "valibot";
import { hasFoundlyCname } from "../custom-domain-dns";
import {
  connectCustomDomain,
  domainResponse,
  getCloudflare,
  publicDomain,
  recoverRegistration,
  unavailable,
  type Cloudflare,
  type Domain,
} from "../custom-domain-registration";
import { readServerEnv, type ServerBindings } from "../env";
import { requireSession } from "../middleware";
import { readOwnedPage } from "../owned-page";

const manualCheckSeconds = 30;
const pageNotFound = "Page not found.";

const requirePro = (hasAccessGranted: boolean): void => {
  if (!hasAccessGranted)
    throw new HTTPException(403, { message: "Custom domains require Pro." });
};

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

  const dnsReady = await hasFoundlyCname(hostname).catch((cause: unknown) => {
    throw unavailable(cause);
  });
  const provider = dnsReady
    ? await (
        refresh
          ? cloudflare.refresh(cloudflareHostnameId)
          : cloudflare.get(cloudflareHostnameId)
      ).catch((cause: unknown) => {
        throw unavailable(cause);
      })
    : undefined;
  const cloudflareReady = provider?.activeAtCloudflare ?? null;
  const nextStatus = cloudflareReady === true ? "active" : "pending";

  const statusConfirmed =
    nextStatus === status ||
    (await setCustomDomainStatus(database, id, status, nextStatus));

  // A disconnect or page deletion may have won while Cloudflare/DNS were checked.
  const current = await findCustomDomain(database, pageId);
  if (!statusConfirmed || current?.id !== id || current.status !== nextStatus)
    return publicDomain(current);
  return publicDomain(current, dnsReady, cloudflareReady);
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
      hasAccessGranted && domain?.status === "pending"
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

      const connection = await connectCustomDomain(
        database,
        pageId,
        hostname,
        cloudflare,
      );
      return c.json(
        domainResponse(hasAccessGranted, connection.domain),
        connection.status,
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
    if (domain.status === "disconnecting")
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
        domain.cloudflareHostnameId === null
          ? await recoverRegistration(database, domain, cloudflare)
          : await checkStatus(database, pageId, domain, cloudflare, true),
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
