import { expect, it } from "vite-plus/test";
import { uploadedVersionId } from "./verify-staging-version";

const versionId = "2f468919-09be-4fa1-af23-c925151fb641";
const upload = JSON.stringify({
  type: "version-upload",
  worker_name: "foundly-staging",
  version_id: versionId,
});

it("selects only the exact version uploaded for the staging Worker", () => {
  expect(
    uploadedVersionId(
      `{"type":"wrangler-session"}\n${upload}\n`,
      "foundly-staging",
    ),
  ).toBe(versionId);
  expect(() => uploadedVersionId(upload, "foundly-server-staging")).toThrow();
  expect(() =>
    uploadedVersionId(`${upload}\n${upload}`, "foundly-staging"),
  ).toThrow();
  expect(() =>
    uploadedVersionId(upload.replace(versionId, "invalid"), "foundly-staging"),
  ).toThrow();
});
