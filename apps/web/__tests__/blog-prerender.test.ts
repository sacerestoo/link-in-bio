import { blogPosts, blogPrerenderPaths } from "@/features/blog/blog-posts";
import { describe, expect, it } from "vite-plus/test";

describe("blog prerender paths", () => {
  it("includes the index and every guide detail route exactly once", () => {
    const expected = ["/blog", ...blogPosts.map(({ slug }) => `/blog/${slug}`)];

    expect(blogPrerenderPaths).toHaveLength(35);
    expect(new Set(blogPrerenderPaths).size).toBe(35);
    expect([...blogPrerenderPaths]).toEqual(expected);
  });
});
