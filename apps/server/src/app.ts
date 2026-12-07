import { API_VERSION } from "@foundly/shared/api-version";
import { initLogger } from "evlog";
import { evlog, type EvlogVariables } from "evlog/hono";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { timing } from "hono/timing";
import { trimTrailingSlash } from "hono/trailing-slash";
import type { ServerBindings } from "./env";
import { authRoute } from "./http/auth";
import { bentoMediaRoute } from "./http/bento-media";
import { healthRoute } from "./http/health";
import { metadataRoute } from "./http/metadata";
import { pagesRoute } from "./http/pages";
import { sitemapRoute } from "./http/sitemap";
import { matchesPreviewProxyToken } from "./preview-access";

initLogger({ env: { service: "foundly-server" } });

const app = new Hono<{
  Bindings: ServerBindings;
  Variables: EvlogVariables["Variables"];
}>()
  .basePath(`/${API_VERSION}`)
  .use("*", async (c, next) => {
    const token = c.env?.PREVIEW_PROXY_TOKEN;
    if (
      token !== undefined &&
      !matchesPreviewProxyToken(c.req.raw.headers, token)
    )
      return c.body(null, 404);
    await next();
    return c.res;
  })
  .use("*", trimTrailingSlash())
  .use("*", evlog())
  .use("*", timing())
  .onError((error, c) => {
    const status = error instanceof HTTPException ? error.status : 500;
    const title = status >= 500 ? "Internal Server Error" : error.message;

    return c.json(
      {
        type: "about:blank",
        title,
        status,
        instance: c.req.path,
      },
      status,
      { "Content-Type": "application/problem+json" },
    );
  })
  .notFound((c) =>
    c.json(
      {
        type: "about:blank",
        title: "Not Found",
        status: 404,
        instance: c.req.path,
      },
      404,
      { "Content-Type": "application/problem+json" },
    ),
  )
  .route("/health", healthRoute)
  .route("/sitemap", sitemapRoute)
  .route("/metadata", metadataRoute)
  .route("/pages", pagesRoute)
  .route("/pages", bentoMediaRoute)
  .route("/auth", authRoute);

export type AppType = typeof app;

export default app;
