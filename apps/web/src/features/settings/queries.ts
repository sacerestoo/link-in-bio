import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getSettingsUser } from "./settings.functions";

export const settingsQueries = {
  all: () => ["settings"] as const,
  currentUser: () =>
    queryOptions({
      queryKey: [...settingsQueries.all(), "current-user"],
      queryFn: () => getSettingsUser(),
      retry: false,
    }),
};

export const useSettingsUser = () =>
  useSuspenseQuery(settingsQueries.currentUser());

export type SettingsUser = NonNullable<
  Awaited<ReturnType<typeof getSettingsUser>>
>;
export type BillingSession = Pick<
  SettingsUser,
  "hasAccessGranted" | "subscription"
>;
export type BillingSubscription = BillingSession["subscription"];
type BillingSessionQueryParams = Readonly<{
  monthlyProductId?: string;
  yearlyProductId?: string;
}>;

const billingSessionQueryOptions = ({
  monthlyProductId,
  yearlyProductId,
}: BillingSessionQueryParams) =>
  queryOptions({
    ...settingsQueries.currentUser(),
    select: (user) =>
      selectBillingSession(
        {
          hasAccessGranted: user?.hasAccessGranted ?? false,
          subscription: user?.subscription ?? null,
        },
        monthlyProductId,
        yearlyProductId,
      ),
    refetchOnMount: true,
    refetchOnWindowFocus: true,
  });

export const billingQueries = {
  session: billingSessionQueryOptions,
};

export const useBillingSession = (params: BillingSessionQueryParams) =>
  useSuspenseQuery(billingSessionQueryOptions(params));

function getPlanDescription(
  subscription: BillingSubscription,
  active: boolean,
  monthlyProductId?: string,
  yearlyProductId?: string,
): string {
  if (subscription === null) return "Upgrade to use full features.";

  const interval =
    subscription.productId === monthlyProductId
      ? "Monthly"
      : subscription.productId === yearlyProductId
        ? "Yearly"
        : "Pro";
  const periodEnd =
    subscription.periodEnd === null
      ? undefined
      : new Date(subscription.periodEnd);
  const formattedPeriodEnd =
    periodEnd === undefined || Number.isNaN(periodEnd.getTime())
      ? undefined
      : new Intl.DateTimeFormat("en", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }).format(periodEnd);
  const isScheduledToCancel =
    subscription.cancelAtPeriodEnd === true ||
    subscription.status === "scheduled_cancel";
  const periodDescription =
    formattedPeriodEnd === undefined
      ? "."
      : active && isScheduledToCancel
        ? ` through ${formattedPeriodEnd}.`
        : active
          ? ` · Renews ${formattedPeriodEnd}.`
          : ` · Period end: ${formattedPeriodEnd}.`;
  const planName = active
    ? interval
    : `Latest ${interval.toLowerCase()} subscription`;

  return `${planName}${periodDescription}`;
}

const selectBillingSession = (
  billing: BillingSession,
  monthlyProductId?: string,
  yearlyProductId?: string,
) => ({
  ...billing,
  planDescription: getPlanDescription(
    billing.subscription,
    billing.hasAccessGranted,
    monthlyProductId,
    yearlyProductId,
  ),
});
