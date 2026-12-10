import * as v from "valibot";
import { describe, expect, it } from "vite-plus/test";
import { parseBentoItem } from "../src/bento";
import { pageSaveRequestSchema } from "../src/page";

const layouts = {
  wide: { x: 0, y: 0, preset: "squareSmall" },
  compact: { x: 0, y: 0, preset: "squareSmall" },
} as const;

const items = [
  {
    type: "text",
    id: "fbe9b47f-35bf-4fcc-9bd5-b03a0928a4c8",
    layouts,
    style: {},
    data: { text: "A note" },
  },
  {
    type: "media",
    id: "6b6dad04-21da-4493-823d-6a7988673ae4",
    layouts,
    style: {},
    data: { objectKey: "media/example", mimeType: "image/png" },
  },
] as const;

const httpsUrl = "https://example.com/path";
const httpUrl = "http://example.com/path";
const pageSave = (item: unknown) => ({
  bento: { upserts: [item], deletes: [] },
});

describe.each(items)("$type item link URL", (item) => {
  it("accepts and preserves an HTTPS link", () => {
    const withLink = { ...item, data: { ...item.data, url: httpsUrl } };
    expect(v.parse(pageSaveRequestSchema, pageSave(withLink))).toEqual(
      pageSave(withLink),
    );
    expect(parseBentoItem(withLink)).toEqual(withLink);
  });

  it("allows clearing an optional link", () => {
    const blankLink = { ...item, data: { ...item.data, url: " " } };
    expect(v.parse(pageSaveRequestSchema, pageSave(blankLink))).toEqual(
      pageSave(item),
    );
    expect(v.parse(pageSaveRequestSchema, pageSave(item))).toEqual(
      pageSave(item),
    );
  });

  it("rejects an HTTP link in the API save schema", () => {
    const withLink = { ...item, data: { ...item.data, url: httpUrl } };
    expect(v.safeParse(pageSaveRequestSchema, pageSave(withLink)).success).toBe(
      false,
    );
  });

  it("keeps a legacy item readable without its invalid link", () => {
    const withLink = { ...item, data: { ...item.data, url: httpUrl } };
    const result = parseBentoItem(withLink);
    expect(result).toEqual(item);
    if ("url" in result.data) expect(result.data.url).toBeUndefined();
  });
});
