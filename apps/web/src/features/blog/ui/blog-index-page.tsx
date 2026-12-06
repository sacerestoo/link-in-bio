import { Link } from "@tanstack/react-router";
import { blogPosts } from "../blog-posts";

export function BlogIndexPage() {
  return (
    <section>
      <div className="space-y-2">
        <h1 className="text-2xl leading-tight font-medium">Guides</h1>
        <p className="text-sm leading-6 text-muted-foreground">
          Practical ideas for sharing your work and building a useful page.
        </p>
      </div>
      <ul className="m-0 mt-8 flex list-none flex-col divide-y divide-border p-0">
        {blogPosts.map((post) => (
          <li
            key={post.slug}
            className="py-5 first:pt-0"
          >
            <Link
              to="/blog/$slug"
              params={{ slug: post.slug }}
              className="group block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            >
              <span className="text-xs text-muted-foreground">
                {post.category}
              </span>
              <span className="mt-1 block text-base font-medium text-foreground transition-colors group-hover:text-brand">
                {post.title}
              </span>
              <span className="mt-2 block text-sm leading-6 text-muted-foreground">
                {post.description}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
