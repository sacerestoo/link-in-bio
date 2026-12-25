import { api, type ApiClient } from "@/lib/api-client";
import { readJson } from "@/lib/contract";
import {
  PROFILE_IMAGE_CACHE_CONTROL,
  type Handle,
  type PageProfileResponse,
  type PageResponse,
  type ProfileImageContentType,
} from "@foundly/domain/page";
import { DetailedError } from "hono/client";
import { pageProfileResponseSchema, pageResponseSchema } from "./contracts";

export const getCurrentUserPageInfo = async (
  client: ApiClient = api,
): Promise<PageProfileResponse | null> => {
  try {
    const response = await client.v1.pages.me.$get();
    return await readJson(pageProfileResponseSchema, response);
  } catch (error: unknown) {
    if (error instanceof DetailedError && error.statusCode === 401) {
      return null;
    }
    throw error;
  }
};

export const getPageInfoByHandle = async (
  handle: Handle,
  client: ApiClient = api,
): Promise<PageResponse> => {
  const response = await client.v1.pages[":handle"].$get({
    param: { handle },
  });
  return readJson(pageResponseSchema, response);
};

export const getPageInfoByCustomHostname = async (
  hostname: string,
  client: ApiClient,
): Promise<PageResponse> => {
  const response = await client.v1["custom-domains"].profile.$get({
    query: { hostname },
  });
  return readJson(pageResponseSchema, response);
};

export const putProfileImage = async (
  uploadUrl: string,
  file: File,
  contentType: ProfileImageContentType,
): Promise<void> => {
  const response = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": contentType,
      "Cache-Control": PROFILE_IMAGE_CACHE_CONTROL,
      "If-None-Match": "*",
    },
    body: file,
  });
  if (!response.ok) throw new Error("Could not upload the image. Try again.");
};

// Satori refuses to fetch localhost sources, so OG images inline photos as data URIs.
export const getImageDataUri = async (url: string): Promise<string> => {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Could not load the image.");
  const type = response.headers.get("content-type") ?? "image/jpeg";
  /* oxlint-disable-next-line boundary/no-raw-body-read -- Image bytes are not JSON, so there is no contract to parse. */
  const bytes = Buffer.from(await response.arrayBuffer());
  return `data:${type};base64,${bytes.toString("base64")}`;
};
