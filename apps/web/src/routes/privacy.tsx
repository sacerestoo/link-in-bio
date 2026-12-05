import { PublicFooter } from "@/features/app-shell/ui/public-footer";
import { PublicHeader } from "@/features/app-shell/ui/public-header";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{ title: "Privacy | Foundly" }] }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <div className="flex min-h-svh flex-col">
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-4 py-4 sm:px-10">
        <PublicHeader />
        <section>
          <h1 className="text-lg font-medium">Privacy</h1>
          <p className="mt-2 text-sm text-muted-foreground">Coming soon.</p>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
