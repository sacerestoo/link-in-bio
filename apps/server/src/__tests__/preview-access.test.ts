import { describe, expect, it } from "vite-plus/test";
import { matchesPreviewProxyToken } from "../preview-access";

describe("Preview API ingress", () => {
  it("requires the exact branch-specific proxy credential", () => {
    const key = "a".repeat(40);
    expect(matchesPreviewProxyToken(new Headers(), key)).toBe(false);
    expect(
      matchesPreviewProxyToken(
        new Headers({ "x-foundly-preview-token": "b".repeat(40) }),
        key,
      ),
    ).toBe(false);
    expect(
      matchesPreviewProxyToken(
        new Headers({ "x-foundly-preview-token": key }),
        key,
      ),
    ).toBe(true);
  });
});
