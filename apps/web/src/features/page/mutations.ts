import { api, type ApiClient } from "@/lib/api-client";
import { getPublicMediaUrl } from "@/lib/public-media-url";
import {
  profileImageUploadResponseSchema,
  pageResponseSchema,
  type Handle,
  type PageResponse,
  type PageSaveRequest,
  type PageUpdate,
  type ProfileImageContentType,
} from "@foundly/domain/page";
import { mutationOptions } from "@tanstack/react-query";
import * as v from "valibot";
import { putProfileImage } from "./api";
import { applyPageSaveRequest } from "./batch";
import { customDomainQueries, pageQueries } from "./queries";

export type CustomDomainAction = { hostname: string } | "check" | "disconnect";

export const customDomainMutations = {
  update: (handle: Handle) =>
    mutationOptions({
      mutationFn: async (input: CustomDomainAction) => {
        const domain = api.v1.pages[":handle"]["custom-domain"];
        const params = { param: { handle } };
        if (input === "disconnect") {
          await domain.$delete(params);
          return null;
        }
        if (input === "check") return (await domain.check.$post(params)).json();
        return (await domain.$post({ ...params, json: input })).json();
      },
      onSuccess: async (...args) => {
        const [result, , , { client }] = args;
        await client.cancelQueries({
          queryKey: customDomainQueries.byHandle(handle),
        });
        if (result === null) {
          await client.invalidateQueries({
            queryKey: customDomainQueries.byHandle(handle),
          });
        } else {
          client.setQueryData(customDomainQueries.byHandle(handle), result);
        }
      },
    }),
};

type UpdatePageOptions = Readonly<{
  client?: ApiClient;
  onImageCropSaveSettled?: () => void;
}>;
type UpdateProfileContext = Readonly<{
  previousImageCrop: PageResponse["imageCrop"];
}>;
export type PageSaveVariables = Readonly<{
  handle: Handle;
  save: PageSaveRequest;
}>;
type PageSaveContext = Readonly<{
  previousPage: PageResponse | undefined;
}>;
type RemoveProfileImageContext = Readonly<{
  previousImage: Pick<PageResponse, "imageKey" | "imageCrop"> | undefined;
}>;

export const pageMutationKeys = {
  savePage: (handle: Handle) =>
    [...pageQueries.byHandle(handle), "save"] as const,
  updateProfile: (handle: Handle) =>
    [...pageQueries.byHandle(handle), "profile-update"] as const,
  uploadImage: (handle: Handle) =>
    [...pageQueries.byHandle(handle), "profile-image-upload"] as const,
};

const updatePageHandle = async (
  currentHandle: Handle,
  requestedHandle: Handle,
  client: ApiClient = api,
): Promise<Handle> => {
  await client.v1.pages[":handle"].$patch({
    param: { handle: currentHandle },
    json: { page: { handle: requestedHandle } },
  });
  return requestedHandle;
};

const updatePageProfile = async (
  handle: Handle,
  update: PageUpdate,
  client: ApiClient = api,
): Promise<void> => {
  await client.v1.pages[":handle"].$patch({
    param: { handle },
    json: { page: update },
  });
};

const uploadProfileImage = async (
  handle: Handle,
  file: File,
  contentType: ProfileImageContentType,
): Promise<{ imageKey: string; imageUrl: string | undefined }> => {
  const { imageKey, uploadUrl } = v.parse(
    profileImageUploadResponseSchema,
    await api.v1.pages[":handle"]["image-upload"]
      .$post({ param: { handle }, json: { contentType, size: file.size } })
      .then((response) => response.json()),
  );
  await putProfileImage(uploadUrl, file, contentType);
  await api.v1.pages[":handle"].$patch({
    param: { handle },
    json: { page: { imageKey, imageCrop: null } },
  });
  return { imageKey, imageUrl: getPublicMediaUrl(imageKey) };
};

const removeProfileImage = async (
  handle: Handle,
  client: ApiClient = api,
): Promise<void> => {
  await client.v1.pages[":handle"].$patch({
    param: { handle },
    json: { page: { imageKey: null, imageCrop: null } },
  });
};

const savePage = async (
  handle: Handle,
  save: PageSaveRequest,
  client: ApiClient = api,
): Promise<PageResponse> => {
  const response = await client.v1.pages[":handle"].$patch({
    param: { handle },
    json: save,
  });
  return v.parse(pageResponseSchema, await response.json());
};

export const pageMutations = {
  savePage: (handle: Handle) =>
    mutationOptions<PageResponse, Error, PageSaveVariables, PageSaveContext>({
      mutationKey: pageMutationKeys.savePage(handle),
      mutationFn: ({ handle: saveHandle, save }) => savePage(saveHandle, save),
      onMutate: async ({ handle: saveHandle, save }, { client }) => {
        await client.cancelQueries({
          queryKey: pageQueries.byHandle(saveHandle),
        });
        const previousPage = client.getQueryData<PageResponse>(
          pageQueries.byHandle(saveHandle),
        );
        if (previousPage !== undefined)
          client.setQueryData(
            pageQueries.byHandle(saveHandle),
            applyPageSaveRequest(previousPage, save),
          );
        return { previousPage };
      },
      onError: (...args) => {
        const [, variables, context, { client }] = args;
        if (context?.previousPage !== undefined)
          client.setQueryData(
            pageQueries.byHandle(variables.handle),
            context.previousPage,
          );
      },
      onSuccess: (...args) => {
        const [page, variables, , { client }] = args;
        client.setQueryData(pageQueries.byHandle(variables.handle), page);
      },
    }),
  changeHandle: (
    currentHandle: Handle,
    callbacks: Readonly<{
      onSuccess: (updatedHandle: Handle) => void;
      onError: (cause: unknown) => void;
    }>,
    client: ApiClient = api,
  ) =>
    mutationOptions({
      mutationKey: pageQueries.byHandle(currentHandle),
      mutationFn: (requestedHandle: Handle) =>
        updatePageHandle(currentHandle, requestedHandle, client),
      onSuccess: callbacks.onSuccess,
      onError: callbacks.onError,
    }),
  updateProfile: (handle: Handle, options: UpdatePageOptions = {}) =>
    mutationOptions<void, Error, PageUpdate, UpdateProfileContext | null>({
      mutationKey: pageMutationKeys.updateProfile(handle),
      mutationFn: (update: PageUpdate) =>
        updatePageProfile(handle, update, options.client),
      onMutate: async (update, { client: queryClient }) => {
        if (update.imageCrop === undefined) return null;

        await queryClient.cancelQueries({
          queryKey: pageQueries.byHandle(handle),
        });
        const previousImageCrop =
          queryClient.getQueryData<PageResponse>(pageQueries.byHandle(handle))
            ?.imageCrop ?? null;
        queryClient.setQueryData<PageResponse>(
          pageQueries.byHandle(handle),
          (page) =>
            page ? { ...page, imageCrop: update.imageCrop ?? null } : page,
        );
        return { previousImageCrop };
      },
      onError: async (...args) => {
        const [, update, optimisticContext, { client: queryClient }] = args;
        if (update.imageCrop === undefined) return;

        if (optimisticContext !== null && optimisticContext !== undefined)
          queryClient.setQueryData<PageResponse>(
            pageQueries.byHandle(handle),
            (page) =>
              page
                ? { ...page, imageCrop: optimisticContext.previousImageCrop }
                : page,
          );

        options.onImageCropSaveSettled?.();
        await queryClient.invalidateQueries({
          queryKey: pageQueries.byHandle(handle),
        });
      },
      onSuccess: (...args) => {
        const [, update] = args;
        if (update.imageCrop === undefined) return;

        options.onImageCropSaveSettled?.();
      },
    }),
  uploadImage: (handle: Handle) =>
    mutationOptions({
      mutationKey: pageMutationKeys.uploadImage(handle),
      mutationFn: (input: {
        file: File;
        contentType: ProfileImageContentType;
      }) => uploadProfileImage(handle, input.file, input.contentType),
      onError: async (...args) => {
        const [, , , { client }] = args;
        await client.invalidateQueries({
          queryKey: pageQueries.byHandle(handle),
        });
      },
    }),
  removeImage: (handle: Handle) =>
    mutationOptions<void, Error, void, RemoveProfileImageContext>({
      mutationKey: [...pageQueries.byHandle(handle), "profile-image-remove"],
      mutationFn: () => removeProfileImage(handle),
      onMutate: async (...args) => {
        const [, { client }] = args;
        await client.cancelQueries({
          queryKey: pageQueries.byHandle(handle),
        });
        const previousImage = client.getQueryData<PageResponse>(
          pageQueries.byHandle(handle),
        );
        if (previousImage !== undefined)
          client.setQueryData<PageResponse>(
            pageQueries.byHandle(handle),
            (page) =>
              page ? { ...page, imageKey: null, imageCrop: null } : page,
          );
        return {
          previousImage:
            previousImage === undefined
              ? undefined
              : {
                  imageKey: previousImage.imageKey,
                  imageCrop: previousImage.imageCrop,
                },
        };
      },
      onError: (...args) => {
        const [, , context, { client }] = args;
        if (context?.previousImage !== undefined)
          client.setQueryData<PageResponse>(
            pageQueries.byHandle(handle),
            (page) => (page ? { ...page, ...context.previousImage } : page),
          );
      },
    }),
};
