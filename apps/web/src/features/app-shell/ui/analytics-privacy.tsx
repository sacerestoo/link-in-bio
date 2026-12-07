"use client";

import { useRouterState } from "@tanstack/react-router";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  migrateLegacyAnalyticsConsent,
  readAnalyticsConsent,
  storeAnalyticsConsent,
  updateGoogleAnalytics,
} from "../analytics";
import { AnalyticsConsentDrawer } from "./analytics-consent-drawer";

const measurementId = "G-PJVJFC2WN6";
const consentChanged = "foundly:analytics-consent-changed";
const previewAndProductionHosts = new Set([
  "foundly.cc",
  "staging.foundly.cc",
  "localhost",
  "127.0.0.1",
]);
type Choice = NonNullable<ReturnType<typeof readAnalyticsConsent>>;
type Snapshot = Choice | "undecided" | "unavailable";
let consentChannel: BroadcastChannel | undefined;

function readBrowserSnapshot(): Snapshot {
  const { hostname } = window.location;
  if (!previewAndProductionHosts.has(hostname)) {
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

  if (snapshot === "unavailable") return null;

  function selectChoice(next: Choice) {
    storeAnalyticsConsent(next);
    window.dispatchEvent(new Event(consentChanged));
    // BroadcastChannel is already scoped to the current origin.
    // oxlint-disable-next-line unicorn/require-post-message-target-origin
    consentChannel?.postMessage(null);
    setPreferencesOpen(false);
  }

  return (
    <AnalyticsConsentDrawer
      open={snapshot === "undecided" || preferencesOpen}
      onAllow={() => {
        selectChoice("allow");
      }}
      onDeny={() => {
        selectChoice("deny");
      }}
      onOpen={() => {
        setPreferencesOpen(true);
      }}
    />
  );
}
