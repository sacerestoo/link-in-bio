import * as v from "valibot";
import { bentoItemBaseFields, optionalHttpsUrlSchema } from "./bento-item-base";
import { imageCropSchema } from "./image-crop";

export const BENTO_MEDIA_CONTENT_TYPES = [
  "image/gif",
  "image/jpeg",
  "image/png",
  "video/mp4",
  "video/webm",
  "video/quicktime",
] as const;

export type BentoMediaContentType = (typeof BENTO_MEDIA_CONTENT_TYPES)[number];

export const BENTO_MEDIA_FIT_MODES = ["cover", "contain"] as const;

export const BENTO_MEDIA_MAX_SIZE = 5 * 1024 * 1024;
export const BENTO_MEDIA_OBJECT_KEY_PREFIX = "bento-media/";

export const isBentoMediaContentType = (
  contentType: string | null,
): contentType is BentoMediaContentType =>
  BENTO_MEDIA_CONTENT_TYPES.some((allowedType) => allowedType === contentType);

const BENTO_MEDIA_UPLOAD_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;

export const createBentoMediaObjectKey = (
  pageId: string,
  uploadId: string,
): string =>
  `${BENTO_MEDIA_OBJECT_KEY_PREFIX}${encodeURIComponent(pageId)}/${uploadId}`;

export const isBentoMediaObjectKeyForPage = (
  objectKey: string,
  pageId: string,
): boolean => {
  const prefix = `${BENTO_MEDIA_OBJECT_KEY_PREFIX}${encodeURIComponent(pageId)}/`;
  return (
    objectKey.startsWith(prefix) &&
    BENTO_MEDIA_UPLOAD_ID_PATTERN.test(objectKey.slice(prefix.length))
  );
};

const bentoMediaDataSchema = v.strictObject({
  objectKey: v.pipe(v.string(), v.minLength(1)),
  mimeType: v.picklist(BENTO_MEDIA_CONTENT_TYPES),
  caption: v.optional(v.string()),
  url: optionalHttpsUrlSchema,
});

const bentoMediaStyleSchema = v.strictObject({
  fit: v.optional(v.picklist(BENTO_MEDIA_FIT_MODES)),
  crop: v.optional(
    v.strictObject({
      wide: v.optional(imageCropSchema),
      compact: v.optional(imageCropSchema),
    }),
  ),
});

export const bentoMediaItemSchema = v.strictObject({
  ...bentoItemBaseFields,
  type: v.literal("media"),
  data: bentoMediaDataSchema,
  style: bentoMediaStyleSchema,
});

export const bentoMediaItemResponseSchema = v.strictObject({
  ...bentoMediaItemSchema.entries,
  data: v.strictObject({
    ...bentoMediaDataSchema.entries,
    // oxlint-disable-next-line unicorn/no-useless-undefined -- omit invalid legacy links.
    url: v.fallback(optionalHttpsUrlSchema, undefined),
  }),
});

export const bentoMediaUploadRequestSchema = v.strictObject({
  uploadId: v.pipe(v.string(), v.uuid()),
  contentType: v.picklist(BENTO_MEDIA_CONTENT_TYPES),
  size: v.pipe(
    v.number(),
    v.integer(),
    v.minValue(1, "Choose a non-empty media file."),
    v.maxValue(
      BENTO_MEDIA_MAX_SIZE,
      "Bento media files must be 5 MB or smaller.",
    ),
  ),
});

export const bentoMediaUploadResponseSchema = v.union([
  v.strictObject({
    status: v.literal("uploaded"),
    objectKey: v.string(),
  }),
  v.strictObject({
    status: v.literal("pending"),
    objectKey: v.string(),
    uploadUrl: v.pipe(v.string(), v.url()),
  }),
]);

export type BentoMediaUploadRequest = v.InferOutput<
  typeof bentoMediaUploadRequestSchema
>;
export type BentoMediaUploadResponse = v.InferOutput<
  typeof bentoMediaUploadResponseSchema
>;

export type BentoMediaViolation =
  | "media-upload-page-conflict"
  | "media-key-page-mismatch"
  | "media-upload-expired"
  | "saved-media-missing"
  | "media-upload-unavailable"
  | "media-confirmation-failed"
  | "invalid-media-file"
  | "media-upload-required"
  | "media-not-uploaded";

export class BentoMediaError extends Error {
  constructor(
    readonly violation: BentoMediaViolation,
    message: string,
  ) {
    super(message);
    this.name = "BentoMediaError";
  }
}
