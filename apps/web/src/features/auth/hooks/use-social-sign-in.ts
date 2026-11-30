import { signInWithSocial, type SocialProvider } from "@/features/auth/auth";
import { useState } from "react";

export const useSocialSignIn = (
  handle: string | undefined,
  redirectTo: string | undefined,
): {
  errorMessage: string | undefined;
  pendingProvider: SocialProvider | undefined;
  onSignIn: (provider: SocialProvider) => void;
} => {
  const [pendingProvider, setPendingProvider] = useState<SocialProvider>();
  const [errorMessage, setErrorMessage] = useState<string>();

  function onSignIn(provider: SocialProvider): void {
    setErrorMessage(undefined);
    setPendingProvider(provider);
    void signInWithSocial(provider, handle, redirectTo)
      .then((result) => {
        if (result.error !== null && result.error !== undefined) {
          setErrorMessage(
            result.error.message ??
              "Sign-in could not start. Please try again.",
          );
          setPendingProvider(undefined);
        }
        return result;
      })
      .catch(() => {
        setErrorMessage("Sign-in could not start. Please try again.");
        setPendingProvider(undefined);
      });
  }

  return { errorMessage, pendingProvider, onSignIn };
};
