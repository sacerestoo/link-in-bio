import {
  BENTO_MEDIA_MAX_SIZE,
  createBentoMediaObjectKey,
} from "@foundly/domain/bento-media";
import { PROFILE_IMAGE_MAX_SIZE } from "@foundly/domain/page";
import { expect, it, vi } from "vite-plus/test";
import app from "../app";

const uploadId = "aecf1b36-262a-44ad-9538-d638667d85f9";
const pageId = "page-id";
const origin = "http://localhost:3000";

vi.mock("../auth", () => ({
  getAuth: () => ({
    api: { getSession: vi.fn().mockResolvedValue({ user: { id: "owner" } }) },
  }),
}));

vi.mock("../owned-page", () => ({
  readOwnedPage: vi.fn(() => ({ pageId })),
  requireOwnedPageId: vi.fn(),
}));

vi.mock("@foundly/db/repositories/bento-media", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  reserveBentoMediaUpload: vi.fn(() => ({
    objectKey: createBentoMediaObjectKey(pageId, uploadId),
    status: "pending",
  })),
  renewPendingBentoMediaUpload: vi.fn(() => ({
    objectKey: createBentoMediaObjectKey(pageId, uploadId),
  })),
}));

vi.mock("../bento-media", () => ({
  inspectBentoMediaObject: vi.fn(() => ({ status: "missing" })),
  assertBentoMediaBatchIsReady: vi.fn(),
}));

it.each([
  { route: "image-upload", limit: PROFILE_IMAGE_MAX_SIZE },
  { route: "bento-media-upload", limit: BENTO_MEDIA_MAX_SIZE },
])(
  "binds the validated byte length to each $route PUT signature",
  async ({ route, limit }) => {
    const onRequest = (size: number) =>
      app.request(
        `${origin}/v1/pages/wooky/${route}`,
        {
          method: "POST",
          body: JSON.stringify({ contentType: "image/png", uploadId, size }),
          headers: { "Content-Type": "application/json", Origin: origin },
        },
        {
          BETTER_AUTH_URL: origin,
          R2_BUCKET_NAME: "test-upload",
          UPLOAD_RATE_LIMITER: {
            limit: () => Promise.resolve({ success: true }),
          },
        },
      );

    const allowed = await onRequest(limit);
    expect(allowed.status).toBe(200);
    const result = await allowed.json();
    if (
      typeof result !== "object" ||
      result === null ||
      !("uploadUrl" in result) ||
      typeof result.uploadUrl !== "string"
    )
      throw new Error("Expected a signed upload URL.");
    const signedHeaders = new URL(result.uploadUrl).searchParams.get(
      "X-Amz-SignedHeaders",
    );
    expect(signedHeaders?.split(";")).toContain("content-length");

    const rejected = await onRequest(limit + 1);
    expect(rejected.status).toBe(400);
  },
);
