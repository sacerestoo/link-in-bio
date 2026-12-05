import {
  PAGE_CREATED_COOKIE_NAME,
  PAGE_CREATED_COOKIE_VALUE,
} from "@foundly/shared/event";
import { getSessionCookie } from "better-auth/cookies";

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

export const loadPublicProfileRouteState = (
  requestHeaders: Headers,
): PublicProfileRouteState => ({
  hasPageCreatedEvent:
    getCookieValue(requestHeaders, PAGE_CREATED_COOKIE_NAME) ===
    PAGE_CREATED_COOKIE_VALUE,
  hasSessionCookie: getSessionCookie(requestHeaders) !== null,
});
