import {
  findOwnedPageId,
  findOwnedPageImageKey,
  savePageForUser,
} from "@foundly/db/repositories/page";
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";
import app from "../app";
import { isProfileImageKeyOwnedByUser } from "../profile-images";
import { signR2Request } from "../r2";

vi.mock("../auth", () => ({
  getAuth: () => ({
    api: { getSession: vi.fn().mockResolvedValue({ user: { id: "owner" } }) },
  }),
}));
vi.mock("@foundly/db", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  createDatabase: vi.fn(),
}));
vi.mock("@foundly/db/repositories/page", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  findOwnedPageId: vi.fn(),
  findOwnedPageImageKey: vi.fn(),
  savePageForUser: vi.fn(),
}));
vi.mock("../r2", () => ({ signR2Request: vi.fn() }));

const origin = "http://localhost:3000";
const pagePath = `${origin}/v1/pages/wooky`;
const bindings = {
  BETTER_AUTH_URL: origin,
  HYPERDRIVE: { connectionString: "test" },
  UPLOAD_RATE_LIMITER: { limit: () => Promise.resolve({ success: true }) },
};
const imageId = "9db4b509-1cc2-4d21-91ef-de4ec632ef85";
const requestImageSave = (imageKey: string) =>
  app.request(
    pagePath,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Origin: origin },
      body: JSON.stringify({ page: { imageKey } }),
    },
    bindings,
  );

afterEach(() => vi.unstubAllGlobals());

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(findOwnedPageId).mockResolvedValue("page-id");
  vi.mocked(findOwnedPageImageKey).mockResolvedValue(null);
  vi.mocked(signR2Request).mockResolvedValue(
    "https://storage.example.com/upload",
  );
});

it.each([
  ["image/gif", ".gif"],
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
])(
  "recognizes the owner's %s key issued by the upload API",
  async (contentType, extension) => {
    const response = await app.request(
      pagePath + "/image-upload",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: origin },
        body: JSON.stringify({ contentType, size: 100 }),
      },
      bindings,
    );
    expect(response.status).toBe(200);
    const signedKey = vi.mocked(signR2Request).mock.calls[0]?.[3];
    expect(signedKey?.endsWith(extension)).toBe(true);
    expect(isProfileImageKeyOwnedByUser("owner", signedKey)).toBe(true);
  },
);

it.each([
  `profile-images/other/${imageId}.png`,
  "profile-images/owner/portrait.png",
  `profile-images/owner/album/${imageId}.png`,
  `profile-images/owner/${imageId}.webp`,
  `profile-images/owner/${imageId}.png\n`,
])(
  "rejects an unissued image key before signing or saving",
  async (imageKey) => {
    const response = await requestImageSave(imageKey);
    expect(response.status).toBe(400);
    expect(signR2Request).not.toHaveBeenCalled();
    expect(savePageForUser).not.toHaveBeenCalled();
  },
);

it("checks and saves an uploaded profile image with an issued owner key", async () => {
  const imageKey = `profile-images/owner/${imageId}.png`;
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      new Response(
        Uint8Array.from(
          atob(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
          ),
          (c) => c.codePointAt(0) ?? 0,
        ),
        {
          headers: { "content-type": "image/png", "content-length": "68" },
        },
      ),
    ),
  );
  vi.mocked(savePageForUser).mockResolvedValue({
    userId: "owner",
    handle: "wooky",
    name: null,
    bio: null,
    imageKey,
    imageCrop: null,
    updatedAt: new Date(),
    bento: [],
  });

  const response = await requestImageSave(imageKey);

  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ imageKey });
  expect(fetch).toHaveBeenCalledWith(expect.any(String), {
    method: "GET",
    redirect: "manual",
  });
  expect(vi.mocked(signR2Request).mock.calls[0]?.slice(2)).toEqual([
    "GET",
    imageKey,
  ]);
  expect(savePageForUser).toHaveBeenCalledOnce();
});

it("rejects a claimed PNG with unrelated bytes before changing the page", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response("plain text", {
          headers: { "content-type": "image/png", "content-length": "10" },
        }),
      ),
    ),
  );
  const response = await requestImageSave(
    `profile-images/owner/${imageId}.png`,
  );
  expect(response.status).toBe(413);
  expect(savePageForUser).not.toHaveBeenCalled();
});
