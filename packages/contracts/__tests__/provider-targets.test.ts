import { describe, expect, it } from "vite-plus/test";
import { resolveTarget } from "../src/provider-targets";

const providerTargets = [
  ["https://dribbble.com/JulienRenvoye", "dribbble", "profile"],
  [
    "https://dribbble.com/shots/25892141-7-Design-Resume-PDF-2025",
    "dribbble",
    "shot",
  ],
  ["https://www.linkedin.com/in/satyanadella/", "linkedin", "profile"],
  ["https://www.linkedin.com/company/microsoft/", "linkedin", "company"],
  ["https://jingsketch.gumroad.com/", "gumroad", "creator"],
  ["https://www.gumroad.com/jingsketch", "gumroad", "creator"],
  ["https://jingsketch.gumroad.com/l/JingsketchLighting", "gumroad", "product"],
  ["https://www.patreon.com/PatreonforCreators", "patreon", "creator"],
  [
    "https://www.patreon.com/PatreonforCreators/posts/using-patreons-155060118",
    "patreon",
    "post",
  ],
  ["https://note.com/info", "note", "creator"],
  ["https://note.com/info/n/n42bd663f422a", "note", "post"],
  ["https://hashnode.com/@roian6", "hashnode", "profile"],
  ["https://istiaq.hashnode.dev/", "hashnode", "publication"],
  [
    "https://istiaq.hashnode.dev/write-hashnode-post-gets-read-shared",
    "hashnode",
    "post",
  ],
] as const;

describe("provider URL targets", (): void => {
  it.each(providerTargets)("resolves %s", (url, provider, target): void => {
    expect(resolveTarget(url)).toMatchObject({ provider, target });
  });

  it("captures the creator and post slug from Patreon post links", (): void => {
    expect(
      resolveTarget(
        "https://www.patreon.com/PatreonforCreators/posts/using-patreons-155060118",
      ).params,
    ).toEqual({
      creator_slug: "PatreonforCreators",
      post_id: "using-patreons-155060118",
    });
  });
});
