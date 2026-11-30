import type { AuthRouteChangeHandler } from "@/lib/auth-types";
import { useNavigate } from "@tanstack/react-router";
import { useCallback } from "react";

export const useHandleConfirmation = (
  initialHandle: string | undefined,
  redirectTo: string | undefined,
  onAuthRouteChange: AuthRouteChangeHandler | undefined,
): {
  onConfirmed: (handle: string) => void;
  onInvalid: () => void;
} => {
  const navigate = useNavigate();
  const onConfirmed = useCallback(
    (handle: string) => {
      if (initialHandle !== handle) {
        if (onAuthRouteChange !== undefined) {
          onAuthRouteChange("sign-up", handle);
          return;
        }
        void navigate({
          to: "/sign-up",
          search: { handle, redirectTo },
          replace: true,
          resetScroll: false,
        });
      }
    },
    [initialHandle, navigate, onAuthRouteChange, redirectTo],
  );
  const onInvalid = useCallback(() => {
    if (onAuthRouteChange !== undefined) {
      onAuthRouteChange("sign-up");
      return;
    }
    void navigate({
      to: "/sign-up",
      search: { handle: undefined, redirectTo },
      replace: true,
      resetScroll: false,
    });
  }, [navigate, onAuthRouteChange, redirectTo]);

  return { onConfirmed, onInvalid };
};
