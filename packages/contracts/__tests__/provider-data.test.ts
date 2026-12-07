import { describe, expect, it } from "vite-plus/test";
import { isProviderData } from "../src/provider-data";

describe("provider data reported by the Scrapper", () => {
  it("accepts YouTube channel and video statistics without opening the schema", () => {
    expect(
      isProviderData("youtube", {
        channel_id: "UC-example",
        video_count: 42,
        comment_count: 0,
        category_id: "10",
        published_at: "2026-12-07T12:00:00Z",
      }),
    ).toBe(true);
    expect(isProviderData("youtube", { video_count: "42" })).toBe(false);
    expect(isProviderData("youtube", { unknown_field: true })).toBe(false);
  });

  it("accepts an exact YouTube Music album duration flag", () => {
    expect(
      isProviderData("youtube_music", {
        total_duration_seconds: 3021,
        total_duration_approximate: false,
      }),
    ).toBe(true);
    expect(
      isProviderData("youtube_music", { total_duration_approximate: "false" }),
    ).toBe(false);
  });

  it("accepts numeric and responsive SoundCloud widths, but not arbitrary strings", () => {
    expect(isProviderData("soundcloud", { embed: { width: 400 } })).toBe(true);
    expect(isProviderData("soundcloud", { embed: { width: "100%" } })).toBe(
      true,
    );
    expect(isProviderData("soundcloud", { embed: { width: "invalid" } })).toBe(
      false,
    );
  });
});
