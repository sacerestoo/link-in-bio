import type { ProviderAccessToken } from "@foundly/shared/types/provider-token-manager";
import {
  metadataRequestSchema,
  scrapperMetadataRequestSchema,
  type MetadataRequest,
} from "@foundly/contracts/metadata";
import {
  resolveTarget,
  TargetResolutionError,
} from "@foundly/contracts/provider-targets";
import { sValidator } from "@hono/standard-validator";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import * as v from "valibot";
import { readServerEnv, type ServerBindings, type ServerEnv } from "../env";
import { limitMetadata, requireSessionUnlessDevelopment } from "../middleware";
import { readScrapperMetadataResponse } from "../scrapper-response";

type TokenManagerStub = ReturnType<
  ServerBindings["TOKEN_MANAGER"]["getByName"]
>;

interface ScrapperRequest {
  url: string;
  provider: string;
  target: string;
  mode: MetadataRequest["mode"];
}

// The Scrapper reports a target's non-success status as 424 with
// X-Upstream-Status. It avoids 502 because Cloudflare rewrites a 502 from an
// origin into its own error page and drops the header.
const upstreamFailureStatus = 424;

const targetStatus = (response: Response): number | undefined => {
  if (response.status !== upstreamFailureStatus) return undefined;
  const rawStatus = response.headers.get("x-upstream-status");
  if (rawStatus === null || !/^\d{3}$/u.test(rawStatus)) return undefined;
  return Number(rawStatus);
};

async function postToScrapper(
  serverEnv: ServerEnv,
  request: ScrapperRequest,
  token?: ProviderAccessToken,
): Promise<Response> {
  const scrapperUrl = serverEnv.SCRAPPER_API_URL;
  const scrapperToken = serverEnv.SCRAPPER_API_TOKEN;
  if (scrapperUrl === undefined || scrapperToken === undefined)
    throw new HTTPException(503, {
      message: "Metadata extraction is unavailable.",
    });

  const body = v.parse(scrapperMetadataRequestSchema, {
    ...request,
    ...(token ? { accessToken: token.accessToken } : {}),
    ...(token?.clientId === undefined ? {} : { clientId: token.clientId }),
  });
  try {
    return await fetch(scrapperUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${scrapperToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new HTTPException(502, {
      message: "Metadata extraction is unavailable.",
    });
  }
}

// Every failure means "no token". The Scrapper then takes the same fallback
// path it uses when scraping fails, so users still get normal metadata.
async function getManagedToken(
  tokenManager: TokenManagerStub,
  provider: string,
): Promise<ProviderAccessToken | undefined> {
  try {
    return await tokenManager.getAccessToken(provider);
  } catch {
    return undefined;
  }
}

async function replaceRejectedToken(
  tokenManager: TokenManagerStub,
  provider: string,
  rejectedAccessToken: string,
): Promise<ProviderAccessToken | undefined> {
  try {
    await tokenManager.invalidateAccessToken(provider, rejectedAccessToken);
  } catch {
    return undefined;
  }
  return getManagedToken(tokenManager, provider);
}

async function markReauthenticationRequired(
  tokenManager: TokenManagerStub,
  provider: string,
  accessToken: string,
): Promise<void> {
  try {
    await tokenManager.markReauthenticationRequired(provider, accessToken);
  } catch {
    // The fallback response below does not depend on recording the status.
  }
}

async function retryUnauthorizedProvider(
  tokenManager: TokenManagerStub,
  request: ScrapperRequest,
  serverEnv: ServerEnv,
  provider: string,
  rejectedToken: ProviderAccessToken,
): Promise<Response> {
  const freshToken = await replaceRejectedToken(
    tokenManager,
    provider,
    rejectedToken.accessToken,
  );
  if (freshToken) {
    const response = await postToScrapper(serverEnv, request, freshToken);
    if (targetStatus(response) !== 401) return response;
    await markReauthenticationRequired(
      tokenManager,
      provider,
      freshToken.accessToken,
    );
  }
  return postToScrapper(serverEnv, request);
}

export const metadataRoute = new Hono<{
  Bindings: ServerBindings;
}>().get(
  "/",
  requireSessionUnlessDevelopment,
  limitMetadata,
  sValidator("query", metadataRequestSchema, (result) => {
    if (!result.success)
      throw new HTTPException(400, {
        message: result.error.map((issue) => issue.message).join(" "),
      });
  }),
  async (c) => {
    const request = c.req.valid("query");
    let route: ReturnType<typeof resolveTarget>;
    try {
      route = resolveTarget(request.url);
    } catch (error) {
      if (error instanceof TargetResolutionError)
        throw new HTTPException(400, { message: error.message });
      throw error;
    }

    const serverEnv = readServerEnv(c.env);
    if (
      serverEnv.SCRAPPER_API_URL === undefined ||
      serverEnv.SCRAPPER_API_TOKEN === undefined
    )
      throw new HTTPException(503, {
        message: "Metadata extraction is unavailable.",
      });

    const scrapperRequest: ScrapperRequest = {
      url: request.url,
      provider: route.provider,
      target: route.target,
      mode: request.mode,
    };
    const tokenManager =
      route.provider === "twitch"
        ? c.env.TOKEN_MANAGER.getByName(route.provider, {
            locationHint: "apac-se",
          })
        : undefined;
    const accessToken = tokenManager
      ? await getManagedToken(tokenManager, route.provider)
      : undefined;

    let response = await postToScrapper(
      serverEnv,
      scrapperRequest,
      accessToken,
    );
    if (tokenManager && accessToken && targetStatus(response) === 401)
      response = await retryUnauthorizedProvider(
        tokenManager,
        scrapperRequest,
        serverEnv,
        route.provider,
        accessToken,
      );

    if (!response.ok)
      return new Response(response.body, {
        status: response.status,
        headers: {
          "Cache-Control": "no-store",
          "Content-Type":
            response.headers.get("content-type") ?? "application/json",
        },
      });

    let metadata;
    try {
      metadata = await readScrapperMetadataResponse(response);
    } catch {
      throw new HTTPException(502, {
        message: "Metadata extractor returned an invalid response.",
      });
    }

    return new Response(JSON.stringify(metadata), {
      status: response.status,
      headers: {
        "Cache-Control": "no-store",
        "Content-Type": "application/json",
      },
    });
  },
);
