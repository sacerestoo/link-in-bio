import { getBentoMediaObjectKey, type BentoItem } from "@foundly/domain/bento";
import {
  BentoMediaError,
  BENTO_MEDIA_MAX_SIZE,
  isBentoMediaObjectKeyForPage,
  isBentoMediaContentType,
  type BentoMediaContentType,
} from "@foundly/domain/bento-media";
import { matchesMediaSignature } from "./media-signature";
import { signR2Request, type R2Bindings } from "./r2";

export const assertBentoMediaBatchIsReady = async (
  env: R2Bindings,
  requestUrl: string,
  pageId: string,
  items: readonly BentoItem[],
): Promise<void> => {
  const mediaContentTypeByKey = new Map<string, BentoMediaContentType>();
  const linkImageKeys = new Set<string>();
  for (const item of items) {
    const objectKey = getBentoMediaObjectKey(item);
    if (objectKey === undefined) continue;
    if (!isBentoMediaObjectKeyForPage(objectKey, pageId))
      throw new BentoMediaError(
        "media-key-page-mismatch",
        "This image belongs to another page.",
      );

    if (item.type === "media")
      mediaContentTypeByKey.set(objectKey, item.data.mimeType);
    else linkImageKeys.add(objectKey);
  }

  const objectKeys = new Set([
    ...mediaContentTypeByKey.keys(),
    ...linkImageKeys,
  ]);
  for (const objectKey of objectKeys) {
    const inspection = await inspectBentoMediaObject(
      env,
      requestUrl,
      objectKey,
    );
    if (inspection.status === "missing")
      throw new BentoMediaError(
        "media-upload-required",
        "Upload the image before saving this Bento item.",
      );

    const expectedContentType = mediaContentTypeByKey.get(objectKey);
    if (
      (expectedContentType !== undefined &&
        inspection.contentType !== expectedContentType) ||
      (linkImageKeys.has(objectKey) &&
        !inspection.contentType.startsWith("image/"))
    )
      throw new BentoMediaError(
        "invalid-media-file",
        "Choose a GIF, JPG, PNG, MP4, WebM, or MOV file up to 5 MB.",
      );
  }
};

export type BentoMediaInspection =
  | Readonly<{ status: "missing" }>
  | Readonly<{ status: "uploaded"; contentType: BentoMediaContentType }>;

export const inspectBentoMediaObject = async (
  env: R2Bindings,
  requestUrl: string,
  objectKey: string,
): Promise<BentoMediaInspection> => {
  const readUrl = await signR2Request(env, requestUrl, "GET", objectKey);
  if (readUrl === null)
    throw new BentoMediaError(
      "media-upload-unavailable",
      "Image uploads are unavailable.",
    );

  let response: Response;
  try {
    response = await fetch(readUrl, { method: "GET", redirect: "manual" });
  } catch {
    throw new BentoMediaError(
      "media-confirmation-failed",
      "Could not confirm the media upload. Try again.",
    );
  }

  if (response.status === 404) return { status: "missing" };
  if (!response.ok)
    throw new BentoMediaError(
      "media-confirmation-failed",
      "Could not confirm the media upload. Try again.",
    );

  const contentLength = Number(response.headers.get("content-length"));
  const contentType = response.headers
    .get("content-type")
    ?.split(";", 1)[0]
    ?.trim()
    .toLowerCase();
  if (
    contentType === undefined ||
    !isBentoMediaContentType(contentType) ||
    !Number.isInteger(contentLength) ||
    contentLength < 1 ||
    contentLength > BENTO_MEDIA_MAX_SIZE ||
    !(await matchesMediaSignature(response, contentType))
  )
    throw new BentoMediaError(
      "invalid-media-file",
      "Choose a GIF, JPG, PNG, MP4, WebM, or MOV file up to 5 MB.",
    );

  return { status: "uploaded", contentType };
};
