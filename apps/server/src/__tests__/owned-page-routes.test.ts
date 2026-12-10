import { reserveBentoMediaUpload } from "@foundly/db/repositories/bento-media";
import {
  findOwnedPageId,
  savePageForUser,
} from "@foundly/db/repositories/page";
import { createBentoMediaObjectKey } from "@foundly/domain/bento-media";
import { beforeEach, expect, it, vi } from "vite-plus/test";
import app from "../app";
import { createProfileImageUpload } from "../profile-images";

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
  savePageForUser: vi.fn(),
}));
vi.mock("@foundly/db/repositories/bento-media", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  reserveBentoMediaUpload: vi.fn(),
}));
vi.mock("../profile-images", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  createProfileImageUpload: vi.fn(),
}));

beforeEach(() => vi.clearAllMocks());

const file = { contentType: "image/png", size: 100 };
const uploadId = "aecf1b36-262a-44ad-9538-d638667d85f9";
const link = {
  id: "1cdbdfa3-13f8-4c96-90a4-eb546f985085",
  type: "link",
  layouts: {
    wide: { x: 0, y: 0, preset: "squareSmall" },
    compact: { x: 0, y: 0, preset: "squareSmall" },
  },
  data: {
    url: "https://example.com",
    metadata: { image_url: createBentoMediaObjectKey("page-id", uploadId) },
  },
  style: {},
};

it.each([
  {
    method: "POST",
    suffix: "/image-upload",
    body: file,
    title: "Page not found",
  },
  {
    method: "POST",
    suffix: "/bento-media-upload",
    body: { ...file, uploadId },
    title: "Page not found",
  },
  {
    method: "PATCH",
    suffix: "",
    body: { bento: { upserts: [link], deletes: [] } },
    title: "Page not found",
  },
  {
    method: "GET",
    suffix: "/custom-domain",
    body: null,
    title: "Page not found.",
  },
])(
  "keeps $method /v1/pages/:handle$suffix private",
  async ({ method, suffix, body, title }) => {
    const response = await app.request(
      "/v1/pages/wooky" + suffix,
      {
        method,
        ...(body === null
          ? {}
          : {
              body: JSON.stringify(body),
              headers: {
                "Content-Type": "application/json",
                Origin: "https://foundly.cc",
              },
            }),
      },
      {
        HYPERDRIVE: { connectionString: "test" },
        UPLOAD_RATE_LIMITER: {
          limit: () => Promise.resolve({ success: true }),
        },
        BETTER_AUTH_URL: "https://foundly.cc",
      },
    );
    expect(findOwnedPageId).toHaveBeenCalledExactlyOnceWith(
      undefined,
      "owner",
      "wooky",
    );
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ title });
    expect(reserveBentoMediaUpload).not.toHaveBeenCalled();
    expect(createProfileImageUpload).not.toHaveBeenCalled();
    expect(savePageForUser).not.toHaveBeenCalled();
  },
);

it.each(["POST", "PATCH"])(
  "checks the origin centrally before page writes (%s)",
  async (method) => {
    const path =
      method === "POST" ? "/v1/pages/wooky/image-upload" : "/v1/pages/wooky";
    const response = await app.request(
      path,
      { method },
      { BETTER_AUTH_URL: "https://foundly.cc" },
    );

    expect(response.status).toBe(403);
    expect(findOwnedPageId).not.toHaveBeenCalled();
    expect(createProfileImageUpload).not.toHaveBeenCalled();
    expect(savePageForUser).not.toHaveBeenCalled();
  },
);
