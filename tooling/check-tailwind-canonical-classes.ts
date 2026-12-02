import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { extname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as ts from "typescript-dependency-cruiser";

const repositoryRoot = fileURLToPath(new URL("../", import.meta.url));
const stylesheetPath = resolve(
  repositoryRoot,
  "packages/ui/src/styles/globals.css",
);
const sourceRoots = [
  resolve(repositoryRoot, "apps/web/src"),
  resolve(repositoryRoot, "packages/ui/src"),
];
const sourceExtensions = new Set([".css", ".js", ".jsx", ".ts", ".tsx"]);
const classUtilityCalls = new Set([
  "cn",
  "clsx",
  "cva",
  "twJoin",
  "twMerge",
  "tv",
]);

export type TailwindClassOccurrence = Readonly<{
  candidate: string;
  filePath: string;
  line: number;
}>;

export type NonCanonicalTailwindClass = TailwindClassOccurrence &
  Readonly<{ canonical: string }>;

const addClassCandidates = (
  node: ts.Node,
  value: string,
  filePath: string,
  occurrences: TailwindClassOccurrence[],
  seenNodes: Set<ts.Node>,
): void => {
  if (seenNodes.has(node)) return;
  seenNodes.add(node);

  const sourceFile = node.getSourceFile();
  const line =
    sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line +
    1;

  for (const candidate of value.split(/\s+/u)) {
    if (candidate.length > 0) occurrences.push({ candidate, filePath, line });
  }
};

const collectStringLiterals = (
  node: ts.Node,
  filePath: string,
  occurrences: TailwindClassOccurrence[],
  seenNodes: Set<ts.Node>,
): void => {
  if (ts.isStringLiteralLike(node)) {
    addClassCandidates(node, node.text, filePath, occurrences, seenNodes);
    return;
  }

  if (ts.isTemplateExpression(node)) {
    addClassCandidates(
      node.head,
      node.head.text,
      filePath,
      occurrences,
      seenNodes,
    );
    for (const span of node.templateSpans)
      addClassCandidates(
        span.literal,
        span.literal.text,
        filePath,
        occurrences,
        seenNodes,
      );
    return;
  }

  ts.forEachChild(node, (child) => {
    collectStringLiterals(child, filePath, occurrences, seenNodes);
  });
};

const getPropertyName = (name: ts.PropertyName): string | undefined => {
  if (ts.isIdentifier(name) || ts.isStringLiteralLike(name)) return name.text;
  return undefined;
};

export const collectTailwindClassCandidates = (
  filePath: string,
  source: string,
): readonly TailwindClassOccurrence[] => {
  const scriptKind =
    filePath.endsWith(".tsx") || filePath.endsWith(".jsx")
      ? ts.ScriptKind.TSX
      : ts.ScriptKind.TS;
  const sourceFile = ts.createSourceFile(
    filePath,
    source,
    ts.ScriptTarget.Latest,
    true,
    scriptKind,
  );
  const occurrences: TailwindClassOccurrence[] = [];
  const seenNodes = new Set<ts.Node>();

  const visit = (node: ts.Node): void => {
    if (
      ts.isJsxAttribute(node) &&
      (node.name.getText(sourceFile) === "class" ||
        node.name.getText(sourceFile) === "className") &&
      node.initializer !== undefined
    ) {
      collectStringLiterals(node.initializer, filePath, occurrences, seenNodes);
    } else if (
      ts.isCallExpression(node) &&
      classUtilityCalls.has(
        ts.isIdentifier(node.expression)
          ? node.expression.text
          : ts.isPropertyAccessExpression(node.expression)
            ? node.expression.name.text
            : "",
      )
    ) {
      for (const argument of node.arguments)
        collectStringLiterals(argument, filePath, occurrences, seenNodes);
    } else if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) {
      if (/^class(?:Name|es)?$/iu.test(node.name.text) && node.initializer)
        collectStringLiterals(
          node.initializer,
          filePath,
          occurrences,
          seenNodes,
        );
    } else if (
      ts.isPropertyAssignment(node) &&
      (getPropertyName(node.name) === "class" ||
        getPropertyName(node.name) === "className")
    ) {
      collectStringLiterals(node.initializer, filePath, occurrences, seenNodes);
    }

    ts.forEachChild(node, visit);
  };

  visit(sourceFile);
  return occurrences;
};

const collectCssApplyCandidates = (
  filePath: string,
  source: string,
): readonly TailwindClassOccurrence[] => {
  const occurrences: TailwindClassOccurrence[] = [];
  const applyRule = /@apply\s+([^;]+);/gu;
  for (const match of source.matchAll(applyRule)) {
    const value = match[1];
    const offset = match.index;
    if (value === undefined || offset === undefined) continue;

    const line = source.slice(0, offset).split("\n").length;
    for (const candidate of value.split(/\s+/u)) {
      if (candidate.length > 0) occurrences.push({ candidate, filePath, line });
    }
  }
  return occurrences;
};

const getSourceFiles = (directoryPath: string): readonly string[] =>
  readdirSync(directoryPath, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = resolve(directoryPath, entry.name);
    if (entry.isDirectory()) return getSourceFiles(entryPath);
    if (entry.isFile() && sourceExtensions.has(extname(entry.name)))
      return [entryPath];
    return [];
  });

const collectRepositoryCandidates = (): readonly TailwindClassOccurrence[] => {
  const occurrences: TailwindClassOccurrence[] = [];

  for (const sourceRoot of sourceRoots) {
    for (const filePath of getSourceFiles(sourceRoot)) {
      const source = readFileSync(filePath, "utf8");
      if (extname(filePath) === ".css")
        occurrences.push(...collectCssApplyCandidates(filePath, source));
      else
        occurrences.push(...collectTailwindClassCandidates(filePath, source));
    }
  }

  return occurrences;
};

export const canonicalizeTailwindCandidates = (
  candidates: readonly string[],
): readonly string[] => {
  if (candidates.length === 0) return [];

  const result = spawnSync(
    "bun",
    ["x", "tailwindcss", "canonicalize", "--stream", "--css", stylesheetPath],
    {
      cwd: repositoryRoot,
      encoding: "utf8",
      input: `${candidates.join("\n")}\n`,
      maxBuffer: 16 * 1024 * 1024,
    },
  );

  if (result.error || result.status !== 0)
    throw new Error(
      result.error?.message ??
        (result.stderr.trim() ||
          "Tailwind CSS candidate canonicalization failed."),
    );

  const canonicalCandidates = result.stdout.trimEnd().split("\n");
  if (canonicalCandidates.length !== candidates.length)
    throw new Error(
      "Tailwind CSS returned an unexpected number of candidates.",
    );

  return canonicalCandidates;
};

export const findNonCanonicalTailwindClasses = (
  occurrences: readonly TailwindClassOccurrence[],
  canonicalize = canonicalizeTailwindCandidates,
): readonly NonCanonicalTailwindClass[] => {
  const candidates = [
    ...new Set(occurrences.map(({ candidate }) => candidate)),
  ];
  const canonicalCandidates = canonicalize(candidates);
  const canonicalByCandidate = new Map(
    candidates.map(
      (candidate, index) =>
        [candidate, canonicalCandidates[index] ?? candidate] as const,
    ),
  );

  return occurrences.flatMap((occurrence) => {
    const canonical = canonicalByCandidate.get(occurrence.candidate);
    return canonical === undefined || canonical === occurrence.candidate
      ? []
      : [{ ...occurrence, canonical }];
  });
};

const run = (): void => {
  const occurrences = collectRepositoryCandidates();
  const diagnostics = findNonCanonicalTailwindClasses(occurrences);

  if (diagnostics.length === 0) return;

  for (const { candidate, canonical, filePath, line } of diagnostics) {
    console.error(
      `${relative(repositoryRoot, filePath)}:${line}: class "${candidate}" can be written as "${canonical}" (tailwindcss/suggestCanonicalClasses).`,
    );
  }

  process.exitCode = 1;
};

if (import.meta.main) run();
