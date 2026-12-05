import type { Handle } from "@foundly/domain/page";
import { createServerApiClient } from "@/lib/api-client";
import { getServerBinding } from "@/lib/env.server";
import { getSessionCookie } from "better-auth/cookies";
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
  return getCurrentUserPageInfo(serverApi);
};
