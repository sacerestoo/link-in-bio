export type SubscriptionAccessInput = Readonly<{
  status: string;
  periodEnd: Date | string | null;
}>;

export const subscriptionAccessStatuses: Readonly<{
  unconditional: readonly string[];
  withinPaidPeriod: readonly string[];
}> = {
  unconditional: ["active", "trialing", "paid"],
  withinPaidPeriod: ["scheduled_cancel", "past_due", "unpaid"],
};

export const hasSubscriptionAccess = (
  subscription: SubscriptionAccessInput,
  now: number,
): boolean => {
  const status = subscription.status.toLowerCase();
  if (subscriptionAccessStatuses.unconditional.includes(status)) return true;
  return (
    subscriptionAccessStatuses.withinPaidPeriod.includes(status) &&
    subscription.periodEnd !== null &&
    (subscription.periodEnd instanceof Date
      ? subscription.periodEnd.getTime()
      : new Date(subscription.periodEnd).getTime()) > now
  );
};
