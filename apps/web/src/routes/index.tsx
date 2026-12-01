import { PublicFooter } from "@/features/app-shell/ui/public-footer";
import { PublicHeader } from "@/features/app-shell/ui/public-header";
import { LiveVisitorsBadge } from "@/features/live-visitors/ui/live-visitors-badge";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  return (
    <>
      <div className="flex min-h-svh flex-col">
        <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-4 py-4 sm:px-10">
          <PublicHeader />
          <section>
            <div>
              <h1 className="flex flex-col text-lg leading-tight font-medium">
                <span>A damn good link-in-bio</span>
                <span className="text-muted-foreground">
                  Fits for everyone.
                </span>
              </h1>
            </div>
          </section>
        </main>
        <PublicFooter />
      </div>
      <LiveVisitorsBadge />
    </>
  );
}
