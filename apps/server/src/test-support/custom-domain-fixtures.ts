import type * as DomainRepository from "@foundly/db/repositories/custom-domains";
import type * as PageRepository from "@foundly/db/repositories/page";
import { afterEach, beforeEach, vi } from "vite-plus/test";
import app from "../app";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  findOwnedPageId: vi.fn<typeof PageRepository.findOwnedPageId>(),
  domains: {
    findCustomDomain: vi.fn<typeof DomainRepository.findCustomDomain>(),
    reserveCustomDomain: vi.fn<typeof DomainRepository.reserveCustomDomain>(),
    saveCustomDomainProviderId:
      vi.fn<typeof DomainRepository.saveCustomDomainProviderId>(),
    setCustomDomainStatus:
      vi.fn<typeof DomainRepository.setCustomDomainStatus>(),
    claimCustomDomainRefresh:
      vi.fn<typeof DomainRepository.claimCustomDomainRefresh>(),
    beginCustomDomainDisconnect:
      vi.fn<typeof DomainRepository.beginCustomDomainDisconnect>(),
    deleteCustomDomain: vi.fn<typeof DomainRepository.deleteCustomDomain>(),
  },
}));
vi.mock("../auth", () => ({
  getAuth: () => ({ api: { getSession: mocks.getSession } }),
}));
vi.mock("@foundly/db", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  createDatabase: vi.fn(() => ({})),
}));
vi.mock("@foundly/db/repositories/page", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  findOwnedPageId: mocks.findOwnedPageId,
}));
vi.mock("@foundly/db/repositories/custom-domains", () => mocks.domains);

export const { findOwnedPageId } = mocks;
export const {
  beginCustomDomainDisconnect,
  claimCustomDomainRefresh,
  deleteCustomDomain,
  findCustomDomain,
  reserveCustomDomain,
  saveCustomDomainProviderId,
  setCustomDomainStatus,
} = mocks.domains;

export const hostname = "me.example.com";
export const target = "domains.foundly.cc";
const url = "/v1/pages/wooky/custom-domain";
export const record = {
  id: "record-id",
  hostname,
  cloudflareHostnameId: "external-id",
  status: "pending" as const,
  createdAt: new Date("2026-12-10T08:00:00.321Z"),
};
const bindings = {
  HYPERDRIVE: { connectionString: "test" },
  BETTER_AUTH_URL: "https://foundly.cc",
  BETTER_AUTH_SECRET: "x".repeat(32),
  CUSTOM_DOMAIN_CLOUDFLARE_ZONE_ID: "test-zone",
  CUSTOM_DOMAIN_CLOUDFLARE_API_TOKEN: "test-token",
};
export const makeRequest = (
  method: string,
  {
    path = "",
    body,
    origin = method === "GET" ? null : bindings.BETTER_AUTH_URL,
  }: {
    path?: string;
    body?: unknown;
    origin?: string | null;
  } = {},
) =>
  app.request(
    url + path,
    {
      method,
      headers: {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(origin === null ? {} : { Origin: origin }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    },
    bindings,
  );
export const connect = (input = hostname) =>
  makeRequest("POST", { body: { hostname: input } });
export const dnsResponse = (pointsToFoundly: boolean) =>
  Response.json({
    Status: 0,
    Answer: pointsToFoundly
      ? [{ name: "ME.example.com.", type: 5, data: target + "." }]
      : [],
  });
export const cfResponse = (sslStatus = "active") =>
  Response.json({
    success: true,
    result: {
      id: record.cloudflareHostnameId,
      hostname,
      status: "active",
      ssl: { status: sslStatus },
    },
  });
export const cfListResponse = (createdAt?: string) =>
  Response.json({
    success: true,
    result:
      createdAt === undefined
        ? []
        : [
            {
              id: record.cloudflareHostnameId,
              hostname,
              created_at: createdAt,
            },
          ],
  });
export const txtResponse = (value?: string) =>
  Response.json({
    Status: 0,
    Answer:
      value === undefined
        ? []
        : [
            {
              type: 16,
              name: "_foundly.me.example.com.",
              data: `"${value}"`,
            },
          ],
  });
export const unresolved = { ...record, cloudflareHostnameId: null };
export const check = () => makeRequest("POST", { path: "/check" });

export const onFetch = vi.fn<typeof globalThis.fetch>();
export const signOut = () => mocks.getSession.mockResolvedValue(null);
export const usePro = (hasAccessGranted: boolean) =>
  mocks.getSession.mockResolvedValue({
    user: { id: "owner", hasAccessGranted },
  });

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", onFetch);
  usePro(true);
  vi.mocked(findOwnedPageId).mockResolvedValue("page-id");
  vi.mocked(reserveCustomDomain).mockResolvedValue("record-id");
  vi.mocked(saveCustomDomainProviderId).mockResolvedValue(true);
  vi.mocked(setCustomDomainStatus).mockResolvedValue(true);
  vi.mocked(claimCustomDomainRefresh).mockResolvedValue(true);
});

afterEach(() => vi.unstubAllGlobals());
