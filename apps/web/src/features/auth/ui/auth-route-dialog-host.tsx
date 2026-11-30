import { useNavigate } from "@tanstack/react-router";
import { useEffect, type ReactElement } from "react";
import AuthRouteDialog from "./auth-route-dialog";

type AuthRouteDialogHostProps = Readonly<{
  page: Readonly<{ handle: string }> | null | undefined;
  isFetching: boolean;
  isError: boolean;
}>;

export function AuthRouteDialogHost({
  page,
  isFetching,
  isError,
}: AuthRouteDialogHostProps): ReactElement {
  const handle = page?.handle;
  const navigate = useNavigate();

  useEffect(() => {
    if (handle === undefined || isFetching || isError) {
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
  }, [handle, isError, isFetching, navigate]);

  const isPageCheckResolved = page !== undefined || isError;
  const isEnabled =
    isPageCheckResolved && !isFetching && (page === null || isError);

  return <AuthRouteDialog isEnabled={isEnabled} />;
}
