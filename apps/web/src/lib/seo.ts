import { handleSchema } from "@foundly/domain/page";
import { API_VERSION } from "@foundly/shared/api-version";
import * as v from "valibot";
import { blogPosts } from "../features/blog/blog-posts";

const site = "https://foundly.cc";
const publicPaths = ["/", "/blog", "/changelog", "/privacy", "/terms"];
const profileFeed = v.array(
  v.object({
    handle: handleSchema,
    updatedAt: v.pipe(v.string(), v.isoTimestamp()),
  }),
);

const escapeXml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

/** Permanent redirect from `/path/` to the canonical slashless `/path`. */
export const trailingSlashRedirect = (url: URL) =>
  url.pathname.length > 1 && url.pathname.endsWith("/")
    ? Response.redirect(
        `${url.origin}${url.pathname.replace(/\/+$/u, "") || "/"}${url.search}`,
        308,
      )
    : null;

export const robotsResponse = (url: URL) =>
  new Response(
    url.origin === site
      ? `User-agent: *\nAllow: /\nDisallow: /create\nDisallow: /settings\nSitemap: ${site}/sitemap.xml\n`
      : "User-agent: *\nDisallow: /\n",
    {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    },
  );

type SitemapService = Pick<Cloudflare.Env["SERVER"], "fetch">;

const loadProfiles = async (server: SitemapService) => {
  try {
    const response = await server.fetch(
      new Request(`${site}/${API_VERSION}/sitemap/pages`),
    );
    if (!response.ok) return null;
    const parsed = v.safeParse(profileFeed, await response.json());
    return parsed.success ? parsed.output : null;
  } catch {
    // Keep public landing pages available if the profile feed is temporarily unavailable.
    return null;
  }
};

export const sitemapResponse = async (
  url: URL,
  server: SitemapService,
): Promise<Response> => {
  if (url.origin !== site) return new Response("Not Found", { status: 404 });

  const entries = new Map<string, string | undefined>(
    publicPaths.map((path) => [path, undefined]),
  );
  for (const { slug, publishedAt } of blogPosts) {
    entries.set(`/blog/${encodeURIComponent(slug)}`, publishedAt);
  }

  const profiles = await loadProfiles(server);
  for (const { handle, updatedAt } of profiles ?? []) {
    const path = `/${encodeURIComponent(handle)}`;
    if (!entries.has(path)) entries.set(path, updatedAt);
  }

  const urls = Array.from(entries, ([path, lastModified]) => {
    const lastmod =
      lastModified === undefined
        ? ""
        : `<lastmod>${escapeXml(lastModified)}</lastmod>`;
    return `  <url><loc>${escapeXml(site + path)}</loc>${lastmod}</url>`;
  });
  return new Response(
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls,
      "</urlset>",
      "",
    ].join("\n"),
    {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control":
          profiles === null ? "public, max-age=60" : "public, max-age=3600",
      },
    },
  );
};
