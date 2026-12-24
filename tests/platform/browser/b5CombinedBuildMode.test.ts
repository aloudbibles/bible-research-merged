import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("B5.2-E1 combined build mode", () => {
  const packageJson = JSON.parse(readFileSync("package.json", "utf8")) as {
    scripts: Record<string, string>;
  };
  const viteConfig = readFileSync("vite.config.ts", "utf8");
  const main = readFileSync("src/main.tsx", "utf8");

  it("defines an independent combined command and output mode", () => {
    expect(packageJson.scripts.build)
      .toContain("--mode production");
    expect(packageJson.scripts["build:bible-bundled-cuvs-ui-v1"])
      .toContain("--outDir dist-bible-bundled-cuvs-ui-v1");
    expect(packageJson.scripts["build:bible-bundled-cuvs-ui-v1-light"])
      .toContain("--outDir dist-b5-2-f-isolated");
    expect(viteConfig).toContain("bible-bundled-cuvs-ui-v1");
    expect(viteConfig).toContain("BRM_B5_COMBINED");
  });

  it("preserves default, bundled-only, and candidate-only mode separation", () => {
    expect(viteConfig).toContain("mode === 'cuvs-ui-v1'");
    expect(viteConfig).toContain("mode === 'bible-bundled-candidate'");
    expect(viteConfig).toContain("mode === 'bible-bundled-cuvs-ui-v1'");
    expect(viteConfig).toContain("mode === 'production'");
    expect(main).toContain('import.meta.env.BRM_B5_CUVS_UI_CANDIDATE === "1"');
  });

  it("keeps the candidate reader explicit and never routes unknown works to it", () => {
    expect(readFileSync("src/platform/browser/createBrowserCuvsUiFingerprintRuntime.ts", "utf8"))
      .toContain('query.workCode !== "CUVS"');
    expect(readFileSync("src/platform/browser/createBrowserCuvsUiFingerprintRuntime.ts", "utf8"))
      .toContain("native.capability.getForPassage");
  });

  it("binds bundled startup to CUVS and KJV without JND product resources", () => {
    const index = JSON.parse(readFileSync(
      "macos-build-assets/m2b1-b5-light/assets/bible/bundled-library-index.json",
      "utf8",
    )) as { works: Record<string, unknown> };
    expect(Object.keys(index.works).sort()).toEqual(["CUVS", "KJV"]);
    expect(viteConfig).toContain("macos-build-assets/m2b1-b5-light/assets/brm-fingerprint-kjv.sqlite");
    expect(viteConfig).toContain("macos-build-assets/m2b1-b5-light/assets/bible");
  });
});
