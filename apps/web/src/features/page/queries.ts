import type {
  Handle,
  PageProfileResponse,
  PageResponse,
} from "@foundly/domain/page";
import { api } from "@/lib/api-client";
import { getPublicMediaUrl } from "@/lib/public-media-url";
import {
  queryOptions,
  useQuery,
  useSuspenseQuery,
} from "@tanstack/react-query";
import {
  getCurrentUserPageForQuery,
  getPublicPageForQuery,
} from "./page.functions";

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
  const imageUrl = getPublicMediaUrl(imageKey);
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

function ensureMediaUrlUsesHttps(url: string): string {
  const trimmedUrl = url.trim();
  if (trimmedUrl === "" || /^https:\/\//iu.test(trimmedUrl)) return trimmedUrl;

  return `https://${trimmedUrl.replace(/^http:\/\//iu, "")}`;
}

export const selectPageFields = (page: PageResponse) => {
  return {
    ...selectProfileFields(page),
    bento: page.bento.map((item) =>
      item.type === "media" && item.data.url !== undefined
        ? {
            ...item,
            data: {
              ...item.data,
              url: ensureMediaUrlUsesHttps(item.data.url),
            },
          }
        : item,
    ),
  };
};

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
      select: selectPageFields,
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
  useSuspenseQuery(pageQueries.detail(handle));

export type ProfilePageData = NonNullable<ReturnType<typeof usePage>["data"]>;

const getCustomDomain = async (handle: Handle) =>
  (
    await api.v1.pages[":handle"]["custom-domain"].$get({
      param: { handle },
    })
  ).json();

export type CustomDomainData = Awaited<ReturnType<typeof getCustomDomain>>;

export const customDomainQueries = {
  byHandle: (handle: Handle) => ["custom-domain", handle] as const,
  detail: (handle: Handle) =>
    queryOptions({
      queryKey: customDomainQueries.byHandle(handle),
      queryFn: () => getCustomDomain(handle),
      refetchOnWindowFocus: false,
      refetchInterval: ({ state }) => {
        const domain = state.data?.domain;
        if (domain?.status !== "pending" || domain.recovery !== null)
          return false;
        return state.dataUpdateCount <= 8 ? 15_000 : 60_000;
      },
    }),
};
