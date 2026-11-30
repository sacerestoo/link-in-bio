import type { Handle, PageProfileResponse } from "@grabbin/domain/page";
import {
  queryOptions,
  useQuery,
  useSuspenseQuery,
} from "@tanstack/react-query";
import {
  getCurrentUserPageForQuery,
  getPublicPageForQuery,
} from "./page.functions";

export const getProfileImageUrl = (
  imageKey: string | null,
): string | undefined => {
  if (imageKey === null || imageKey === "") return undefined;
  if (/^https?:\/\//u.test(imageKey)) return imageKey;
  const imageBaseUrl = import.meta.env.VITE_R2_PUBLIC_URL;
  if (imageBaseUrl === undefined || imageBaseUrl.length === 0) return undefined;

  const encodedKey = imageKey
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  return `${imageBaseUrl.replace(/\/$/u, "")}/${encodedKey}`;
};

type SelectedProfileFields = Readonly<{
  name: string;
  bio: string;
  imageUrl: string | undefined;
  imageSrc: string | undefined;
  hasImage: boolean;
}>;

function selectProfileFields<T extends PageProfileResponse>(
  page: T,
): T & SelectedProfileFields {
  const {
    handle,
    name: savedName,
    bio: savedBio,
    imageKey,
    imageCrop,
    isOwner,
  } = page;
  const imageUrl = getProfileImageUrl(imageKey);
  const imageSrc =
    imageUrl !== undefined && imageUrl.length > 0 ? imageUrl : undefined;
  const name = savedName ?? "";
  const bio = savedBio ?? "";

  return {
    ...page,
    handle,
    name,
    bio,
    imageKey,
    imageCrop,
    isOwner,
    imageUrl,
    imageSrc,
    hasImage: imageSrc !== undefined,
  };
}

export const pageQueries = {
  all: () => ["page"] as const,
  byHandle: (handle: Handle) =>
    [...pageQueries.all(), "by-handle", handle] as const,
  byMe: () => [...pageQueries.all(), "me"] as const,
  myPage: () =>
    queryOptions({
      queryKey: pageQueries.byMe(),
      queryFn: () => getCurrentUserPageForQuery(),
      retry: false,
    }),
  detail: (handle: Handle) =>
    queryOptions({
      queryKey: pageQueries.byHandle(handle),
      queryFn: () => getPublicPageForQuery({ data: handle }),
      retry: false,
    }),
};

type UseMyPageOptions = Readonly<{
  enabled?: boolean;
  revalidateOnEnable?: boolean;
}>;

export const useMyPage = ({
  enabled = true,
  revalidateOnEnable = false,
}: UseMyPageOptions = {}) =>
  useQuery({
    ...pageQueries.myPage(),
    enabled,
    ...(revalidateOnEnable
      ? {
          staleTime: 0,
          refetchOnWindowFocus: false,
          refetchOnReconnect: false,
        }
      : {}),
    select: (page) => (page === null ? null : selectProfileFields(page)),
  });

export type MyPageData = NonNullable<ReturnType<typeof useMyPage>["data"]>;

export const usePage = (handle: Handle) =>
  useSuspenseQuery({
    ...pageQueries.detail(handle),
    select: selectProfileFields,
  });

export type ProfilePageData = NonNullable<ReturnType<typeof usePage>["data"]>;
