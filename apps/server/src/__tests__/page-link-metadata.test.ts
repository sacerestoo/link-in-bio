import {
  findOwnedPageId,
  savePageForUser,
} from "@foundly/db/repositories/page";
import { createBentoMediaObjectKey } from "@foundly/domain/bento-media";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import app from "../app";
import { assertBentoMediaBatchIsReady } from "../bento-media";

vi.mock("../auth", () => ({
  getAuth: () => ({
    api: { getSession: vi.fn().mockResolvedValue({ user: { id: "owner" } }) },
  }),
}));
vi.mock("@foundly/db", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  createDatabase: vi.fn(() => ({})),
}));
vi.mock("@foundly/db/repositories/page", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  findOwnedPageId: vi.fn(),
  savePageForUser: vi.fn(),
}));
vi.mock("../bento-media", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  assertBentoMediaBatchIsReady: vi.fn(),
}));

const pageId = "page-id";
const url = "https://example.com";
const layout = { x: 0, y: 0, preset: "squareSmall" };
const requestSave = (metadata: unknown) =>
  app.request(
    "/v1/pages/wooky",
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://foundly.cc",
      },
      body: JSON.stringify({
        bento: {
          deletes: [],
          upserts: [
            {
              id: "1cdbdfa3-13f8-4c96-90a4-eb546f985085",
              type: "link",
              layouts: { wide: layout, compact: layout },
              data: { url, metadata },
              style: {},
            },
          ],
        },
      }),
    },
    {
      HYPERDRIVE: { connectionString: "test" },
      BETTER_AUTH_URL: "https://foundly.cc",
    },
  );

describe("PATCH /v1/pages/:handle Bento link metadata", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(findOwnedPageId).mockResolvedValue(pageId);
    vi.mocked(assertBentoMediaBatchIsReady).mockResolvedValue();
    vi.mocked(savePageForUser).mockImplementation(
      (...[, userId, handle, save]) =>
        Promise.resolve({
          userId,
          handle,
          name: null,
          bio: null,
          imageKey: null,
          imageCrop: null,
          updatedAt: new Date(),
          bento: save.bento?.upserts ?? [],
        }),
    );
  });

  it("accepts a title when there is no extracted metadata", async () => {
    const metadata = { title: "Custom title" };
    const response = await requestSave(metadata);

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      bento: [{ data: { metadata } }],
    });
    expect(savePageForUser).toHaveBeenCalledOnce();
    expect(assertBentoMediaBatchIsReady).not.toHaveBeenCalled();
  });

  it("still checks ownership and upload readiness for a manually chosen image", async () => {
    const metadata = {
      image_url: createBentoMediaObjectKey(
        pageId,
        "aecf1b36-262a-44ad-9538-d638667d85f9",
      ),
    };
    const response = await requestSave(metadata);

    expect(response.status).toBe(200);
    expect(findOwnedPageId).toHaveBeenCalledWith(
      expect.anything(),
      "owner",
      "wooky",
    );
    expect(assertBentoMediaBatchIsReady).toHaveBeenCalledOnce();
    expect(savePageForUser).toHaveBeenCalledOnce();
  });

  it("rejects an image key belonging to another page", async () => {
    const actual = await vi.importActual<{
      assertBentoMediaBatchIsReady: typeof assertBentoMediaBatchIsReady;
    }>("../bento-media");
    vi.mocked(assertBentoMediaBatchIsReady).mockImplementationOnce(
      actual.assertBentoMediaBatchIsReady,
    );
    const metadata = {
      image_url: createBentoMediaObjectKey(
        "other-page",
        "aecf1b36-262a-44ad-9538-d638667d85f9",
      ),
    };
    const response = await requestSave(metadata);

    expect(response.status).toBe(400);
    expect(savePageForUser).not.toHaveBeenCalled();
  });

  it("accepts removing a manually chosen preview image", async () => {
    const metadata = { image_url: null };
    const response = await requestSave(metadata);

    expect(response.status).toBe(200);
    expect(assertBentoMediaBatchIsReady).not.toHaveBeenCalled();
    expect(savePageForUser).toHaveBeenCalledOnce();
  });

  it.each([
    { title: 123 },
    { provider: "invalid" },
    { image_url: "https://example.com/not-uploaded.png" },
  ])("still rejects invalid partial metadata %j", async (metadata) => {
    const response = await requestSave(metadata);
    expect(response.status).toBe(400);
    expect(savePageForUser).not.toHaveBeenCalled();
  });
});
