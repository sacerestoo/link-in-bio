import { getServerBinding } from "@/lib/env.server";
import { sitemapResponse } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";

function renderSitemap(request: Request): Promise<Response> {
  return sitemapResponse(new URL(request.url), {
    fetch: async (resource) => (await getServerBinding()).fetch(resource),
  });
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: ({ request }) => renderSitemap(request),
      HEAD: async ({ request }) => {
        const { status, headers } = await renderSitemap(request);
        return new Response(null, { status, headers });
      },
    },
  },
});
