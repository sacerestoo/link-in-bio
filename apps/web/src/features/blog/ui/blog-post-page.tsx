import { Markdown } from "@tanstack/markdown/react";
import { Link } from "@tanstack/react-router";
import type { BlogArticle } from "../blog-content";

type BlogPostPageProps = Readonly<{
  article: BlogArticle;
}>;

export function BlogPostPage({ article }: BlogPostPageProps) {
  return (
    <article className="my-2 space-y-4 text-sm leading-6 text-muted-foreground [&_a]:font-medium [&_a]:text-brand [&_a]:underline [&_a]:underline-offset-4 [&_h1]:text-[24px] [&_h1]:leading-tight [&_h1]:font-medium [&_h1]:text-foreground [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:leading-snug [&_h2]:font-normal [&_h2]:text-foreground [&_h3]:mt-6 [&_h3]:font-normal [&_h3]:text-foreground [&_h4]:font-normal [&_h4]:text-foreground [&_h5]:font-normal [&_h5]:text-foreground [&_h6]:font-normal [&_h6]:text-foreground [&_li]:pl-1 [&_ol]:mt-3 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-6 [&_p]:mt-3 [&_strong]:font-medium [&_strong]:text-foreground [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6">
      <Link
        to="/blog"
        className="inline-flex text-sm font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:text-foreground"
      >
        All guides
      </Link>
      <p className="mt-5! text-xs text-muted-foreground">{article.category}</p>
      <h1>{article.title}</h1>
      <p className="mt-2! text-base leading-7 text-foreground">
        {article.description}
      </p>
      <Markdown>{article.document}</Markdown>
    </article>
  );
}
