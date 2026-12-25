import type { Handle } from "@foundly/domain/page";
import { createApiClient, createServerApiClient } from "@/lib/api-client";
import { isCustomDomainHost } from "@/lib/custom-domain-host";
import { getServerBinding } from "@/lib/env.server";
import { getSessionCookie } from "@/lib/session-cookie.server";
import { notFound } from "@tanstack/react-router";
import { DetailedError } from "hono/client";
import {
  getCurrentUserPageInfo,
  getPageInfoByCustomHostname,
  getPageInfoByHandle,
} from "./api";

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

export const loadCustomDomainProfile = async (hostname: string) => {
  if (!isCustomDomainHost(hostname)) return null;

  const server = await getServerBinding();
  const client = createApiClient("https://foundly.cc", (input, init) =>
    server.fetch(new Request(input, init)),
  );
  try {
    return await getPageInfoByCustomHostname(hostname, client);
  } catch (error: unknown) {
    if (error instanceof DetailedError && error.statusCode === 404) {
      /* oxlint-disable-next-line typescript/only-throw-error -- TanStack Router handles this sentinel. */
      throw notFound();
    }
    throw error;
  }
};
