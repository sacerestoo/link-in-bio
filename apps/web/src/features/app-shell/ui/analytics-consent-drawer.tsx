import { Button } from "@foundly/ui/components/button";
import { Link } from "@tanstack/react-router";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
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

  const reduceMotion = useReducedMotion() ?? false;

  function restoreFocus(element: HTMLElement | null) {
    if (element && moveFocus.current) {
      moveFocus.current = false;
      element.focus();
    }
  }

  function activate(onActivate: () => void) {
    moveFocus.current = true;
    onActivate();
  }

  return (
    <>
      {!open && (
        <Button
          ref={restoreFocus}
          type="button"
          variant="outline"
          size="sm"
          className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-3 z-50 text-xs"
          onClick={() => {
            activate(onOpen);
          }}
        >
          Cookie settings
        </Button>
      )}
      <AnimatePresence initial={false}>
        {open && (
          <motion.section
            animate={{ opacity: 1, y: "0%" }}
            exit={{
              opacity: 0,
              y: reduceMotion ? "0%" : "100%",
              pointerEvents: "none",
            }}
            transition={{ duration: reduceMotion ? 0 : 0.22, ease: "easeIn" }}
            ref={restoreFocus}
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
            <AnalyticsConsentDescription />
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="secondary"
                size="xl"
                className="text-foreground"
                onClick={() => {
                  activate(onDeny);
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
                  activate(onAllow);
                }}
              >
                Allow
              </Button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}

function AnalyticsConsentDescription() {
  return (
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
  );
}
