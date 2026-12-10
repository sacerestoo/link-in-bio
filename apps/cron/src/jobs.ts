import type { Database } from "@foundly/db";
import {
  deletePendingBentoMediaUploads,
  listPendingDeleteBentoMediaUploads,
  markExpiredBentoMediaUploadsForDeletion,
} from "@foundly/db/repositories/bento-media";
import type { CronEnv } from "./env";
import { runCustomDomainCleanup } from "./custom-domain-cleanup";

const R2_DELETE_BATCH_SIZE = 1000;

export type JobResult = Readonly<{
  job: string;
  ok: boolean;
  usedDatabase: boolean;
}>;

const runWeeklyBentoMediaCleanup = async (
  database: Database | undefined,
  bucket: Pick<R2Bucket, "delete">,
): Promise<readonly JobResult[]> => {
  if (database === undefined)
    return [
      { job: "weekly-bento-media-cleanup", ok: true, usedDatabase: false },
    ];

  await markExpiredBentoMediaUploadsForDeletion(database, new Date());

  let cursor: string | undefined;
  let firstFailure: unknown;
  let hasFailure = false;

  while (true) {
    const batch = await listPendingDeleteBentoMediaUploads(
      database,
      cursor,
      R2_DELETE_BATCH_SIZE,
    );
    if (batch.length === 0) break;

    const lastAsset = batch.at(-1);
    if (lastAsset === undefined) break;
    cursor = lastAsset.uploadId;

    try {
      await bucket.delete(batch.map(({ objectKey }) => objectKey));
      await deletePendingBentoMediaUploads(
        database,
        batch.map(({ uploadId }) => uploadId),
      );
    } catch (error) {
      if (!hasFailure) firstFailure = error;
      hasFailure = true;
    }
  }

  if (hasFailure)
    throw new Error("Weekly Bento media cleanup failed.", {
      cause: firstFailure,
    });

  return [{ job: "weekly-bento-media-cleanup", ok: true, usedDatabase: true }];
};

export const runWeeklyJobs = async (
  database: Database | undefined,
  bucket: Pick<R2Bucket, "delete">,
  settings: CronEnv,
) => {
  const [media, domains] = await Promise.allSettled([
    runWeeklyBentoMediaCleanup(database, bucket),
    runCustomDomainCleanup(database, settings),
  ]);
  if (media.status === "rejected") throw media.reason;
  if (domains.status === "rejected") throw domains.reason;
  return [...media.value, domains.value];
};
