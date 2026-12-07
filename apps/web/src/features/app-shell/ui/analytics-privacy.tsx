"use client";

import { useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  isAnalyticsConsentAvailable,
  migrateLegacyAnalyticsConsent,
  openAnalyticsPreferences,
  readAnalyticsConsent,
  storeAnalyticsConsent,
  updateGoogleAnalytics,
} from "../analytics";
import { AnalyticsConsentDrawer } from "./analytics-consent-drawer";

const measurementId = "G-PJVJFC2WN6";
const consentChanged = "foundly:analytics-consent-changed";
type Choice = NonNullable<ReturnType<typeof readAnalyticsConsent>>;
type Snapshot = Choice | "undecided" | "unavailable";
let consentChannel: BroadcastChannel | undefined;

function readBrowserSnapshot(): Snapshot {
  if (!isAnalyticsConsentAvailable()) {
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

export function AnalyticsPrivacy() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const snapshot = useSyncExternalStore(
    subscribe,
    readBrowserSnapshot,
    readServerSnapshot,
  );
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const preferenceTrigger = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    function handleOpen(event: Event) {
      if (!(event.target instanceof HTMLButtonElement)) return;
      preferenceTrigger.current = event.target;
      setPreferencesOpen(true);
    }

    window.addEventListener(openAnalyticsPreferences, handleOpen);
    return () => {
      window.removeEventListener(openAnalyticsPreferences, handleOpen);
    };
  }, []);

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
    setPreferencesOpen(false);
    preferenceTrigger.current?.focus({ preventScroll: true });
    preferenceTrigger.current = null;
  }

  if (snapshot === "unavailable") return null;

  return (
    <AnalyticsConsentDrawer
      open={snapshot === "undecided" || preferencesOpen}
      focusOnOpen={preferencesOpen}
      onAllow={() => {
        selectChoice("allow");
      }}
      onDeny={() => {
        selectChoice("deny");
      }}
    />
  );
}
