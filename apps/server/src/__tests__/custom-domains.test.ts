import { expect, it, vi } from "vite-plus/test";
import {
  cfListResponse,
  cfResponse,
  connect,
  dnsResponse,
  hostname,
  makeRequest,
  record,
  target,
  onFetch,
  signOut,
  usePro,
  beginCustomDomainDisconnect,
  claimCustomDomainRefresh,
  findCustomDomain,
  reserveCustomDomain,
  saveCustomDomainProviderId,
  setCustomDomainStatus,
  deleteCustomDomain,
  findOwnedPageId,
} from "../test-support/custom-domain-fixtures";

it("requires the page owner and never contacts Cloudflare for another page", async () => {
  vi.mocked(findOwnedPageId).mockReset();
  expect((await connect()).status).toBe(404);
  expect(findOwnedPageId).toHaveBeenCalledOnce();
  expect(onFetch).not.toHaveBeenCalled();
});

it("rejects unauthenticated users", async () => {
  signOut();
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
    .mockResolvedValueOnce(dnsResponse(false))
    .mockResolvedValueOnce(cfListResponse())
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

it("does not miss a dangling CNAME when Cloudflare DNS has a cached negative answer", async () => {
  onFetch
    .mockResolvedValueOnce(Response.json({ Status: 3 }))
    .mockResolvedValueOnce(dnsResponse(true));
  expect((await connect()).status).toBe(409);
  expect(reserveCustomDomain).not.toHaveBeenCalled();
  expect(onFetch).toHaveBeenCalledTimes(2);
});

it("checks DNS without following redirects", async () => {
  onFetch.mockResolvedValueOnce(
    new Response(null, {
      status: 302,
      headers: { Location: "https://example.com" },
    }),
  );
  expect((await connect()).status).toBe(503);
  expect(onFetch).toHaveBeenCalledOnce();
  expect(onFetch).toHaveBeenCalledWith(
    expect.stringContaining("https://cloudflare-dns.com/dns-query"),
    expect.objectContaining({ redirect: "manual" }),
  );
  expect(reserveCustomDomain).not.toHaveBeenCalled();
});

it("returns a conflict if the DB already reserved the page or hostname", async () => {
  vi.mocked(reserveCustomDomain).mockReset();
  onFetch
    .mockResolvedValueOnce(dnsResponse(false))
    .mockResolvedValueOnce(dnsResponse(false));
  expect((await connect()).status).toBe(409);
  expect(onFetch).toHaveBeenCalledTimes(2);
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
      .mockResolvedValueOnce(dnsResponse(dns))
      .mockResolvedValueOnce(dns ? cfResponse(ssl) : dnsResponse(false));
    const response = await makeRequest("GET");
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      domain: {
        status: expected,
        dnsReady: dns,
        cloudflareReady: dns ? ssl === "active" : null,
      },
    });
    expect(setCustomDomainStatus).toHaveBeenCalledTimes(
      expected === "active" ? 1 : 0,
    );
    if (!dns)
      expect(onFetch).not.toHaveBeenCalledWith(
        expect.stringContaining("/custom_hostnames"),
        expect.anything(),
      );
  },
);

it("accepts the exact CNAME from Google when Cloudflare DNS still reports NXDOMAIN", async () => {
  vi.mocked(findCustomDomain)
    .mockResolvedValueOnce(record)
    .mockResolvedValueOnce({ ...record, status: "active" });
  onFetch
    .mockResolvedValueOnce(Response.json({ Status: 3 }))
    .mockResolvedValueOnce(dnsResponse(true))
    .mockResolvedValueOnce(cfResponse());

  const response = await makeRequest("POST", { path: "/check" });
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({
    domain: { status: "active", dnsReady: true, cloudflareReady: true },
  });
  expect(onFetch).toHaveBeenNthCalledWith(
    2,
    `https://dns.google/resolve?name=${hostname}&type=CNAME`,
    expect.objectContaining({ redirect: "manual" }),
  );
});

it("does not override an explicit CNAME pointing elsewhere", async () => {
  vi.mocked(findCustomDomain).mockResolvedValue(record);
  onFetch.mockResolvedValueOnce(
    Response.json({
      Status: 0,
      Answer: [{ name: hostname, type: 5, data: "other.example.com." }],
    }),
  );
  const response = await makeRequest("GET");
  expect(await response.json()).toMatchObject({
    domain: { status: "pending", dnsReady: false, cloudflareReady: null },
  });
  expect(onFetch).toHaveBeenCalledOnce();
  expect(setCustomDomainStatus).not.toHaveBeenCalled();
});

it("reads the saved status of a connected domain without external requests", async () => {
  vi.mocked(findCustomDomain).mockResolvedValue({
    ...record,
    status: "active",
  });
  const response = await makeRequest("GET");
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ domain: { status: "active" } });
  expect(onFetch).not.toHaveBeenCalled();
  expect(setCustomDomainStatus).not.toHaveBeenCalled();
});

it("does not activate a hostname when a disconnect won the race", async () => {
  vi.mocked(findCustomDomain)
    .mockResolvedValueOnce(record)
    .mockResolvedValueOnce({ ...record, status: "disconnecting" });
  vi.mocked(setCustomDomainStatus).mockResolvedValue(false);
  onFetch
    .mockResolvedValueOnce(dnsResponse(true))
    .mockResolvedValueOnce(cfResponse());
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
  onFetch.mockResolvedValueOnce(Response.json({ Status: 2 }));
  expect((await makeRequest("POST", { path: "/check" })).status).toBe(503);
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
    .mockResolvedValueOnce(dnsResponse(true))
    .mockResolvedValueOnce(cfResponse());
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
