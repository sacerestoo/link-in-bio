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
    },
    body: file,
  });
  if (!response.ok) throw new Error("Could not upload the image. Try again.");
};
