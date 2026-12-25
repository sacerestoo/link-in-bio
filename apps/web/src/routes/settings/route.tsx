import type { ReactNode } from "react";
import { settingsQueries } from "@/features/settings/queries";
import { useSignOut } from "@/lib/use-sign-out";
import {
  createFileRoute,
  Link,
  Outlet,
  redirect,
  useLocation,
} from "@tanstack/react-router";
import LogOut from "lucide-react/icons/log-out";
import Settings from "lucide-react/icons/settings";
import Wallet from "lucide-react/icons/wallet";

type SettingsTab = "account" | "billing";

export const Route = createFileRoute("/settings")({
  beforeLoad: async ({ context, location }) => {
    const user = await context.queryClient.query(settingsQueries.currentUser());
    if (user === null) {
      /* oxlint-disable-next-line typescript/only-throw-error -- TanStack Router redirects use a framework sentinel. */
      throw redirect({
        to: "/sign-in",
        search: {
          redirectTo: location.pathname,
        },
      });
    }
  },
  headers: () => {
    return {
      "Cache-Control": "private, no-store",
    };
  },
  component: SettingsLayout,
});

function SettingsLayout(): ReactNode {
  const onSignOut = useSignOut();
  const pathname = useLocation({
    select: (location) => location.pathname.replace(/\/+$/u, ""),
  });
  const activeTab: SettingsTab | null =
    pathname === "/settings"
      ? "account"
      : pathname === "/settings/billing"
        ? "billing"
        : null;

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-3xl flex-col gap-6 px-4 pb-6 sm:px-6 sm:pt-6">
      <div className="flex w-full flex-col items-start gap-6 md:flex-row md:gap-4">
        <aside className="sticky top-0 flex w-full shrink-0 flex-col gap-2 self-start bg-background md:w-56">
          <nav
            aria-label="Settings navigation"
            className="-mx-4 no-scrollbar flex flex-row flex-nowrap gap-6 overflow-x-auto overflow-y-hidden border-b border-border px-4 pt-4 text-base font-medium whitespace-nowrap text-[#999999] md:mx-0 md:flex-col md:gap-2 md:overflow-visible md:border-b-0 md:px-0 md:pt-2 md:text-sm md:whitespace-normal"
          >
            <SettingsLink
              to="/settings"
              active={activeTab === "account"}
              icon={
                <Settings
                  className="size-4"
                  aria-hidden="true"
                />
              }
            >
              Account
            </SettingsLink>
            <SettingsLink
              to="/settings/billing"
              active={activeTab === "billing"}
              icon={
                <Wallet
                  className="size-4"
                  aria-hidden="true"
                />
              }
            >
              Billing
            </SettingsLink>
            <button
              type="button"
              className="flex shrink-0 items-center gap-2 pb-4 hover:text-foreground md:pb-0"
              onClick={onSignOut}
            >
              <LogOut
                className="size-4"
                aria-hidden="true"
              />
              Log out
            </button>
          </nav>
        </aside>
        <section className="flex w-full min-w-0 flex-col gap-6 md:mt-1.5 md:flex-1">
          <Outlet />
        </section>
      </div>
    </main>
  );
}

function SettingsLink({
  to,
  active,
  icon,
  children,
}: Readonly<{
  to: "/settings" | "/settings/billing";
  active: boolean;
  icon: ReactNode;
  children: ReactNode;
}>): ReactNode {
  return (
    <Link
      to={to}
      activeOptions={{ exact: true }}
      aria-current={active ? "page" : undefined}
      className={
        active
          ? "-mb-px flex shrink-0 flex-row items-center gap-2 border-b-3 border-primary pb-4 text-primary md:mb-0 md:border-b-0 md:pb-0"
          : "-mb-px flex shrink-0 flex-row items-center gap-2 border-b-3 border-transparent pb-4 hover:text-foreground md:mb-0 md:border-b-0 md:pb-0"
      }
    >
      {icon}
      {children}
    </Link>
  );
}
