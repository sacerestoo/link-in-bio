import { describe, expect, it } from "vite-plus/test";
import { hasSubscriptionAccess } from "../entitlement";

const now = Date.parse("2026-12-10T00:00:00Z");
const future = new Date(now + 1);

describe("hasSubscriptionAccess", () => {
  it.each(["active", "trialing", "PAID"])(
    "grants access for %s without an end date",
    (status) => {
      expect(hasSubscriptionAccess({ status, periodEnd: null }, now)).toBe(
        true,
      );
    },
  );

  it.each(["scheduled_cancel", "past_due", "unpaid"])(
    "grants access for %s only before the paid period ends",
    (status) => {
      expect(hasSubscriptionAccess({ status, periodEnd: future }, now)).toBe(
        true,
      );
      expect(
        hasSubscriptionAccess({ status, periodEnd: future.toISOString() }, now),
      ).toBe(true);
      for (const periodEnd of [
        new Date(now),
        new Date(now - 1),
        null,
        "invalid",
      ]) {
        expect(hasSubscriptionAccess({ status, periodEnd }, now)).toBe(false);
      }
    },
  );

  it.each(["canceled", "expired", "paused", "pending", "unknown"])(
    "denies access for %s even with a future end date",
    (status) => {
      expect(hasSubscriptionAccess({ status, periodEnd: future }, now)).toBe(
        false,
      );
    },
  );
});
