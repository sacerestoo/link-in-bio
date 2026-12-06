import { describe, expect, it } from "vite-plus/test";
import { recordSentryDeployment, sentryReleaseName } from "./sentry-upload.ts";

const sha = "a".repeat(40);
const settings = {
  SENTRY_ORG: "example",
  SENTRY_PROJECT: "cron",
  SENTRY_AUTH_TOKEN: "mock-token",
};

describe("Sentry deployment release", () => {
  it("uses the full app-specific revision", () => {
    expect(sentryReleaseName("cron", sha)).toBe(`foundly-cron@${sha}`);
    expect(() => sentryReleaseName("cron", "abc")).toThrow(
      "full Git commit SHA",
    );
  });

  it("associates the exact repository commit and records production deployment", () => {
    const calls: string[][] = [];
    recordSentryDeployment("cron", sha, settings, {}, (command, args) => {
      expect(command).toBe("npx");
      calls.push(args);
    });
    expect(calls).toHaveLength(4);
    expect(calls[0]).toContain(
      `https://github.com/sacerestoo/link-in-bio/commit/${sha}`,
    );
    expect(calls[1]).toContain(`sacerestoo/link-in-bio@${sha}`);
    expect(calls[2]).toContain("finalize");
    expect(calls[3]).toContain("production");
  });
});
