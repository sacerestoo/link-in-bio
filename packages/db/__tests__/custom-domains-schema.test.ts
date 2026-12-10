import { getTableName } from "drizzle-orm";
import { describe, expect, it } from "vite-plus/test";
import {
  customDomainStatusEnum,
  customDomains,
} from "../src/schema/custom-domains.ts";

describe("custom domains schema", () => {
  it("maps to a dedicated table with a required hostname", () => {
    expect(getTableName(customDomains)).toBe("custom_domains");
    expect(customDomains.hostname.notNull).toBe(true);
  });

  it("allows storing a cleanup record without a page", () => {
    expect(customDomains.pageId.notNull).toBe(false);
  });

  it("defaults to pending before a Cloudflare ID has been assigned", () => {
    expect(customDomainStatusEnum.enumValues).toEqual([
      "pending",
      "active",
      "disconnecting",
    ]);
    expect(customDomains.status.default).toBe("pending");
    expect(customDomains.cloudflareHostnameId.notNull).toBe(false);
  });
});
