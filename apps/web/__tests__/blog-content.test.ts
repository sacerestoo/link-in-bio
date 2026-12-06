import { getBlogArticle } from "@/features/blog/blog-content";
import { blogPosts } from "@/features/blog/blog-posts";
import { describe, expect, it } from "vite-plus/test";

describe("blog guides", () => {
  it("keeps one article body for every unique guide slug", async () => {
    const slugs = blogPosts.map(({ slug }) => slug);

    expect(slugs).toHaveLength(34);
    expect(new Set(slugs).size).toBe(slugs.length);

    for (const post of blogPosts) {
      const article = await getBlogArticle(post.slug);
      expect(article?.title).toBe(post.title);
      expect(article?.document).toBeDefined();
    }
  });

  it("returns no article for a slug outside the guide manifest", async () => {
    await expect(getBlogArticle("changelog")).resolves.toBeNull();
    await expect(getBlogArticle("missing-guide")).resolves.toBeNull();
  });
});
