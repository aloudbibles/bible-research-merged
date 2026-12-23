import { describe, expect, it } from "vitest";
import { prepareFingerprintImport } from "../../../../src/core/fingerprint/import/prepareFingerprintImport";
import { validatePreparedFingerprintImport } from "../../../../src/core/fingerprint/import/validatePreparedFingerprintImport";
import { syntheticInputs } from "./fixtureFactory";

describe("validatePreparedFingerprintImport", () => {
  it("accepts the prepared canonical package and rejects source-range coverage gaps", async () => {
    const input = syntheticInputs();
    const result = await prepareFingerprintImport(input);
    expect(validatePreparedFingerprintImport(
      result.preparedImport,
      input.manifest,
      await (await import("../../../../src/core/fingerprint/import/scriptureChapterIndex")).buildScriptureChapterIndex(
        input.scripture,
        input.manifest.scriptureWitness,
        input.sha256,
      ),
    )).toEqual([]);

    const invalid = structuredClone(result.preparedImport) as unknown as {
      chapters: Array<{ revision: { steps: Array<Record<string, unknown>> } }>;
    };
    invalid.chapters[0]!.revision.steps[0]!.sourceRange = "Genesis 1:2";
    const scripture = await (await import("../../../../src/core/fingerprint/import/scriptureChapterIndex"))
      .buildScriptureChapterIndex(input.scripture, input.manifest.scriptureWitness, input.sha256);
    const diagnostics = validatePreparedFingerprintImport(invalid, input.manifest, scripture);
    expect(diagnostics.map(({ code }) => code)).toContain("SOURCE_RANGE_INVALID");
    expect(diagnostics.map(({ code }) => code)).toContain("COVERAGE_GAP");
  });

  it("rejects a package with an unauthorized Concept projection", async () => {
    const input = syntheticInputs();
    const result = await prepareFingerprintImport(input);
    const invalid = structuredClone(result.preparedImport) as unknown as {
      chapters: Array<{ revision: { steps: Array<Record<string, unknown>> } }>;
    };
    invalid.chapters[0]!.revision.steps[0]!.concept = "unauthorized";
    const { buildScriptureChapterIndex } = await import(
      "../../../../src/core/fingerprint/import/scriptureChapterIndex"
    );
    const scripture = await buildScriptureChapterIndex(input.scripture, input.manifest.scriptureWitness, input.sha256);
    const diagnostics = validatePreparedFingerprintImport(invalid, input.manifest, scripture);
    expect(diagnostics.map(({ code }) => code)).toContain("CONCEPT_ADOPTION_FORBIDDEN");
  });
});
