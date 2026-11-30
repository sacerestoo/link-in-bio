import { useNavigate } from "@tanstack/react-router";
import { useEffect, type ReactElement } from "react";
import AuthRouteDialog from "./auth-route-dialog";

type AuthRouteDialogHostProps = Readonly<{
  isAuthMasked: boolean;
  page: Readonly<{ handle: string }> | null | undefined;
  isFetching: boolean;
  isError: boolean;
}>;

export function AuthRouteDialogHost({
  isAuthMasked,
  page,
  isFetching,
  isError,
}: AuthRouteDialogHostProps): ReactElement {
  const handle = page?.handle;
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthMasked || handle === undefined || isFetching || isError) {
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
  }, [handle, isAuthMasked, isError, isFetching, navigate]);

  const isPageCheckResolved = page !== undefined || isError;
  const isEnabled =
    isAuthMasked &&
    isPageCheckResolved &&
    !isFetching &&
    (page === null || isError);

  return <AuthRouteDialog isEnabled={isEnabled} />;
}
