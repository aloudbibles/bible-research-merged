import { beforeAll, describe, expect, it, vi } from "vitest";
import {
  importFingerprintPreparedPackages, selectFingerprintImportProjects,
  type FingerprintPreparedImportTarget,
} from "../../../src/application/fingerprint/importFingerprintPreparedPackages";
import { importerFixture } from "./importFixture";
import { projectionFixture, withPrepared } from "../../core/fingerprint/import/fixtureFactory";

let fixture: Awaited<ReturnType<typeof importerFixture>>;
beforeAll(async () => { fixture = await importerFixture(); });
function target(): FingerprintPreparedImportTarget {
  return {
    inspectInitialTargets: vi.fn(async () => []),
    appendInitialRevisionsAtomically: vi.fn(async () => { throw new Error("Unexpected append."); }),
    loadRevision: vi.fn(async () => null),
  };
}

describe("Prepared package application coordination", () => {
  it.each([[], ["fp07"], ["fp01", "fp01"], [""]].map((projects) => ({ projects })))("rejects invalid explicit selections $projects", ({ projects }) => {
    expect(() => selectFingerprintImportProjects(projects)).toThrow("PROJECT_SELECTION_INVALID");
  });

  it("accepts FP01 through FP06 in fixed order regardless of argument order", () => {
    expect(selectFingerprintImportProjects(["fp06", "fp03", "fp02", "fp05", "fp01", "fp04"]))
      .toEqual(["fp01", "fp02", "fp03", "fp04", "fp05", "fp06"]);
  });

  it("uses FP01 then FP02 and preflights every package before any append", async () => {
    const port = target();
    const calls: string[] = [];
    vi.mocked(port.inspectInitialTargets).mockImplementation(async (drafts) => {
      calls.push(drafts[0]!.passage.bookCode);
      return drafts[0]!.passage.bookCode === "Num"
        ? [{ inputIndex: 0, revisions: [], witnessConflict: true }] : [];
    });
    await expect(importFingerprintPreparedPackages(["fp02", "fp01"], fixture.load, port))
      .rejects.toThrow("CORRECTED_IMPORT_REQUIRES_AUTHORIZATION");
    expect(calls).toEqual(["Gen", "Num"]);
    expect(port.appendInitialRevisionsAtomically).not.toHaveBeenCalled();
  });

  it("projects all selected inputs before any target inspection or append", async () => {
    const port = target();
    await expect(importFingerprintPreparedPackages(["fp01", "fp02"], async (project) =>
      project === "fp01" ? fixture.fp01 : { ...fixture.fp02, preparedPackageSha256: "0".repeat(64) }, port))
      .rejects.toThrow("PREPARED_PACKAGE_HASH_MISMATCH");
    expect(port.inspectInitialTargets).not.toHaveBeenCalled();
    expect(port.appendInitialRevisionsAtomically).not.toHaveBeenCalled();
  });

  it("rejects a selected project paired with another project's input", async () => {
    await expect(importFingerprintPreparedPackages(["fp02"], async () => fixture.fp01, target()))
      .rejects.toThrow("PROJECT_SELECTION_INVALID");
  });

  it("rejects overlapping Artifact keys before inspecting or writing the target", async () => {
    const { prepared, input } = projectionFixture();
    const changed = withPrepared(input, {
      ...prepared, chapters: prepared.chapters.map((chapter, index) => index === 0 ? {
        ...chapter, artifact: { ...chapter.artifact, artifactKey: fixture.fp02ArtifactKey },
      } : chapter),
    });
    const port = target();
    await expect(importFingerprintPreparedPackages(["fp01", "fp02"],
      async (project) => project === "fp01" ? changed : fixture.fp02, port)).rejects.toThrow("ARTIFACT_KEY_OVERLAP");
    expect(port.inspectInitialTargets).not.toHaveBeenCalled();
  });
});
