import type { ReactElement } from "react";
import SocialAuthForm from "@/features/auth/ui/social-auth-form";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_auth/sign-up")({
  validateSearch: (search: Record<string, unknown>) => ({
    handle: typeof search.handle === "string" ? search.handle : undefined,
    redirectTo:
      typeof search.redirectTo === "string" ? search.redirectTo : undefined,
  }),
  head: () => ({ meta: [{ title: "Create an account | Foundly" }] }),
  component: SignUpPage,
});

function SignUpPage(): ReactElement {
  const { handle, redirectTo } = Route.useSearch();
  return (
    <main className="flex min-h-svh items-center justify-center px-4 py-12">
      <SocialAuthForm
        initialHandle={handle}
        mode="sign-up"
        redirectTo={redirectTo}
      />
    </main>
  );
}
