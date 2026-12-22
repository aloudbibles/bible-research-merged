import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import * as ts from "typescript/unstable/ast";
import { describe, expect, it } from "vitest";

const repositoryRoot = process.cwd();

function source(path: string): string {
  return readFileSync(path, "utf8");
}

function sharedComponentPaths(
  directory = join(repositoryRoot, "src", "features", "themeChainPresentation"),
): string[] {
  return readdirSync(directory, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name))
    .flatMap((entry) => {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) return sharedComponentPaths(path);
      const isTypeScriptSource =
        (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) &&
        !entry.name.endsWith(".d.ts");
      return entry.isFile() && isTypeScriptSource
        ? [relative(repositoryRoot, path).replaceAll("\\", "/")]
        : [];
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
  const normalizedSpecifier = specifier.replaceAll("\\", "/");
  return /(?:core\/(?:formulaThemeChain|reviewedThemeChain)|platform\/|scripts\/|Importer|Reader|sqlite)/i.test(normalizedSpecifier) ||
    /(?:themeChainPresentation\/(?:presentNativeThemeChain|presentReviewedThemeChain)|application\/reviewedThemeChain)/i.test(normalizedSpecifier) ||
    /(?:^|\/)(?:core\/comparison-history\/(?:HistoryTimeline|index)|application\/comparison-history\/historyPersistence|application\/research\/(?:ResearchService|researchPersistence|index|EvaluationClosureService|AssessmentCompletionService|evaluationAssessmentPersistence)|platform\/browser\/(?:IndexedDbHistoryPersistence|IndexedDbResearchPersistence|IndexedDbEvaluationAssessmentPersistence|LocalStorageScriptureSearchHistoryStore)|application\/scripture-search\/ScriptureSearchHistoryStore)(?:\.|\/|$)/i.test(normalizedSpecifier);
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
    expect(componentPaths).toContain(
      "src/features/themeChainPresentation/index.ts",
    );
    expect(componentPaths).toContain(
      "src/features/themeChainPresentation/SharedThemeChainResearchView.tsx",
    );
    expect(componentPaths.some((file) => file.endsWith(".d.ts"))).toBe(false);

    for (const path of componentPaths) {
      const moduleSource = source(path);
      expect(moduleSpecifiers(moduleSource, path).filter(isForbiddenSharedComponentSpecifier)).toEqual([]);
    }
  });

  it("allows UI, Presentation, and read-only imports without allowing History or Research writes", () => {
    const allowedReferences = moduleSpecifiers(`
      import React from "react";
      import type { ThemeChainPresentationModel } from "../../application/themeChainPresentation/ThemeChainPresentationModel.js";
      import { ThemeChainBadges } from "./ThemeChainPresentationContent.js";
      import type { ResearchHistoryReadView } from "../../application/research/ResearchHistoryReadService.js";
    `);
    expect(allowedReferences).toHaveLength(4);
    expect(allowedReferences.every(isForbiddenSharedComponentSpecifier)).toBe(false);
    expect(allowedReferences.filter(isForbiddenSharedComponentSpecifier)).toEqual([]);
  });

  it("detects History and Research write capabilities in every import form", () => {
    const references = moduleSpecifiers(`
      import { HistoryTimeline } from "../../core/comparison-history/HistoryTimeline.js";
      import type { HistoryPersistencePort } from "../../application/comparison-history/historyPersistence.js";
      export { IndexedDbHistoryPersistence } from "../../platform/browser/IndexedDbHistoryPersistence.js";
      void import("../../application/research/ResearchService.js");
      require("../../application/research/researchPersistence.js");
      export { IndexedDbResearchPersistence } from "../../platform/browser/IndexedDbResearchPersistence.js";
      import { EvaluationClosureService } from "../../application/research/EvaluationClosureService.js";
      import { AssessmentCompletionService } from "../../application/research/AssessmentCompletionService.js";
      import type { EvaluationAssessmentPersistencePort } from "../../application/research/evaluationAssessmentPersistence.js";
      void import("../../platform/browser/IndexedDbEvaluationAssessmentPersistence.js");
      import * as Research from "../../application/research/index.js";
      import { ScriptureSearchHistoryStore } from "../../application/scripture-search/ScriptureSearchHistoryStore.js";
      import { LocalStorageScriptureSearchHistoryStore } from "../../platform/browser/LocalStorageScriptureSearchHistoryStore.js";
    `);

    expect(references).toHaveLength(13);
    expect(references.every(isForbiddenSharedComponentSpecifier)).toBe(true);
  });

  it("keeps Formula import Presentation and Application free of Platform runtime imports", () => {
    const presentation = source("src/features/themeChainPresentation/N447ExcelImportView.tsx");
    const application = source("src/application/themeChainExcel/FormulaImportCapability.ts");
    expect(presentation).not.toContain("platform/sqlite");
    expect(presentation).not.toContain("platform/browser");
    expect(presentation).not.toContain("SavedThemeChainSqlite");
    expect(presentation).not.toContain("SqliteThemeChainImportStaging");
    expect(application).not.toContain("platform/");
    expect(application).not.toContain("sql.js");
    expect(application).not.toContain("node:");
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
