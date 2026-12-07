import { robotsResponse } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: ({ request }) => robotsResponse(new URL(request.url)),
      HEAD: ({ request }) => {
        const { status, headers } = robotsResponse(new URL(request.url));
        return new Response(null, { status, headers });
      },
    },
  },
});
