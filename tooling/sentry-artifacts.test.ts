import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vite-plus/test";
import { assertNoSourceMaps, stripSourceMaps } from "./sentry-artifacts.ts";

function withArtifacts(onVerify: (root: string) => void): void {
  const root = mkdtempSync(join(tmpdir(), "foundly-map-check-"));
  try {
    onVerify(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

describe("Sentry deployment artifact guard", () => {
  it("removes generated maps and standalone references but preserves debug IDs", () => {
    withArtifacts((root) => {
      mkdirSync(join(root, "client"));
      const script = join(root, "client", "app.mjs");
      const style = join(root, "client", "site.css");
      const map = join(root, "client", "app.MJS.MAP");
      writeFileSync(
        script,
        "export const value=1;\n//# sourceMappingURL=app.mjs.map\n//# debugId=kept\n",
      );
      writeFileSync(
        style,
        "body{color:black}\n/*# sourceMappingURL=data:application/json;base64,AAAA */\n",
      );
      writeFileSync(map, "{}");
      expect(() => {
        assertNoSourceMaps(root);
      }).toThrow(/app\.mjs/iu);
      stripSourceMaps(root);
      expect(existsSync(map)).toBe(false);
      expect(readFileSync(script, "utf8")).toBe(
        "export const value=1;\n//# debugId=kept\n",
      );
      expect(readFileSync(style, "utf8")).toBe("body{color:black}\n");
      expect(() => {
        assertNoSourceMaps(root);
      }).not.toThrow();
    });
  });

  it("fails closed on inline directives in precompressed assets", () => {
    withArtifacts((root) => {
      writeFileSync(
        join(root, "entry.js.gz"),
        gzipSync(
          "const a=1;\n//# sourceMappingURL=data:application/json;base64,AAAA\n",
        ),
      );
      expect(() => {
        assertNoSourceMaps(root);
      }).toThrow(/entry\.js\.gz/u);
      expect(() => {
        stripSourceMaps(root);
      }).toThrow(/entry\.js\.gz/u);
    });
  });

  it("refuses symlinks, including the deployment directory itself", () => {
    withArtifacts((root) => {
      mkdirSync(join(root, "target"));
      const link = join(root, "link");
      symlinkSync(join(root, "target"), link, "dir");
      expect(() => {
        assertNoSourceMaps(root);
      }).toThrow(/deployment entry: link/u);
      expect(() => {
        assertNoSourceMaps(link);
      }).toThrow(/real deployment directory/u);
    });
  });
});
