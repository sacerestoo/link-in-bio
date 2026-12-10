"use client";

import { isCustomDomainHost } from "@/lib/custom-domain-host";
import {
  isAnalyticsConsentAvailable,
  migrateLegacyAnalyticsConsent,
  openAnalyticsPreferences,
  readAnalyticsConsent,
  storeAnalyticsConsent,
  updateGoogleAnalytics,
} from "@foundly/analytics";
import { Button } from "@foundly/ui/components/button";
import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useId, useState, useSyncExternalStore } from "react";

const measurementId = "G-PJVJFC2WN6";
const consentChanged = "foundly:analytics-consent-changed";
type Choice = NonNullable<ReturnType<typeof readAnalyticsConsent>>;
type Snapshot = Choice | "undecided" | "unavailable";
let consentChannel: BroadcastChannel | undefined;

function readBrowserSnapshot(): Snapshot {
  if (
    !isAnalyticsConsentAvailable() ||
    isCustomDomainHost(window.location.hostname)
  ) {
    return "unavailable";
  }
  return readAnalyticsConsent() ?? "undecided";
}

function readServerSnapshot(): Snapshot {
  return "unavailable";
}

function subscribe(onChange: () => void): () => void {
  if (typeof BroadcastChannel !== "undefined") {
    consentChannel ??= new BroadcastChannel(consentChanged);
    consentChannel.addEventListener("message", onChange);
  }
  window.addEventListener("focus", onChange);
  window.addEventListener("storage", onChange);
  window.addEventListener(consentChanged, onChange);
  return () => {
    consentChannel?.removeEventListener("message", onChange);
    window.removeEventListener("focus", onChange);
    window.removeEventListener("storage", onChange);
    window.removeEventListener(consentChanged, onChange);
  };
}

function subscribeToPreferenceOpens(
  onOpen: (trigger: HTMLButtonElement) => void,
): () => void {
  function handleOpen(event: Event) {
    if (event.target instanceof HTMLButtonElement) onOpen(event.target);
  }

  window.addEventListener(openAnalyticsPreferences, handleOpen);
  return () => {
    window.removeEventListener(openAnalyticsPreferences, handleOpen);
  };
}

export function AnalyticsPrivacy() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const snapshot = useSyncExternalStore(
    subscribe,
    readBrowserSnapshot,
    readServerSnapshot,
  );
  const [preferenceTrigger, setPreferenceTrigger] =
    useState<HTMLButtonElement | null>(null);
  const titleId = useId();

  useEffect(() => subscribeToPreferenceOpens(setPreferenceTrigger), []);

  useEffect(() => {
    if (readBrowserSnapshot() !== "unavailable")
      migrateLegacyAnalyticsConsent();
  }, []);

  useEffect(() => {
    if (snapshot === "unavailable") return;
    updateGoogleAnalytics(
      measurementId,
      snapshot === "undecided" ? null : snapshot,
      pathname,
    );
  }, [snapshot, pathname]);

  function selectChoice(next: Choice) {
    storeAnalyticsConsent(next);
    window.dispatchEvent(new Event(consentChanged));
    // BroadcastChannel is already scoped to the current origin.
    // oxlint-disable-next-line unicorn/require-post-message-target-origin
    consentChannel?.postMessage(null);
    preferenceTrigger?.focus({ preventScroll: true });
    setPreferenceTrigger(null);
  }

  if (snapshot !== "undecided" && preferenceTrigger === null) return null;

  return (
    <section
      ref={(element) => {
        if (preferenceTrigger !== null) element?.focus({ preventScroll: true });
      }}
      aria-labelledby={titleId}
      tabIndex={-1}
      className="fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+1rem)] z-100007 mx-auto max-h-[calc(100dvh-2rem)] max-w-96 overflow-y-auto rounded-2xl bg-background px-3 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-default sm:pb-3"
    >
      <h2
        id={titleId}
        className="text-base font-medium"
      >
        Analytics cookies
      </h2>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
        Allow Google Analytics cookies to help us measure visits. You can change
        it anytime under Manage cookie.{" "}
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
          className="text-muted-foreground"
          onClick={() => {
            selectChoice("deny");
          }}
        >
          Deny
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="xl"
          className="bg-brand-green text-background hover:bg-brand-green/90"
          onClick={() => {
            selectChoice("allow");
          }}
        >
          Allow
        </Button>
      </div>
    </section>
  );
}
