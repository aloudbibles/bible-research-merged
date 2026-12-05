import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function source(path: string): string {
  return readFileSync(path, "utf8");
}

describe("Formula Index browser dependency direction", () => {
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
