import type { AuthRouteChangeHandler } from "@/lib/auth-types";
import { Drawer, DrawerContent } from "@foundly/ui/components/drawer";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactElement,
} from "react";

function AuthDrawerSizeTransition({
  children,
}: Readonly<{ children: ReactElement }>): ReactElement {
  const contentRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();

  useEffect(() => {
    const content = contentRef.current;
    if (content === null) {
      return () => {};
    }

    const observer = new ResizeObserver((entries) => {
      const nextHeight = entries[0]?.contentRect.height;
      if (nextHeight !== undefined) {
        setHeight(nextHeight);
      }
    });
    observer.observe(content);
    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <div
      className="max-h-[calc(100dvh-6rem)] overflow-hidden transition-[height] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
      style={{ height }}
    >
      <div
        ref={contentRef}
        className="max-h-[calc(100dvh-6rem)] overflow-y-auto"
      >
        {children}
      </div>
    </div>
  );
}

function withoutAuthDialogState<TState extends object>(state: TState): TState {
  const nextState = { ...state };
  delete (nextState as TState & { authDialog?: unknown }).authDialog;
  return nextState;
}

type AuthRouteDialogSurfaceProps = Readonly<{
  accessibleName: string;
  authForm: ReactElement;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}>;

export function AuthRouteDialogSurface({
  accessibleName,
  authForm,
  isOpen,
  onOpenChange,
}: AuthRouteDialogSurfaceProps): ReactElement {
  return (
    <Drawer
      open={isOpen}
      overlayClassName="bg-black/20 dark:bg-black/30"
      onOpenChange={onOpenChange}
    >
      <DrawerContent
        aria-label={accessibleName}
        className="rounded-t-5xl!"
      >
        <AuthDrawerSizeTransition>{authForm}</AuthDrawerSizeTransition>
      </DrawerContent>
    </Drawer>
  );
}

export const useAuthDialogNavigation = (
  redirectTo: string | undefined,
  onClose: () => void,
): {
  currentRoute: string | undefined;
  onAuthRouteChange: AuthRouteChangeHandler;
  onOpenChange: (open: boolean) => void;
} => {
  const currentRoute = useRouterState({
    select: (state) => state.matches.at(-1)?.fullPath,
  });
  const navigate = useNavigate();
  const onAuthRouteChange = useCallback<AuthRouteChangeHandler>(
    (nextMode, nextHandle) => {
      if (currentRoute === undefined) {
        return;
      }

      void navigate({
        from: currentRoute,
        to: ".",
        params: true,
        search: true,
        state: (previous) => ({
          ...previous,
          authDialog: {
            mode: nextMode,
            handle: nextMode === "sign-up" ? nextHandle : undefined,
          },
        }),
        mask: {
          to: nextMode === "sign-in" ? "/sign-in" : "/sign-up",
          search: {
            handle: nextMode === "sign-up" ? nextHandle : undefined,
            redirectTo,
          },
          unmaskOnReload: true,
        },
        replace: true,
        resetScroll: false,
      });
    },
    [currentRoute, navigate, redirectTo],
  );
  const onOpenChange = useCallback(
    (open: boolean): void => {
      if (open || currentRoute === undefined) {
        return;
      }

      onClose();
      void navigate({
        from: currentRoute,
        to: ".",
        params: true,
        search: true,
        state: withoutAuthDialogState,
        replace: true,
        resetScroll: false,
      });
    },
    [currentRoute, navigate, onClose],
  );

  return { currentRoute, onAuthRouteChange, onOpenChange };
};
