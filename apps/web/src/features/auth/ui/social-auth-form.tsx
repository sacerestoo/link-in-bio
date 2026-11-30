"use client";

import type { AuthMode, AuthRouteChangeHandler } from "@/lib/auth-types";
import { useHandleConfirmation } from "@/features/auth/hooks/use-handle-confirmation";
import { useSocialSignIn } from "@/features/auth/hooks/use-social-sign-in";
import AuthPanel from "@/features/auth/ui/auth-panel";
import { useState, type ReactNode } from "react";

type SocialAuthFormProps = Readonly<{
  mode: AuthMode;
  initialHandle?: string;
  redirectTo?: string;
  onAuthRouteChange?: AuthRouteChangeHandler;
}>;

export default function SocialAuthForm({
  mode,
  initialHandle,
  redirectTo,
  onAuthRouteChange,
}: SocialAuthFormProps): ReactNode {
  const [confirmedHandle, setConfirmedHandle] = useState<string>();
  const [emailOtp, setEmailOtp] = useState<string>();
  const confirmation = useHandleConfirmation(
    initialHandle,
    redirectTo,
    onAuthRouteChange,
  );
  const { errorMessage, pendingProvider, onSignIn } = useSocialSignIn(
    confirmedHandle,
    redirectTo,
  );

  return (
    <AuthPanel
      mode={mode}
      onAuthRouteChange={onAuthRouteChange}
      initialHandle={initialHandle}
      redirectTo={redirectTo}
      confirmedHandle={confirmedHandle}
      pendingProvider={pendingProvider}
      errorMessage={errorMessage}
      emailOtp={emailOtp}
      onOtpSent={setEmailOtp}
      onUseDifferentEmail={() => {
        setEmailOtp(undefined);
      }}
      onConfirmed={(handle) => {
        setConfirmedHandle(handle);
        confirmation.onConfirmed(handle);
      }}
      onInvalidInitialHandle={confirmation.onInvalid}
      onSignIn={onSignIn}
    />
  );
}
