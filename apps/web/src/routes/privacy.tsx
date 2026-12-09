import { LegalDocumentLayout } from "@/features/app-shell/ui/legal-document-layout";
import privacyMarkdown from "@/features/legal/privacy.md?raw";
import { parseMarkdown } from "@tanstack/markdown/parser";
import { createFileRoute } from "@tanstack/react-router";

const privacyDocument = parseMarkdown(privacyMarkdown);

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy | Foundly" },
      {
        name: "description",
        content: "How Foundly collects, uses, and protects your information.",
      },
    ],
    links: [{ rel: "canonical", href: "https://foundly.cc/privacy" }],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return <LegalDocumentLayout document={privacyDocument} />;
}
