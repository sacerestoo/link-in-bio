import { blogPosts } from "@/features/blog/blog-posts";
import { robotsResponse, sitemapResponse } from "@/lib/seo";
import { describe, expect, it, vi } from "vite-plus/test";

const production = new URL("https://foundly.cc/sitemap.xml");
const staging = new URL("https://staging.foundly.cc/sitemap.xml");

describe("crawler endpoints", () => {
  it("advertises only the production sitemap and excludes staging", async () => {
    const robots = robotsResponse(production);
    expect(robots.headers.get("content-type")).toBe(
      "text/plain; charset=utf-8",
    );
    expect(await robots.text()).toContain(
      "Sitemap: https://foundly.cc/sitemap.xml",
    );
    expect(await robotsResponse(staging).text()).toBe(
      "User-agent: *\nDisallow: /\n",
    );

    const fetch = vi.fn(() => Promise.resolve(Response.json([])));
    await expect(sitemapResponse(staging, { fetch })).resolves.toMatchObject({
      status: 404,
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("combines canonical pages, blog posts and public profiles without duplicates", async () => {
    const fetch = vi.fn(() =>
      Promise.resolve(
        Response.json([
          { handle: "test-creator", updatedAt: "2026-11-13T00:00:00.000Z" },
          { handle: "blog", updatedAt: "2026-11-13T00:00:00.000Z" },
        ]),
      ),
    );
    const response = await sitemapResponse(production, { fetch });
    const body = await response.text();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe(
      "application/xml; charset=utf-8",
    );
    expect(response.headers.get("cache-control")).toBe("public, max-age=3600");
    expect(body).toContain(
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    );
    expect(body).toContain("<loc>https://foundly.cc/</loc>");
    for (const { slug, publishedAt } of blogPosts)
      expect(body).toContain(
        `<loc>https://foundly.cc/blog/${slug}</loc><lastmod>${publishedAt}</lastmod>`,
      );
    expect(body).toContain(
      "<loc>https://foundly.cc/test-creator</loc><lastmod>2026-11-13T00:00:00.000Z</lastmod>",
    );
    expect(
      body.match(/<loc>https:\/\/foundly\.cc\/blog<\/loc>/gu),
    ).toHaveLength(1);
    expect(body).not.toContain("https://foundly.cc/settings");
  });

  it("falls back to static content with a shorter cache if profiles cannot be listed", async () => {
    const fetch = vi.fn(() =>
      Promise.resolve(new Response(null, { status: 503 })),
    );
    const response = await sitemapResponse(production, { fetch });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("public, max-age=60");
    expect(await response.text()).toContain("<loc>https://foundly.cc/</loc>");
  });
});
