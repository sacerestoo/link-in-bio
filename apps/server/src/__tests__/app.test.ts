import { describe, expect, it } from "vite-plus/test";
import app from "../app";

describe("server API routes", () => {
  it("serves health under the current API version", async () => {
    const response = await app.request("/v1/health");
    const body: unknown = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({ ok: true });

    if (typeof body !== "object" || body === null || !("time" in body)) {
      throw new Error("Health response must include a timestamp");
    }

    expect(typeof body.time).toBe("string");
  });

  it("protects Preview API requests without changing production health", async () => {
    const token = "x".repeat(40);
    const env = { PREVIEW_PROXY_TOKEN: token };
    expect((await app.request("/v1/health", {}, env)).status).toBe(404);
    expect(
      (
        await app.request(
          "/v1/health",
          {
            headers: { "x-foundly-preview-token": token },
          },
          env,
        )
      ).status,
    ).toBe(200);
  });

  it("does not keep the old API prefix", async () => {
    const response = await app.request("/api/health");

    expect(response.status).toBe(404);
  });
});
