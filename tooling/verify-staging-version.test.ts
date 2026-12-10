import { expect, it, vi } from "vite-plus/test";
import {
  uploadedVersionId,
  waitForActiveVersion,
} from "./verify-staging-version";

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

const oldVersionId = "ccd9010a-3ff3-4e31-9034-9172972feb56";
const worker = "foundly-server-staging";
const onWait = async (): Promise<void> => {};

it("waits for the latest status to show exactly the uploaded version at 100%", async () => {
  const onReadStatus = vi
    .fn()
    .mockReturnValueOnce({
      versions: [{ version_id: oldVersionId, percentage: 100 }],
    })
    .mockReturnValueOnce({
      versions: [{ version_id: versionId, percentage: 100 }],
    });

  await waitForActiveVersion(worker, versionId, onReadStatus, onWait);

  expect(onReadStatus).toHaveBeenCalledTimes(2);
});

it.each([
  [{ version_id: oldVersionId, percentage: 100 }],
  [
    { version_id: oldVersionId, percentage: 50 },
    { version_id: versionId, percentage: 50 },
  ],
])(
  "fails closed after waiting for the exact version (%j)",
  async (...versions) => {
    const onReadStatus = vi.fn(() => ({ versions }));

    await expect(
      waitForActiveVersion(worker, versionId, onReadStatus, onWait),
    ).rejects.toThrow("Live staging version does not match this release");

    expect(onReadStatus).toHaveBeenCalledTimes(11);
  },
);
