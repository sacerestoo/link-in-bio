import { PublicFooter } from "@/features/app-shell/ui/public-footer";
import { PublicHeader } from "@/features/app-shell/ui/public-header";
import { getCustomDomainProfile } from "@/features/page/custom-domain.functions";
import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const CustomDomainProfile = lazy(() => import("./-custom-domain-profile"));

export const Route = createFileRoute("/")({
  loader: () => getCustomDomainProfile(),
  staleTime: Infinity,
  head: ({ loaderData }) =>
    loaderData === null || loaderData === undefined
      ? { links: [{ rel: "canonical", href: "https://foundly.cc/" }] }
      : {
          meta: [
            { title: loaderData.name ?? loaderData.handle },
            { name: "robots", content: "noindex" },
          ],
        },
  component: IndexPage,
});

function IndexPage() {
  const profile = Route.useLoaderData();
  return profile === null ? (
    <HomePage />
  ) : (
    <CustomDomainProfile profile={profile} />
  );
}

function HomePage() {
  return (
    <div className="flex min-h-svh flex-col">
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-4 py-4 sm:px-10">
        <PublicHeader />
        <section>
          <div>
            <h1 className="flex flex-col text-lg leading-tight font-medium">
              <span>A damn good link-in-bio</span>
              <span className="text-muted-foreground">Fits for everyone.</span>
            </h1>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
