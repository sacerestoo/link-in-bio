import { PublicFooter } from "@/features/app-shell/ui/public-footer";
import { PublicHeader } from "@/features/app-shell/ui/public-header";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/changelog")({
  head: () => ({
    meta: [{ title: "Changelog | Foundly" }],
    links: [{ rel: "canonical", href: "https://foundly.cc/changelog" }],
  }),
  component: ChangelogPage,
});

function ChangelogPage() {
  return (
    <div className="flex min-h-svh flex-col">
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-4 py-4 sm:px-10">
        <PublicHeader />
        <section>
          <h1 className="text-lg font-medium">Changelog</h1>
          <p className="mt-2 text-sm text-muted-foreground">Coming soon.</p>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
