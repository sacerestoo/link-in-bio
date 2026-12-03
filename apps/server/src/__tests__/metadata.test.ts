import { parseScrapperMetadataResponse } from "@grabbin/contracts/metadata";
import * as v from "valibot";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";
import { metadataRoute } from "../http/metadata";

const scrapperUrl = "https://scrapper.example.com/api/metadata";
const twitchUrl = "https://www.twitch.tv/twitch";
const fallbackMetadata = parseScrapperMetadataResponse({
  requested_url: twitchUrl,
  final_url: twitchUrl,
  provider: "twitch",
  http_status: 200,
  title: twitchUrl,
  description: null,
  image_url: null,
  site_name: "www.twitch.tv",
  type: null,
  canonical_url: null,
  favicon_url: null,
  target_type: "profile",
  provider_data: {},
  fetcher: "Fetcher",
  is_fallback: true,
});
const twitchMetadata = parseScrapperMetadataResponse({
  requested_url: twitchUrl,
  final_url: twitchUrl,
  provider: "twitch",
  http_status: 200,
  title: "Twitch",
  description: null,
  image_url: null,
  site_name: "Twitch",
  type: null,
  canonical_url: twitchUrl,
  favicon_url: null,
  target_type: "profile",
  provider_data: { display_name: "Twitch", login: "twitch" },
  fetcher: "Fetcher",
  is_fallback: false,
});

const scrapperCallSchema = v.object({ accessToken: v.optional(v.string()) });
const scrapperCalls: (string | undefined)[] = [];
let rejectedTokens = new Set<string>();

const json = (
  body: unknown,
  status = 200,
  headers: Record<string, string> = {},
) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });

// Mirrors the Scrapper: no token takes its scraping-failure fallback path, and
// a token Twitch rejects comes back as 424 with the upstream 401.
const scrapper = vi.fn((input: string, init: RequestInit) => {
  if (input !== scrapperUrl) throw new Error(`Unexpected fetch: ${input}`);
  const { accessToken } = v.parse(
    scrapperCallSchema,
    JSON.parse(typeof init.body === "string" ? init.body : "{}"),
  );
  scrapperCalls.push(accessToken);
  if (accessToken === undefined) return Promise.resolve(json(fallbackMetadata));
  if (rejectedTokens.has(accessToken))
    return Promise.resolve(
      json(
        { error: "The target page returned a non-success HTTP status." },
        424,
        { "X-Upstream-Status": "401" },
      ),
    );
  return Promise.resolve(json(twitchMetadata));
});

const tokenManager = {
  getAccessToken: vi.fn<() => Promise<{ accessToken: string }>>(),
  invalidateAccessToken: vi.fn(() => Promise.resolve()),
  markReauthenticationRequired: vi.fn(() => Promise.resolve()),
};

async function requestMetadata(): Promise<{ status: number; body: unknown }> {
  const response = await metadataRoute.request(
    `/?url=${encodeURIComponent(twitchUrl)}`,
    {},
    {
      BETTER_AUTH_URL: "https://grabbin.example.com",
      BETTER_AUTH_SECRET: "test-secret-that-is-at-least-32-characters",
      SCRAPPER_API_URL: scrapperUrl,
      SCRAPPER_API_TOKEN: "scrapper-token",
      TOKEN_MANAGER: { getByName: () => tokenManager },
    },
  );
  const body: unknown = JSON.parse(await response.text());
  return { status: response.status, body };
}

beforeEach(() => {
  scrapperCalls.length = 0;
  rejectedTokens = new Set();
  vi.clearAllMocks();
  vi.stubGlobal("fetch", scrapper);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Twitch metadata when the token is unavailable", () => {
  it("returns the Scrapper fallback when no token can be issued", async () => {
    tokenManager.getAccessToken.mockRejectedValue(new Error("cooling down"));

    await expect(requestMetadata()).resolves.toEqual({
      status: 200,
      body: fallbackMetadata,
    });
    expect(scrapperCalls).toEqual([undefined]);
  });

  it("retries once with a fresh token after a 401", async () => {
    rejectedTokens.add("stale");
    tokenManager.getAccessToken
      .mockResolvedValueOnce({ accessToken: "stale" })
      .mockResolvedValueOnce({ accessToken: "fresh" });

    await expect(requestMetadata()).resolves.toEqual({
      status: 200,
      body: twitchMetadata,
    });
    expect(tokenManager.invalidateAccessToken).toHaveBeenCalledExactlyOnceWith(
      "twitch",
      "stale",
    );
    expect(tokenManager.markReauthenticationRequired).not.toHaveBeenCalled();
    expect(scrapperCalls).toEqual(["stale", "fresh"]);
  });

  it("marks reauth_required and returns the fallback when the retry is rejected too", async () => {
    rejectedTokens = new Set(["stale", "fresh"]);
    tokenManager.getAccessToken
      .mockResolvedValueOnce({ accessToken: "stale" })
      .mockResolvedValueOnce({ accessToken: "fresh" });

    await expect(requestMetadata()).resolves.toEqual({
      status: 200,
      body: fallbackMetadata,
    });
    expect(
      tokenManager.markReauthenticationRequired,
    ).toHaveBeenCalledExactlyOnceWith("twitch", "fresh");
    expect(scrapperCalls).toEqual(["stale", "fresh", undefined]);
  });

  it("returns the fallback when the retry cannot get a new token", async () => {
    rejectedTokens.add("stale");
    tokenManager.getAccessToken
      .mockResolvedValueOnce({ accessToken: "stale" })
      .mockRejectedValueOnce(new Error("reauth_required"));

    await expect(requestMetadata()).resolves.toEqual({
      status: 200,
      body: fallbackMetadata,
    });
    expect(scrapperCalls).toEqual(["stale", undefined]);
  });
});
