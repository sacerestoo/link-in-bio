"use client";

import { Button } from "@foundly/ui/components/button";
import * as Sentry from "@sentry/react";
import { Link } from "@tanstack/react-router";
import RotateCcw from "lucide-react/icons/rotate-ccw";
import { useEffect } from "react";
import { Logo } from "./logo";

export type RootErrorProps = Readonly<{
  error: unknown;
  /* oxlint-disable-next-line codebase/callback-on-prefix -- TanStack Router calls this error callback reset. */
  reset: () => void;
}>;

export function RootError({ error, reset }: RootErrorProps) {
  useEffect(() => {
    console.error(error);
    Sentry.captureException(error);
    Sentry.logger.error("Foundly web caught a rendering error");
  }, [error]);

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 px-6 py-16">
      <div className="flex max-w-2xs flex-col items-center gap-1 text-center">
        <Logo className="mb-2 size-12" />
        <h1 className="text-base font-medium">Something went wrong</h1>
        <p className="text-[13px] text-muted-foreground">
          Please try again or go back to home.
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size={"sm"}
          className={"rounded-full"}
          onClick={reset}
        >
          <RotateCcw />
          Try again
        </Button>
        <Button
          nativeButton={false}
          variant={"secondary"}
          size={"sm"}
          className={"rounded-full py-3.5"}
          onClick={reset}
          render={<Link to="/" />}
        >
          Home
        </Button>
      </div>
    </main>
  );
}
