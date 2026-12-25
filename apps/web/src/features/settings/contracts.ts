import * as v from "valibot";
export const sessionList = v.object({
  sessions: v.array(
    v.object({ id: v.string(), createdAt: v.string(), current: v.boolean() }),
  ),
});
export const revoked = v.object({ signedOut: v.boolean() });
