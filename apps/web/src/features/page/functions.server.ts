import type { Handle } from "@grabbin/domain/page";
import { createServerApiClient } from "@/lib/api-client";
import { getServerBinding } from "@/lib/env.server";
import {
  PAGE_CREATED_COOKIE_NAME,
  PAGE_CREATED_COOKIE_VALUE,
} from "@grabbin/shared/event";
import { getSessionCookie } from "better-auth/cookies";
import { getCurrentUserPageInfo, getPageInfoByHandle } from "./api";

export type PublicProfileRouteState = Readonly<{
  hasPageCreatedEvent: boolean;
  hasSessionCookie: boolean;
}>;

const getCookieValue = (headers: Headers, name: string): string | undefined => {
  const cookieHeader = headers.get("cookie");
  if (cookieHeader === null) return undefined;

  const prefix = `${name}=`;
  const cookie = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  return cookie?.slice(prefix.length);
};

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

export const loadPublicProfileRouteState = (
  requestHeaders: Headers,
): PublicProfileRouteState => ({
  hasPageCreatedEvent:
    getCookieValue(requestHeaders, PAGE_CREATED_COOKIE_NAME) ===
    PAGE_CREATED_COOKIE_VALUE,
  hasSessionCookie: getSessionCookie(requestHeaders) !== null,
});
