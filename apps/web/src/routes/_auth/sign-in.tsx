import type { ReactElement } from "react";
import SocialAuthForm from "@/features/auth/ui/social-auth-form";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_auth/sign-in")({
  validateSearch: (search: Record<string, unknown>) => ({
    redirectTo:
      typeof search.redirectTo === "string" ? search.redirectTo : undefined,
  }),
  head: () => ({ meta: [{ title: "Sign in | Grabbin" }] }),
  component: SignInPage,
});

function SignInPage(): ReactElement {
  const { redirectTo } = Route.useSearch();
  return (
    <main className="flex min-h-svh items-center justify-center px-4 py-12">
      <SocialAuthForm
        mode="sign-in"
        redirectTo={redirectTo}
      />
    </main>
  );
}
