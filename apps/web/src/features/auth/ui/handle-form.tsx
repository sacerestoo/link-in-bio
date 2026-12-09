"use client";

import { useConfirmInitialSignupHandle } from "@/features/auth/hooks/use-confirm-initial-signup-handle";
import { useHandleAvailabilityCheck } from "@/lib/use-handle-availability-check";
import { Button } from "@foundly/ui/components/button";
import { HandleInput } from "@foundly/ui/components/handle-input";
import { useState, type ReactNode } from "react";

type HandleFormProps = Readonly<{
  initialHandle: string | undefined;
  onConfirmed: (handle: string) => void;
  onInvalidInitialHandle: () => void;
}>;

export default function HandleForm({
  initialHandle,
  onConfirmed,
  onInvalidInitialHandle,
}: HandleFormProps): ReactNode {
  const [handleInput, setHandleInput] = useState("");
  const [checkedHandle, setCheckedHandle] = useState<string>();
  const { onCheckHandle, checking, error } = useHandleAvailabilityCheck({
    handleInput,
    initialHandle,
    onCheckedHandleChange: setCheckedHandle,
  });
  useConfirmInitialSignupHandle(
    initialHandle,
    onCheckHandle,
    onConfirmed,
    onInvalidInitialHandle,
    setHandleInput,
  );
  return (
    <form
      className="mx-6 space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        onConfirmed(handleInput);
      }}
    >
      <HandleInput
        checking={checking}
        error={error}
        isValid={checkedHandle === handleInput && !checking}
        onChange={(handle) => {
          setCheckedHandle(undefined);
          setHandleInput(handle);
        }}
        value={handleInput}
      />
      <div className="text-right">
        <Button
          className="w-32! border-brand-green bg-brand-green text-base text-primary-foreground shadow-sm hover:bg-brand-green/90! hover:text-primary-foreground! focus-visible:bg-brand-green/90!"
          disabled={checking || checkedHandle !== handleInput}
          pending={checking}
          type="submit"
          variant="ghost"
          size="xl"
        >
          Create
        </Button>
      </div>
    </form>
  );
}
