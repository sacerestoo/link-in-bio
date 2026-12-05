import type { MarkdownDocument } from "@tanstack/markdown";
import type { ReactNode } from "react";
import { PublicFooter } from "@/features/app-shell/ui/public-footer";
import { PublicHeader } from "@/features/app-shell/ui/public-header";
import { Markdown } from "@tanstack/markdown/react";

type LegalDocumentLayoutProps = Readonly<{
  document: MarkdownDocument;
}>;

export function LegalDocumentLayout({
  document,
}: LegalDocumentLayoutProps): ReactNode {
  return (
    <div className="flex min-h-svh flex-col">
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-4 py-4 sm:px-10">
        <PublicHeader />
        <article className="my-4 space-y-4 text-sm leading-6 text-muted-foreground [&_a]:font-medium [&_a]:text-brand [&_a]:underline [&_a]:underline-offset-4 [&_h1]:text-[24px] [&_h1]:leading-tight [&_h1]:font-medium [&_h1]:text-foreground [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:leading-snug [&_h2]:font-normal [&_h2]:text-foreground [&_h3]:mt-6 [&_h3]:font-normal [&_h3]:text-foreground [&_h4]:font-normal [&_h4]:text-foreground [&_h5]:font-normal [&_h5]:text-foreground [&_h6]:font-normal [&_h6]:text-foreground [&_li]:pl-1 [&_ol]:mt-3 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-6 [&_p]:mt-3 [&_strong]:font-medium [&_strong]:text-foreground [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6">
          <Markdown>{document}</Markdown>
        </article>
      </main>
      <PublicFooter />
    </div>
  );
}
