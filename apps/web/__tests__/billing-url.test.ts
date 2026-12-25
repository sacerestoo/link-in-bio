import {
  createBillingCheckout,
  createBillingPortal,
} from "@/features/settings/api";
import { it, expect, vi } from "vite-plus/test";
const { request } = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock("@/lib/auth-client", () => ({ authClient: { $fetch: request } }));
it.each([
  "https://www.creem.io/checkout",
  "https://creem.io/portal",
  "https://test.creem.io/checkout",
])("accepts billing links to %s", async (url) => {
  request.mockResolvedValue({ data: { url }, error: null });
  expect((await createBillingCheckout("product")).data?.url).toBe(url);
});
it.each([
  "http://creem.io",
  "https://other.example",
  "https://creem.io.other.example",
  "https://user@creem.io",
  "https://creem.io:8443",
  "/relative",
])("rejects unsafe billing destinations in both flows %s", async (url) => {
  request.mockResolvedValue({ data: { url }, error: null });
  expect((await createBillingCheckout("product")).data).toBeNull();
  expect((await createBillingPortal()).data).toBeNull();
});
