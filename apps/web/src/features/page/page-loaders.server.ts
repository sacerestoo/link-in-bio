import type { Handle } from "@foundly/domain/page";
import { createServerApiClient } from "@/lib/api-client";
import { getServerBinding } from "@/lib/env.server";
import { getSessionCookie } from "better-auth/cookies";
import { DetailedError } from "hono/client";
import { getCurrentUserPageInfo, getPageInfoByHandle } from "./api";

export const loadPublicPage = async (
  handle: Handle,
  requestHeaders: Headers,
) => {
  const serverApi = createServerApiClient(
    requestHeaders,
    await getServerBinding(),
  );
  return getPageInfoByHandle(handle, serverApi);
};

export const loadCurrentUserPage = async (requestHeaders: Headers) => {
  if (getSessionCookie(requestHeaders) === null) return null;

  const serverApi = createServerApiClient(
    requestHeaders,
    await getServerBinding(),
  );
  try {
    return await getCurrentUserPageInfo(serverApi);
  } catch (cause: unknown) {
    if (cause instanceof DetailedError && cause.statusCode === 401) return null;
    throw cause;
  }
};
