// @vitest-environment node

import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { createWorkerApiFetch } from "../src/lib/env.server";
import { isPreviewHostname } from "../src/lib/preview-host";

afterEach(() => vi.unstubAllGlobals());

describe("PR Preview routing", () => {
  it("accepts only the per-PR web hostname", () => {
    expect(isPreviewHostname("pr-181.preview.foundly.cc")).toBe(true);
    expect(isPreviewHostname("staging.foundly.cc")).toBe(false);
    expect(isPreviewHostname("pr-181.preview.foundly.cc.example")).toBe(false);
  });

  it("uses the production service binding without Preview settings", async () => {
    const request = new Request("https://foundly.cc/v1/health");
    const mock = vi.fn(() => Promise.resolve(new Response(null)));
    await createWorkerApiFetch({ SERVER: { fetch: mock } })(request);
    expect(mock).toHaveBeenCalledOnce();
  });

  it("keeps the request path and session on the selected API Preview", async () => {
    const mock = vi
      .fn<(input: Request, options?: RequestInit) => Promise<Response>>()
      .mockResolvedValue(new Response(null));
    vi.stubGlobal("fetch", mock);
    const token = "a".repeat(40);
    const relay = createWorkerApiFetch({
      PREVIEW_API_URL:
        "https://pr-181-foundly-server-staging.example.workers.dev",
      PREVIEW_PROXY_TOKEN: token,
    });
    const request = new Request(
      "https://pr-181.preview.foundly.cc/v1/health?q=1",
      {
        headers: {
          cookie: "session=test; CF_Authorization=not-forwarded",
          "cf-access-jwt-assertion": "not-forwarded",
          "cf-access-client-id": "not-forwarded",
          "cf-access-client-secret": "not-forwarded",
        },
      },
    );
    await relay(request);
    const [forwarded, options] = mock.mock.calls[0] ?? [];
    expect(forwarded?.url).toBe(
      "https://pr-181-foundly-server-staging.example.workers.dev/v1/health?q=1",
    );
    expect(new Headers(options?.headers).get("cookie")).toBe("session=test");
    expect(new Headers(options?.headers).get("x-foundly-preview-token")).toBe(
      token,
    );
    expect(new Headers(options?.headers).has("cf-access-jwt-assertion")).toBe(
      false,
    );
    expect(new Headers(options?.headers).has("cf-access-client-id")).toBe(
      false,
    );
    expect(new Headers(options?.headers).has("cf-access-client-secret")).toBe(
      false,
    );
    expect(options?.redirect).toBe("manual");
  });
});
