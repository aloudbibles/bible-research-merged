import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { scanModuleReferences } from "./helpers/moduleReferenceScanner.js";

const importRoot = resolve(process.cwd(), "src/core/fingerprint/import");

async function sourceFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return entry.isFile() && entry.name.endsWith(".ts") ? [path] : [];
  }));
  return nested.flat();
}

describe("Fingerprint import dependency direction", () => {
  it("keeps the visible Passage Fingerprint panel and its App integration free of concrete storage and asset paths", async () => {
    for (const path of ["src/App.tsx", "src/components/PassageFingerprintPanel.tsx",
      "src/components/passageFingerprintOverlayModel.ts", "src/application/fingerprint/projectPassageFingerprintStructure.ts"]) {
      const source = await readFile(resolve(process.cwd(), path), "utf8");
      const scan = scanModuleReferences(path, source,
        "presentation-free-of-concrete-storage-and-asset-paths");
      expect(scan.parseErrors).toEqual([]);
      const violations = scan.references.filter((reference) =>
        reference.kind !== "type-only" &&
        /(?:^node:|^sql\.js$|(?:^|\/)platform(?:\/|$)|(?:^|\/)assets\/|(?:^|\/)scripts\/)/u.test(reference.specifier),
      );
      expect(violations).toEqual([]);
      expect(source).not.toMatch(/\b(?:SqliteFingerprintRepository|fingerprintSchema|appendRevision|appendReviewDecision|exportDatabase|fetch|indexedDB)\b/u);
    }
  });

  it("keeps the production importer application boundary free of SQL, files and concrete Platform dependencies", async () => {
    const source = await readFile(resolve(process.cwd(),
      "src/application/fingerprint/importFingerprintPreparedPackages.ts"), "utf8");
    expect(source).not.toMatch(/from\s+["'](?:node:|sql\.js|react|[^"']*platform)/u);
    expect(source).not.toMatch(/\b(?:SELECT|INSERT|UPDATE|DELETE|PRAGMA|indexedDB|window|document)\b/u);
  });

  it("keeps Core parser, validator and persistence projector independent of concrete runtime APIs", async () => {
    const files = await sourceFiles(importRoot);
    const contents = await Promise.all(files.map((file) => readFile(file, "utf8")));
    const forbidden = /from\s+["'](?:node:|sql\.js|react|(?:[^"']*\/)?(?:fs|path|crypto|sqlite|browser|platform)(?:\/[^"']*)?)["']|import\s*\(\s*["'](?:node:|sql\.js|[^"']*(?:sqlite|browser|platform))/u;
    expect(contents.filter((source) => forbidden.test(source))).toEqual([]);
    expect(contents.filter((source) =>
      /\b(?:globalThis\.)?(?:window|document|indexedDB|localStorage|sessionStorage|crypto)\b/u.test(source),
    )).toEqual([]);
    expect(contents.filter((source) => /\bMath\.random\s*\(|\brandomUUID\s*\(|\bDate\.now\s*\(/u.test(source))).toEqual([]);
  });
});
