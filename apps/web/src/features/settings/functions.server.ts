import { createServerApiClient } from "@/lib/api-client";
import { getServerBinding, getWebEnv } from "@/lib/env.server";
import { getSessionCookie } from "@/lib/session-cookie.server";
import { DetailedError } from "hono/client";

export const loadSettingsUser = async (requestHeaders: Headers) => {
  if (getSessionCookie(requestHeaders) === null) return null;

  const serverApi = createServerApiClient(
    requestHeaders,
    await getServerBinding(),
  );
  try {
    const response = await serverApi.v1.auth.session.$get();
    return (await response.json()).user;
  } catch (error: unknown) {
    if (error instanceof DetailedError && error.statusCode === 401) return null;
    throw error;
  }
};

export const loadBillingPlans = async () => {
  const env = await getWebEnv();
  return {
    monthlyProductId: env.CREEM_PRO_MONTHLY_PRODUCT_ID,
    yearlyProductId: env.CREEM_PRO_YEARLY_PRODUCT_ID,
  };
};
