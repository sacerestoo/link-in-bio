import NotFound from "@/features/app-shell/ui/not-found";
import { getBentoMapAccessToken } from "@/features/bento/map.functions";
import { BentoAddToolbar } from "@/features/bento/ui/bento-add-toolbar";
import { BentoEditor } from "@/features/bento/ui/bento-editor";
import { BentoGridView } from "@/features/bento/ui/bento-grid-view";
import { getPublicProfileRouteState } from "@/features/page/page.functions";
import {
  getProfileImageUrl,
  pageQueries,
  usePage,
} from "@/features/page/queries";
import CreateYoursLink from "@/features/page/ui/create-yours-link";
import { PageCreatedConfetti } from "@/features/page/ui/page-created-confetti";
import { PageEditorSession } from "@/features/page/ui/page-editor-context";
import { PermissionGate } from "@/features/page/ui/permission-gate";
import { Profile } from "@/features/page/ui/profile";
import ProfileFooter from "@/features/page/ui/profile-footer";
import { WIDE_LAYOUT_BASE_WIDTH_REM } from "@grabbin/domain/bento-layout";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { Fragment, useSyncExternalStore } from "react";

const wideQuery = `(min-width: ${WIDE_LAYOUT_BASE_WIDTH_REM}rem)`;

function subscribeToWideLayout(onChange: () => void): () => void {
  const query = window.matchMedia(wideQuery);
  query.addEventListener("change", onChange);
  return () => {
    query.removeEventListener("change", onChange);
  };
}

function isWideLayout(): boolean {
  return window.matchMedia(wideQuery).matches;
}

function serverWideLayout(): boolean {
  return false;
}

export const Route = createFileRoute("/$handle")({
  loader: async ({ context, params }) => {
    try {
      const [routeState, mapboxAccessToken] = await Promise.all([
        getPublicProfileRouteState(),
        getBentoMapAccessToken(),
        context.queryClient.query(pageQueries.detail(params.handle)),
      ]);
      return { ...routeState, mapboxAccessToken };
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
  const isWide = useSyncExternalStore(
    subscribeToWideLayout,
    isWideLayout,
    serverWideLayout,
  );

  return (
    <div className="isolate flex min-h-svh w-full flex-col items-center page-wide:flex-row page-wide:items-start page-wide:justify-around page-wide:overflow-visible">
      <PermissionGate
        allowed={page.isOwner}
        whenAllowed={
          <PageEditorSession
            page={page}
            onRender={(draft) => (
              <Fragment>
                <Profile handle={page.handle} />
                <BentoEditor
                  items={draft.bento}
                  mode={isWide ? "wide" : "compact"}
                  mapboxAccessToken={mapboxAccessToken}
                  onItemsChange={draft.setBento}
                  onResolveMediaUrl={getProfileImageUrl}
                />
                <aside className="fixed bottom-18 left-1/2 z-40 w-max -translate-x-1/2 page-wide:bottom-8 page-wide:z-50">
                  <BentoAddToolbar
                    handle={page.handle}
                    items={draft.bento}
                    onItemsChange={draft.setBento}
                    onRegisterBentoMediaUpload={draft.registerBentoMediaUpload}
                  />
                </aside>
              </Fragment>
            )}
          />
        }
        whenDenied={
          <Fragment>
            <Profile handle={handle} />
            <BentoGridView
              items={page.bento}
              mapboxAccessToken={mapboxAccessToken}
              onResolveMediaUrl={getProfileImageUrl}
            />
            <aside className="fixed bottom-18 left-1/2 z-40 w-max -translate-x-1/2 page-wide:bottom-8 page-wide:hidden">
              <CreateYoursLink />
            </aside>
          </Fragment>
        }
      />

      <ProfileFooter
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
