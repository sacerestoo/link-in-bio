import { findPageInfoByCustomHostname } from "@foundly/db/repositories/page";
import { beforeEach, expect, it, vi } from "vite-plus/test";
import app from "../app";

vi.mock("@foundly/db", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  createDatabase: vi.fn(),
}));
vi.mock("@foundly/db/repositories/page", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  findPageInfoByCustomHostname: vi.fn(),
}));
const getAuth = vi.hoisted(() => vi.fn());
vi.mock("../auth", () => ({ getAuth }));

const read = (hostname: string) =>
  app.request(
    "/v1/custom-domains/profile?" +
      new URLSearchParams({ hostname }).toString(),
    { headers: { Cookie: "ignored=auth" } },
    { HYPERDRIVE: { connectionString: "test" } },
  );

beforeEach(() => vi.resetAllMocks());

it("serves only public profile data and never consults the visitor session", async () => {
  vi.mocked(findPageInfoByCustomHostname).mockResolvedValue({
    userId: "private-owner-id",
    handle: "wooky",
    name: "Wooky",
    bio: null,
    imageKey: null,
    imageCrop: null,
    updatedAt: new Date("2026-12-10T00:00:00Z"),
    bento: [],
  });
  const result = await read(" ME.Example.Com. ");
  expect(result.status).toBe(200);
  expect(result.headers.get("Cache-Control")).toBe("no-store");
  const page: unknown = await result.json();
  expect(page).toMatchObject({
    handle: "wooky",
    name: "Wooky",
    isOwner: false,
  });
  expect(page).not.toHaveProperty("userId");
  expect(findPageInfoByCustomHostname).toHaveBeenCalledExactlyOnceWith(
    undefined,
    "me.example.com",
  );
  expect(getAuth).not.toHaveBeenCalled();
});

it("responds with 404 for an unassigned hostname", async () => {
  expect((await read("unassigned.example.com")).status).toBe(404);
});

it("never queries reserved Foundly addresses as custom hostnames", async () => {
  expect((await read("staging.foundly.cc")).status).toBe(404);
  expect(findPageInfoByCustomHostname).not.toHaveBeenCalled();
});
