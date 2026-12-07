"use client";

import { isPreviewHostname } from "@/lib/preview-host";
import { Button } from "@foundly/ui/components/button";
import { useState, useSyncExternalStore } from "react";
import { signInPreviewAccount } from "../api";

const subscribeToHost = () => () => {};

export default function PreviewSignInButton() {
  const available = useSyncExternalStore(
    subscribeToHost,
    () => isPreviewHostname(window.location.hostname),
    () => false,
  );
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  if (!available) return null;
  return (
    <>
      <Button
        className="w-full"
        type="button"
        pending={pending}
        onClick={() => {
          setPending(true);
          setFailed(false);
          void (async () => {
            try {
              await signInPreviewAccount();
              window.location.assign("/preview-test");
            } catch {
              setPending(false);
              setFailed(true);
            }
          })();
        }}
      >
        Sign in with test account
      </Button>
      {failed ? (
        <p
          className="text-xs text-destructive"
          role="alert"
        >
          Could not sign in to this preview.
        </p>
      ) : null}
    </>
  );
}
