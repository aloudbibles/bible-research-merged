import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import * as ts from "typescript/unstable/ast";
import { describe, expect, it } from "vitest";

function source(path: string): string {
  return readFileSync(path, "utf8");
}

function sharedComponentPaths(directory = "src/features/themeChainPresentation"): string[] {
  return readdirSync(directory, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name))
    .flatMap((entry) => {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) return sharedComponentPaths(path);
      return entry.isFile() && /\.(?:ts|tsx)$/.test(entry.name) ? [path] : [];
    });
}

function moduleSpecifiers(moduleSource: string, fileName = "component.tsx"): string[] {
  const scanner = ts.createScanner(
    true,
    fileName.endsWith(".tsx") ? ts.LanguageVariant.JSX : ts.LanguageVariant.Standard,
    moduleSource,
  );
  const tokens: { readonly kind: ts.SyntaxKind; readonly value: string }[] = [];
  let token: ts.SyntaxKind;
  do {
    token = scanner.scan();
    tokens.push({ kind: token, value: scanner.getTokenValue() });
  } while (token !== ts.SyntaxKind.EndOfFile);

  const specifiers: string[] = [];
  const isStringLiteral = (candidate: { readonly kind: ts.SyntaxKind } | undefined) =>
    candidate?.kind === ts.SyntaxKind.StringLiteral ||
    candidate?.kind === ts.SyntaxKind.NoSubstitutionTemplateLiteral;

  for (let index = 0; index < tokens.length; index += 1) {
    const current = tokens[index]!;
    const next = tokens[index + 1];
    if (current.kind === ts.SyntaxKind.ImportKeyword) {
      if (next?.kind === ts.SyntaxKind.OpenParenToken && isStringLiteral(tokens[index + 2])) {
        specifiers.push(tokens[index + 2]!.value);
      } else if (isStringLiteral(next)) {
        specifiers.push(next!.value);
      } else {
        const fromIndex = tokens.findIndex((candidate, candidateIndex) =>
          candidateIndex > index && (
            candidate.kind === ts.SyntaxKind.SemicolonToken ||
            candidate.kind === ts.SyntaxKind.ImportKeyword ||
            candidate.kind === ts.SyntaxKind.ExportKeyword
          ),
        );
        const end = fromIndex === -1 ? tokens.length : fromIndex;
        for (let cursor = index + 1; cursor + 1 < end; cursor += 1) {
          if (tokens[cursor]!.kind === ts.SyntaxKind.FromKeyword &&
              isStringLiteral(tokens[cursor + 1])) {
            specifiers.push(tokens[cursor + 1]!.value);
            break;
          }
        }
      }
    } else if (current.kind === ts.SyntaxKind.ExportKeyword) {
      const endIndex = tokens.findIndex((candidate, candidateIndex) =>
        candidateIndex > index && (
          candidate.kind === ts.SyntaxKind.SemicolonToken ||
          candidate.kind === ts.SyntaxKind.ImportKeyword ||
          candidate.kind === ts.SyntaxKind.ExportKeyword
        ),
      );
      const end = endIndex === -1 ? tokens.length : endIndex;
      for (let cursor = index + 1; cursor + 1 < end; cursor += 1) {
        if (tokens[cursor]!.kind === ts.SyntaxKind.FromKeyword &&
            isStringLiteral(tokens[cursor + 1])) {
          specifiers.push(tokens[cursor + 1]!.value);
          break;
        }
      }
    } else if (
      current.kind === ts.SyntaxKind.RequireKeyword ||
      (current.kind === ts.SyntaxKind.Identifier && current.value === "require")
    ) {
      if (next?.kind === ts.SyntaxKind.OpenParenToken && isStringLiteral(tokens[index + 2])) {
        specifiers.push(tokens[index + 2]!.value);
      }
    }
  }

  return specifiers;
}

function isForbiddenSharedComponentSpecifier(specifier: string): boolean {
  return /(?:core\/(?:formulaThemeChain|reviewedThemeChain)|platform\/|scripts\/|Importer|Reader|sqlite)/i.test(specifier) ||
    /(?:themeChainPresentation\/(?:presentNativeThemeChain|presentReviewedThemeChain)|application\/(?:formulaThemeChain|reviewedThemeChain))/i.test(specifier);
}

describe("Formula Index browser dependency direction", () => {
  it("keeps Theme Chain Presentation adapters in the pure Application boundary", () => {
    const presentationSources = [
      "src/application/themeChainPresentation/ThemeChainPresentationModel.ts",
      "src/application/themeChainPresentation/ThemeChainPresentationError.ts",
      "src/application/themeChainPresentation/validateThemeChainPresentation.ts",
      "src/application/themeChainPresentation/presentationPrimitives.ts",
      "src/application/themeChainPresentation/reviewedThemeChainMapping.ts",
      "src/application/themeChainPresentation/presentNativeThemeChain.ts",
      "src/application/themeChainPresentation/presentReviewedThemeChain.ts",
      "src/application/themeChainPresentation/index.ts",
    ].map(source);

    for (const moduleSource of presentationSources) {
      expect(moduleSource).not.toContain("react");
      expect(moduleSource).not.toContain("ReactNode");
      expect(moduleSource).not.toContain("features/");
      expect(moduleSource).not.toContain("platform/sqlite");
      expect(moduleSource).not.toContain("scripts/");
      expect(moduleSource).not.toMatch(/from ["'][^"']*(?:Importer|importReviewedThemeChain)/i);
      expect(moduleSource).not.toContain("SqliteReviewedThemeChainReader");
      expect(moduleSource).not.toContain("IndexedDb");
      expect(moduleSource).not.toContain("HistoryPersistence");
      expect(moduleSource).not.toContain("ResearchPersistence");
    }
  });

  it("keeps shared Theme Chain presentation components limited to Presentation models and UI", () => {
    const componentPaths = sharedComponentPaths();
    expect(componentPaths.length).toBeGreaterThan(0);

    for (const path of componentPaths) {
      const moduleSource = source(path);
      expect(moduleSpecifiers(moduleSource, path).filter(isForbiddenSharedComponentSpecifier)).toEqual([]);
      expect(moduleSource).not.toMatch(/(?:HistoryPersistence|ResearchPersistence|IndexedDB|Sqlite)/);
    }
  });

  it("detects forbidden static imports, re-exports, dynamic imports, and require calls", () => {
    const references = moduleSpecifiers(`
      import type { Formula } from "../../core/formulaThemeChain/types.js";
      export { createReader } from "../../platform/sqlite/reader.js";
      void import("../../scripts/readThemeChain.js");
      require("../../application/formulaThemeChain/capability.js");
    `);

    expect(references).toEqual([
      "../../core/formulaThemeChain/types.js",
      "../../platform/sqlite/reader.js",
      "../../scripts/readThemeChain.js",
      "../../application/formulaThemeChain/capability.js",
    ]);
    expect(references.every(isForbiddenSharedComponentSpecifier)).toBe(true);
  });

  it("keeps browser runtime imports below the application and Core boundaries", () => {
    const runtime = source("src/platform/browser/createBrowserFormulaIndexRuntime.ts");
    const assets = source("src/platform/browser/formulaThemeChainAssets.ts");
    expect(runtime).toContain("application/formulaThemeChain/FormulaIndexCapability.js");
    expect(runtime).toContain("core/formulaThemeChain/index.js");
    expect(runtime).not.toContain("node:");
    expect(runtime).not.toContain("scripts/");
    expect(runtime).not.toContain("local-input/");
    expect(runtime).not.toContain("local-output/");
    expect(assets).not.toContain("node:");
  });

  it("composes production runtime once in main and does not create another Repository", () => {
    const main = source("src/main.tsx");
    expect(main).toContain("createBrowserFormulaIndexRuntime");
    expect(main).toContain("formulaIndexCapability={formulaIndexRuntime.capability}");
    expect(main).toContain("formulaChapterPairCapability={formulaIndexRuntime.chapterPairCapability}");
    expect(main).toContain("reviewedThemeChainRuntime.reader");
  });

  it("keeps UI and Core free of browser filesystem or script dependencies", () => {
    const workspace = source("src/features/formulaThemeChain/FormulaThemeChainWorkspace.tsx");
    const pane = source("src/features/formulaThemeChain/ThemeResearchPane.tsx");
    const types = source("src/core/formulaThemeChain/FormulaThemeChainTypes.ts");
    expect(workspace).not.toContain("node:");
    expect(workspace).not.toContain("assets/formula-theme-chain");
    expect(pane).not.toContain("node:");
    expect(pane).not.toContain("platform/sqlite");
    expect(pane).not.toContain("sql.js");
    expect(pane).not.toContain("assets/reviewed-theme-chain");
    expect(pane).toContain("application/reviewedThemeChain/ReviewedThemeChainReader.js");
    expect(types).not.toContain("platform/");
    expect(types).not.toContain("react");
  });
});
