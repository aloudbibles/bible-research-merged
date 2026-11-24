import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const testDirectory = dirname(fileURLToPath(import.meta.url));
const repositoryRoot = resolve(testDirectory, "../..");

function readSource(relativePath: string): string {
  return readFileSync(resolve(repositoryRoot, relativePath), "utf8");
}

describe("removed P3 development tools", () => {
  it("does not assemble or render removed development controls in browser startup", () => {
    const mainSource = readSource("src/main.tsx");

    expect(mainSource).not.toContain("ResearchSnapshotExportControl");
    expect(mainSource).not.toContain("P3FirstDatasetApplyControl");
    expect(mainSource).not.toContain("researchSnapshotExport");
    expect(mainSource).not.toContain("p3FirstDatasetApply");
    expect(mainSource).not.toContain("Close Bible directory");
  });

  it("does not leave removed visible text or module files in src/dev", () => {
    const devDirectory = resolve(repositoryRoot, "src/dev");
    const devFiles = readdirSync(devDirectory);
    const devSource = devFiles
      .filter((name) => name.endsWith(".ts") || name.endsWith(".tsx"))
      .map((name) => readSource(`src/dev/${name}`))
      .join("\n");

    expect(devFiles).not.toContain("ResearchSnapshotExportControl.tsx");
    expect(devFiles).not.toContain("researchSnapshotExport.ts");
    expect(devFiles).not.toContain("P3FirstDatasetApplyControl.tsx");
    expect(devFiles).not.toContain("p3FirstDatasetApply.ts");
    expect(devSource).not.toContain("Development research snapshot export");
    expect(devSource).not.toContain("Export research snapshot");
    expect(devSource).not.toContain("Development P3 first-dataset apply");
    expect(devSource).not.toContain("Apply P3 first dataset");
  });

  it("normal startup source does not contain P3 apply or snapshot initialization", () => {
    const mainSource = readSource("src/main.tsx");

    expect(mainSource).not.toContain("RESEARCH_SNAPSHOT_EXPORT_READY");
    expect(mainSource).not.toContain("P3_FIRST_DATASET");
  });
});
