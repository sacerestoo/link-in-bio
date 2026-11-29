import type { QueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Providers } from "@/features/app-shell/ui/providers";
import { RootError } from "@/features/app-shell/ui/root-error";
import {
  createRootRouteWithContext,
  HeadContent,
  Link,
  Outlet,
  Scripts,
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
    notFoundComponent: RootNotFound,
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
        </Providers>
        <Scripts />
      </body>
    </html>
  );
}

function RootNotFound(): ReactNode {
  return (
    <main className="grid min-h-svh place-items-center px-6 py-16 text-center">
      <section>
        <h1 className="text-6xl font-semibold">404</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          This page could not be found.
        </p>
        <Link
          className="mt-6 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline"
          to="/"
        >
          Home
        </Link>
      </section>
    </main>
  );
}
