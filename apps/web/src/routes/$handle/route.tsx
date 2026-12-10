import type { BentoLayoutMode } from "@foundly/domain/bento-layout";
import NotFound from "@/features/app-shell/ui/not-found";
import { BentoAddToolbar } from "@/features/bento/ui/bento-add-toolbar";
import { BentoEditor } from "@/features/bento/ui/bento-editor";
import { BentoGridView } from "@/features/bento/ui/bento-grid-view";
import { useLayoutMode } from "@/features/page/layout-mode";
import { getPublicProfileRouteState } from "@/features/page/page.functions";
import { pageQueries, usePage } from "@/features/page/queries";
import CreateYoursLink from "@/features/page/ui/create-yours-link";
import { PageCreatedConfetti } from "@/features/page/ui/page-created-confetti";
import { PageEditorSession } from "@/features/page/ui/page-editor-context";
import { Profile } from "@/features/page/ui/profile";
import ProfileFooter from "@/features/page/ui/profile-footer";
import { PermissionGate } from "@foundly/ui/components/permission-gate";
import { cn } from "@foundly/ui/lib/utils";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { Fragment, type ReactNode } from "react";
import { createPortal } from "react-dom";

export const Route = createFileRoute("/$handle")({
  loader: async ({ context, params }) => {
    try {
      const [routeState, page] = await Promise.all([
        getPublicProfileRouteState(),
        context.queryClient.query(pageQueries.detail(params.handle)),
      ]);
      return {
        ...routeState,
        ogImage: page.hasImage
          ? `https://foundly.cc/og/${page.handle}?v=${Date.parse(page.updatedAt)}`
          : undefined,
      };
    } catch (error: unknown) {
      if (
        error instanceof Error &&
        "statusCode" in error &&
        (error.statusCode === 400 || error.statusCode === 404)
      ) {
        /* oxlint-disable-next-line typescript/only-throw-error -- TanStack Router handles this sentinel. */
        throw notFound();
      }
      throw error;
    }
  },
  head: ({ loaderData }) => ({
    meta:
      loaderData?.ogImage === undefined
        ? []
        : [
            { property: "og:image", content: loaderData.ogImage },
            { property: "og:image:width", content: "1200" },
            { property: "og:image:height", content: "630" },
            { name: "twitter:image", content: loaderData.ogImage },
          ],
  }),
  headers: () => ({ "Cache-Control": "private, no-store" }),
  component: ProfileRoute,
  notFoundComponent: NotFound,
});

function ProfileRoute() {
  const { handle } = Route.useParams();
  const { hasPageCreatedEvent, hasSessionCookie } = Route.useLoaderData();
  const { data: page } = usePage(handle);
  const layout = useLayoutMode();
  const isPreview = layout === "preview" && page.isOwner;
  const isModeResolved = layout !== null;
  const activeMode: BentoLayoutMode =
    layout === null || layout === "compact" || isPreview ? "compact" : "wide";
  return (
    <div
      className={cn(
        "isolate flex min-h-svh w-full flex-col items-center page-wide:pb-17.5",
        isPreview ? "bg-muted page-wide:pb-0" : undefined,
      )}
    >
      <div
        data-preview={isPreview ? "" : undefined}
        className={cn(
          "flex w-full flex-1 flex-col items-center justify-around page-wide:flex-row page-wide:items-stretch page-wide:overflow-visible",
          isPreview
            ? "mt-18 mb-32 no-scrollbar h-[calc(100svh-12.5rem)] max-w-115 flex-none overflow-x-clip overflow-y-auto rounded-[3.3rem] bg-background shadow-large has-data-[image-crop-open=true]:overflow-y-hidden"
            : undefined,
        )}
      >
        <PermissionGate
          allowed={page.isOwner}
          whenAllowed={
            <PageEditorSession
              page={page}
              onRender={(draft) => (
                <Fragment>
                  <div className="contents in-data-preview:flex in-data-preview:w-full in-data-preview:flex-1 in-data-preview:flex-col in-data-preview:overflow-clip">
                    <Profile handle={page.handle} />
                    <div
                      aria-hidden={!isModeResolved}
                      data-mode-pending={isModeResolved ? undefined : true}
                      className={cn(
                        "flex w-full flex-1 flex-col page-wide:w-max page-wide:min-w-4xl page-wide:flex-none",
                        isModeResolved ? undefined : "invisible",
                      )}
                    >
                      <BentoEditor
                        handle={page.handle}
                        items={draft.bento}
                        mode={activeMode}
                        onItemsChange={draft.setBento}
                      />
                    </div>
                  </div>
                  <BodyPortal enabled={isModeResolved}>
                    <aside className="fixed bottom-0 left-1/2 z-10 w-max -translate-x-1/2 page-wide:bottom-0">
                      <BentoAddToolbar
                        handle={page.handle}
                        items={draft.bento}
                        onItemsChange={draft.setBento}
                      />
                    </aside>
                  </BodyPortal>
                </Fragment>
              )}
            />
          }
          whenDenied={
            <Fragment>
              <Profile handle={handle} />
              <div
                aria-hidden={!isModeResolved}
                data-mode-pending={isModeResolved ? undefined : true}
                className={cn(
                  "flex w-full flex-1 flex-col page-wide:w-max page-wide:min-w-4xl page-wide:flex-none",
                  isModeResolved ? undefined : "invisible",
                )}
              >
                <BentoGridView
                  items={page.bento}
                  mode={activeMode}
                />
              </div>
              <aside className="fixed bottom-8 left-1/2 z-40 w-max -translate-x-1/2 page-wide:bottom-8 page-wide:hidden">
                <CreateYoursLink />
              </aside>
            </Fragment>
          }
        />
      </div>

      <ProfileFooter
        handle={page.handle}
        hasSession={hasSessionCookie}
        isOwner={page.isOwner}
      />

      <PermissionGate
        allowed={hasPageCreatedEvent}
        whenAllowed={<PageCreatedConfetti />}
      />
    </div>
  );
}

/* Fixed bars live outside the drawer indent: its transform would make them position against the whole page. */
function BodyPortal({
  enabled,
  children,
}: Readonly<{ enabled: boolean; children: ReactNode }>): ReactNode {
  return enabled ? createPortal(children, document.body) : children;
}
