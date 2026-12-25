import {
  PROFILE_IMAGE_CACHE_CONTROL,
  isProfileImageContentType,
  PROFILE_IMAGE_MAX_SIZE,
  type ProfileImageContentType,
} from "@foundly/domain/page";
import { HTTPException } from "hono/http-exception";
import type { ServerBindings } from "./env";
import { matchesMediaSignature } from "./media-signature";
import { signR2Request } from "./r2";

const profileImageFilename =
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.(?:gif|jpg|png)$/u;

export const isProfileImageKeyOwnedByUser = (
  userId: string,
  imageKey: string | null | undefined,
): imageKey is string => {
  const prefix = `profile-images/${userId}/`;
  return (
    typeof imageKey === "string" &&
    imageKey.startsWith(prefix) &&
    profileImageFilename.test(imageKey.slice(prefix.length))
  );
};

export const createProfileImageUpload = async (
  env: ServerBindings,
  requestUrl: string,
  userId: string,
  contentType: ProfileImageContentType,
  size: number,
): Promise<{ imageKey: string; uploadUrl: string } | null> => {
  const extension =
    contentType === "image/gif"
      ? "gif"
      : contentType === "image/png"
        ? "png"
        : "jpg";
  const imageKey = `profile-images/${userId}/${crypto.randomUUID()}.${extension}`;
  const uploadUrl = await signR2Request(env, requestUrl, "PUT", imageKey, {
    "Content-Type": contentType,
    "Content-Length": String(size),
    "Cache-Control": PROFILE_IMAGE_CACHE_CONTROL,
    "If-None-Match": "*",
  });
  if (uploadUrl === null) return null;
  return { imageKey, uploadUrl };
};

export const deleteProfileImageObject = async (
  env: ServerBindings,
  requestUrl: string,
  imageKey: string,
): Promise<void> => {
  const deleteUrl = await signR2Request(env, requestUrl, "DELETE", imageKey);
  if (deleteUrl === null) throw new Error("Image uploads are unavailable");
  const response = await fetch(deleteUrl, { method: "DELETE" });
  if (!response.ok)
    throw new Error(`R2 image deletion failed with status ${response.status}`);
};

export const validateProfileImageObject = async (
  env: ServerBindings,
  requestUrl: string,
  userId: string,
  imageKey: string,
): Promise<
  "valid" | "invalidKey" | "unavailable" | "uploadMissing" | "invalidImage"
> => {
  if (!isProfileImageKeyOwnedByUser(userId, imageKey)) return "invalidKey";

  const readUrl = await signR2Request(env, requestUrl, "GET", imageKey);
  if (readUrl === null) return "unavailable";
  const response = await fetch(readUrl, { method: "GET", redirect: "manual" });
  if (!response.ok) return "uploadMissing";

  const contentType = response.headers.get("content-type");
  const contentLength = Number(response.headers.get("content-length"));
  if (
    !isProfileImageContentType(contentType) ||
    !Number.isInteger(contentLength) ||
    contentLength < 1 ||
    contentLength > PROFILE_IMAGE_MAX_SIZE ||
    !imageKey.endsWith(
      contentType === "image/jpeg" ? ".jpg" : "." + contentType.slice(6),
    ) ||
    !(await matchesMediaSignature(response, contentType))
  ) {
    try {
      await deleteProfileImageObject(env, requestUrl, imageKey);
    } catch (error: unknown) {
      console.error("Could not remove invalid profile image", error);
    }
    return "invalidImage";
  }

  return "valid";
};

export const ensureProfileImageIsValid = async (
  env: ServerBindings,
  requestUrl: string,
  userId: string,
  imageKey: string,
): Promise<void> => {
  const result = await validateProfileImageObject(
    env,
    requestUrl,
    userId,
    imageKey,
  );
  if (result === "valid") return;

  const errors = {
    invalidKey: { status: 400, message: "Invalid profile image" },
    uploadMissing: {
      status: 400,
      message: "Upload the image before saving it",
    },
    invalidImage: {
      status: 413,
      message: "Choose a GIF, JPG, JPEG, or PNG image up to 5 MB.",
    },
    unavailable: {
      status: 503,
      message: "Image uploads are unavailable",
    },
  } as const;
  const error = errors[result];
  throw new HTTPException(error.status, { message: error.message });
};
