import { describe, expect, it, vi } from "vite-plus/test";
import { sitemapRoute } from "../http/sitemap";

vi.mock("@foundly/db", () => ({
  createDatabase: vi.fn(),
}));
vi.mock("@foundly/db/repositories/page", () => ({
  listSitemapPages: () =>
    Promise.resolve([
      {
        handle: "valid-creator",
        updatedAt: new Date("2026-11-13T00:00:00.000Z"),
        internalField: "never disclose",
      },
      { handle: "settings", updatedAt: new Date("2026-11-13T00:00:00.000Z") },
    ]),
}));

describe("sitemap profile feed", () => {
  it("returns only eligible handles and modification dates", async () => {
    const response = await sitemapRoute.request(
      "/pages",
      {},
      {
        HYPERDRIVE: { connectionString: "postgres://example.test" },
      },
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([
      { handle: "valid-creator", updatedAt: "2026-11-13T00:00:00.000Z" },
    ]);
  });
});
