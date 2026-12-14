import type { QueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { AnalyticsPrivacy } from "@/features/app-shell/ui/analytics-privacy";
import NotFound from "@/features/app-shell/ui/not-found";
import { Providers } from "@/features/app-shell/ui/providers";
import { RootError } from "@/features/app-shell/ui/root-error";
import AuthRouteDialog from "@/features/auth/ui/auth-route-dialog";
import { pageQueries } from "@/features/page/queries";
import { interLatinFontUrl } from "@foundly/ui/styles/inter-font-url";
import {
  createRootRouteWithContext,
  HeadContent,
  Outlet,
  Scripts,
  useMatch,
} from "@tanstack/react-router";
import stylesUrl from "../styles.css?url";

const title = "Foundly: Visual Link in Bio & Personal Website on Your Domain";
const description =
  "Foundly is a free link in bio that works like a personal website. Arrange links, photos, videos, and places in one bento-style page and use your own domain.";

const ogImage = "https://cdn.foundly.cc/og/og-v2.jpg";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Foundly",
  url: "https://foundly.cc",
  logo: "https://foundly.cc/favicon.svg",
};

const myPageQueryOptions = pageQueries.myPage();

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
        { property: "og:site_name", content: "Foundly" },
        { property: "og:type", content: "website" },
        { property: "og:image", content: ogImage },
        { property: "og:image:width", content: "1734" },
        { property: "og:image:height", content: "907" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:image", content: ogImage },
      ],
      links: [
        {
          rel: "preload",
          href: interLatinFontUrl,
          as: "font",
          type: "font/woff2",
          crossOrigin: "anonymous",
        },
        { rel: "icon", href: "/favicon.svg" },
        { rel: "stylesheet", href: stylesUrl },
      ],
    }),
    component: RootComponent,
    shellComponent: RootDocument,
    errorComponent: RootError,
    notFoundComponent: NotFound,
  },
);

function RootComponent(): ReactNode {
  const demo = useMatch({ from: "/demo", shouldThrow: false });
  const { queryClient } = Route.useRouteContext();
  return (
    <Providers
      queryClient={queryClient}
      enableMonitoring={!demo}
    >
      <Outlet />
      {!demo && <AuthRouteDialog myPageQuery={myPageQueryOptions} />}
    </Providers>
  );
}

function RootDocument({
  children,
}: Readonly<{ children: ReactNode }>): ReactNode {
  const demo = useMatch({ from: "/demo", shouldThrow: false });
  const hasCustomProfile = useMatch({
    from: "/",
    shouldThrow: false,
    select: ({ loaderData }) => loaderData !== null && loaderData !== undefined,
  });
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
        {children}
        {!demo && hasCustomProfile !== true && <AnalyticsPrivacy />}
        <Scripts />
      </body>
    </html>
  );
}
