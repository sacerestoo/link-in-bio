import NotFound from "@/features/app-shell/ui/not-found";
import { getBentoMapAccessToken } from "@/features/bento/map.functions";
import { BentoGrid } from "@/features/bento/ui/bento-grid";
import { BentoGridView } from "@/features/bento/ui/bento-grid-view";
import { getPublicProfileRouteState } from "@/features/page/page.functions";
import {
  getProfileImageUrl,
  pageQueries,
  usePage,
} from "@/features/page/queries";
import CreateYoursLink from "@/features/page/ui/create-yours-link";
import { PageCreatedConfetti } from "@/features/page/ui/page-created-confetti";
import { PermissionGate } from "@/features/page/ui/permission-gate";
import { Profile } from "@/features/page/ui/profile";
import ProfileFooter from "@/features/page/ui/profile-footer";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { Fragment, lazy, Suspense } from "react";

const PageOwnerEditor = lazy(async () => {
  await import("react-grid-layout/css/styles.css");
  const { PageOwnerEditor: Editor } = await import("@/lib/page-owner-editor");
  return { default: Editor };
});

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
          <Suspense fallback={<BentoGrid>{null}</BentoGrid>}>
            <PageOwnerEditor
              page={page}
              mapboxAccessToken={mapboxAccessToken}
            />
          </Suspense>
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
