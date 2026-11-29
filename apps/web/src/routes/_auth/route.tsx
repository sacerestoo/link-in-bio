import { pageQueries } from "@/features/page/queries";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_auth")({
  beforeLoad: async ({ context }) => {
    const page = await context.queryClient.query(pageQueries.myPage());

    const redirectOptions =
      page === null
        ? null
        : {
            to: "/$handle",
            params: { handle: page.handle },
            replace: true,
          };
    if (redirectOptions !== null) {
      /* oxlint-disable-next-line typescript/only-throw-error -- TanStack Router redirects use a framework sentinel. */
      throw redirect(redirectOptions);
    }
  },
  headers: () => {
    return {
      "Cache-Control": "private, no-store",
    };
  },
  component: AuthLayout,
});

function AuthLayout() {
  return <Outlet />;
}
