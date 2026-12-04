import {
  createCreemBeforeHook,
  disabledCreemPaths,
  getCreemProductIds,
  getCreemSettings,
} from "@grabbin/subscription/creem";
import type { ServerEnv } from "./env";

export const createSubscriptionOptions = (settings: ServerEnv) => ({
  authHooks: {
    before: createCreemBeforeHook(
      getCreemProductIds(
        settings.CREEM_PRO_MONTHLY_PRODUCT_ID,
        settings.CREEM_PRO_YEARLY_PRODUCT_ID,
      ),
    ),
  },
  creem: getCreemSettings({
    apiKey: settings.CREEM_API_KEY,
    webhookSecret: settings.CREEM_WEBHOOK_SECRET,
    testMode: settings.CREEM_TEST_MODE,
    baseURL: settings.BETTER_AUTH_URL,
  }),
  disabledPaths: disabledCreemPaths,
});
