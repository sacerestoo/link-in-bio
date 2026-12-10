import * as v from "valibot";
import { describe, expect, it } from "vite-plus/test";
import { customDomainSchema } from "../src/custom-domain.ts";

describe("customDomainSchema", () => {
  it.each([
    ["me.wooky.cfd", "me.wooky.cfd"],
    ["  STG-ME.BYBU.CC.  ", "stg-me.bybu.cc"],
    ["links.profile.example.co.uk", "links.profile.example.co.uk"],
    ["blog.bücher.de", "blog.xn--bcher-kva.de"],
  ])("normalizes %s to %s", (input, hostname) => {
    expect(v.parse(customDomainSchema, input)).toBe(hostname);
  });

  it.each(["wooky.cfd", "example.co.uk", "co.uk", "site.github.io"])(
    "returns only the subdomain error for %s",
    (input) => {
      const result = v.safeParse(customDomainSchema, input);
      expect(result.issues?.map((issue) => issue.message)).toEqual([
        "Enter a subdomain.",
      ]);
    },
  );

  it.each([
    "staging.foundly.cc",
    "nested.domains.foundly.cc",
    "CDN.FOUNDLY.CC.",
  ])("does not permit the Foundly namespace: %s", (input) => {
    expect(v.safeParse(customDomainSchema, input).success).toBe(false);
  });

  it.each([
    "",
    "localhost",
    "me.local",
    "127.0.0.1",
    "[2001:db8::1]",
    "https://me.example.com",
    "me.example.com/",
    "me.example.com:443",
    "me.example.com?x=1",
    "me.example.com#fragment",
    "person@me.example.com",
    "*.example.com",
    "me..example.com",
    "a_b.example.com",
    "-me.example.com",
    "me-.example.com",
    "me.ex ample.com",
    "a".repeat(64) + ".example.com",
    Array.from({ length: 4 }, () => "a".repeat(63)).join(".") + ".com",
  ])("rejects invalid hostname input %s", (input) => {
    expect(v.safeParse(customDomainSchema, input).success).toBe(false);
  });
});
