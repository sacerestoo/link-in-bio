import type { ReactNode } from "react";
import { getBillingPlans } from "@/features/settings/settings.functions";
import { BillingManagement } from "@/features/settings/ui/billing-management";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/settings/billing")({
  loader: () => getBillingPlans(),
  head: () => ({ meta: [{ title: "Billing | Grabbin" }] }),
  component: BillingSettingsPage,
});

function BillingSettingsPage(): ReactNode {
  const { monthlyProductId, yearlyProductId } = Route.useLoaderData();
  return (
    <BillingManagement
      monthlyProductId={monthlyProductId}
      yearlyProductId={yearlyProductId}
    />
  );
}
