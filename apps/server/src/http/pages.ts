import type { BentoItem } from "@grabbin/domain/bento";
import { isScrapperMetadataResponse } from "@grabbin/contracts/metadata";
import { createDatabase } from "@grabbin/db";
import {
  findOwnedPageId,
  findOwnedPageImageKey,
  findPageInfoByHandle,
  findPageInfoByUserId,
  hasOwnedPage,
  isPageHandleAvailable,
  PageError,
  savePageForUser,
} from "@grabbin/db/repositories/page";
import {
  BentoMediaError,
  isBentoMediaObjectKeyForPage,
  type BentoMediaContentType,
} from "@grabbin/domain/bento-media";
import {
  handleSchema,
  pageProfileResponseSchema,
  pageResponseSchema,
  pageSaveRequestSchema,
  profileImageUploadSchema,
  shouldResetImageCrop,
} from "@grabbin/domain/page";
import { sValidator } from "@hono/standard-validator";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import * as v from "valibot";
import type { ServerBindings } from "../env";
import { inspectBentoMediaObject } from "../bento-media";
import { withDomainErrors } from "../domain-error";
import { optionalSession, requireSession } from "../middleware";
import {
  createProfileImageUpload,
  deleteProfileImageObject,
  ensureProfileImageIsValid,
  isProfileImageKeyOwnedByUser,
} from "../profile-images";

const assertBentoMediaBatchIsReady = async (
  database: ReturnType<typeof createDatabase>,
  env: ServerBindings,
  requestUrl: string,
  userId: string,
  handle: string,
  items: readonly BentoItem[],
): Promise<void> => {
  if (!items.some((item) => item.type === "media")) return;
  const pageId = await findOwnedPageId(database, userId, handle);
  if (pageId === undefined) throw new PageError("not-found", "Page not found");

  const mediaContentTypeByKey = new Map<string, BentoMediaContentType>();
  for (const item of items) {
    if (item.type !== "media") continue;
    const objectKey = item.data.objectKey;
    if (!isBentoMediaObjectKeyForPage(objectKey, pageId))
      throw new BentoMediaError(
        "media-upload-required",
        "Upload an image before saving this Bento item.",
      );
    mediaContentTypeByKey.set(objectKey, item.data.mimeType);
  }

  for (const [objectKey, expectedContentType] of mediaContentTypeByKey) {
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
    if (inspection.contentType !== expectedContentType)
      throw new BentoMediaError(
        "invalid-media-file",
        "Choose a GIF, JPG, PNG, MP4, WebM, or MOV file up to 5 MB.",
      );
  }
};

const assertBentoMetadataIsValid = (items: readonly BentoItem[]): void => {
  for (const item of items) {
    if (
      "metadata" in item.data &&
      item.data.metadata !== undefined &&
      !isScrapperMetadataResponse(item.data.metadata)
    )
      throw new HTTPException(400, { message: "Invalid Bento link metadata." });
  }
};

export const pagesRoute = new Hono<{
  Bindings: ServerBindings;
}>()
  .get("/me", requireSession, (c): Promise<Response> =>
    withDomainErrors(async () => {
      const database = createDatabase(c.env.HYPERDRIVE.connectionString);
      const userId = c.get("session").user.id;
      const page = await findPageInfoByUserId(database, userId);
      if (page === undefined)
        throw new PageError("not-found", "Page not found");

      const { userId: ownerId, ...pageInfo } = page;
      return c.json(
        v.parse(pageProfileResponseSchema, {
          ...pageInfo,
          isOwner: ownerId === userId,
        }),
      );
    }),
  )
  .post(
    "/handle",
    sValidator("json", v.object({ handle: handleSchema }), (result) => {
      if (!result.success)
        throw new HTTPException(400, {
          message: result.error.map((issue) => issue.message).join(" "),
        });
    }),
    async (c) => {
      const { handle: requestedHandle } = c.req.valid("json");
      const database = createDatabase(c.env.HYPERDRIVE.connectionString);
      const available = await isPageHandleAvailable(database, requestedHandle);
      return c.json({ available });
    },
  )
  .post(
    "/:handle/image-upload",
    requireSession,
    sValidator("param", v.object({ handle: handleSchema }), (result) => {
      if (!result.success)
        throw new HTTPException(400, {
          message: result.error.map((issue) => issue.message).join(" "),
        });
    }),
    sValidator("json", profileImageUploadSchema, (result) => {
      if (!result.success)
        throw new HTTPException(400, {
          message: result.error.map((issue) => issue.message).join(" "),
        });
    }),
    (c) =>
      withDomainErrors(async () => {
        const { handle } = c.req.valid("param");
        const { contentType } = c.req.valid("json");
        const userId = c.get("session").user.id;
        const database = createDatabase(c.env.HYPERDRIVE.connectionString);
        if (!(await hasOwnedPage(database, userId, handle)))
          throw new PageError("not-found", "Page not found");

        const upload = await createProfileImageUpload(
          c.env,
          c.req.url,
          userId,
          contentType,
        );
        if (upload === null)
          throw new HTTPException(503, {
            message: "Image uploads are unavailable",
          });

        return c.json(upload);
      }),
  )
  .get(
    "/:handle",
    optionalSession,
    sValidator("param", v.object({ handle: handleSchema }), (result) => {
      if (!result.success)
        throw new HTTPException(400, {
          message: result.error.map((issue) => issue.message).join(" "),
        });
    }),
    (c): Promise<Response> =>
      withDomainErrors(async () => {
        const database = createDatabase(c.env.HYPERDRIVE.connectionString);
        const { handle } = c.req.valid("param");
        const userId = c.get("session")?.user.id;

        const page = await findPageInfoByHandle(database, handle);
        if (page === undefined)
          throw new PageError("not-found", "Page not found");

        const { userId: ownerId, ...pageInfo } = page;
        return c.json(
          v.parse(pageResponseSchema, {
            ...pageInfo,
            isOwner: ownerId === userId,
          }),
        );
      }),
  )
  .patch(
    "/:handle",
    requireSession,
    sValidator("param", v.object({ handle: handleSchema }), (result) => {
      if (!result.success)
        throw new HTTPException(400, {
          message: result.error.map((issue) => issue.message).join(" "),
        });
    }),
    sValidator("json", pageSaveRequestSchema, (result) => {
      if (!result.success)
        throw new HTTPException(400, {
          message: result.error.map((issue) => issue.message).join(" "),
        });
    }),
    (c) =>
      withDomainErrors(async () => {
        const database = createDatabase(c.env.HYPERDRIVE.connectionString);
        const userId = c.get("session").user.id;
        const { handle: currentHandle } = c.req.valid("param");
        const request = c.req.valid("json");
        const update = request.page;
        let oldImageKey: string | null | undefined;
        if (update?.imageKey !== undefined || update?.imageCrop !== undefined) {
          oldImageKey = await findOwnedPageImageKey(
            database,
            userId,
            currentHandle,
          );
          if (oldImageKey === undefined)
            throw new PageError("not-found", "Page not found");

          const nextImageKey =
            update?.imageKey === undefined ? oldImageKey : update.imageKey;
          if (
            update?.imageCrop !== undefined &&
            update.imageCrop !== null &&
            nextImageKey === null
          )
            throw new PageError(
              "image-required",
              "Upload a profile image before cropping it.",
            );
        }

        if (update?.imageKey !== undefined && update.imageKey !== null)
          await ensureProfileImageIsValid(
            c.env,
            c.req.url,
            userId,
            update.imageKey,
          );

        const pageUpdate =
          update !== undefined && shouldResetImageCrop(update)
            ? { ...update, imageCrop: null }
            : update;
        const save =
          pageUpdate === update ? request : { ...request, page: pageUpdate };

        if (request.bento !== undefined) {
          assertBentoMetadataIsValid(request.bento.upserts);
          await assertBentoMediaBatchIsReady(
            database,
            c.env,
            c.req.url,
            userId,
            currentHandle,
            request.bento.upserts,
          );
        }

        const savedPage = await savePageForUser(
          database,
          userId,
          currentHandle,
          save,
        );

        if (
          update?.imageKey !== undefined &&
          isProfileImageKeyOwnedByUser(userId, oldImageKey) &&
          oldImageKey !== update.imageKey
        ) {
          c.executionCtx.waitUntil(
            deleteProfileImageObject(c.env, c.req.url, oldImageKey).catch(
              (error: unknown) => {
                console.error("Could not remove previous profile image", error);
              },
            ),
          );
        }

        const { userId: ownerId, ...pageInfo } = savedPage;
        return c.json(
          v.parse(pageResponseSchema, {
            ...pageInfo,
            isOwner: ownerId === userId,
          }),
        );
      }),
  );
