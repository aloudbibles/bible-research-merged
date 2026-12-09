import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function source(path: string): string {
  return readFileSync(path, "utf8");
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
    const componentSources = [
      "src/features/themeChainPresentation/ThemeChainPresentationContent.tsx",
      "src/features/themeChainPresentation/ThemeChainDetailSections.tsx",
      "src/features/themeChainPresentation/ThemeChainScriptureGroups.tsx",
      "src/features/themeChainPresentation/ThemeChainNavigationList.tsx",
      "src/features/themeChainPresentation/ThemeChainStepList.tsx",
      "src/features/themeChainPresentation/ThemeChainBranchList.tsx",
      "src/features/themeChainPresentation/ThemeChainComparisonView.tsx",
      "src/features/themeChainPresentation/ThemeChainPresentationState.tsx",
      "src/features/themeChainPresentation/SharedThemeChainResearchView.tsx",
      "src/features/themeChainPresentation/index.ts",
    ].map(source);

    for (const moduleSource of componentSources) {
      expect(moduleSource).not.toMatch(
        /from ["'][^"']*(?:core\/(?:formulaThemeChain|reviewedThemeChain)|platform\/|scripts\/|Importer|Reader|sqlite)/i,
      );
      expect(moduleSource).not.toMatch(
        /from ["'][^"']*(?:themeChainPresentation\/(?:presentNativeThemeChain|presentReviewedThemeChain)|application\/(?:formulaThemeChain|reviewedThemeChain))/i,
      );
      expect(moduleSource).not.toMatch(/(?:HistoryPersistence|ResearchPersistence|IndexedDB|Sqlite)/);
    }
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
