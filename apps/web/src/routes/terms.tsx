import { LegalDocumentLayout } from "@/features/app-shell/ui/legal-document-layout";
import termsMarkdown from "@/features/legal/terms.md?raw";
import { parseMarkdown } from "@tanstack/markdown/parser";
import { createFileRoute } from "@tanstack/react-router";

const termsDocument = parseMarkdown(termsMarkdown);

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service | Foundly" },
      {
        name: "description",
        content: "The terms that apply when you use Foundly.",
      },
    ],
    links: [{ rel: "canonical", href: "https://foundly.cc/terms" }],
  }),
  component: TermsPage,
});

function TermsPage() {
  return <LegalDocumentLayout document={termsDocument} />;
}
