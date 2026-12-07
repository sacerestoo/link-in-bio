import { API_VERSION } from "@foundly/shared/api-version";
import type { ApiFetcher } from "./api-client";
import { readWebEnv, type WebEnv } from "./env";

type ApiBindings = {
  SERVER?: Pick<Fetcher, "fetch">;
  PREVIEW_API_URL?: string;
  PREVIEW_PROXY_TOKEN?: string;
};

export const createWorkerApiFetch = (env: ApiBindings): ApiFetcher => {
  const { SERVER, PREVIEW_API_URL: preview, PREVIEW_PROXY_TOKEN: token } = env;
  // Production and local use a service binding. Cloudflare cannot bind to
  // another Worker's Preview, so only the Preview uses HTTP.
  if (SERVER !== undefined && preview === undefined && token === undefined)
    return (input, init) => SERVER.fetch(new Request(input, init));

  if (preview === undefined || token === undefined || token.length < 32)
    throw new Error("Incomplete API Preview configuration");
  const origin = new URL(preview);
  if (origin.protocol !== "https:" || !origin.hostname.endsWith(".workers.dev"))
    throw new Error("Invalid API Preview origin");

  return (input, init) => {
    const request = new Request(input, init);
    const { pathname, search } = new URL(request.url);
    if (
      pathname !== `/${API_VERSION}` &&
      !pathname.startsWith(`/${API_VERSION}/`)
    )
      throw new Error("Only API paths can go to the Preview");
    const target = new URL(origin.origin);
    target.pathname = pathname;
    target.search = search;
    const headers = new Headers(request.headers);
    for (const name of [
      "authorization",
      "host",
      "cf-access-jwt-assertion",
      "cf-access-client-id",
      "cf-access-client-secret",
    ])
      headers.delete(name);
    const cookie = headers.get("cookie");
    if (cookie !== null) {
      const scoped = cookie
        .split(";")
        .filter(
          (entry) => !/^CF_(?:Authorization|AppSession)=/iu.test(entry.trim()),
        )
        .join("; ");
      if (scoped.length === 0) headers.delete("cookie");
      else headers.set("cookie", scoped);
    }
    headers.set("x-foundly-preview-token", token);
    return globalThis.fetch(new Request(target, request), {
      headers,
      redirect: "manual",
    });
  };
};

export const getWebEnv = async (): Promise<WebEnv> =>
  readWebEnv((await import("cloudflare:workers")).env);

export const getServerBinding = async () =>
  createWorkerApiFetch((await import("cloudflare:workers")).env);
