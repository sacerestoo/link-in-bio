import { RootError } from "@/features/app-shell/ui/root-error";
import { createQueryClient } from "@/lib/query-client";
import { createRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { routeTree } from "./routeTree.gen";
const readNonce = createIsomorphicFn()
  .server(() => getRequestHeader("x-foundly-nonce"))
  .client(
    () => document.querySelector<HTMLScriptElement>("script[nonce]")?.nonce,
  );
export const getRouter = () => {
  const queryClient = createQueryClient();
  const router = createRouter({
    routeTree,
    ssr: { nonce: readNonce() },
    context: { queryClient },
    defaultPreloadStaleTime: 0,
    defaultErrorComponent: RootError,
    scrollRestoration: true,
  });
  setupRouterSsrQueryIntegration({
    router,
    queryClient,
    wrapQueryClient: false,
  });
  return router;
};

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
