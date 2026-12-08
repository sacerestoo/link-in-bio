"use client";

import type { AuthMode } from "@/lib/auth-types";
import { getAuthCallbackURL } from "@/features/auth/auth";
import { authClient } from "@/lib/auth-client";
import { getStagingTestCredentials } from "@/lib/env";
import { Button } from "@foundly/ui/components/button";
import { useState, type ReactNode } from "react";

export default function StagingTestLoginButton({
  mode,
  redirectTo,
}: Readonly<{
  mode: AuthMode;
  redirectTo: string | undefined;
}>): ReactNode {
  const [errorMessage, setErrorMessage] = useState<string>();
  const [isPending, setIsPending] = useState(false);
  const credentials = getStagingTestCredentials();
  if (mode !== "sign-in" || credentials === undefined) return null;
  const { email, password } = credentials;

  async function onTestLogin(): Promise<void> {
    setErrorMessage(undefined);
    setIsPending(true);
    try {
      const callbackURL = getAuthCallbackURL(redirectTo ?? "/staging-test");
      const result = await authClient.signIn.email({
        email,
        password,
        callbackURL,
      });
      if (result.error !== null && result.error !== undefined) {
        setErrorMessage(
          result.error.message ??
            "Test sign-in could not start. Please try again.",
        );
        setIsPending(false);
        return;
      }
      window.location.assign(callbackURL);
    } catch {
      setErrorMessage("Test sign-in could not start. Please try again.");
      setIsPending(false);
    }
  }

  return (
    <>
      <div className="flex items-center gap-3">
        <div className="h-[0.5px] flex-1 bg-border" />
        <p className="text-[13px] text-muted-foreground/40">or</p>
        <div className="h-[0.5px] flex-1 bg-border" />
      </div>
      <Button
        aria-label="Staging test login"
        className="w-full"
        disabled={isPending}
        onClick={() => {
          void onTestLogin();
        }}
        pending={isPending}
        size="lg"
        type="button"
        variant="outline"
      >
        Staging test login
      </Button>
      {errorMessage === undefined ? null : (
        <p
          className="text-center text-xs text-destructive"
          role="alert"
        >
          {errorMessage}
        </p>
      )}
    </>
  );
}
