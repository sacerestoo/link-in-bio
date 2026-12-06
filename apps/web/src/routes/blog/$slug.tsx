import { PublicFooter } from "@/features/app-shell/ui/public-footer";
import { PublicHeader } from "@/features/app-shell/ui/public-header";
import { getBlogArticle } from "@/features/blog/blog-content";
import { BlogPostPage } from "@/features/blog/ui/blog-post-page";
import { createFileRoute, notFound } from "@tanstack/react-router";

export const Route = createFileRoute("/blog/$slug")({
  loader: async ({ params }) => {
    const article = await getBlogArticle(params.slug);
    if (article === null) {
      /* oxlint-disable-next-line typescript/only-throw-error -- TanStack Router handles this sentinel. */
      throw notFound();
    }
    return article;
  },
  head: ({ loaderData }) => {
    if (loaderData === undefined) return {};
    const canonical = `https://foundly.cc/blog/${loaderData.slug}`;
    return {
      meta: [
        { title: `${loaderData.title} | Foundly` },
        { name: "description", content: loaderData.description },
        { property: "og:type", content: "article" },
        { property: "og:title", content: `${loaderData.title} | Foundly` },
        { property: "og:description", content: loaderData.description },
        { property: "og:url", content: canonical },
      ],
      links: [{ rel: "canonical", href: canonical }],
    };
  },
  component: BlogPostRoute,
});

function BlogPostRoute() {
  const article = Route.useLoaderData();
  return (
    <div className="flex min-h-svh flex-col">
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-4 py-4 sm:px-10">
        <PublicHeader />
        <BlogPostPage article={article} />
      </main>
      <PublicFooter />
    </div>
  );
}
