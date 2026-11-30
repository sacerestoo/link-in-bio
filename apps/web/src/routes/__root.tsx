import type { QueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import NotFound from "@/features/app-shell/ui/not-found";
import { Providers } from "@/features/app-shell/ui/providers";
import { RootError } from "@/features/app-shell/ui/root-error";
import { AuthRouteDialogHost } from "@/features/auth/ui/auth-route-dialog-host";
import { useMyPage } from "@/features/page/queries";
import {
  createRootRouteWithContext,
  HeadContent,
  Outlet,
  Scripts,
  useLocation,
} from "@tanstack/react-router";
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
          <RootContent />
        </Providers>
        <Scripts />
      </body>
    </html>
  );
}

function RootContent(): ReactNode {
  const isAuthMasked = useLocation({
    select: (location) => {
      const pathname = location.maskedLocation?.pathname;
      return pathname === "/sign-in" || pathname === "/sign-up";
    },
  });

  return (
    <>
      <Outlet />
      {isAuthMasked ? <MaskedAuthRouteDialog /> : null}
    </>
  );
}

function MaskedAuthRouteDialog(): ReactNode {
  const myPage = useMyPage({ revalidateOnEnable: true });

  return (
    <AuthRouteDialogHost
      page={myPage.data}
      isFetching={myPage.isFetching}
      isError={myPage.isError}
    />
  );
}
