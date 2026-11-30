import type { QueryClient } from "@tanstack/react-query";
import NotFound from "@/features/app-shell/ui/not-found";
import { Providers } from "@/features/app-shell/ui/providers";
import { RootError } from "@/features/app-shell/ui/root-error";
import AuthRouteDialog from "@/features/auth/ui/auth-route-dialog";
import { useMyPage } from "@/features/page/queries";
import {
  createRootRouteWithContext,
  HeadContent,
  Outlet,
  Scripts,
  useLocation,
  useNavigate,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import stylesUrl from "../styles.css?url";

const title = "Grabbin: Visual Link in Bio & Personal Website on Your Domain";
const description =
  "Grabbin is a free link in bio that works like a personal website. Arrange links, photos, videos, and places in one bento-style page and use your own domain.";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Grabbin",
  url: "https://grabbin.me",
  logo: "https://grabbin.me/favicon.svg",
};

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
  {
    head: () => ({
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:site_name", content: "Grabbin" },
        { property: "og:type", content: "website" },
      ],
      links: [
        { rel: "icon", href: "/favicon.svg" },
        { rel: "stylesheet", href: stylesUrl },
      ],
    }),
    component: RootComponent,
    errorComponent: RootError,
    notFoundComponent: NotFound,
  },
);

function RootComponent(): ReactNode {
  const { queryClient } = Route.useRouteContext();
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replaceAll("<", "\\u003c"),
          }}
        />
        <Providers queryClient={queryClient}>
          <Outlet />
          <AuthRouteDialogHost />
        </Providers>
        <Scripts />
      </body>
    </html>
  );
}

function AuthRouteDialogHost(): ReactNode {
  const maskedLocation = useLocation({
    select: (location) => location.maskedLocation,
  });
  const isAuthMasked =
    maskedLocation?.pathname === "/sign-in" ||
    maskedLocation?.pathname === "/sign-up";
  const myPage = useMyPage({
    enabled: isAuthMasked,
    revalidateOnEnable: true,
  });
  const handle = myPage.data?.handle;
  const navigate = useNavigate();

  useEffect(() => {
    if (
      !isAuthMasked ||
      handle === undefined ||
      myPage.isFetching ||
      myPage.isError
    ) {
      return;
    }

    void navigate({
      to: "/$handle",
      params: { handle },
      replace: true,
      resetScroll: false,
    }).catch((error: unknown) => {
      console.error("Failed to redirect a signed-in user.", error);
    });
  }, [handle, isAuthMasked, myPage.isError, myPage.isFetching, navigate]);

  const isPageCheckResolved = myPage.data !== undefined || myPage.isError;
  const isEnabled =
    isAuthMasked &&
    isPageCheckResolved &&
    !myPage.isFetching &&
    (myPage.data === null || myPage.isError);

  return <AuthRouteDialog isEnabled={isEnabled} />;
}
