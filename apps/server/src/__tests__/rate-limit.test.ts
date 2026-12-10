import { reserveBentoMediaUpload } from "@foundly/db/repositories/bento-media";
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";
import app from "../app";
import { readOwnedPage } from "../owned-page";
import { createProfileImageUpload } from "../profile-images";

const { getSession, handleAuth } = vi.hoisted(() => ({
  getSession: vi.fn<() => Promise<{ user: { id: string } } | null>>(),
  handleAuth: vi.fn(() => new Response(null, { status: 204 })),
}));
vi.mock("../auth", () => ({
  getAuth: () => ({ api: { getSession }, handler: handleAuth }),
}));
vi.mock("@foundly/db/repositories/bento-media", () => ({
  reserveBentoMediaUpload: vi.fn(),
  renewPendingBentoMediaUpload: vi.fn(),
}));
vi.mock("../owned-page", () => ({
  readOwnedPage: vi.fn(),
  requireOwnedPageId: vi.fn(),
}));
vi.mock("../profile-images", () => ({
  createProfileImageUpload: vi.fn(),
  assertProfileImageIsReady: vi.fn(),
}));

const origin = "https://foundly.example.com";
const metadataPath = "/v1/metadata?url=https://example.com";
const otpPath = "/v1/auth/email-otp/send-verification-otp";
const metadata =
  vi.fn<(options: { key: string }) => Promise<{ success: boolean }>>();
const upload =
  vi.fn<(options: { key: string }) => Promise<{ success: boolean }>>();
const otp =
  vi.fn<(options: { key: string }) => Promise<{ success: boolean }>>();
const scrapper = vi.fn(() => new Response(null, { status: 424 }));
const bindings = {
  BETTER_AUTH_URL: origin,
  BETTER_AUTH_SECRET: "test-secret-that-is-at-least-32-characters",
  SCRAPPER_API_URL: "https://scrapper.example.com/api/metadata",
  SCRAPPER_API_TOKEN: "fake-test-token",
  METADATA_RATE_LIMITER: { limit: metadata },
  UPLOAD_RATE_LIMITER: { limit: upload },
  OTP_RATE_LIMITER: { limit: otp },
};

const sendUpload = (route: string) =>
  app.request(
    `/v1/pages/wooky/${route}`,
    {
      method: "POST",
      headers: { Origin: origin, "Content-Type": "application/json" },
      body: JSON.stringify({
        contentType: "image/png",
        size: 100,
        uploadId: "aecf1b36-262a-44ad-9538-d638667d85f9",
      }),
    },
    bindings,
  );

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("DEV", false);
  vi.stubGlobal("fetch", scrapper);
  getSession.mockResolvedValue({ user: { id: "account-id" } });
  metadata.mockResolvedValue({ success: true });
  upload.mockResolvedValue({ success: true });
  otp.mockResolvedValue({ success: true });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("lets authenticated metadata reach the Scrapper without rereading the session", async () => {
  const response = await app.request(metadataPath, {}, bindings);
  expect(response.status).toBe(424);
  expect(getSession).toHaveBeenCalledTimes(1);
  expect(metadata).toHaveBeenCalledExactlyOnceWith({ key: "account-id" });
  expect(scrapper).toHaveBeenCalledTimes(1);
});

it("rejects over-limit metadata before using the Scrapper", async () => {
  metadata.mockResolvedValue({ success: false });
  const response = await app.request(metadataPath, {}, bindings);
  expect(response.status).toBe(429);
  expect(scrapper).not.toHaveBeenCalled();
});

it("keeps unauthenticated requests at 401 without charging a limit", async () => {
  getSession.mockResolvedValue(null);
  expect((await app.request(metadataPath, {}, bindings)).status).toBe(401);
  expect((await sendUpload("image-upload")).status).toBe(401);
  expect((await sendUpload("bento-media-upload")).status).toBe(401);
  expect(metadata).not.toHaveBeenCalled();
  expect(upload).not.toHaveBeenCalled();
});

it("keeps both upload endpoints on the same account budget before DB and R2 work", async () => {
  upload.mockResolvedValue({ success: false });
  expect((await sendUpload("image-upload")).status).toBe(429);
  expect((await sendUpload("bento-media-upload")).status).toBe(429);
  expect(upload.mock.calls).toEqual([
    [{ key: "account-id" }],
    [{ key: "account-id" }],
  ]);
  expect(readOwnedPage).not.toHaveBeenCalled();
  expect(reserveBentoMediaUpload).not.toHaveBeenCalled();
  expect(createProfileImageUpload).not.toHaveBeenCalled();
});

it("charges OTP send by Cloudflare IP before Better Auth and leaves other routes alone", async () => {
  const init = {
    method: "POST",
    headers: {
      "CF-Connecting-IP": "192.0.2.1",
      "X-Forwarded-For": "192.0.2.9",
    },
  };
  expect((await app.request(otpPath, init, bindings)).status).toBe(204);
  expect(otp).toHaveBeenCalledExactlyOnceWith({ key: "192.0.2.1" });

  otp.mockResolvedValue({ success: false });
  expect((await app.request(otpPath, init, bindings)).status).toBe(429);
  expect(handleAuth).toHaveBeenCalledTimes(1);

  expect(
    (await app.request("/v1/auth/sign-in/email-otp", init, bindings)).status,
  ).toBe(204);
  expect(handleAuth).toHaveBeenCalledTimes(2);
  expect(otp).toHaveBeenCalledTimes(2);
});

it("fails closed if the trusted IP or rate limiter is unavailable", async () => {
  const response = await app.request(
    otpPath,
    { method: "POST", headers: { "X-Forwarded-For": "192.0.2.9" } },
    bindings,
  );
  expect(response.status).toBe(503);
  expect(otp).not.toHaveBeenCalled();
  expect(handleAuth).not.toHaveBeenCalled();

  metadata.mockRejectedValue(new Error("binding failure"));
  expect((await app.request(metadataPath, {}, bindings)).status).toBe(503);
  expect(scrapper).not.toHaveBeenCalled();
});
