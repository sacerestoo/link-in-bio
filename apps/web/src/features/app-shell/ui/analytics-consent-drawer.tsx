import { Button } from "@foundly/ui/components/button";
import { Link } from "@tanstack/react-router";
import { useId, useRef } from "react";

interface AnalyticsConsentDrawerProps {
  open: boolean;
  onAllow: () => void;
  onDeny: () => void;
  onOpen: () => void;
}

export function AnalyticsConsentDrawer({
  open,
  onAllow,
  onDeny,
  onOpen,
}: Readonly<AnalyticsConsentDrawerProps>) {
  const titleId = useId();
  const moveFocus = useRef(false);

  if (!open) {
    return (
      <Button
        ref={(element) => {
          if (element && moveFocus.current) {
            moveFocus.current = false;
            element.focus();
          }
        }}
        type="button"
        variant="outline"
        size="sm"
        className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-3 z-50 text-xs"
        onClick={() => {
          moveFocus.current = true;
          onOpen();
        }}
      >
        Cookie settings
      </Button>
    );
  }

  return (
    <section
      ref={(element) => {
        if (element && moveFocus.current) {
          moveFocus.current = false;
          element.focus();
        }
      }}
      aria-labelledby={titleId}
      tabIndex={-1}
      className="fixed inset-x-0 bottom-0 z-100007 max-h-dvh overflow-y-auto rounded-t-2xl border border-border bg-background px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-xl sm:inset-x-auto sm:bottom-4 sm:left-4 sm:w-96 sm:rounded-2xl sm:pb-4"
    >
      <div
        aria-hidden="true"
        className="mx-auto mb-3 h-1 w-8 rounded-full bg-border sm:hidden"
      />
      <h2
        id={titleId}
        className="text-base font-semibold"
      >
        Analytics cookies
      </h2>
      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
        With your permission, Google Analytics uses cookies to help us
        understand how Foundly is used. You can change your choice anytime in
        Cookie settings.{" "}
        <Link
          to="/privacy"
          className="text-foreground underline underline-offset-4"
        >
          Privacy policy
        </Link>
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant="secondary"
          size="xl"
          className="text-foreground"
          onClick={() => {
            moveFocus.current = true;
            onDeny();
          }}
        >
          Deny
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="xl"
          className="text-foreground"
          onClick={() => {
            moveFocus.current = true;
            onAllow();
          }}
        >
          Allow
        </Button>
      </div>
    </section>
  );
}
