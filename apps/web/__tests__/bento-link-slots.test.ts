import type { BentoCommand } from "@/features/bento/commands";
import type { LinkItem } from "@/features/bento/items/link/types";
import { LinkContent } from "@/features/bento/items/link/content";
import { ActionSlot, MediaSlot } from "@/features/bento/items/link/slots";
import { parseBentoItem } from "@foundly/domain/bento";
import { handleSchema } from "@foundly/domain/page";
import { cleanup, render, screen } from "@testing-library/react";
import { createElement } from "react";
import * as v from "valibot";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

afterEach(() => {
  cleanup();
});

const owner = v.parse(handleSchema, "test-owner");

const createLink = (metadata?: LinkItem["data"]["metadata"]): LinkItem => {
  const layout = { x: 0, y: 0, preset: "squareLarge" as const };
  const item = parseBentoItem({
    id: "58e0a24d-3f4e-45f1-ac16-54b76618ddc0",
    type: "link",
    layouts: { wide: layout, compact: layout },
    data: { url: "https://youtube.com/@foundly", metadata },
    style: {},
  });
  if (item.type !== "link") throw new TypeError("Expected link fixture.");
  return item;
};

describe("MediaSlot and ActionSlot", () => {
  it("renders nothing when media or action is missing", () => {
    const { container: mediaContainer } = render(
      createElement(MediaSlot, {
        item: createLink(),
        preset: "squareLarge",
        isEditing: false,
        imageLocked: false,
      }),
    );
    expect(mediaContainer.firstChild).toBeNull();

    const { container: actionContainer } = render(
      createElement(ActionSlot, {}),
    );
    expect(actionContainer.firstChild).toBeNull();
  });

  it("shows the action label and detail", () => {
    render(
      createElement(ActionSlot, {
        action: {
          label: "Upvote",
          detail: "1.2K",
          bg: "#da552f",
          text: "#ffffff",
          icon: "upvote",
        },
      }),
    );
    expect(screen.getByText("Upvote")).toBeDefined();
    expect(screen.getByText("1.2K")).toBeDefined();
  });
});

describe("LinkContent locked youtube channel", () => {
  it("shows grid images and hides image controls for the owner", () => {
    const metadata = {
      requested_url: "https://youtube.com/@foundly",
      final_url: "https://youtube.com/@foundly",
      http_status: 200,
      title: "Foundly",
      description: null,
      image_url: "https://cdn.example/user.jpg",
      site_name: "YouTube",
      type: null,
      canonical_url: null,
      favicon_url: null,
      target_type: "channel",
      fetcher: "Fetcher",
      is_fallback: false,
      provider: "youtube",
      provider_data: {
        recent_video_thumbnail_urls: [
          "https://i.ytimg.com/a.jpg",
          "https://i.ytimg.com/b.jpg",
          "https://i.ytimg.com/c.jpg",
          "https://i.ytimg.com/d.jpg",
        ],
        subscriber_count: 1200,
      },
    } satisfies NonNullable<LinkItem["data"]["metadata"]>;
    const onCommand = vi.fn<(command: BentoCommand) => void>();

    render(
      createElement(LinkContent, {
        item: createLink(metadata),
        mode: "wide",
        isEditing: true,
        handle: owner,
        onCommand,
      }),
    );

    const frame = document.querySelector(".group\\/link-image");
    expect(frame).not.toBeNull();
    const images = frame?.querySelectorAll("img") ?? [];
    expect(images).toHaveLength(4);
    expect(images[0]?.getAttribute("src")).toBe("https://i.ytimg.com/a.jpg");
    expect(images[1]?.getAttribute("src")).toBe("https://i.ytimg.com/b.jpg");
    expect(images[2]?.getAttribute("src")).toBe("https://i.ytimg.com/c.jpg");
    expect(images[3]?.getAttribute("src")).toBe("https://i.ytimg.com/d.jpg");
    expect(screen.queryByRole("button", { name: "Add link image" })).toBeNull();
  });
});

describe("LinkContent locked instagram profile", () => {
  it("shows the provider grid and hides image controls when the item has image_url", () => {
    const metadata = {
      requested_url: "https://instagram.com/foundly",
      final_url: "https://instagram.com/foundly",
      http_status: 200,
      title: "Foundly",
      description: null,
      image_url: "https://cdn.example/user.jpg",
      site_name: "Instagram",
      type: null,
      canonical_url: null,
      favicon_url: null,
      target_type: "profile",
      fetcher: "Fetcher",
      is_fallback: false,
      provider: "instagram",
      provider_data: {
        recent_posts: [
          {
            shortcode: "a",
            permalink: "https://instagram.com/p/a",
            thumbnail_url: "https://cdn.instagram/a.jpg",
          },
          {
            shortcode: "b",
            permalink: "https://instagram.com/p/b",
            thumbnail_url: "https://cdn.instagram/b.jpg",
          },
          {
            shortcode: "c",
            permalink: "https://instagram.com/p/c",
            thumbnail_url: "https://cdn.instagram/c.jpg",
          },
          {
            shortcode: "d",
            permalink: "https://instagram.com/p/d",
            thumbnail_url: "https://cdn.instagram/d.jpg",
          },
        ],
      },
    } satisfies NonNullable<LinkItem["data"]["metadata"]>;
    const onCommand = vi.fn<(command: BentoCommand) => void>();

    render(
      createElement(LinkContent, {
        item: createLink(metadata),
        mode: "wide",
        isEditing: true,
        handle: owner,
        onCommand,
      }),
    );

    const frame = document.querySelector(".group\\/link-image");
    expect(frame).not.toBeNull();
    const sources = [...(frame?.querySelectorAll("img") ?? [])].map((image) =>
      image.getAttribute("src"),
    );
    expect(sources).toEqual([
      "https://cdn.instagram/a.jpg",
      "https://cdn.instagram/b.jpg",
      "https://cdn.instagram/c.jpg",
      "https://cdn.instagram/d.jpg",
    ]);
    expect(frame?.querySelector(".grid-cols-2")).not.toBeNull();
    expect(screen.queryByRole("button", { name: "Add link image" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Replace link image" }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Remove link image" }),
    ).toBeNull();
  });
});
