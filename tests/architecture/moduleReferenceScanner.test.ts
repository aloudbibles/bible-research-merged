import { describe, expect, it } from "vitest";
import { scanModuleReferences } from "./helpers/moduleReferenceScanner.js";

function result(source: string, file = "sample.ts") {
  return scanModuleReferences(file, source,
    "module-reference-scanner-test");
}

describe("architecture module reference scanner", () => {
  it("allows legal type-only imports and import-type/typeof-import queries", () => {
    const scan = result(`
      import type { PlatformRuntime } from "./platform/runtime.js";
      import { type PlatformType, runtimeValue } from "./platform/runtime.js";
      type Direct = import("./application/types.js").Direct;
      type Other = typeof import("./application/types.js");
    `);
    expect(scan.parseErrors).toEqual([]);
    expect(scan.references.map((reference) =>
      [reference.specifier, reference.kind],
    ).slice(0, 3)).toEqual([
      ["./platform/runtime.js", "type-only"],
      ["./platform/runtime.js", "type-only"],
      ["./platform/runtime.js", "runtime"],
    ]);
    expect(scan.references.map((reference) => reference.specifier))
      .toContain("./application/types.js");
  });

  it("ignores comments and ordinary/template strings", () => {
    const scan = result(`
      // import "./fake-comment.js";
      const ordinary = 'import("./fake-string.js")';
      const template = \`export * from "./fake-template.js"\`;
    `);
    expect(scan.parseErrors).toEqual([]);
    expect(scan.references).toEqual([]);
  });

  it("classifies runtime imports, side-effect imports, dynamic imports and require", () => {
    const scan = result(`
      import { runtimeValue } from "concrete-platform";
      import * as Platform from "concrete-platform";
      import "concrete-platform";
      const loaded = await import("concrete-platform");
      const required = require("concrete-platform");
    `);
    expect(scan.parseErrors).toEqual([]);
    expect(scan.references.map((reference) =>
      [reference.kind, reference.specifier],
    )).toEqual([
      ["runtime", "concrete-platform"],
      ["runtime", "concrete-platform"],
      ["runtime", "concrete-platform"],
      ["dynamic-import", "concrete-platform"],
      ["require", "concrete-platform"],
    ]);
  });

  it("classifies mixed imports without exempting runtime members", () => {
    const scan = result(`
      import { type PlatformType, runtimeValue } from "concrete-platform";
    `);
    expect(scan.references.map((reference) =>
      [reference.kind, reference.specifier],
    )).toEqual([
      ["type-only", "concrete-platform"],
      ["runtime", "concrete-platform"],
    ]);
  });

  it("classifies runtime and type re-exports", () => {
    const scan = result(`
      export { runtimeValue } from "concrete-platform";
      export * from "concrete-platform";
      export * as Platform from "concrete-platform";
      export type { PlatformType } from "concrete-platform";
    `);
    expect(scan.references.map((reference) =>
      [reference.kind, reference.specifier],
    )).toEqual([
      ["re-export", "concrete-platform"],
      ["re-export", "concrete-platform"],
      ["re-export", "concrete-platform"],
      ["type-only", "concrete-platform"],
    ]);
  });

  it("detects Node fs, sql.js and legacy runtime dependencies", () => {
    for (const specifier of [
      "node:fs",
      "node:fs/promises",
      "sql.js",
      "./platform/aloudbibles/SqliteAloudBiblesRepositorySource.js",
    ]) {
      const scan = result(`import value from "${specifier}";`);
      expect(scan.references[0]?.specifier).toBe(specifier);
      expect(scan.references[0]?.kind).toBe("runtime");
    }
  });

  it("preserves evidence for mixed legal and illegal imports", () => {
    const scan = result(`
      import type { Legal } from "./platform/legal.js";
      import { illegal } from "./platform/illegal.js";
    `);
    expect(scan.references).toHaveLength(2);
    expect(scan.references[0]?.line).toBe(2);
    expect(scan.references[1]?.line).toBe(3);
  });

  it("returns explicit syntax parse errors instead of silently ignoring files", () => {
    const scan = result(`const broken = {`, "broken.ts");
    expect(scan.parseErrors.length).toBeGreaterThan(0);
  });

  it("normalizes relative and .js specifiers while preserving aliases", () => {
    const scan = result(`
      import value from "../platform/runtime.js";
      import alias from "@/platform/runtime";
    `);
    expect(scan.references.map((reference) => reference.specifier)).toEqual([
      "../platform/runtime.js",
      "@/platform/runtime",
    ]);
  });
});
