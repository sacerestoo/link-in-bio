import { createDatabase } from "@foundly/db";
import {
  deletePendingBentoMediaUploads,
  listPendingDeleteBentoMediaUploads,
  markExpiredBentoMediaUploadsForDeletion,
} from "@foundly/db/repositories/bento-media";
import {
  deleteCustomDomain,
  listDisconnectingCustomDomains,
  markUnentitledCustomDomainsDisconnecting,
  postponeCustomDomainCleanup,
} from "@foundly/db/repositories/custom-domains";
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";
import { runCustomDomainCleanup } from "../custom-domain-cleanup";
import { runWeeklyJobs } from "../jobs";

vi.mock("@foundly/db/repositories/custom-domains", () => ({
  deleteCustomDomain: vi.fn(),
  listDisconnectingCustomDomains: vi.fn(),
  markUnentitledCustomDomainsDisconnecting: vi.fn(),
  postponeCustomDomainCleanup: vi.fn(),
}));
vi.mock("@foundly/db/repositories/bento-media", () => ({
  deletePendingBentoMediaUploads: vi.fn(),
  listPendingDeleteBentoMediaUploads: vi.fn(),
  markExpiredBentoMediaUploadsForDeletion: vi.fn(),
}));

const db = createDatabase("postgresql://unused@127.0.0.1:1/unused");
const settings = {
  CRON_DRY_RUN: false,
  CUSTOM_DOMAIN_CLOUDFLARE_ZONE_ID: "test-zone",
  CUSTOM_DOMAIN_CLOUDFLARE_API_TOKEN: "test-token",
};
const domains = (...ids: string[]) =>
  ids.map((id) => ({ id, cloudflareHostnameId: id }));
const onFetch = vi.fn<typeof fetch>();
const success = () => Response.json({ success: true });

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", onFetch);
  vi.spyOn(console, "error").mockImplementation(() => {
    /* Expected fixture failures. */
  });
  vi.mocked(markUnentitledCustomDomainsDisconnecting).mockResolvedValue(0);
  vi.mocked(listDisconnectingCustomDomains).mockResolvedValue([]);
  vi.mocked(listPendingDeleteBentoMediaUploads).mockResolvedValue([]);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it.each([
  { name: "dry-run", database: undefined, values: settings },
  { name: "not-configured", database: db, values: { CRON_DRY_RUN: false } },
])(
  "skips domain work in $name mode without touching DB or Cloudflare",
  async ({ name, database, values }) => {
    expect(await runCustomDomainCleanup(database, values)).toMatchObject({
      skipped: name,
    });
    expect(markUnentitledCustomDomainsDisconnecting).not.toHaveBeenCalled();
    expect(onFetch).not.toHaveBeenCalled();
  },
);

it("does not call Cloudflare when nothing needs cleanup", async () => {
  expect(await runCustomDomainCleanup(db, settings)).toMatchObject({
    removed: 0,
    ok: true,
    deferred: false,
  });
  expect(onFetch).not.toHaveBeenCalled();
});

it("marks profiles before removing provider records and tolerates a confirmed missing record", async () => {
  vi.mocked(markUnentitledCustomDomainsDisconnecting).mockResolvedValue(2);
  vi.mocked(listDisconnectingCustomDomains).mockResolvedValue(
    domains("first", "already-gone"),
  );
  onFetch
    .mockImplementationOnce(() => {
      expect(markUnentitledCustomDomainsDisconnecting).toHaveBeenCalledOnce();
      expect(deleteCustomDomain).not.toHaveBeenCalled();
      return Promise.resolve(success());
    })
    .mockResolvedValueOnce(
      Response.json(
        { success: false, errors: [{ code: 1436 }] },
        { status: 404 },
      ),
    );
  expect(await runCustomDomainCleanup(db, settings)).toMatchObject({
    marked: 2,
    removed: 2,
    ok: true,
  });
  expect(deleteCustomDomain).toHaveBeenNthCalledWith(
    2,
    db,
    "already-gone",
    "disconnecting",
  );
});

it("retains network, authentication and ambiguous not-found failures while continuing other deletes", async () => {
  vi.mocked(listDisconnectingCustomDomains).mockResolvedValue(
    domains("network", "denied", "ambiguous", "healthy"),
  );
  onFetch
    .mockRejectedValueOnce(new Error("Timeout"))
    .mockResolvedValueOnce(Response.json({ success: false }, { status: 403 }))
    .mockResolvedValueOnce(
      Response.json(
        { success: false, errors: [{ code: 7003 }] },
        { status: 404 },
      ),
    )
    .mockResolvedValueOnce(success());
  expect(await runCustomDomainCleanup(db, settings)).toMatchObject({
    removed: 1,
    failed: 3,
    ok: false,
  });
  expect(deleteCustomDomain).toHaveBeenCalledExactlyOnceWith(
    db,
    "healthy",
    "disconnecting",
  );
  expect(postponeCustomDomainCleanup).toHaveBeenCalledTimes(3);
});

it("caps provider deletes in one run after marking eligible domains", async () => {
  vi.mocked(markUnentitledCustomDomainsDisconnecting).mockResolvedValue(31);
  vi.mocked(listDisconnectingCustomDomains).mockResolvedValue(
    domains(...Array.from(Array.from({ length: 31 }).keys(), String)),
  );
  onFetch.mockImplementation(() => Promise.resolve(success()));
  expect(await runCustomDomainCleanup(db, settings)).toMatchObject({
    marked: 31,
    removed: 30,
    deferred: true,
  });
  expect(onFetch).toHaveBeenCalledTimes(30);
});

it("keeps media cleanup independent when a Cloudflare deletion fails", async () => {
  const bucket = { delete: vi.fn<R2Bucket["delete"]>() };
  vi.mocked(listDisconnectingCustomDomains).mockResolvedValue(domains("retry"));
  vi.mocked(listPendingDeleteBentoMediaUploads)
    .mockResolvedValueOnce([{ uploadId: "media-1", objectKey: "object" }])
    .mockResolvedValueOnce([]);
  onFetch.mockRejectedValueOnce(new Error("Timeout"));
  const results = await runWeeklyJobs(db, bucket, settings);
  expect(results).toMatchObject([
    { job: "weekly-bento-media-cleanup", ok: true },
    { job: "weekly-custom-domain-cleanup", ok: false },
  ]);
  expect(deletePendingBentoMediaUploads).toHaveBeenCalledExactlyOnceWith(db, [
    "media-1",
  ]);
});

it("continues the domain job when the media job fails", async () => {
  const bucket = { delete: vi.fn<R2Bucket["delete"]>() };
  vi.mocked(markExpiredBentoMediaUploadsForDeletion).mockRejectedValueOnce(
    new Error("Media DB unavailable"),
  );
  vi.mocked(listDisconnectingCustomDomains).mockResolvedValue(
    domains("domain"),
  );
  onFetch.mockResolvedValueOnce(success());
  await expect(runWeeklyJobs(db, bucket, settings)).rejects.toThrow(
    "Media DB unavailable",
  );
  expect(deleteCustomDomain).toHaveBeenCalledExactlyOnceWith(
    db,
    "domain",
    "disconnecting",
  );
});
