import { readdir, readFile } from "node:fs/promises";
import {
  dirname,
  extname,
  join,
  relative,
  resolve,
  sep,
} from "node:path";
import {
  createScanner,
  LanguageVariant,
  ScriptTarget,
  SyntaxKind,
} from "typescript/unstable/ast";
import { describe, expect, it } from "vitest";

const PROJECT_ROOT = resolve(process.cwd());
const SOURCE_ROOT = resolve(PROJECT_ROOT, "src");

interface ScannedToken {
  readonly kind: SyntaxKind;
  readonly value: string;
  readonly hasPrecedingLineBreak: boolean;
}

interface ModuleReference {
  readonly from: string;
  readonly specifier: string;
  readonly resolvedPath: string | null;
  readonly kind?: "type-only" | "runtime" | "dynamic-import" | "re-export" | "require";
}

interface ModuleGraph {
  readonly files: ReadonlyMap<string, string>;
  readonly references: readonly ModuleReference[];
}

interface ProjectConfig {
  readonly compilerOptions?: {
    readonly baseUrl?: string;
    readonly paths?: Readonly<Record<string, readonly string[]>>;
  };
}

async function sourceFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const path = join(directory, entry.name);
      return entry.isDirectory()
        ? sourceFiles(path)
        : entry.isFile() &&
            (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx"))
          ? [path]
          : [];
    }),
  );
  return nested.flat();
}

function scanTokens(source: string, origin = "<source>"): ScannedToken[] {
  const scanner = createScanner(
    true,
    LanguageVariant.Standard,
    source,
  );
  const tokens: ScannedToken[] = [];
  // Brace depth at which each open template substitution began. A `}` at
  // that depth closes the substitution, so the remaining template text must
  // be rescanned as a template token instead of as code.
  const templateSubstitutionDepths: number[] = [];
  let braceDepth = 0;
  let previousEnd = -1;
  for (;;) {
    let kind = scanner.scan();
    if (
      kind === SyntaxKind.CloseBraceToken &&
      templateSubstitutionDepths.length > 0 &&
      templateSubstitutionDepths[templateSubstitutionDepths.length - 1] ===
        braceDepth
    ) {
      kind = scanner.reScanTemplateToken(false);
      templateSubstitutionDepths.pop();
    }
    if (kind === SyntaxKind.OpenBraceToken) braceDepth += 1;
    else if (kind === SyntaxKind.CloseBraceToken) braceDepth -= 1;
    if (
      kind === SyntaxKind.TemplateHead ||
      kind === SyntaxKind.TemplateMiddle
    ) {
      templateSubstitutionDepths.push(braceDepth);
    }

    const end = scanner.getTokenEnd();
    if (kind !== SyntaxKind.EndOfFile && end <= previousEnd) {
      throw new Error(
        `Scanner failed to advance in ${origin} at offset ${end} ` +
          `(token ${SyntaxKind[kind]} ${JSON.stringify(scanner.getTokenValue())})`,
      );
    }
    previousEnd = end;

    tokens.push({
      kind,
      value: scanner.getTokenValue(),
      hasPrecedingLineBreak: scanner.hasPrecedingLineBreak(),
    });
    if (kind === SyntaxKind.EndOfFile) return tokens;
  }
}

function moduleSpecifiers(source: string, origin?: string): string[] {
  const tokens = scanTokens(source, origin);
  const specifiers: string[] = [];

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (!token) continue;

    if (
      token.kind === SyntaxKind.ImportKeyword &&
      tokens[index + 1]?.kind === SyntaxKind.OpenParenToken &&
      tokens[index + 2]?.kind === SyntaxKind.StringLiteral
    ) {
      specifiers.push(tokens[index + 2]!.value);
      continue;
    }

    if (
      token.kind === SyntaxKind.Identifier &&
      token.value === "require" &&
      tokens[index + 1]?.kind === SyntaxKind.OpenParenToken &&
      tokens[index + 2]?.kind === SyntaxKind.StringLiteral
    ) {
      specifiers.push(tokens[index + 2]!.value);
      continue;
    }

    if (
      token.kind !== SyntaxKind.ImportKeyword &&
      token.kind !== SyntaxKind.ExportKeyword
    ) {
      continue;
    }

    if (
      token.kind === SyntaxKind.ImportKeyword &&
      tokens[index + 1]?.kind === SyntaxKind.StringLiteral
    ) {
      specifiers.push(tokens[index + 1]!.value);
      continue;
    }

    for (let cursor = index + 1; cursor < tokens.length; cursor += 1) {
      const next = tokens[cursor];
      if (!next || next.kind === SyntaxKind.SemicolonToken) break;
      if (
        cursor > index + 1 &&
        next.hasPrecedingLineBreak &&
        (next.kind === SyntaxKind.ImportKeyword ||
          next.kind === SyntaxKind.ExportKeyword)
      ) {
        break;
      }
      if (
        next.kind === SyntaxKind.FromKeyword &&
        tokens[cursor + 1]?.kind === SyntaxKind.StringLiteral
      ) {
        specifiers.push(tokens[cursor + 1]!.value);
        break;
      }
    }
  }

  return specifiers;
}

function moduleReferenceKind(
  source: string,
  specifier: string,
): "type-only" | "runtime" | "dynamic-import" | "re-export" | "require" {
  for (const line of source.split(/\r?\n/u)) {
    if (!line.includes(specifier)) continue;
    const trimmed = line.trim();
    if (/^import\s+type\b/u.test(trimmed)) return "type-only";
    if (/^import\b/u.test(trimmed)) {
      const braceMatch = /^import\s*\{([^}]*)\}\s*from\b/u.exec(trimmed);
      if (braceMatch) {
        const members = braceMatch[1]!.split(",").map((member) => member.trim()).filter(Boolean);
        const allTypeOnly = members.length > 0 && members.every((member) =>
          /^type\b/u.test(member) ||
          /^\w+\s+as\s+type\b/u.test(member),
        );
        if (allTypeOnly) return "type-only";
      }
      return "runtime";
    }
  }
  if (source.includes(`import(${JSON.stringify(specifier)})`) ||
      source.includes(`import('${specifier}')`) ||
      source.includes(`import(\`${specifier}\`)`)) {
    return "dynamic-import";
  }
  if (source.includes(`require(${JSON.stringify(specifier)})`) ||
      source.includes(`require('${specifier}')`) ||
      source.includes(`require(\`${specifier}\`)`)) {
    return "require";
  }
  for (const line of source.split(/\r?\n/u)) {
    if (!line.includes(specifier)) continue;
    const trimmed = line.trim();
    if (/^export\s+type\b/u.test(trimmed)) return "type-only";
    if (/^export\b/u.test(trimmed)) return "re-export";
  }
  return "runtime";
}

function isResearchSource(filePath: string): boolean {
  const path = resolve(filePath);
  const pathFromSource = relative(SOURCE_ROOT, path);
  return (
    pathFromSource !== "" &&
    pathFromSource !== ".." &&
    !pathFromSource.startsWith(`..${sep}`) &&
    !path.split(sep).includes("node_modules") &&
    /\.(?:ts|tsx)$/.test(path)
  );
}

async function resolveLocalModule(
  from: string,
  specifier: string,
  config: ProjectConfig,
): Promise<string | null> {
  const moduleBases =
    specifier.startsWith(".")
      ? [resolve(dirname(from), specifier)]
      : specifier.startsWith("/")
        ? [resolve(PROJECT_ROOT, `.${specifier}`)]
        : aliasedModuleBases(specifier, config);
  const candidates = new Set<string>();

  for (const moduleBase of moduleBases) {
    if (/\.(?:ts|tsx)$/.test(moduleBase)) {
      candidates.add(moduleBase);
    } else if (moduleBase.endsWith(".js")) {
      candidates.add(moduleBase.slice(0, -3) + ".ts");
      candidates.add(moduleBase.slice(0, -3) + ".tsx");
    } else {
      candidates.add(`${moduleBase}.ts`);
      candidates.add(`${moduleBase}.tsx`);
      candidates.add(join(moduleBase, "index.ts"));
      candidates.add(join(moduleBase, "index.tsx"));
    }
  }

  for (const candidate of candidates) {
    if (!isResearchSource(candidate)) continue;
    try {
      await readFile(candidate);
      return resolve(candidate);
    } catch (error) {
      if (!isMissingFile(error)) throw error;
      continue;
    }
  }
  return null;
}

function isMissingFile(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

function aliasedModuleBases(
  specifier: string,
  config: ProjectConfig,
): string[] {
  const baseUrl = resolve(
    PROJECT_ROOT,
    config.compilerOptions?.baseUrl ?? ".",
  );
  const bases: string[] = [];

  for (const [pattern, targets] of Object.entries(
    config.compilerOptions?.paths ?? {},
  )) {
    const wildcardAt = pattern.indexOf("*");
    if (wildcardAt < 0 && specifier !== pattern) continue;
    const prefix = wildcardAt < 0 ? pattern : pattern.slice(0, wildcardAt);
    const suffix =
      wildcardAt < 0 ? "" : pattern.slice(wildcardAt + 1);
    if (
      !specifier.startsWith(prefix) ||
      !specifier.endsWith(suffix) ||
      specifier.length < prefix.length + suffix.length
    ) {
      continue;
    }
    const wildcard = specifier.slice(
      prefix.length,
      specifier.length - suffix.length,
    );
    for (const target of targets) {
      bases.push(resolve(baseUrl, target.replace("*", wildcard)));
    }
  }
  return bases;
}

async function moduleGraph(roots: readonly string[]): Promise<ModuleGraph> {
  const files = new Map<string, string>();
  const references: ModuleReference[] = [];
  const pending = roots.map((path) => resolve(path));
  const config = JSON.parse(
    await readFile(resolve(PROJECT_ROOT, "tsconfig.json"), "utf8"),
  ) as ProjectConfig;

  while (pending.length > 0) {
    const filePath = pending.pop()!;
    if (files.has(filePath) || !isResearchSource(filePath)) continue;

    const source = await readFile(filePath, "utf8");
    files.set(filePath, source);
    for (const specifier of moduleSpecifiers(source, filePath)) {
      const kind = moduleReferenceKind(source, specifier);
      const resolvedPath = await resolveLocalModule(filePath, specifier, config);
      references.push({ from: filePath, specifier, resolvedPath, kind });
      if (resolvedPath) pending.push(resolvedPath);
    }
  }

  return { files, references };
}

function sourcePath(filePath: string): string {
  return relative(SOURCE_ROOT, filePath).replaceAll("\\", "/").toLowerCase();
}

function modulePackageName(specifier: string): string {
  const segments = specifier.replace(/^node:/, "").split("/");
  return segments[0]?.startsWith("@")
    ? `${segments[0]}/${segments[1] ?? ""}`
    : (segments[0] ?? "");
}

function forbiddenReferences(
  graph: ModuleGraph,
  layer: "core" | "application" | "ui",
  allowEvidenceCore = false,
): string[] {
  const violations: string[] = [];

  for (const reference of graph.references) {
    if (reference.kind === "type-only") continue;
    const packageName = modulePackageName(reference.specifier).toLowerCase();
    const path = reference.resolvedPath ? sourcePath(reference.resolvedPath) : "";
    const packageIsForbidden = [
      "sql.js",
      "fs",
      "path",
      "crypto",
      "os",
    ].includes(packageName);
    const historyModule =
      path.startsWith("core/comparison-history/") ||
      path.startsWith("application/comparison-history/") ||
      path.includes("indexeddbhistorypersistence");
    const evidenceOrCompilerModule =
      /(?:^|\/)(?:evidence|compiler|concordance)(?:\/|\.|$)/.test(path) &&
      !(allowEvidenceCore && path.startsWith("core/evidence/"));
    const presentationModule =
      path.startsWith("components/") ||
      path === "app.tsx" ||
      path === "main.tsx";
    const platformModule = path.startsWith("platform/");
    const sqliteModule = path.startsWith("platform/sqlite/");
    const forbidden =
      packageName === "sql.js" ||
      packageIsForbidden ||
      sqliteModule ||
      evidenceOrCompilerModule ||
      (layer !== "ui" &&
        (packageName === "react" || packageName === "react-dom")) ||
      (layer === "core" &&
        (historyModule ||
          presentationModule ||
          platformModule ||
          path.startsWith("application/"))) ||
      (layer === "application" &&
        (historyModule ||
          presentationModule ||
          platformModule)) ||
      (layer === "ui" && platformModule);

    if (forbidden) {
      violations.push(
        `${sourcePath(reference.from)} -> ${reference.specifier}${
          reference.resolvedPath
            ? ` (${sourcePath(reference.resolvedPath)})`
            : ""
        }`,
      );
    }
  }

  const forbiddenGlobals = new Set([
    "indexeddb",
    "idbdatabase",
    "idbtransaction",
    "idbfactory",
    "sql",
    "sqlite",
    "sqlitedatabase",
  ]);
  for (const [filePath, source] of graph.files) {
    for (const token of scanTokens(source, filePath)) {
      if (
        (token.kind === SyntaxKind.Identifier ||
          token.kind === SyntaxKind.StringLiteral) &&
        forbiddenGlobals.has(token.value.toLowerCase())
      ) {
        violations.push(
          `${sourcePath(filePath)} uses prohibited API identifier ${token.value}`,
        );
      }
    }
  }

  return violations;
}

async function directoryRoots(path: string): Promise<string[]> {
  return sourceFiles(resolve(SOURCE_ROOT, path));
}

describe("Research dependency and authority boundaries", () => {
  it("keeps the transitive TypeScript-import Research Core graph out of platform and application layers", async () => {
    const graph = await moduleGraph(await directoryRoots("core/research"));

    expect(forbiddenReferences(graph, "core")).toEqual([]);
  });

  it("keeps Evidence Core dependent only on Evidence, Research, and Scripture Core", async () => {
    const graph = await moduleGraph(await directoryRoots("core/evidence"));
    const resolved = [...graph.files.keys()].map(sourcePath);

    expect(forbiddenReferences(graph, "core", true)).toEqual([]);
    expect(
      resolved.filter(
        (path) =>
          !path.startsWith("core/evidence/") &&
          !path.startsWith("core/research/") &&
          !path.startsWith("core/scripture/"),
      ),
    ).toEqual([]);
    expect(
      graph.references.filter((reference) => reference.resolvedPath === null),
    ).toEqual([]);
  });

  it("keeps the transitive TypeScript-import Research application graph independent of UI, platform, and History", async () => {
    const graph = await moduleGraph(
      await directoryRoots("application/research"),
    );

    expect(forbiddenReferences(graph, "application")).toEqual([]);
  });

  it("keeps the Research UI import graph away from persistence and platform APIs", async () => {
    const graph = await moduleGraph([
      resolve(SOURCE_ROOT, "components", "ResearchWorkbench.tsx"),
    ]);

    expect(forbiddenReferences(graph, "ui")).toEqual([]);
  });

  it("resolves the browser adapter's relative graph to the Research port and Core validator", async () => {
    const adapterPath = resolve(
      SOURCE_ROOT,
      "platform",
      "browser",
      "IndexedDbResearchPersistence.ts",
    );
    const graph = await moduleGraph([adapterPath]);
    const resolved = [...graph.files.keys()].map(sourcePath);

    expect(resolved).toContain(
      "platform/browser/indexeddbresearchpersistence.ts",
    );
    expect(resolved).toContain("application/research/researchpersistence.ts");
    expect(resolved).toContain("core/research/researchvalidation.ts");
    expect(resolved).toContain("platform/browser/openexistingindexeddb.ts");
    expect(
      graph.references.filter((reference) =>
        ["fs", "path", "crypto", "os"].includes(
          modulePackageName(reference.specifier),
        ),
      ),
    ).toEqual([]);
    expect(
      resolved.filter(
        (path) =>
          path !== "platform/browser/indexeddbresearchpersistence.ts" &&
          path !== "platform/browser/openexistingindexeddb.ts" &&
          !path.startsWith("application/research/") &&
          !path.startsWith("core/research/") &&
          !path.startsWith("core/scripture/"),
      ),
    ).toEqual([]);
  });

  it("keeps the Evidence persistence port between Application and Core", async () => {
    const portPath = resolve(
      SOURCE_ROOT,
      "application",
      "evidence",
      "evidencePersistence.ts",
    );
    const graph = await moduleGraph([portPath]);
    const resolved = [...graph.files.keys()].map(sourcePath).sort();

    expect(resolved).toEqual([
      "application/evidence/evidencepersistence.ts",
      "core/evidence/evidencetypes.ts",
      "core/research/researchtypes.ts",
    ]);
    expect(
      graph.references.filter((reference) => reference.resolvedPath === null),
    ).toEqual([]);
  });

  it("keeps Evidence startup coordination in Application above Core and persistence ports", async () => {
    const coordinatorPath = resolve(
      SOURCE_ROOT,
      "application",
      "evidence",
      "EvidenceStartupCoordinator.ts",
    );
    const graph = await moduleGraph([coordinatorPath]);
    const resolved = [...graph.files.keys()].map(sourcePath);

    expect(resolved).toContain(
      "application/evidence/evidencestartupcoordinator.ts",
    );
    expect(resolved).toContain("application/evidence/evidencepersistence.ts");
    expect(resolved).toContain("application/research/researchservice.ts");
    expect(resolved).toContain("core/evidence/evidencevalidation.ts");
    expect(resolved).toContain("core/research/researchtypes.ts");
    expect(
      resolved.some(
        (path) =>
          path.startsWith("platform/") || path.startsWith("components/"),
      ),
    ).toBe(false);
    expect(
      graph.references.filter((reference) => reference.resolvedPath === null),
    ).toEqual([]);
    expect(
      graph.references.filter((reference) =>
        ["fs", "path", "crypto", "os", "sql.js"].includes(
          modulePackageName(reference.specifier),
        ),
      ),
    ).toEqual([]);
  });

  it("keeps the Evidence browser adapter within its Application and Core dependencies", async () => {
    const adapterPath = resolve(
      SOURCE_ROOT,
      "platform",
      "browser",
      "IndexedDbEvidencePersistence.ts",
    );
    const graph = await moduleGraph([adapterPath]);
    const resolved = [...graph.files.keys()].map(sourcePath);

    expect(resolved).toContain(
      "platform/browser/indexeddbevidencepersistence.ts",
    );
    expect(resolved).toContain(
      "application/evidence/evidencepersistence.ts",
    );
    expect(
      graph.references.filter((reference) => reference.resolvedPath === null),
    ).toEqual([]);
    expect(
      resolved.filter(
        (path) =>
          path !== "platform/browser/indexeddbevidencepersistence.ts" &&
          !path.startsWith("application/evidence/") &&
          !path.startsWith("core/evidence/") &&
          !path.startsWith("core/research/") &&
          !path.startsWith("core/scripture/"),
      ),
    ).toEqual([]);
    expect(
      graph.references.filter((reference) =>
        ["fs", "path", "crypto", "os", "sql.js"].includes(
          modulePackageName(reference.specifier),
        ),
      ),
    ).toEqual([]);
  });

  it("keeps the Evidence browser adapter out of the UI import graph", async () => {
    const graph = await moduleGraph([
      resolve(SOURCE_ROOT, "App.tsx"),
      resolve(SOURCE_ROOT, "components", "ResearchWorkbench.tsx"),
    ]);
    const resolved = [...graph.files.keys()].map(sourcePath);

    expect(resolved).not.toContain(
      "platform/browser/indexeddbevidencepersistence.ts",
    );
    expect(resolved).not.toContain(
      "application/evidence/evidencepersistence.ts",
    );
    expect(forbiddenReferences(graph, "ui")).toEqual([]);
  });

  it("keeps application-level Research creation in the ResearchWorkbench", async () => {
    const app = await readFile(resolve(SOURCE_ROOT, "App.tsx"), "utf8");
    const workbench = await readFile(
      resolve(SOURCE_ROOT, "components", "ResearchWorkbench.tsx"),
      "utf8",
    );

    expect(callNames(app)).not.toContain("createResearchRun");
    expect(callNames(app)).not.toContain("createObservation");
    expect(callNames(workbench)).toContain("createResearchRun");
    expect(callNames(workbench)).toContain("createObservation");
  });

  it("does not export unsupported Research lifecycle operations", async () => {
    const service = await readFile(
      resolve(SOURCE_ROOT, "application", "research", "ResearchService.ts"),
      "utf8",
    );
    const identifiers = new Set(
      scanTokens(service)
        .filter((token) => token.kind === SyntaxKind.Identifier)
        .map((token) => token.value),
    );

    for (const operation of [
      "deleteObservation",
      "editObservation",
      "transferObservation",
      "deleteResearchRun",
      "archiveResearchRun",
    ]) {
      expect(identifiers).not.toContain(operation);
    }
  });
});

describe("Module import-kind and platform boundary fixtures", () => {
  it("classifies legal type-only imports separately from executable imports", () => {
    const source = [
      'import type { ReviewedThemeChainV3RuntimeCapability } from "./application/reviewedThemeChain/ReviewedThemeChainV3Runtime.js";',
      'import type { ReviewedThemeChainV3Snapshot } from "./core/reviewedThemeChainV3/index.js";',
      'import { createBrowserReviewedThemeChainV3Runtime } from "./platform/browser/createBrowserReviewedThemeChainV3Runtime.js";',
      'void import("./platform/browser/createBrowserReviewedThemeChainV3Runtime.js");',
      'require("./platform/sqlite/SqliteReviewedThemeChainV3Reader.js");',
      'export { ReviewedThemeChainV3RuntimeCapability } from "./application/reviewedThemeChain/ReviewedThemeChainV3Runtime.js";',
      'export type { ReviewedThemeChainV3RuntimeCapability } from "./application/reviewedThemeChain/ReviewedThemeChainV3Runtime.js";',
    ].join("\n");

    expect(moduleReferenceKind(source, "./application/reviewedThemeChain/ReviewedThemeChainV3Runtime.js")).toBe("type-only");
    expect(moduleReferenceKind(source, "./core/reviewedThemeChainV3/index.js")).toBe("type-only");
    expect(moduleReferenceKind(source, "./platform/browser/createBrowserReviewedThemeChainV3Runtime.js")).toBe("runtime");
    expect(moduleReferenceKind(source, "./platform/sqlite/SqliteReviewedThemeChainV3Reader.js")).toBe("require");
  });

  it("keeps runtime, dynamic, require and re-export Platform dependencies fail closed", () => {
    const platformRuntime = resolve(SOURCE_ROOT, "platform", "browser", "Runtime.ts");
    const fixtures = [
      {
        source: 'import { Runtime } from "../platform/browser/Runtime.js";',
        kind: "runtime" as const,
        specifier: "../platform/browser/Runtime.js",
      },
      {
        source: 'void import("../platform/browser/Runtime.js");',
        kind: "dynamic-import" as const,
        specifier: "../platform/browser/Runtime.js",
      },
      {
        source: 'require("../platform/browser/Runtime.js");',
        kind: "require" as const,
        specifier: "../platform/browser/Runtime.js",
      },
      {
        source: 'export { Runtime } from "../platform/browser/Runtime.js";',
        kind: "re-export" as const,
        specifier: "../platform/browser/Runtime.js",
      },
    ];

    for (const fixture of fixtures) {
      const graph: ModuleGraph = {
        files: new Map([[platformRuntime, fixture.source]]),
        references: [{
          from: platformRuntime,
          specifier: fixture.specifier,
          resolvedPath: platformRuntime,
          kind: fixture.kind,
        }],
      };
      expect(forbiddenReferences(graph, "ui").length).toBeGreaterThan(0);
    }
  });

  it("allows an isolated type-only capability edge and rejects indirect Platform reachability", () => {
    const uiFixture = resolve(SOURCE_ROOT, "components", "TypeOnlyFixture.tsx");
    const platformFixture = resolve(SOURCE_ROOT, "platform", "sqlite", "Fixture.ts");
    const source = 'import type { ReviewedThemeChainV3RuntimeCapability } from "../application/reviewedThemeChain/ReviewedThemeChainV3Runtime.js";';
    const allowed: ModuleGraph = {
      files: new Map([[uiFixture, source]]),
      references: [{
        from: uiFixture,
        specifier: "../application/reviewedThemeChain/ReviewedThemeChainV3Runtime.js",
        resolvedPath: resolve(SOURCE_ROOT, "application", "reviewedThemeChain", "ReviewedThemeChainV3Runtime.ts"),
        kind: "type-only",
      }],
    };
    expect(forbiddenReferences(allowed, "ui")).toEqual([]);

    const indirect: ModuleGraph = {
      files: new Map([[uiFixture, 'import { Runtime } from "../platform/browser/Runtime.js";'], [platformFixture, 'import "sql.js";']]),
      references: [{
        from: uiFixture,
        specifier: "../platform/browser/Runtime.js",
        resolvedPath: platformFixture,
        kind: "runtime",
      }],
    };
    expect(forbiddenReferences(indirect, "ui").length).toBeGreaterThan(0);
  });
});

describe("Architecture scanner progress invariant", () => {
  it("terminates and keeps scanning across `#` followed by a non-identifier inside template text", () => {
    const source = [
      "const message = `Current Unit #3 READY Evidence failed validation: ${detail}`;",
      "const nested = `${this.#blocked(\"x\")} Unit #3 ${value}`;",
      'import { later } from "./after-template.js";',
    ].join("\n");

    const tokens = scanTokens(source, "fixture");

    expect(tokens[tokens.length - 1]?.kind).toBe(SyntaxKind.EndOfFile);
    expect(
      tokens.filter((token) => token.kind === SyntaxKind.TemplateTail),
    ).toHaveLength(2);
    expect(
      tokens.some(
        (token) =>
          token.kind === SyntaxKind.Identifier && token.value === "READY",
      ),
    ).toBe(false);
    expect(moduleSpecifiers(source, "fixture")).toEqual([
      "./after-template.js",
    ]);
  });

  it("still detects prohibited API identifiers after template text containing `#`", () => {
    const filePath = resolve(SOURCE_ROOT, "components", "ScannerFixture.tsx");
    const source = [
      "const label = `Unit #3 ${count} pending`;",
      "const database = indexedDB;",
    ].join("\n");

    expect(
      forbiddenReferences(
        { files: new Map([[filePath, source]]), references: [] },
        "ui",
      ),
    ).toEqual([
      "components/scannerfixture.tsx uses prohibited API identifier indexedDB",
    ]);
  });

  it("raises an explicit diagnostic instead of stalling when the scanner cannot advance", () => {
    expect(() => scanTokens("const invalid = #3;", "stall-fixture")).toThrow(
      /Scanner failed to advance in stall-fixture at offset \d+/,
    );
  });

  it("still rejects a UI-layer dependency on application/evidence and core/evidence", async () => {
    const config = JSON.parse(
      await readFile(resolve(PROJECT_ROOT, "tsconfig.json"), "utf8"),
    ) as ProjectConfig;
    const fixturePath = resolve(
      SOURCE_ROOT,
      "components",
      "ForbiddenEvidenceFixture.tsx",
    );
    const source = [
      'import type { EvidencePersistencePort } from "../application/evidence/evidencePersistence.js";',
      'import type { EvidenceDecisionOutcome } from "../core/evidence/EvidenceTypes.js";',
      "export const label = `Unit #3 ${\"ready\"}`;",
    ].join("\n");

    const specifiers = moduleSpecifiers(source, fixturePath);
    const references: ModuleReference[] = [];
    for (const specifier of specifiers) {
      references.push({
        from: fixturePath,
        specifier,
        resolvedPath: await resolveLocalModule(fixturePath, specifier, config),
      });
    }

    expect(specifiers).toEqual([
      "../application/evidence/evidencePersistence.js",
      "../core/evidence/EvidenceTypes.js",
    ]);
    expect(references.map((reference) => reference.resolvedPath)).toEqual([
      resolve(SOURCE_ROOT, "application", "evidence", "evidencePersistence.ts"),
      resolve(SOURCE_ROOT, "core", "evidence", "EvidenceTypes.ts"),
    ]);
    expect(
      forbiddenReferences(
        { files: new Map([[fixturePath, source]]), references },
        "ui",
      ),
    ).toEqual([
      "components/forbiddenevidencefixture.tsx -> ../application/evidence/evidencePersistence.js (application/evidence/evidencepersistence.ts)",
      "components/forbiddenevidencefixture.tsx -> ../core/evidence/EvidenceTypes.js (core/evidence/evidencetypes.ts)",
    ]);
  });
});

function callNames(source: string): string[] {
  const tokens = scanTokens(source);
  const names: string[] = [];
  for (let index = 0; index < tokens.length - 2; index += 1) {
    const token = tokens[index];
    const next = tokens[index + 1];
    const afterNext = tokens[index + 2];
    if (
      token?.kind === SyntaxKind.Identifier &&
      next?.kind === SyntaxKind.DotToken &&
      afterNext?.kind === SyntaxKind.Identifier &&
      tokens[index + 3]?.kind === SyntaxKind.OpenParenToken
    ) {
      names.push(afterNext.value);
    }
  }
  return names;
}
