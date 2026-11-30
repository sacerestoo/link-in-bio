"use client";

import type { AuthMode } from "@/lib/auth-types";
import { authQueries } from "@/features/auth/queries";
import {
  AuthRouteDialogSurface,
  useAuthDialogNavigation,
} from "@/features/auth/ui/auth-route-dialog-surface";
import SocialAuthForm from "@/features/auth/ui/social-auth-form";
import { getStringSearchParam } from "@/lib/get-string-search-param";
import {
  useQuery,
  type QueryKey,
  type UseQueryOptions,
} from "@tanstack/react-query";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { overlay } from "overlay-kit";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactElement,
} from "react";

const authDrawerMediaQuery = "(max-width: 639px)";

type AuthRouteDialogProps<
  TPageData extends Readonly<{ handle: string }> | null,
  TQueryKey extends QueryKey,
> = Readonly<{
  myPageQuery: UseQueryOptions<TPageData, Error, TPageData, TQueryKey>;
}>;

function subscribeToAuthDrawerViewport(onStoreChange: () => void): () => void {
  const query = window.matchMedia(authDrawerMediaQuery);
  query.addEventListener("change", onStoreChange);
  return () => {
    query.removeEventListener("change", onStoreChange);
  };
}

function getAuthDrawerViewport(): boolean {
  return window.matchMedia(authDrawerMediaQuery).matches;
}

function getServerAuthDrawerViewport(): boolean {
  return false;
}

function useIsMobileAuthViewport(): boolean {
  return useSyncExternalStore(
    subscribeToAuthDrawerViewport,
    getAuthDrawerViewport,
    getServerAuthDrawerViewport,
  );
}

export default function AuthRouteDialog<
  TPageData extends Readonly<{ handle: string }> | null,
  TQueryKey extends QueryKey,
>({ myPageQuery }: AuthRouteDialogProps<TPageData, TQueryKey>): null {
  const maskedLocation = useLocation({
    select: (location) => location.maskedLocation,
  });
  const pathname = maskedLocation?.pathname;
  const isAuthMasked = pathname === "/sign-in" || pathname === "/sign-up";
  const myPage = useQuery(
    authQueries.maskedRoutePageQueryOptions(myPageQuery, isAuthMasked),
  );
  const handle = myPage.data?.handle;
  const navigate = useNavigate();
  const overlayId = useRef<string | undefined>(undefined);
  const unmountTimeout = useRef<number | undefined>(undefined);
  const isPageCheckResolved = myPage.data !== undefined || myPage.isError;
  const isAuthDialogEnabled =
    isAuthMasked &&
    isPageCheckResolved &&
    !myPage.isFetching &&
    (myPage.data === null || myPage.isError);
  const isMobile = useIsMobileAuthViewport();

  useEffect(() => {
    if (
      !isAuthMasked ||
      handle === undefined ||
      myPage.isFetching ||
      myPage.isError
    ) {
      return;
    }

    void navigate({
      to: "/$handle",
      params: { handle },
      replace: true,
      resetScroll: false,
    }).catch((error: unknown) => {
      console.error("Failed to redirect a signed-in user.", error);
    });
  }, [handle, isAuthMasked, myPage.isError, myPage.isFetching, navigate]);

  useEffect(() => {
    if (isAuthDialogEnabled) {
      if (unmountTimeout.current !== undefined) {
        window.clearTimeout(unmountTimeout.current);
        unmountTimeout.current = undefined;
      }
      overlayId.current ??= overlay.open((props) => (
        <AuthRouteDialogOverlay
          isOpen={props.isOpen}
          onClose={props.close}
        />
      ));
      return;
    }

    const currentOverlayId = overlayId.current;
    if (currentOverlayId === undefined) {
      return;
    }

    if (unmountTimeout.current !== undefined) {
      window.clearTimeout(unmountTimeout.current);
      unmountTimeout.current = undefined;
    }
    overlay.close(currentOverlayId);
    unmountTimeout.current = window.setTimeout(
      () => {
        overlay.unmount(currentOverlayId);
        if (overlayId.current === currentOverlayId) {
          overlayId.current = undefined;
        }
        unmountTimeout.current = undefined;
      },
      isMobile ? 500 : 200,
    );
  }, [isAuthDialogEnabled, isMobile]);

  return null;
}

function AuthRouteDialogOverlay({
  isOpen,
  onClose,
}: Readonly<{
  isOpen: boolean;
  onClose: () => void;
}>): ReactElement | null {
  const maskedLocation = useLocation({
    select: (location) => location.maskedLocation,
  });
  const isMobile = useIsMobileAuthViewport();
  const mode: AuthMode | undefined =
    maskedLocation?.pathname === "/sign-in"
      ? "sign-in"
      : maskedLocation?.pathname === "/sign-up"
        ? "sign-up"
        : undefined;
  const search = maskedLocation?.search as Record<string, unknown> | undefined;
  const handle = getStringSearchParam(search, "handle");
  const redirectTo = getStringSearchParam(search, "redirectTo");
  const [lastAuthState, setLastAuthState] = useState(() => ({
    mode,
    handle,
    redirectTo,
  }));

  if (
    mode !== undefined &&
    (lastAuthState.mode !== mode ||
      lastAuthState.handle !== handle ||
      lastAuthState.redirectTo !== redirectTo)
  ) {
    setLastAuthState({ mode, handle, redirectTo });
  }

  const authState =
    mode === undefined ? lastAuthState : { mode, handle, redirectTo };
  const { currentRoute, onAuthRouteChange, onOpenChange } =
    useAuthDialogNavigation(redirectTo, onClose);

  if (authState.mode === undefined || currentRoute === undefined) {
    return null;
  }

  const accessibleName =
    authState.mode === "sign-in" ? "Sign in" : "Create an account";
  const authForm = (
    <SocialAuthForm
      initialHandle={authState.handle}
      mode={authState.mode}
      onAuthRouteChange={onAuthRouteChange}
      redirectTo={authState.redirectTo}
    />
  );

  return (
    <AuthRouteDialogSurface
      accessibleName={accessibleName}
      authForm={authForm}
      isMobile={isMobile}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
    />
  );
}
