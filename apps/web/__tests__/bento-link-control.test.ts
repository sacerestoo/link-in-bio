import { BentoLinkControl } from "@/features/bento/items/shared/link-control";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { OverlayProvider } from "overlay-kit";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

afterEach(cleanup);

describe("Bento item link control", () => {
  it.each(["adfasdf", "asdf asdfasdf"])(
    "does not commit %j to the item",
    async (value) => {
      const onCommit = vi.fn((url: string | undefined) => url);
      render(
        createElement(OverlayProvider, {
          children: createElement(BentoLinkControl, {
            label: "Text",
            value: "https://example.com",
            onCommit,
          }),
        }),
      );
      fireEvent.click(screen.getByRole("button", { name: "Edit text link" }));
      const input = await screen.findByRole("textbox", { name: "Text URL" });
      fireEvent.change(input, { target: { value } });
      fireEvent.blur(input);

      expect(onCommit).not.toHaveBeenCalled();
      expect(input.getAttribute("aria-invalid")).toBe("true");
    },
  );
});
