import {
  lstatSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join, relative } from "node:path";
import { brotliDecompressSync, gunzipSync } from "node:zlib";

const sourceMapFile = /\.map(?:\.(?:br|gz))?$/iu;
const textArtifact =
  /\.(?:[cm]?js|jsx|[cm]?ts|tsx|css|html?|xhtml|svg|json)(?:\.(?:br|gz))?$/iu;
const sourceMapDirective = /(?:\/\/|\/\*)\s*[#@]\s*sourceMappingURL\s*=/u;
const standaloneSourceMapLine =
  /^[\t ]*\/\/\s*[#@]\s*sourceMappingURL\s*=[^\r\n]*(?:\r?\n|$)/gmu;
const standaloneSourceMapBlock =
  /^[\t ]*\/\*\s*[#@]\s*sourceMappingURL\s*=(?:(?!\*\/)[\s\S])*\*\/[\t ]*(?:\r?\n|$)/gmu;

function visitFiles(
  root: string,
  onFile: (path: string, name: string) => void,
): void {
  if (!lstatSync(root).isDirectory()) {
    throw new Error(
      "Source-map inspection requires a real deployment directory.",
    );
  }

  const visitDirectory = (directory: string): void => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) visitDirectory(path);
      else if (entry.isFile()) onFile(path, entry.name);
      else
        throw new Error(
          `Cannot inspect deployment entry: ${relative(root, path)}`,
        );
    }
  };

  visitDirectory(root);
}

function readArtifact(path: string): string {
  const data = readFileSync(path);
  if (/\.gz$/iu.test(path)) return gunzipSync(data).toString("utf8");
  if (/\.br$/iu.test(path)) return brotliDecompressSync(data).toString("utf8");
  return data.toString("utf8");
}

/** Fail closed without printing the contents of a deployment artifact. */
export function assertNoSourceMaps(root: string): void {
  visitFiles(root, (path, name) => {
    if (sourceMapFile.test(name)) {
      throw new Error(
        `Source map must not be deployed: ${relative(root, path)}`,
      );
    }
    if (
      textArtifact.test(name) &&
      sourceMapDirective.test(readArtifact(path))
    ) {
      throw new Error(
        `Source-map reference must not be deployed: ${relative(root, path)}`,
      );
    }
  });
}

/** Call only after upload to Sentry; never strip Debug ID directives. */
export function stripSourceMaps(root: string): void {
  visitFiles(root, (path, name) => {
    if (sourceMapFile.test(name)) {
      rmSync(path);
      return;
    }
    if (textArtifact.test(name) && !/\.(?:br|gz)$/iu.test(name)) {
      const source = readArtifact(path);
      const cleaned = source
        .replaceAll(standaloneSourceMapLine, "")
        .replaceAll(standaloneSourceMapBlock, "");
      if (cleaned !== source) writeFileSync(path, cleaned);
    }
  });
  // Refuse unexpected markers instead of risking edits to inline code,
  // string literals, or precompressed artifacts.
  assertNoSourceMaps(root);
}
