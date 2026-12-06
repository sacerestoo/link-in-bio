import type { MarkdownDocument } from "@tanstack/markdown";
import { parseMarkdown } from "@tanstack/markdown/parser";
import { blogPosts } from "./blog-posts";

const articleContent = import.meta.glob<string>("./content/*.md", {
  import: "default",
  query: "?raw",
});

export type BlogArticle = Readonly<{
  slug: (typeof blogPosts)[number]["slug"];
  title: string;
  description: string;
  category: string;
  publishedAt: string;
  document: MarkdownDocument;
}>;

export const getBlogArticle = async (
  slug: string,
): Promise<BlogArticle | null> => {
  const post = blogPosts.find((candidate) => candidate.slug === slug);
  if (post === undefined) return null;

  const loadContent = articleContent[`./content/${post.slug}.md`];
  if (loadContent === undefined) {
    throw new Error(`Missing Markdown content for blog article: ${post.slug}`);
  }

  return {
    ...post,
    document: parseMarkdown(await loadContent()),
  };
};
