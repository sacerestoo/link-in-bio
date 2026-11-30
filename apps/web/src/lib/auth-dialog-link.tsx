import type { AuthMode } from "@/lib/auth-types";
import type { MouseEvent, ReactElement, ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";

type AuthDialogLinkProps = Readonly<{
  className?: string;
  children?: ReactNode;
  mode?: AuthMode;
}>;

export default function AuthDialogLink({
  className,
  children,
  mode = "sign-in",
}: AuthDialogLinkProps): ReactElement {
  const navigate = useNavigate();
  const authPath = mode === "sign-in" ? "/sign-in" : "/sign-up";

  const onClick = (event: MouseEvent<HTMLAnchorElement>): void => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    event.preventDefault();
    void navigate({
      to: ".",
      params: true,
      search: true,
      state: (previous) => ({
        ...previous,
        authDialog: { mode },
      }),
      mask: {
        to: authPath,
        search: { redirectTo: undefined },
        unmaskOnReload: true,
      },
      resetScroll: false,
    });
  };

  return (
    <Link
      to="."
      params
      search
      mask={{
        to: authPath,
        search: { redirectTo: undefined },
        unmaskOnReload: true,
      }}
      preload={false}
      resetScroll={false}
      onClick={onClick}
      className={className}
    >
      {children}
    </Link>
  );
}
