import { getImageDataUri } from "@/features/page/api";
import { loadPublicPage } from "@/features/page/page-loaders.server";
import { getPublicMediaUrl } from "@/lib/public-media-url";
import { ImageResponse } from "@cf-wasm/og";
import { createFileRoute } from "@tanstack/react-router";
import { DetailedError } from "hono/client";

const background = "https://cdn.foundly.cc/og/og-handle-base-v1.jpg";
// --secondary: oklch(0.97 0 0)
const secondary = "#f5f5f5";
// Smaller and lighter than before, so the card edge stays faintly visible.
const cardShadow =
  "0 0 0 1px rgba(0,0,0,0.04), 0 0 20px 0 rgba(0,0,0,0.05), 0 6px 28px 0 rgba(0,0,0,0.03)";
// The card runs past the right and bottom edges, which cut it off.
const cardBox = {
  position: "absolute",
  left: 445,
  top: 131,
  width: 900,
  height: 600,
  borderTopLeftRadius: 64,
} as const;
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
  const photoSrc = await loadPhotoSrc(page.imageKey);

  const image = await ImageResponse.async(
    <div style={{ display: "flex", width: "100%", height: "100%" }}>
      <img
        src={background}
        alt=""
        width={1200}
        height={630}
        style={{ position: "absolute", left: 0, top: 0, objectFit: "cover" }}
      />
      <div
        style={{ ...cardBox, backgroundColor: "#fff", boxShadow: cardShadow }}
      />
      <div
        style={{
          position: "absolute",
          left: 521,
          top: 201,
          display: "flex",
          width: 180,
          height: 180,
          borderRadius: "50%",
          overflow: "hidden",
          backgroundColor: secondary,
        }}
      >
        {photoSrc === null ? null : (
          <img
            src={photoSrc}
            alt=""
            width={180}
            height={180}
            style={{ objectFit: "cover" }}
          />
        )}
      </div>
      <div
        style={{
          position: "absolute",
          right: 20,
          bottom: 20,
          display: "flex",
          fontSize: 28,
          color: "#000",
        }}
      >
        {page.handle}
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
  image.headers.set("Cache-Control", "public, max-age=31536000, immutable");
  return image;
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
