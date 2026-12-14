"use client";

import { sentryPrivacyOptions } from "@foundly/shared/observability";
import {
  DrawerIndent,
  DrawerIndentBackground,
  DrawerProvider,
} from "@foundly/ui/components/drawer";
import { Toaster } from "@foundly/ui/components/toast";
import * as Sentry from "@sentry/react";
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { OverlayProvider } from "overlay-kit";
import { useEffect, type ReactNode } from "react";

function initializeSentry(): void {
  Sentry.init({
    dsn: import.meta.env.VITE_SENTRY_DSN,
    environment: import.meta.env.VITE_SENTRY_ENVIRONMENT ?? "development",
    release: import.meta.env.VITE_SENTRY_RELEASE,
    tracesSampleRate: 0.1,
    ...sentryPrivacyOptions,
  });
}

export function Providers({
  children,
  queryClient,
  enableMonitoring = true,
}: {
  children: ReactNode;
  queryClient: QueryClient;
  enableMonitoring?: boolean;
}): ReactNode {
  useEffect(() => {
    if (enableMonitoring) initializeSentry();
  }, [enableMonitoring]);
  return (
    <DrawerProvider>
      <div className="drawer-indent-root">
        <DrawerIndentBackground className="drawer-indent-background" />
        <DrawerIndent className="drawer-indent data-active:overflow-clip">
          <QueryClientProvider client={queryClient}>
            <OverlayProvider>
              <Toaster>{children}</Toaster>
            </OverlayProvider>
          </QueryClientProvider>
        </DrawerIndent>
      </div>
    </DrawerProvider>
  );
}
