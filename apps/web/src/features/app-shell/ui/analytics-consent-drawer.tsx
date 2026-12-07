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
      className="fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+1rem)] z-100007 mx-auto max-h-[calc(100dvh-2rem)] max-w-sm overflow-y-auto rounded-2xl border border-border bg-background px-5 py-4 shadow-xl"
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
        Allow Google Analytics cookies to help us measure visits. You can change
        this anytime in Cookie settings.{" "}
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
