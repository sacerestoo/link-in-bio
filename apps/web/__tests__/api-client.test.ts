import { api } from "@/lib/api-client";
import { DetailedError } from "hono/client";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("API client", () => {
  it("throws a DetailedError for a problem response", async () => {
    vi.stubGlobal("fetch", () =>
      Promise.resolve(
        new Response(JSON.stringify({ title: "Not Found", status: 404 }), {
          status: 404,
          headers: { "Content-Type": "application/problem+json" },
        }),
      ),
    );

    await expect(api.v1.health.$get()).rejects.toBeInstanceOf(DetailedError);
  });
});
