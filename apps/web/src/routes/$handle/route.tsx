import NotFound from "@/features/app-shell/ui/not-found";
import { getPublicProfileRouteState } from "@/features/page/page.functions";
import { pageQueries, usePage } from "@/features/page/queries";
import CreateYoursLink from "@/features/page/ui/create-yours-link";
import { PageCreatedConfetti } from "@/features/page/ui/page-created-confetti";
import { PermissionGate } from "@/features/page/ui/permission-gate";
import { Profile } from "@/features/page/ui/profile";
import ProfileFooter from "@/features/page/ui/profile-footer";
import { createFileRoute, notFound } from "@tanstack/react-router";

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
  const { hasPageCreatedEvent, hasSessionCookie } = Route.useLoaderData();
  const { data: page } = usePage(handle);

  return (
    <div className="flex min-h-svh flex-col">
      <Profile handle={handle} />
      <div
        aria-hidden="true"
        className="min-h-0 flex-1 page-wide:hidden"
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
