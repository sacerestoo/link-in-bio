import { PublicFooter } from "@/features/app-shell/ui/public-footer";
import { PublicHeader } from "@/features/app-shell/ui/public-header";
import { BlogIndexPage } from "@/features/blog/ui/blog-index-page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/blog/")({
  head: () => ({
    meta: [
      { title: "Guides | Foundly" },
      {
        name: "description",
        content:
          "Practical ideas for sharing your work and building a useful page.",
      },
      { property: "og:title", content: "Guides | Foundly" },
      {
        property: "og:description",
        content:
          "Practical ideas for sharing your work and building a useful page.",
      },
      { property: "og:url", content: "https://foundly.cc/blog" },
    ],
    links: [{ rel: "canonical", href: "https://foundly.cc/blog" }],
  }),
  component: BlogIndexRoute,
});

function BlogIndexRoute() {
  return (
    <div className="flex min-h-svh flex-col">
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-4 py-4 sm:px-10">
        <PublicHeader />
        <BlogIndexPage />
      </main>
      <PublicFooter />
    </div>
  );
}
