import type { BentoCommand } from "@/features/bento/commands";
import type { LinkItem } from "@/features/bento/items/link/types";
import { startBentoMediaUpload } from "@/features/bento/api";
import { LinkContent } from "@/features/bento/items/link/content";
import { parseBentoItem } from "@foundly/domain/bento";
import { handleSchema } from "@foundly/domain/page";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { createElement } from "react";
import * as v from "valibot";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

vi.mock("@/features/bento/api", () => ({
  startBentoMediaUpload: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

const url = "https://example.com";
const owner = v.parse(handleSchema, "test-owner");

const createLink = (metadata?: LinkItem["data"]["metadata"]): LinkItem => {
  const layout = { x: 0, y: 0, preset: "squareLarge" };
  const item = parseBentoItem({
    id: "58e0a24d-3f4e-45f1-ac16-54b76618ddc0",
    type: "link",
    layouts: { wide: layout, compact: layout },
    data: { url, metadata },
    style: {},
  });
  if (item.type !== "link") throw new TypeError("Expected link fixture.");
  return item;
};

const renderOwner = (item: LinkItem) => {
  const onCommand = vi.fn<(command: BentoCommand) => void>();
  const result = render(
    createElement(LinkContent, {
      item,
      mode: "wide",
      isEditing: true,
      handle: owner,
      onCommand,
    }),
  );
  return { ...result, onCommand };
};

describe("Bento link with no extracted metadata", () => {
  it("lets the owner set a title", () => {
    const item = createLink();
    const { onCommand } = renderOwner(item);
    const title = screen.getByRole("textbox", { name: "Link title" });

    fireEvent.change(title, { target: { value: "A custom title" } });
    fireEvent.blur(title);

    expect(onCommand).toHaveBeenCalledExactlyOnceWith({
      type: "update-data",
      id: item.id,
      itemType: "link",
      data: { url, metadata: { title: "A custom title" } },
    });
  });

  it("lets the owner upload an image without extracted metadata", async () => {
    const item = createLink({ title: "A custom title" });
    const { container, onCommand } = renderOwner(item);
    const objectKey = "bento-media/test-owner/new-preview";
    vi.mocked(startBentoMediaUpload).mockResolvedValue({
      objectKey,
      completion: Promise.resolve(),
    });
    expect(
      screen.getByRole("button", { name: "Add link image" }),
    ).toBeDefined();

    const input =
      container.querySelector<HTMLInputElement>('input[type="file"]');
    if (input === null) throw new Error("Image input was not mounted.");
    const file = new File(["image"], "preview.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(onCommand).toHaveBeenCalledExactlyOnceWith({
        type: "update-data",
        id: item.id,
        itemType: "link",
        data: {
          url,
          metadata: { title: "A custom title", image_url: objectKey },
        },
      });
    });
  });

  it("lets the owner remove an image that was added manually", () => {
    const item = createLink({
      title: "A custom title",
      image_url: "https://example.com/preview.png",
    });
    const { onCommand } = renderOwner(item);

    fireEvent.click(screen.getByRole("button", { name: "Remove link image" }));

    expect(onCommand).toHaveBeenCalledExactlyOnceWith({
      type: "update-data",
      id: item.id,
      itemType: "link",
      data: { url, metadata: { title: "A custom title", image_url: null } },
    });
  });

  it("shows a saved custom title and image to visitors without edit controls", () => {
    const imageUrl = "https://example.com/preview.png";
    render(
      createElement(LinkContent, {
        item: createLink({ title: "A custom title", image_url: imageUrl }),
        mode: "wide",
        isEditing: false,
      }),
    );

    expect(screen.getByText("A custom title")).toBeDefined();
    expect(screen.getByAltText("").getAttribute("src")).toBe(imageUrl);
    expect(screen.queryByRole("textbox", { name: "Link title" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Replace link image" }),
    ).toBeNull();
  });
});
