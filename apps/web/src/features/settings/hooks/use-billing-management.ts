import {
  createBillingCheckout,
  createBillingPortal,
} from "@/features/settings/api";
import { useState } from "react";
import { useBillingSession } from "../queries";

type BillingAction = "upgrade" | "portal" | null;
type BillingResult = Awaited<ReturnType<typeof createBillingCheckout>>;

export type BillingManagementProps = Readonly<{
  monthlyProductId?: string;
  yearlyProductId?: string;
}>;

export const useBillingManagement = ({
  monthlyProductId,
  yearlyProductId,
}: BillingManagementProps) => {
  const checkoutReturn =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("checkout") === "success";
  const billingQuery = useBillingSession({
    monthlyProductId,
    yearlyProductId,
  });
  const billing = billingQuery.data;
  const actions = useBillingActions(monthlyProductId);
  const billingError =
    checkoutReturn && !billing.hasAccessGranted && billingQuery.error !== null
      ? getErrorMessage(billingQuery.error, "Could not load billing details.")
      : undefined;

  return {
    ...billing,
    action: actions.action,
    error: billingError ?? actions.error,
    openPortal: actions.openPortal,
    startUpgrade: actions.startUpgrade,
  };
};

const runBillingAction = async (
  action: Exclude<BillingAction, null>,
  onRequest: () => Promise<BillingResult>,
  onActionChange: (action: BillingAction) => void,
  onErrorChange: (error?: string) => void,
  fallback: string,
): Promise<void> => {
  onActionChange(action);
  onErrorChange();
  try {
    const { data, error } = await onRequest();
    if (error !== null) throw new Error(error.message);
    if (data?.url !== undefined) window.location.assign(data.url);
  } catch (cause: unknown) {
    onErrorChange(getErrorMessage(cause, fallback));
  } finally {
    onActionChange(null);
  }
};

function useBillingActions(monthlyProductId: string | undefined) {
  const [action, setAction] = useState<BillingAction>(null);
  const [error, setError] = useState<string>();

  const startUpgrade = () =>
    runBillingAction(
      "upgrade",
      () => {
        if (monthlyProductId === undefined) {
          throw new Error("Upgrade is currently unavailable.");
        }
        return createBillingCheckout(monthlyProductId);
      },
      setAction,
      (message) => {
        setError(message);
      },
      "Could not start checkout.",
    );
  const openPortal = () =>
    runBillingAction(
      "portal",
      createBillingPortal,
      setAction,
      (message) => {
        setError(message);
      },
      "Could not open billing.",
    );

  return { action, error, startUpgrade, openPortal };
}

const getErrorMessage = (cause: unknown, fallback: string): string =>
  cause instanceof Error ? cause.message : fallback;
