import type { BentoLinkAddHandler } from "@/features/bento/hooks/use-bento-link-adder";
import { BentoLinkAddPopover } from "@/features/bento/ui/bento-link-add-popover";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

afterEach(cleanup);

const openPopover = (onLinkAdd: BentoLinkAddHandler) => {
  render(createElement(BentoLinkAddPopover, { onLinkAdd }));
  fireEvent.click(screen.getByRole("button", { name: "Add link" }));
  return screen.getByRole("textbox", { name: "Link URL" });
};

const paste = (input: HTMLElement, text: string) =>
  fireEvent.paste(input, { clipboardData: { getData: () => text } });

describe("Bento link add popover", () => {
  it("uses the light trigger style while the popover is expanded", () => {
    render(
      createElement(BentoLinkAddPopover, {
        onLinkAdd: vi.fn<BentoLinkAddHandler>(),
      }),
    );
    const trigger = screen.getByRole("button", { name: "Add link" });

    expect(trigger.getAttribute("aria-expanded")).not.toBe("true");
    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(trigger.classList.contains("aria-expanded:bg-white")).toBe(true);
    expect(trigger.classList.contains("aria-expanded:text-black")).toBe(true);
    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).not.toBe("true");
  });

  it.each([
    [" https://example.com/page\n", "https://example.com/page"],
    ["example.com/page", "https://example.com/page"],
  ])("adds %j and closes immediately on paste", (value, expected) => {
    const onLinkAdd = vi.fn<BentoLinkAddHandler>();
    const input = openPopover(onLinkAdd);

    expect(paste(input, value)).toBe(false);
    expect(onLinkAdd).toHaveBeenCalledExactlyOnceWith(expected);
    expect(
      screen
        .getByRole("button", { name: "Add link" })
        .getAttribute("aria-expanded"),
    ).not.toBe("true");
  });

  it.each([
    "adfasdf",
    "asdf asdfasdf",
    "http://example.com",
    "https://a.test\nhttps://b.test",
  ])("shows the same error for invalid paste %j", (value) => {
    const onLinkAdd = vi.fn<BentoLinkAddHandler>();
    const input = openPopover(onLinkAdd);

    expect(paste(input, value)).toBe(false);
    expect(onLinkAdd).not.toHaveBeenCalled();
    expect(screen.getByPlaceholderText("Enter a valid HTTPS URL.")).toBe(input);
  });

  it.each(["adfasdf", "asdf asdfasdf"])(
    "rejects typed %j before adding it and clears the error on close",
    (value) => {
      const onLinkAdd = vi.fn<BentoLinkAddHandler>();
      const input = openPopover(onLinkAdd);
      const trigger = screen.getByRole("button", { name: "Add link" });

      fireEvent.change(input, { target: { value } });
      fireEvent.click(screen.getByRole("button", { name: /^Add$/u }));

      expect(onLinkAdd).not.toHaveBeenCalled();
      expect(screen.getByPlaceholderText("Enter a valid HTTPS URL.")).toBe(
        input,
      );
      expect(input.getAttribute("aria-invalid")).toBe("true");
      expect(
        input.classList.contains("aria-invalid:placeholder:text-destructive"),
      ).toBe(true);

      fireEvent.click(trigger);
      fireEvent.click(trigger);
      expect(
        screen.getByPlaceholderText("Add link...").getAttribute("aria-invalid"),
      ).toBe("false");
    },
  );

  it("still submits a typed link with the Add button", async () => {
    const onLinkAdd = vi.fn<BentoLinkAddHandler>();
    const input = openPopover(onLinkAdd);

    fireEvent.change(input, { target: { value: "https://example.com" } });
    fireEvent.click(screen.getByRole("button", { name: /^Add$/u }));
    expect(onLinkAdd).toHaveBeenCalledExactlyOnceWith("https://example.com");
    await waitFor(() => {
      expect(screen.queryByRole("textbox")).toBeNull();
    });
  });
});
