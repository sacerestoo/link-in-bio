import NotFound from "@/features/app-shell/ui/not-found";
import { getBentoMapAccessToken } from "@/features/bento/map.functions";
import { BentoGrid } from "@/features/bento/ui/bento-grid";
import { BentoGridView } from "@/features/bento/ui/bento-grid-view";
import { usePageAutosave } from "@/features/page/hooks/use-page-autosave";
import { getPublicProfileRouteState } from "@/features/page/page.functions";
import {
  getProfileImageUrl,
  pageQueries,
  usePage,
  type ProfilePageData,
} from "@/features/page/queries";
import CreateYoursLink from "@/features/page/ui/create-yours-link";
import { PageCreatedConfetti } from "@/features/page/ui/page-created-confetti";
import { PermissionGate } from "@/features/page/ui/permission-gate";
import { Profile } from "@/features/page/ui/profile";
import { ProfileFields } from "@/features/page/ui/profile-fields";
import ProfileFooter from "@/features/page/ui/profile-footer";
import { WIDE_LAYOUT_BASE_WIDTH_REM } from "@grabbin/domain/bento-layout";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { Fragment, lazy, Suspense, useSyncExternalStore } from "react";

const BentoEditor = lazy(() =>
  import("@/features/bento/ui/bento-editor").then(
    ({ BentoEditor: Editor }) => ({
      default: Editor,
    }),
  ),
);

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

function OwnerProfile({
  page,
  mapboxAccessToken,
}: Readonly<{
  page: ProfilePageData;
  mapboxAccessToken?: string;
}>) {
  const draft = usePageAutosave(page.handle, page);
  const isWide = useSyncExternalStore(
    subscribeToWideLayout,
    isWideLayout,
    serverWideLayout,
  );

  return (
    <Fragment>
      <Profile
        handle={page.handle}
        nameBio={
          <ProfileFields
            name={draft.name}
            bio={draft.bio}
            readOnly={false}
            onNameChange={draft.setName}
            onBioChange={draft.setBio}
          />
        }
      />
      <Suspense fallback={<BentoGrid>{null}</BentoGrid>}>
        <BentoEditor
          items={draft.bento}
          mode={isWide ? "wide" : "compact"}
          mapboxAccessToken={mapboxAccessToken}
          onItemsChange={draft.setBento}
          onResolveMediaUrl={getProfileImageUrl}
        />
      </Suspense>
    </Fragment>
  );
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

  return (
    <div className="isolate flex min-h-svh w-full flex-col items-center page-wide:flex-row page-wide:items-start page-wide:justify-around page-wide:overflow-visible">
      <PermissionGate
        allowed={page.isOwner}
        whenAllowed={
          <OwnerProfile
            page={page}
            mapboxAccessToken={mapboxAccessToken}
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
          </Fragment>
        }
      />
      <ProfileFooter
        hasSession={hasSessionCookie}
        isOwner={page.isOwner}
      />
      <aside className="fixed bottom-18 left-1/2 z-40 w-max -translate-x-1/2 page-wide:hidden">
        <PermissionGate
          allowed={!page.isOwner}
          whenAllowed={<CreateYoursLink />}
        />
      </aside>
      <PermissionGate
        allowed={hasPageCreatedEvent}
        whenAllowed={<PageCreatedConfetti />}
      />
    </div>
  );
}
