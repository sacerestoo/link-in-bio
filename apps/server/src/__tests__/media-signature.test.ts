import { it, expect, vi, afterEach } from "vite-plus/test";
import { inspectBentoMediaObject } from "../bento-media";
import { matchesMediaSignature } from "../media-signature";
vi.mock("../r2", () => ({
  signR2Request: vi.fn(() =>
    Promise.resolve("https://storage.example.invalid/image"),
  ),
}));
afterEach(() => vi.unstubAllGlobals());

it.each([
  ["image/gif", "GIF89a0000000"],
  ["image/jpeg", "\u00FF\u00D8\u00FF\u00E0"],
  ["image/png", "\u0089PNG\r\n\u001A\n\0\0\0\rIHDR"],
  ["video/webm", "\u001A\u0045\u00DF\u00A3webm"],
  ["video/quicktime", "\0\0\0\u0014ftypqt  "],
  ["video/mp4", "\0\0\0\u0014ftypisom"],
])("matches the file signature for %s", async (type, header) => {
  const bytes = Uint8Array.from(header, (c) => c.codePointAt(0) ?? 0);
  expect(await matchesMediaSignature(new Response(bytes), type)).toBe(true);
  expect(await matchesMediaSignature(new Response("plain text"), type)).toBe(
    false,
  );
});
it("checks Bento content before approving the upload", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      new Response("plain text", {
        headers: { "content-type": "image/png", "content-length": "10" },
      }),
    ),
  );
  await expect(
    inspectBentoMediaObject({}, "https://foundly.cc", "key"),
  ).rejects.toMatchObject({ violation: "invalid-media-file" });
});
