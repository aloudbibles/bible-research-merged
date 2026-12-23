import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  CANDIDATE_PACKAGE_ID,
  buildCandidateArtifactSet,
  checkCandidates,
  prepareCandidates,
  readVerifiedCuvsJohn,
  strictByteArraysEqual,
  STEP_DEFINITIONS,
} from "../../scripts/l2l3/generateJohn46Candidates.js";
import { validateL2ObservationEnvelope } from "../../src/core/fingerprint/l2/validateL2ObservationEnvelope.js";

describe("John 4-6 L2 candidate generation", () => {
  it("reads CUVS John 4-6 through the repository source model with exact coverage", async () => {
    const source = await readVerifiedCuvsJohn();
    expect(source.sourceSha256).toBe("55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3");
    expect(source.sourceBytes.byteLength).toBe(3159350);
    expect(source.verseCounts).toEqual({ 4: 54, 5: 47, 6: 71 });
  });

  it("builds complete contiguous candidate ranges and validates each L2 envelope", async () => {
    const set = await buildCandidateArtifactSet();
    expect(set.chapter4.steps.map((step) => {
      const range = step.address.source_range_parsed!;
      return [range.start_verse, range.end_verse];
    })).toEqual([[1,3],[4,15],[16,26],[27,38],[39,42],[43,54]]);
    expect(set.chapter5.steps.map((step) => {
      const range = step.address.source_range_parsed!;
      return [range.start_verse, range.end_verse];
    })).toEqual([[1,9],[10,15],[16,18],[19,30],[31,47]]);
    expect(set.chapter6.steps.map((step) => {
      const range = step.address.source_range_parsed!;
      return [range.start_verse, range.end_verse];
    })).toEqual([[1,15],[16,21],[22,27],[28,40],[41,51],[52,59],[60,66],[67,71]]);
    expect(set.manifest.chapterStepCounts).toEqual({ "4": 6, "5": 5, "6": 8 });
    expect(set.manifest.totalStepCount).toBe(19);
    for (const [chapter, artifact] of [[4, set.chapter4], [5, set.chapter5], [6, set.chapter6]] as const) {
      expect(() => validateL2ObservationEnvelope(artifact)).not.toThrow();
      expect(artifact.address).toEqual({ work_code: "CUVS", book_code: "John", chapter });
      expect(artifact.steps.map((step) => step.observation.step_order)).toEqual(
        Array.from({ length: artifact.steps.length }, (_, index) => index + 1));
      let nextVerse = 1;
      for (const step of artifact.steps) {
        const range = step.address.source_range_parsed!;
        expect(range.start_verse).toBe(nextVerse);
        expect(range.end_verse).toBeGreaterThanOrEqual(range.start_verse);
        nextVerse = range.end_verse + 1;
      }
      expect(nextVerse).toBe(({ 4: 55, 5: 48, 6: 72 } as const)[chapter]);
      expect(STEP_DEFINITIONS[chapter].length).toBe(artifact.steps.length);
    }
  });

  it("generates byte-identical repeat runs and saves a candidate-only manifest", async () => {
    const root = await mkdtemp(join(tmpdir(), "brm-john-46-candidates-"));
    try {
      const first = await prepareCandidates(root);
      const second = await prepareCandidates(root);
      expect(second.hashes).toEqual(first.hashes);
      expect(second.byteLengths).toEqual(first.byteLengths);
      await expect(checkCandidates(root)).resolves.toEqual(first);
      const manifest = JSON.parse(await readFile(join(root, "l2-candidate-manifest.json"), "utf8"));
      expect(manifest.candidatePackageId).toBe(CANDIDATE_PACKAGE_ID);
      expect(manifest.ownerReviewStatus).toBe("PENDING_FINAL_OWNER_REVIEW");
      expect(manifest.candidateStatusFields).toEqual({
        candidateStatus: "NOT_APPROVED",
        productionRegistrationAuthorized: false,
        l3GenerationAuthorized: false,
        userFacingProductExposureAuthorized: false,
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 20000);

  it("strictly rejects byte-length and byte-content differences", () => {
    const original = new TextEncoder().encode("candidate");
    expect(strictByteArraysEqual(original, new TextEncoder().encode("candidate"))).toBe(true);
    expect(strictByteArraysEqual(original, original.slice(0, original.byteLength - 1))).toBe(false);
    expect(strictByteArraysEqual(original, new TextEncoder().encode("candidate!"))).toBe(false);
    const changed = new Uint8Array(original);
    changed[Math.floor(changed.byteLength / 2)] ^= 1;
    expect(strictByteArraysEqual(original, changed)).toBe(false);
  });

  it("rejects a removed byte from a saved candidate artifact", async () => {
    const root = await mkdtemp(join(tmpdir(), "brm-john-46-truncated-"));
    try {
      await prepareCandidates(root);
      const path = join(root, "john-4.l2.candidate.json");
      const bytes = await readFile(path);
      await writeFile(path, bytes.slice(0, bytes.byteLength - 1));
      await expect(checkCandidates(root)).rejects.toThrow(/SAVED_OUTPUT_DIFFERS/u);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 20000);

  it("rejects an appended byte in a saved candidate artifact", async () => {
    const root = await mkdtemp(join(tmpdir(), "brm-john-46-appended-"));
    try {
      await prepareCandidates(root);
      const path = join(root, "john-5.l2.candidate.json");
      const bytes = await readFile(path);
      await writeFile(path, new Uint8Array([...bytes, 0]));
      await expect(checkCandidates(root)).rejects.toThrow(/SAVED_OUTPUT_DIFFERS/u);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 20000);

  it("rejects a middle-byte mutation in a saved candidate artifact", async () => {
    const root = await mkdtemp(join(tmpdir(), "brm-john-46-mutated-"));
    try {
      await prepareCandidates(root);
      const path = join(root, "john-6.l2.candidate.json");
      const bytes = new Uint8Array(await readFile(path));
      bytes[Math.floor(bytes.byteLength / 2)] ^= 1;
      await writeFile(path, bytes);
      await expect(checkCandidates(root)).rejects.toThrow(/SAVED_OUTPUT_DIFFERS/u);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 20000);

  it("rejects a missing saved candidate artifact", async () => {
    const root = await mkdtemp(join(tmpdir(), "brm-john-46-missing-"));
    try {
      await prepareCandidates(root);
      await rm(join(root, "john-5.l2.candidate.json"));
      await expect(checkCandidates(root)).rejects.toThrow(/MISSING_OUTPUT/u);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 20000);

  it("has no Record-ID collision with the frozen John 1-3 or duplicate candidate IDs", async () => {
    const set = await buildCandidateArtifactSet();
    const candidateIds = [...set.chapter4.steps, ...set.chapter5.steps, ...set.chapter6.steps]
      .map((step) => step.identity.record_id);
    expect(new Set(candidateIds).size).toBe(candidateIds.length);
    const frozenIds = new Set<string>();
    for (const filename of ["john-1.l2.json", "john-2.l2.json", "john-3.l2.json"]) {
      const artifact = JSON.parse(await readFile(join(process.cwd(), "assets", "l2-l3-pilot", "john-1-3", filename), "utf8"));
      for (const step of artifact.steps as { identity: { record_id: string } }[]) {
        frozenIds.add(step.identity.record_id);
      }
    }
    expect(candidateIds.some((recordId) => frozenIds.has(recordId))).toBe(false);
  });

  it("does not add approved package, production, L3 or KJV state", async () => {
    const set = await buildCandidateArtifactSet();
    expect(set.manifest.candidateStatus).toBe("NOT_APPROVED");
    expect(set.manifest.ownerReviewStatus).toBe("PENDING_FINAL_OWNER_REVIEW");
    expect(set.manifest.candidateStatusFields).not.toMatchObject({
      l2Approved: true,
      l3Approved: true,
      productionRegistered: true,
    });
    const johnPackage = await readFile(join(process.cwd(), "src", "platform", "browser", "approved-analysis", "johnApprovedAnalysisPackage.ts"), "utf8");
    expect(johnPackage).not.toContain("john-4-6");
  });
});
