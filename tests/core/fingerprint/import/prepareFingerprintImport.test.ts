import { describe, expect, it, vi } from "vitest";
import { prepareFingerprintImport } from "../../../../src/core/fingerprint/import/prepareFingerprintImport";
import { validateSourceSelectionManifest } from "../../../../src/core/fingerprint/import/sourceSelectionManifest";
import { syntheticInputs } from "./fixtureFactory";

describe("prepareFingerprintImport", () => {
  it("prepares the full synthetic canonical scope deterministically without database writes", async () => {
    const input = syntheticInputs();
    const first = await prepareFingerprintImport(input);
    const second = await prepareFingerprintImport(input);
    expect(first.preparedImport.status).toBe("VALID");
    expect(first.preparedImport.chapters).toHaveLength(117);
    expect(first.preparedImport.chapters[0]?.passage.canonicalLabel).toBe("Gen.1.1-Gen.1.1");
    expect(first.preparedImport.chapters.at(-1)?.passage.canonicalLabel).toBe("Lev.27.1-Lev.27.1");
    expect(first.validationReport.summary.databaseWritesPerformed).toBe(0);
    expect(first.preparedImport).toEqual(second.preparedImport);
    expect(first.validationReport).toEqual(second.validationReport);
  });

  it("uses the supplied SHA-256 capability for source and corpus bytes without a fallback", async () => {
    const input = syntheticInputs();
    const sha256 = vi.fn(input.sha256);
    const result = await prepareFingerprintImport({ ...input, sha256 });
    expect(result.preparedImport.status).toBe("VALID");
    expect(sha256.mock.calls.map(([bytes]) => bytes)).toEqual([input.sourceBytes, input.corpusBytes]);
    await expect(prepareFingerprintImport({
      ...input,
      sha256: () => { throw new Error("SHA-256 provider unavailable."); },
    })).rejects.toThrow("SHA-256 provider unavailable.");
  });

  it("rejects source hash mismatches without returning a partial chapter batch", async () => {
    const input = syntheticInputs();
    const corrupted = input.sources.map((source) => ({
      ...source,
      bytes: source.bytes?.slice() ?? null,
    }));
    const bytes = corrupted[0]!.bytes;
    if (bytes === null) throw new Error("Synthetic source bytes are required.");
    bytes[0] ^= 1;
    const result = await prepareFingerprintImport({
      ...input,
      sources: corrupted,
    });
    expect(result.preparedImport.status).toBe("REJECTED");
    expect(result.preparedImport.chapters).toEqual([]);
    expect(result.validationReport.errors.map(({ code }) => code)).toContain("SOURCE_HASH_MISMATCH");
    expect(result.validationReport.summary.sourceHashMismatches).toBe(1);
    expect(result.validationReport.summary.databaseWritesPerformed).toBe(0);
  });

  it("rejects unlisted source bytes rather than parsing them", async () => {
    const input = syntheticInputs();
    const result = await prepareFingerprintImport({
      ...input,
      sources: [
        ...input.sources,
        { sourceId: "unlisted", path: "audit/extra.txt", bytes: new TextEncoder().encode("unlisted") },
      ],
    });
    expect(result.preparedImport.status).toBe("REJECTED");
    expect(result.preparedImport.chapters).toEqual([]);
    expect(result.validationReport.errors.map(({ code }) => code)).toContain("UNLISTED_SOURCE_INPUT");
  });

  it("reports overlapping manifest selections and missing Scripture validation evidence", async () => {
    const input = syntheticInputs();
    const source = input.manifest.sources[0]!;
    const overlap = validateSourceSelectionManifest({
      ...input.manifest,
      sources: [
        ...input.manifest.sources,
        {
          ...source,
          sourceId: "overlap",
          path: "artifacts/overlap.txt",
          include: [{ bookCode: "Gen", startChapter: 1, endChapter: 1 }],
        },
      ],
    });
    expect(overlap.diagnostics.map(({ code }) => code)).toContain("SOURCE_SELECTION_OVERLAP");

    const result = await prepareFingerprintImport({
      ...input,
      scripture: { ...input.scripture, validationEvidence: null },
    });
    expect(result.preparedImport.status).toBe("REJECTED");
    expect(result.validationReport.errors.map(({ code }) => code))
      .toContain("SCRIPTURE_VALIDATION_EVIDENCE_MISSING");
    expect(result.preparedImport.chapters).toEqual([]);
  });
});
