import { getWebEnv } from "@/lib/env.server";
import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getRequest, setResponseHeader } from "@tanstack/react-start/server";
import { DetailedError } from "hono/client";
import { loadCurrentUserPage, loadPublicPage } from "./page-loaders.server";
import { loadPublicProfileRouteState } from "./profile-route-state.server";

export const getPublicPageForQuery = createServerFn({ method: "GET" })
  .validator((handle: string) => handle)
  .handler(async ({ data }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    try {
      return await loadPublicPage(data, getRequest().headers);
    } catch (error: unknown) {
      if (
        error instanceof DetailedError &&
        (error.statusCode === 400 || error.statusCode === 404)
      ) {
        /* oxlint-disable-next-line typescript/only-throw-error -- TanStack Router handles this sentinel. */
        throw notFound();
      }
      throw error;
    }
  });

export const getCurrentUserPageForQuery = createServerFn({
  method: "GET",
}).handler(() => {
  setResponseHeader("Cache-Control", "private, no-store");
  return loadCurrentUserPage(getRequest().headers);
});

export const getPublicProfileRouteState = createServerFn({
  method: "GET",
}).handler(async () => {
  setResponseHeader("Cache-Control", "private, no-store");
  const { VITE_MAPBOX_ACCESS_TOKEN: token } = await getWebEnv();
  return {
    ...loadPublicProfileRouteState(getRequest().headers),
    mapboxAccessToken: token?.startsWith("pk.") === true ? token : undefined,
  };
});
