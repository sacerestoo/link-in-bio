import NotFound from "@/features/app-shell/ui/not-found";
import { MapboxAccessTokenProvider } from "@/features/bento/items/map/access-token";
import { BentoAddToolbar } from "@/features/bento/ui/bento-add-toolbar";
import { BentoEditor } from "@/features/bento/ui/bento-editor";
import { BentoGridView } from "@/features/bento/ui/bento-grid-view";
import { getPublicProfileRouteState } from "@/features/page/page.functions";
import { pageQueries, usePage } from "@/features/page/queries";
import CreateYoursLink from "@/features/page/ui/create-yours-link";
import { PageCreatedConfetti } from "@/features/page/ui/page-created-confetti";
import { PageEditorSession } from "@/features/page/ui/page-editor-context";
import { Profile } from "@/features/page/ui/profile";
import ProfileFooter from "@/features/page/ui/profile-footer";
import {
  WIDE_LAYOUT_BASE_WIDTH_REM,
  type BentoLayoutMode,
} from "@foundly/domain/bento-layout";
import { PermissionGate } from "@foundly/ui/components/permission-gate";
import { cn } from "@foundly/ui/lib/utils";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { Fragment, useSyncExternalStore } from "react";

const wideQuery = `(min-width: ${WIDE_LAYOUT_BASE_WIDTH_REM}rem)`;

function subscribeToLayoutMode(onChange: () => void): () => void {
  const query = window.matchMedia(wideQuery);
  query.addEventListener("change", onChange);
  return () => {
    query.removeEventListener("change", onChange);
  };
}

function getLayoutMode(): BentoLayoutMode {
  return window.matchMedia(wideQuery).matches ? "wide" : "compact";
}

function getServerLayoutMode(): null {
  return null;
}

export const Route = createFileRoute("/$handle")({
  loader: async ({ context, params }) => {
    try {
      const [routeState] = await Promise.all([
        getPublicProfileRouteState(),
        context.queryClient.query(pageQueries.detail(params.handle)),
      ]);
      return routeState;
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
  headers: () => ({ "Cache-Control": "private, no-store" }),
  component: ProfileRoute,
  notFoundComponent: NotFound,
});

function ProfileRoute() {
  const { handle } = Route.useParams();
  const { hasPageCreatedEvent, hasSessionCookie, mapboxAccessToken } =
    Route.useLoaderData();
  const { data: page } = usePage(handle);
  const mode = useSyncExternalStore(
    subscribeToLayoutMode,
    getLayoutMode,
    getServerLayoutMode,
  );
  const activeMode = mode ?? "compact";
  const isModeResolved = mode !== null;

  return (
    <MapboxAccessTokenProvider token={mapboxAccessToken}>
      <div className="isolate flex min-h-svh w-full flex-col items-center page-wide:pb-17.5">
        <div className="flex w-full flex-1 flex-col items-center justify-around page-wide:flex-row page-wide:items-stretch page-wide:overflow-visible">
          <PermissionGate
            allowed={page.isOwner}
            whenAllowed={
              <PageEditorSession
                page={page}
                onRender={(draft) => (
                  <Fragment>
                    <Profile handle={page.handle} />
                    <div
                      aria-hidden={!isModeResolved}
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
                    <aside className="fixed bottom-0 left-1/2 z-100006 w-max -translate-x-1/2 page-wide:bottom-0">
                      <BentoAddToolbar
                        handle={page.handle}
                        items={draft.bento}
                        onItemsChange={draft.setBento}
                      />
                    </aside>
                  </Fragment>
                )}
              />
            }
            whenDenied={
              <Fragment>
                <Profile handle={handle} />
                <div
                  aria-hidden={!isModeResolved}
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
                <aside className="fixed bottom-18 left-1/2 z-40 w-max -translate-x-1/2 page-wide:bottom-8 page-wide:hidden">
                  <CreateYoursLink />
                </aside>
              </Fragment>
            }
          />
        </div>

        <ProfileFooter
          hasSession={hasSessionCookie}
          isOwner={page.isOwner}
        />

        <PermissionGate
          allowed={hasPageCreatedEvent}
          whenAllowed={<PageCreatedConfetti />}
        />
      </div>
    </MapboxAccessTokenProvider>
  );
}
