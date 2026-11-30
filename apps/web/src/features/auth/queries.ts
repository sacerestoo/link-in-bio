import { api, type ApiClient } from "@/lib/api-client";
import {
  queryOptions,
  type QueryKey,
  type UseQueryOptions,
} from "@tanstack/react-query";

export const authQueries = {
  currentUser: (client: ApiClient = api) =>
    client.v1.auth.session.$get().then((response) => response.json()),
  maskedRoutePageQueryOptions: <
    TPageData extends Readonly<{ handle: string }> | null,
    TQueryKey extends QueryKey,
  >(
    myPageQuery: Omit<
      UseQueryOptions<TPageData, Error, TPageData, TQueryKey>,
      "initialData"
    >,
    enabled: boolean,
  ) =>
    queryOptions({
      ...myPageQuery,
      enabled,
      retry: false,
      staleTime: 0,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    }),
};
