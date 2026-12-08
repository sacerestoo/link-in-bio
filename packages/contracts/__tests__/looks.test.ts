import { describe, expect, it } from "vite-plus/test";
import {
  formatCompactNumber,
  getLinkView,
  PRESET_SLOTS,
  type Preset,
  type AnyProviderLook,
  providerLooks,
} from "../src/link-view";
import { parseScrapperMetadataResponse } from "../src/metadata";
import { providerDefinitions, type ProviderId } from "../src/providers";

const metadata = (
  provider: ProviderId,
  overrides: {
    target_type?: string;
    image_url?: string;
    provider_data?: Record<string, unknown>;
  } = {},
) =>
  parseScrapperMetadataResponse({
    requested_url: "https://example.com",
    final_url: "https://example.com",
    http_status: 200,
    title: "Example",
    description: null,
    image_url: overrides.image_url ?? null,
    site_name: null,
    type: null,
    canonical_url: null,
    favicon_url: null,
    target_type: overrides.target_type ?? null,
    fetcher: "Fetcher",
    is_fallback: false,
    provider,
    provider_data: overrides.provider_data ?? {},
  });

const LINK_PRESETS = Object.keys(PRESET_SLOTS).filter(
  (key): key is Preset => key in PRESET_SLOTS,
);

describe("PRESET_SLOTS", () => {
  it("starts with action-only small presets and media on the large ones", () => {
    expect(PRESET_SLOTS.squareSmall).toEqual({ action: true, media: false });
    expect(PRESET_SLOTS.halfBanner).toEqual({ action: true, media: false });
    expect(PRESET_SLOTS.landscape).toEqual({ action: true, media: true });
    expect(PRESET_SLOTS.portrait.media).toBe(true);
    expect(PRESET_SLOTS.squareLarge.media).toBe(true);
  });
});

describe("getLinkView presets", () => {
  const github = metadata("github", {
    target_type: "repository",
    provider_data: { star_count: 5 },
  });

  it("fills only the slots PRESET_SLOTS turns on", () => {
    expect(getLinkView(github, "squareSmall")).toMatchObject({
      action: undefined,
      media: undefined,
    });
    expect(getLinkView(github, "landscape").media).toEqual({
      kind: "images",
      urls: [],
      isGrid: false,
    });
  });

  it("applies provider then target preset overrides, one slot at a time", () => {
    const looks: Record<ProviderId, AnyProviderLook> = {
      ...providerLooks,
      github: {
        ...providerLooks.github,
        action: { label: "Follow", bg: "#f6f8fa", text: "#000000" },
        presets: { landscape: { action: false, media: false } },
        targets: { repository: { presets: { landscape: { action: true } } } },
      },
    };

    const repository = getLinkView(github, "landscape", looks);
    expect(repository.action?.label).toBe("Follow");
    expect(repository.media).toBeUndefined();

    const profile = getLinkView(
      metadata("github", { target_type: "profile" }),
      "landscape",
      looks,
    );
    expect(profile.action).toBeUndefined();
    expect(profile.media).toBeUndefined();
  });

  it.each(LINK_PRESETS)("shows no github action button in %s", (preset) => {
    expect(getLinkView(github, preset).action).toBeUndefined();
    expect(
      getLinkView(metadata("github", { target_type: "profile" }), preset)
        .action,
    ).toBeUndefined();
  });
});

describe("getLinkView github", () => {
  it("parses a contribution graph and falls back to images on bad JSON", () => {
    const graph = {
      total_contributions: 3,
      weeks: [
        {
          days: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
            count: weekday,
            level: 0,
            color: "#ebedf0",
            weekday,
          })),
        },
      ],
    };

    const withGraph = getLinkView(
      metadata("github", {
        target_type: "profile",
        image_url: "https://cdn.example/avatar.jpg",
        provider_data: {
          followers: 42,
          github_contribution_graph: JSON.stringify(graph),
        },
      }),
      "landscape",
    );
    expect(withGraph.media).toEqual({ kind: "graph", graph });

    const badGraph = getLinkView(
      metadata("github", {
        target_type: "profile",
        image_url: "https://cdn.example/avatar.jpg",
        provider_data: { github_contribution_graph: "{not-json" },
      }),
      "landscape",
    );
    expect(badGraph.media).toEqual({
      kind: "images",
      urls: ["https://cdn.example/avatar.jpg"],
      isGrid: false,
    });
  });
});

describe("getLinkView product_hunt and facebook", () => {
  it("shows upvote with count, or View without an icon", () => {
    expect(
      getLinkView(
        metadata("product_hunt", { provider_data: { votes_count: 1200 } }),
        "halfBanner",
      ).action,
    ).toMatchObject({ label: "Upvote", detail: "1.2K", icon: "upvote" });

    const withoutVotes = getLinkView(
      metadata("product_hunt", { provider_data: {} }),
      "halfBanner",
    );
    expect(withoutVotes.action).toMatchObject({ label: "View", icon: "none" });
    expect(withoutVotes.action?.detail).toBeUndefined();
  });

  it("formats compact numbers with one fraction digit", () => {
    expect(formatCompactNumber(1200)).toBe("1.2K");
  });

  it("returns no action for facebook", () => {
    const view = getLinkView(
      metadata("facebook", { target_type: "profile" }),
      "landscape",
    );
    expect(view.action).toBeUndefined();
    expect(view.media).toEqual({ kind: "images", urls: [], isGrid: false });
  });

  it("returns empty landscape images when metadata is missing", () => {
    const view = getLinkView(undefined, "landscape");
    expect(view.action).toBeUndefined();
    expect(view.media).toEqual({ kind: "images", urls: [], isGrid: false });
    expect(view.imageLocked).toBe(false);
  });
});

describe("provider look targets", () => {
  it("only references targets that exist in that provider's targetRules", () => {
    for (const definition of providerDefinitions) {
      const targetNames = definition.targetRules.targets.map(
        (target) => target.target,
      );
      const look: AnyProviderLook = definition.look;
      for (const key of Object.keys(look.targets ?? {})) {
        expect(targetNames).toContain(key);
      }
    }
  });
});
