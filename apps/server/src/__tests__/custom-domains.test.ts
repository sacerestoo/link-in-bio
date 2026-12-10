import {
  beginCustomDomainDisconnect,
  claimCustomDomainRefresh,
  findCustomDomain,
  reserveCustomDomain,
  saveCustomDomainProviderId,
  setCustomDomainStatus,
  deleteCustomDomain,
} from "@foundly/db/repositories/custom-domains";
import { findOwnedPageId } from "@foundly/db/repositories/page";
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";
import app from "../app";

const getSession = vi.hoisted(() => vi.fn());
vi.mock("../auth", () => ({ getAuth: () => ({ api: { getSession } }) }));
vi.mock("@foundly/db", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  createDatabase: vi.fn(() => ({})),
}));
vi.mock("@foundly/db/repositories/page", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  findOwnedPageId: vi.fn(),
}));
vi.mock("@foundly/db/repositories/custom-domains", () => ({
  findCustomDomain: vi.fn(),
  reserveCustomDomain: vi.fn(),
  saveCustomDomainProviderId: vi.fn(),
  setCustomDomainStatus: vi.fn(),
  claimCustomDomainRefresh: vi.fn(),
  beginCustomDomainDisconnect: vi.fn(),
  deleteCustomDomain: vi.fn(),
}));

const hostname = "me.example.com";
const target = "domains.foundly.cc";
const url = "/v1/pages/wooky/custom-domain";
const record = {
  id: "record-id",
  hostname,
  cloudflareHostnameId: "external-id",
  status: "pending" as const,
};
const bindings = {
  HYPERDRIVE: { connectionString: "test" },
  BETTER_AUTH_URL: "https://foundly.cc",
  BETTER_AUTH_SECRET: "x".repeat(32),
  CUSTOM_DOMAIN_CLOUDFLARE_ZONE_ID: "test-zone",
  CUSTOM_DOMAIN_CLOUDFLARE_API_TOKEN: "test-token",
};
const makeRequest = (
  method: string,
  {
    path = "",
    body,
    origin,
  }: {
    path?: string;
    body?: unknown;
    origin?: string;
  } = {},
) =>
  app.request(
    url + path,
    {
      method,
      headers: {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(origin === undefined ? {} : { Origin: origin }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    },
    bindings,
  );
const connect = (input = hostname) =>
  makeRequest("POST", { body: { hostname: input } });
const dnsResponse = (pointsToFoundly: boolean) =>
  Response.json({
    Status: 0,
    Answer: pointsToFoundly
      ? [{ name: "ME.example.com.", type: 5, data: target + "." }]
      : [],
  });
const cfResponse = (sslStatus = "active") =>
  Response.json({
    success: true,
    result: {
      id: record.cloudflareHostnameId,
      hostname,
      status: "active",
      ssl: { status: sslStatus },
    },
  });
const onFetch = vi.fn<typeof fetch>();
const usePro = (hasAccessGranted: boolean) =>
  getSession.mockResolvedValue({ user: { id: "owner", hasAccessGranted } });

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

it("requires the page owner and never contacts Cloudflare for another page", async () => {
  vi.mocked(findOwnedPageId).mockReset();
  expect((await connect()).status).toBe(404);
  expect(findOwnedPageId).toHaveBeenCalledOnce();
  expect(onFetch).not.toHaveBeenCalled();
});

it("rejects unauthenticated users", async () => {
  getSession.mockResolvedValue(null);
  expect((await makeRequest("GET")).status).toBe(401);
  expect(findOwnedPageId).not.toHaveBeenCalled();
});

it("does not let a free account connect a domain", async () => {
  usePro(false);
  expect((await connect()).status).toBe(403);
  expect(onFetch).not.toHaveBeenCalled();
});

it("rejects a different browser origin before performing mutations", async () => {
  expect(
    (await makeRequest("DELETE", { origin: "https://other.example" })).status,
  ).toBe(403);
  expect(beginCustomDomainDisconnect).not.toHaveBeenCalled();
});

it("validates an apex and reserves the normalized hostname before sending the Cloudflare request", async () => {
  expect((await connect("example.com")).status).toBe(400);
  onFetch
    .mockResolvedValueOnce(dnsResponse(false))
    .mockImplementationOnce(() => {
      expect(reserveCustomDomain).toHaveBeenCalledWith(
        expect.anything(),
        "page-id",
        hostname,
      );
      return Promise.resolve(cfResponse());
    });
  const response = await connect(" ME.EXAMPLE.COM. ");
  expect(response.status).toBe(201);
  expect(await response.json()).toMatchObject({
    cnameTarget: target,
    domain: { hostname, status: "pending" },
  });
  expect(saveCustomDomainProviderId).toHaveBeenCalledWith(
    expect.anything(),
    record.id,
    record.cloudflareHostnameId,
  );
});

it("does not attach a dangling CNAME that already points to Foundly", async () => {
  onFetch.mockResolvedValueOnce(dnsResponse(true));
  expect((await connect()).status).toBe(409);
  expect(reserveCustomDomain).not.toHaveBeenCalled();
  expect(onFetch).toHaveBeenCalledOnce();
});

it("returns a conflict if the DB already reserved the page or hostname", async () => {
  vi.mocked(reserveCustomDomain).mockReset();
  onFetch.mockResolvedValueOnce(dnsResponse(false));
  expect((await connect()).status).toBe(409);
  expect(onFetch).toHaveBeenCalledOnce();
});

it.each([
  { dns: false, ssl: "active", expected: "pending" },
  { dns: true, ssl: "pending_validation", expected: "pending" },
  { dns: true, ssl: "active", expected: "active" },
] as const)(
  "combines Cloudflare and DNS checks ($dns, $ssl)",
  async ({ dns, ssl, expected }) => {
    vi.mocked(findCustomDomain)
      .mockResolvedValueOnce(record)
      .mockResolvedValueOnce({
        ...record,
        status: expected,
      });
    onFetch
      .mockResolvedValueOnce(cfResponse(ssl))
      .mockResolvedValueOnce(dnsResponse(dns));
    const response = await makeRequest("GET");
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      domain: { status: expected, dnsReady: dns },
    });
    expect(setCustomDomainStatus).toHaveBeenCalledTimes(
      expected === "active" ? 1 : 0,
    );
  },
);

it("does not discard a reservation if the registration result is unknown", async () => {
  onFetch
    .mockResolvedValueOnce(dnsResponse(false))
    .mockRejectedValueOnce(new Error("Timeout"));
  expect((await connect()).status).toBe(503);
  expect(deleteCustomDomain).not.toHaveBeenCalled();
});

it("releases a pending reservation after a definite Cloudflare rejection", async () => {
  onFetch
    .mockResolvedValueOnce(dnsResponse(false))
    .mockResolvedValueOnce(
      Response.json(
        { success: false, errors: [{ code: 1406 }] },
        { status: 400 },
      ),
    );
  expect((await connect()).status).toBe(503);
  expect(deleteCustomDomain).toHaveBeenCalledWith(
    expect.anything(),
    record.id,
    "pending",
  );
});

it("does not activate a hostname when a disconnect won the race", async () => {
  vi.mocked(findCustomDomain)
    .mockResolvedValueOnce(record)
    .mockResolvedValueOnce({ ...record, status: "disconnecting" });
  vi.mocked(setCustomDomainStatus).mockResolvedValue(false);
  onFetch
    .mockResolvedValueOnce(cfResponse())
    .mockResolvedValueOnce(dnsResponse(true));
  const response = await makeRequest("GET");
  expect(await response.json()).toMatchObject({
    domain: { status: "disconnecting", dnsReady: null },
  });
  expect(response.headers.get("Cache-Control")).toBe("no-store");
});

it("does not change stored status when the resolver is unavailable", async () => {
  vi.mocked(findCustomDomain).mockResolvedValue({
    ...record,
    status: "active",
  });
  onFetch
    .mockResolvedValueOnce(cfResponse())
    .mockResolvedValueOnce(Response.json({ Status: 2 }));
  expect((await makeRequest("GET")).status).toBe(503);
  expect(setCustomDomainStatus).not.toHaveBeenCalled();
});

it("throttles manual rechecks before calling Cloudflare", async () => {
  vi.mocked(findCustomDomain).mockResolvedValue(record);
  vi.mocked(claimCustomDomainRefresh).mockResolvedValue(false);
  const response = await makeRequest("POST", { path: "/check" });
  expect(response.status).toBe(429);
  expect(response.headers.get("Retry-After")).toBe("30");
  expect(onFetch).not.toHaveBeenCalled();
});

it("uses PATCH for a manual recheck", async () => {
  vi.mocked(findCustomDomain).mockResolvedValue(record);
  onFetch
    .mockResolvedValueOnce(cfResponse())
    .mockResolvedValueOnce(dnsResponse(true));
  expect((await makeRequest("POST", { path: "/check" })).status).toBe(200);
  expect(onFetch).toHaveBeenCalledWith(
    expect.stringContaining("/custom_hostnames/external-id"),
    expect.objectContaining({ method: "PATCH" }),
  );
});

it("lets a former Pro owner disconnect, and preserves disconnecting if Cloudflare fails", async () => {
  usePro(false);
  vi.mocked(beginCustomDomainDisconnect).mockResolvedValue({
    ...record,
    status: "disconnecting",
  });
  onFetch
    .mockImplementationOnce(() => {
      expect(beginCustomDomainDisconnect).toHaveBeenCalledWith(
        expect.anything(),
        "page-id",
      );
      return Promise.resolve(
        Response.json({ success: false }, { status: 503 }),
      );
    })
    .mockResolvedValueOnce(Response.json({ success: true }));
  expect((await makeRequest("DELETE")).status).toBe(503);
  expect(deleteCustomDomain).not.toHaveBeenCalled();
  expect((await makeRequest("DELETE")).status).toBe(204);
  expect(deleteCustomDomain).toHaveBeenCalledWith(
    expect.anything(),
    record.id,
    "disconnecting",
  );
});
