import { expect, it, vi } from "vite-plus/test";
import {
  cfListResponse,
  cfResponse,
  check,
  connect,
  dnsResponse,
  hostname,
  record,
  txtResponse,
  unresolved,
  onFetch,
  deleteCustomDomain,
  findCustomDomain,
  saveCustomDomainProviderId,
} from "../test-support/custom-domain-fixtures";

it("offers a retry and keeps the reservation when Cloudflare times out", async () => {
  onFetch
    .mockResolvedValueOnce(dnsResponse(false))
    .mockResolvedValueOnce(dnsResponse(false))
    .mockResolvedValueOnce(cfListResponse())
    .mockRejectedValueOnce(new Error("Timeout"));
  const response = await connect();
  expect(response.status).toBe(202);
  expect(await response.json()).toMatchObject({
    domain: { hostname, status: "pending", recovery: { type: "retry" } },
  });
  expect(deleteCustomDomain).not.toHaveBeenCalled();
  expect(saveCustomDomainProviderId).not.toHaveBeenCalled();
});

it("offers the same recovery when Cloudflare created the hostname but the DB save failed", async () => {
  onFetch
    .mockResolvedValueOnce(dnsResponse(false))
    .mockResolvedValueOnce(dnsResponse(false))
    .mockResolvedValueOnce(cfListResponse())
    .mockResolvedValueOnce(cfResponse());
  vi.mocked(saveCustomDomainProviderId).mockRejectedValueOnce(
    new Error("DB timeout"),
  );
  const response = await connect();
  expect(response.status).toBe(202);
  expect(await response.json()).toMatchObject({
    domain: { recovery: { type: "retry" } },
  });
  expect(deleteCustomDomain).not.toHaveBeenCalled();
});

it("releases a pending reservation after a definite Cloudflare rejection", async () => {
  onFetch
    .mockResolvedValueOnce(dnsResponse(false))
    .mockResolvedValueOnce(dnsResponse(false))
    .mockResolvedValueOnce(cfListResponse())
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

it("does not start a registration when the hostname is already in the zone", async () => {
  onFetch
    .mockResolvedValueOnce(dnsResponse(false))
    .mockResolvedValueOnce(dnsResponse(false))
    .mockResolvedValueOnce(cfListResponse("2026-12-09T08:00:00Z"));
  expect((await connect()).status).toBe(409);
  expect(deleteCustomDomain).toHaveBeenCalledWith(
    expect.anything(),
    record.id,
    "pending",
  );
  expect(onFetch.mock.calls.map(([, init]) => init?.method ?? "GET")).toEqual([
    "GET",
    "GET",
    "GET",
  ]);
});

it("retrying creates the hostname when Cloudflare never received the first request", async () => {
  vi.mocked(findCustomDomain).mockResolvedValue(unresolved);
  onFetch
    .mockResolvedValueOnce(cfListResponse())
    .mockResolvedValueOnce(cfResponse());
  const response = await check();
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({
    domain: { hostname, status: "pending", recovery: null },
  });
  expect(saveCustomDomainProviderId).toHaveBeenCalledWith(
    expect.anything(),
    record.id,
    "external-id",
  );
  expect(onFetch.mock.calls.map(([, init]) => init?.method)).toEqual([
    "GET",
    "POST",
  ]);
});

it("requires the reservation-specific DNS proof before adopting a lost response", async () => {
  vi.mocked(findCustomDomain).mockResolvedValue(unresolved);
  onFetch
    .mockResolvedValueOnce(cfListResponse("2026-12-10T08:00:01Z"))
    .mockResolvedValueOnce(txtResponse("foundly=other-reservation"));
  const response = await check();
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({
    domain: {
      recovery: {
        type: "verify",
        name: "_foundly.me.example.com",
        value: "foundly=record-id",
      },
    },
  });
  expect(saveCustomDomainProviderId).not.toHaveBeenCalled();
});

it("recovers a Cloudflare registration after proof without registering a second hostname", async () => {
  vi.mocked(findCustomDomain).mockResolvedValue(unresolved);
  onFetch
    .mockResolvedValueOnce(cfListResponse("2026-12-10T08:00:01Z"))
    .mockResolvedValueOnce(txtResponse("foundly=record-id"));
  const response = await check();
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ domain: { recovery: null } });
  expect(saveCustomDomainProviderId).toHaveBeenCalledWith(
    expect.anything(),
    record.id,
    "external-id",
  );
  expect(onFetch.mock.calls.map(([, init]) => init?.method ?? "GET")).toEqual([
    "GET",
    "GET",
  ]);
});

it.each(["2026-12-09T08:00:00Z", "invalid"])(
  "refuses to adopt a record with an old or invalid creation date (%s)",
  async (createdAt) => {
    vi.mocked(findCustomDomain).mockResolvedValue(unresolved);
    onFetch.mockResolvedValueOnce(cfListResponse(createdAt));
    expect((await check()).status).toBe(409);
    expect(onFetch).toHaveBeenCalledOnce();
    expect(saveCustomDomainProviderId).not.toHaveBeenCalled();
    expect(deleteCustomDomain).not.toHaveBeenCalled();
  },
);

it("keeps the reservation when even a retry cannot confirm Cloudflare's result", async () => {
  vi.mocked(findCustomDomain).mockResolvedValue(unresolved);
  onFetch
    .mockResolvedValueOnce(cfListResponse())
    .mockRejectedValueOnce(new Error("Timeout"));
  expect((await check()).status).toBe(503);
  expect(saveCustomDomainProviderId).not.toHaveBeenCalled();
  expect(deleteCustomDomain).not.toHaveBeenCalled();
});
