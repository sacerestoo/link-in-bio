import { getImageDataUri } from "@/features/page/api";
import { loadPublicPage } from "@/features/page/page-loaders.server";
import { getPublicMediaUrl } from "@/lib/public-media-url";
import { Resvg } from "@cf-wasm/resvg/workerd";
import { createFileRoute } from "@tanstack/react-router";
import { escape } from "es-toolkit/string";
import { DetailedError } from "hono/client";
import notoSansBase64 from "./-assets/noto-sans-v27-latin-regular.base64?raw";

const background = "https://cdn.foundly.cc/og/og-handle-base-v1.jpg";
// Same bundled Noto Sans used by the former OG renderer (SIL OFL 1.1).
const font = Buffer.from(notoSansBase64.trim(), "base64");
const fallback = "https://cdn.foundly.cc/og/og-v2.jpg";

const redirectToDefault = (cacheControl: string) =>
  new Response(null, {
    status: 302,
    headers: { Location: fallback, "Cache-Control": cacheControl },
  });

const loadPhotoSrc = async (imageKey: string | null) => {
  const photo = getPublicMediaUrl(imageKey);
  if (photo === undefined) return null;
  try {
    return await getImageDataUri(photo);
  } catch (error: unknown) {
    // A broken photo still renders the card, with the empty circle.
    console.error("OG image: could not load the profile photo", error);
    return null;
  }
};

const renderHandleImage = async (
  handle: string,
  requestHeaders: Headers,
): Promise<Response> => {
  const page = await loadPublicPage(handle, requestHeaders);
  const [backgroundSrc, photoSrc] = await Promise.all([
    getImageDataUri(background),
    loadPhotoSrc(page.imageKey),
  ]);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <defs>
      <clipPath id="avatar"><circle cx="611" cy="291" r="90"/></clipPath>
      <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%">
        <feDropShadow dx="0" dy="0" stdDeviation="0.5" flood-opacity="0.04"/>
        <feDropShadow dx="0" dy="0" stdDeviation="10" flood-opacity="0.05"/>
        <feDropShadow dx="0" dy="6" stdDeviation="14" flood-opacity="0.03"/>
      </filter>
    </defs>
    <image href="${escape(backgroundSrc)}" width="1200" height="630" preserveAspectRatio="xMidYMid slice"/>
    <path d="M 445 731 V 195 A 64 64 0 0 1 509 131 H 1345 V 731 Z" fill="#fff" filter="url(#shadow)"/>
    <circle cx="611" cy="291" r="90" fill="#f5f5f5"/>
    ${photoSrc === null ? "" : `<image href="${escape(photoSrc)}" x="521" y="201" width="180" height="180" preserveAspectRatio="xMidYMid slice" clip-path="url(#avatar)"/>`}
    <text x="1180" y="602" font-family="Noto Sans" font-size="28" text-anchor="end">${escape(page.handle)}</text>
  </svg>`;
  const renderer = await Resvg.async(svg, {
    font: { fontBuffers: [font], loadSystemFonts: false },
  });
  try {
    const image = renderer.render();
    try {
      return new Response(new Uint8Array(image.asPng()), {
        headers: {
          "Content-Type": "image/png",
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    } finally {
      image.free();
    }
  } finally {
    renderer.free();
  }
};

export const Route = createFileRoute("/og/$handle")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        try {
          return await renderHandleImage(params.handle, request.headers);
        } catch (error: unknown) {
          if (
            error instanceof DetailedError &&
            (error.statusCode === 400 || error.statusCode === 404)
          ) {
            // Only a handle that does not exist gets the default image.
            return redirectToDefault("public, max-age=300");
          }
          console.error("OG image: render failed", error);
          return redirectToDefault("no-store");
        }
      },
    },
  },
});
