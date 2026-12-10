import type { PageResponse } from "@foundly/domain/page";
import { PublicFooter } from "@/features/app-shell/ui/public-footer";
import { PublicHeader } from "@/features/app-shell/ui/public-header";
import { BentoGridView } from "@/features/bento/ui/bento-grid-view";
import { getCustomDomainProfile } from "@/features/page/custom-domain.functions";
import { useLayoutMode } from "@/features/page/layout-mode";
import { selectPageFields } from "@/features/page/queries";
import { ProfileFields } from "@/features/page/ui/profile-fields";
import { ProfileImageView } from "@/features/page/ui/profile-image-view";
import { ProfilePanel } from "@/features/page/ui/profile-panel";
import { createFileRoute } from "@tanstack/react-router";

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

function CustomDomainProfile({ profile }: Readonly<{ profile: PageResponse }>) {
  const page = selectPageFields(profile);
  const layout = useLayoutMode();
  return (
    <div className="flex min-h-svh flex-col">
      <div className="flex w-full flex-1 flex-col items-center justify-around page-wide:flex-row page-wide:items-stretch">
        <ProfilePanel>
          <ProfileImageView
            imageSrc={page.imageSrc}
            hasImage={page.hasImage}
            crop={page.imageCrop}
          />
          <ProfileFields
            name={page.name}
            bio={page.bio}
            readOnly
          />
        </ProfilePanel>
        <div
          aria-hidden={layout === null || undefined}
          className="w-full page-wide:w-max page-wide:min-w-4xl"
        >
          <BentoGridView
            items={page.bento}
            mode={layout === "wide" ? "wide" : "compact"}
          />
        </div>
      </div>
      <footer className="p-6 text-center text-sm text-muted-foreground">
        <a
          className="hover:underline"
          href="https://foundly.cc/"
        >
          Create yours on Foundly
        </a>
      </footer>
    </div>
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
