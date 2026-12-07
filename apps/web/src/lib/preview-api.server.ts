import { API_VERSION } from "@foundly/shared/api-version";
import type { ApiFetcher } from "./api-client";

type PreviewApiBindings = {
  PREVIEW_API_URL?: string;
  PREVIEW_PROXY_TOKEN?: string;
};

export const createWorkerApiFetch = (
  env: PreviewApiBindings & { SERVER?: Pick<Fetcher, "fetch"> },
): ApiFetcher => {
  if (
    env.PREVIEW_API_URL === undefined &&
    env.PREVIEW_PROXY_TOKEN === undefined
  ) {
    return (input, init) => {
      if (env.SERVER === undefined)
        throw new Error("Missing API Worker binding");
      return env.SERVER.fetch(new Request(input, init));
    };
  }

  const token = env.PREVIEW_PROXY_TOKEN;
  if (
    env.PREVIEW_API_URL === undefined ||
    token === undefined ||
    token.length < 32
  ) {
    throw new Error("Incomplete API Preview configuration");
  }

  const target = new URL(env.PREVIEW_API_URL);
  if (
    target.protocol !== "https:" ||
    target.pathname !== "/" ||
    target.search !== ""
  ) {
    throw new Error("Invalid API Preview URL");
  }

  return (input, init) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    if (
      url.pathname !== `/${API_VERSION}` &&
      !url.pathname.startsWith(`/${API_VERSION}/`)
    ) {
      throw new Error("Only API paths can be forwarded to the API Preview");
    }
    target.pathname = url.pathname;
    target.search = url.search;
    const headers = new Headers(request.headers);
    headers.delete("cf-access-jwt-assertion");
    headers.delete("cf-access-client-id");
    headers.delete("cf-access-client-secret");
    headers.delete("authorization");
    headers.delete("host");
    const cookies = headers
      .get("cookie")
      ?.split(";")
      .filter(
        (cookie) => !/^CF_(?:Authorization|AppSession)=/iu.test(cookie.trim()),
      );
    if (cookies !== undefined) {
      if (cookies.length === 0) headers.delete("cookie");
      else headers.set("cookie", cookies.join(";"));
    }
    headers.set("x-foundly-preview-token", token);
    return globalThis.fetch(new Request(target, request), {
      headers,
      redirect: "manual",
    });
  };
};
