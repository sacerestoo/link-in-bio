import { api } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";
import { readJson } from "@/lib/contract";
import { sessionList, revoked } from "./contracts";

type BillingResponse = Readonly<{
  data: Readonly<{ url: string }> | null;
  error: Readonly<{ message: string }> | null;
}>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const createBillingRequest = async (
  path: string,
  body: Readonly<{ productId?: string }>,
): Promise<BillingResponse> => {
  const result = await authClient.$fetch(path, {
    method: "POST",
    body,
  });
  if (result.error !== null) {
    return {
      data: null,
      error: { message: result.error.message ?? "Billing request failed." },
    };
  }
  if (
    !isRecord(result.data) ||
    typeof result.data.url !== "string" ||
    !isBillingUrl(result.data.url)
  ) {
    return {
      data: null,
      error: { message: "Creem did not return a billing URL." },
    };
  }
  return { data: { url: result.data.url }, error: null };
};

export const updateUserName = (name: string) => authClient.updateUser({ name });

export const requestAccountDeletion = (token?: string) =>
  authClient.deleteUser({ token });

export const createBillingCheckout = (productId: string) =>
  createBillingRequest("/creem/create-checkout", { productId });

export const createBillingPortal = () =>
  createBillingRequest("/creem/create-portal", {});

const isBillingUrl = (value: string) => {
  const url = URL.parse(value);
  return (
    url !== null &&
    url.protocol === "https:" &&
    !url.username &&
    !url.password &&
    !url.port &&
    ["creem.io", "www.creem.io", "test.creem.io", "checkout.creem.io"].includes(
      url.hostname,
    )
  );
};

export const readActiveSessions = async () =>
  readJson(sessionList, await api.v1.auth.sessions.$get());
export const revokeSession = async (target: string) => {
  const response = await api.v1.auth.sessions.revoke.$post({
    json: { target },
  });
  if (response.status === 403)
    throw new Error("Log out and sign in again to end sessions.");
  if (!response.ok) throw new Error("Unable to end the session.");
  return readJson(revoked, response);
};
