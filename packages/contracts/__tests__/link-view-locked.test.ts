import { describe, expect, it } from "vite-plus/test";
import type { ProviderId } from "../src/providers";
import { getLinkView, type Preset } from "../src/link-view";
import { parseScrapperMetadataResponse } from "../src/metadata";

const metadata = (
  provider: ProviderId,
  overrides: {
    target_type?: string;
    image_url?: string | null;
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

const urls = (host: string, names: readonly string[]): string[] =>
  names.map((name) => `https://${host}/${name}.jpg`);

const FOUR = ["a", "b", "c", "d"];

const channelView = (
  thumbnailUrls: readonly string[],
  imageUrl: string | null = null,
  preset: Preset = "landscape",
) =>
  getLinkView(
    metadata("youtube", {
      target_type: "channel",
      image_url: imageUrl,
      provider_data: { recent_video_thumbnail_urls: thumbnailUrls },
    }),
    preset,
  );

describe("getLinkView youtube", () => {
  const youtubeUrls = urls("i.ytimg.com", FOUR);

  it("uses locked channel grid and ignores image_url when four images are present", () => {
    const view = getLinkView(
      metadata("youtube", {
        target_type: "channel",
        image_url: "https://cdn.example/user.jpg",
        provider_data: {
          recent_video_thumbnail_urls: youtubeUrls,
          subscriber_count: 1200,
        },
      }),
      "squareLarge",
    );

    expect(view.media).toEqual({
      kind: "images",
      urls: youtubeUrls,
      isGrid: true,
    });
    expect(view.imageLocked).toBe(true);
    expect(view.action).toMatchObject({
      label: "Watch",
      detail: "1.2K",
      icon: "none",
    });
  });

  it.each([0, 3])(
    "unlocks the channel and shows image_url when the grid has %i images",
    (count) => {
      const view = channelView(
        youtubeUrls.slice(0, count),
        "https://cdn.example/channel.jpg",
      );

      expect(view.media).toEqual({
        kind: "images",
        urls: ["https://cdn.example/channel.jpg"],
        isGrid: false,
      });
      expect(view.imageLocked).toBe(false);
    },
  );

  it("unlocks the channel with an empty image when the grid is short and image_url is unset", () => {
    const view = channelView(youtubeUrls.slice(0, 3));

    expect(view.media).toEqual({ kind: "images", urls: [], isGrid: false });
    expect(view.imageLocked).toBe(false);
  });

  it("counts only https images toward the four-image grid", () => {
    const view = channelView(
      [...youtubeUrls.slice(0, 3), "http://i.ytimg.com/d.jpg"],
      "https://cdn.example/channel.jpg",
    );

    expect(view.media).toEqual({
      kind: "images",
      urls: ["https://cdn.example/channel.jpg"],
      isGrid: false,
    });
    expect(view.imageLocked).toBe(false);
  });

  it("drops non-https provider image urls from a locked grid", () => {
    const view = channelView(["http://i.ytimg.com/x.jpg", ...youtubeUrls]);

    expect(view.media).toEqual({
      kind: "images",
      urls: youtubeUrls,
      isGrid: true,
    });
    expect(view.imageLocked).toBe(true);
  });
});

const instagramPost = (
  name: string,
  thumbnail = `https://cdn.instagram/${name}.jpg`,
) => ({
  shortcode: name,
  permalink: `https://instagram.com/p/${name}`,
  thumbnail_url: thumbnail,
});

describe("getLinkView instagram", () => {
  it("returns the locked instagram profile grid even when image_url is set", () => {
    const withUserImage = getLinkView(
      metadata("instagram", {
        target_type: "profile",
        image_url: "https://cdn.example/me.jpg",
        provider_data: {
          recent_posts: FOUR.map((name) => instagramPost(name)),
        },
      }),
      "landscape",
    );
    expect(withUserImage.media).toEqual({
      kind: "images",
      urls: urls("cdn.instagram", FOUR),
      isGrid: true,
    });
    expect(withUserImage.imageLocked).toBe(true);
  });

  it("unlocks the instagram profile when fewer than four posts have https thumbnails", () => {
    const view = getLinkView(
      metadata("instagram", {
        target_type: "profile",
        image_url: "https://cdn.example/me.jpg",
        provider_data: {
          recent_posts: [
            instagramPost("a"),
            instagramPost("b", "http://insecure.example/b.jpg"),
            instagramPost("c"),
            instagramPost("d"),
          ],
        },
      }),
      "landscape",
    );
    expect(view.media).toEqual({
      kind: "images",
      urls: ["https://cdn.example/me.jpg"],
      isGrid: false,
    });
    expect(view.imageLocked).toBe(false);
  });
});

describe("getLinkView x", () => {
  const tweetMedia = urls("pbs.twimg.com", FOUR).map((media_url_https) => ({
    media_url_https,
    type: "photo",
    ext_alt_text: "",
  }));

  it("returns the locked x tweet grid even when image_url is set", () => {
    const view = getLinkView(
      metadata("x", {
        target_type: "tweet",
        image_url: "https://cdn.example/me.jpg",
        provider_data: { media_details: tweetMedia },
      }),
      "squareLarge",
    );
    expect(view.media).toEqual({
      kind: "images",
      urls: tweetMedia.map(({ media_url_https }) => media_url_https),
      isGrid: true,
    });
    expect(view.imageLocked).toBe(true);
  });

  it("unlocks the x tweet when it has fewer than four media images", () => {
    const view = getLinkView(
      metadata("x", {
        target_type: "tweet",
        image_url: "https://cdn.example/me.jpg",
        provider_data: { media_details: tweetMedia.slice(0, 3) },
      }),
      "squareLarge",
    );
    expect(view.media).toEqual({
      kind: "images",
      urls: ["https://cdn.example/me.jpg"],
      isGrid: false,
    });
    expect(view.imageLocked).toBe(false);
  });
});

const xPost = (name: string) => ({
  id_str: "1",
  permalink: "https://x.com/i/status/1",
  thumbnail_url: `https://pbs.twimg.com/media/${name}.jpg`,
});

const profileView = (count: number) =>
  getLinkView(
    metadata("x", {
      target_type: "profile",
      image_url: "https://cdn.example/me.jpg",
      provider_data: {
        recent_posts: FOUR.slice(0, count).map((name) => xPost(name)),
      },
    }),
    "squareLarge",
  );

describe("getLinkView x profile", () => {
  it("returns the locked x profile grid even when image_url is set", () => {
    const view = profileView(4);
    expect(view.media).toEqual({
      kind: "images",
      urls: urls("pbs.twimg.com/media", FOUR),
      isGrid: true,
    });
    expect(view.imageLocked).toBe(true);
  });

  it("unlocks the x profile when it has fewer than four recent images", () => {
    const view = profileView(3);
    expect(view.media).toEqual({
      kind: "images",
      urls: ["https://cdn.example/me.jpg"],
      isGrid: false,
    });
    expect(view.imageLocked).toBe(false);
  });
});
