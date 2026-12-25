import { getSessionCookie as readCookie } from "better-auth/cookies";
export const getSessionCookie = (headers: Headers) =>
  readCookie(headers, { cookiePrefix: "__Host-better-auth" }) ??
  readCookie(headers);
