export type SubscriptionAccessInput = Readonly<{
  status: string;
  periodEnd: Date | string | null;
}>;

export const hasSubscriptionAccess = (
  subscription: SubscriptionAccessInput,
  now: number,
): boolean => {
  const status = subscription.status.toLowerCase();
  if (["active", "trialing", "paid"].includes(status)) return true;
  return (
    ["scheduled_cancel", "past_due", "unpaid"].includes(status) &&
    subscription.periodEnd !== null &&
    (subscription.periodEnd instanceof Date
      ? subscription.periodEnd.getTime()
      : new Date(subscription.periodEnd).getTime()) > now
  );
};
