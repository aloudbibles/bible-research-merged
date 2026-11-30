import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  APPROVED_MANIFEST_NAME,
  APPROVED_MATRIX,
  buildApprovedArtifactSet,
  checkApproved,
  prepareApproved,
  verifyCandidateIdentity,
} from "../../scripts/l2l3/approveJohn46L2.js";
import { validateL2ObservationEnvelope } from "../../src/core/fingerprint/l2/validateL2ObservationEnvelope.js";

describe("John 4-6 L2 approval", () => {
  it("preserves the exact approved 6 / 5 / 8 matrix and 19 total Steps", async () => {
    const set = await buildApprovedArtifactSet();
    expect(set.chapter4.steps).toHaveLength(6);
    expect(set.chapter5.steps).toHaveLength(5);
    expect(set.chapter6.steps).toHaveLength(8);
    expect(set.manifest.totalStepCount).toBe(19);
    expect(set.manifest.chapterStepCounts).toEqual({ "4": 6, "5": 5, "6": 8 });
    for (const [chapter, artifact] of [[4, set.chapter4], [5, set.chapter5], [6, set.chapter6]] as const) {
      const actual = artifact.steps.map((step) => {
        const range = step.address.source_range_parsed;
        return [range.start_verse, range.end_verse];
      });
      expect(actual).toEqual(APPROVED_MATRIX[chapter].map(([start, end]) => [start, end]));
      validateL2ObservationEnvelope(artifact);
    }
  });

  it("preserves 19 unique Step IDs, no John 1-3 collision, and candidate identity", async () => {
    const set = await buildApprovedArtifactSet();
    const approvedIds = [...set.chapter4.steps, ...set.chapter5.steps, ...set.chapter6.steps]
      .map((step) => step.identity.record_id);
    expect(new Set(approvedIds).size).toBe(19);
    await verifyCandidateIdentity(join(process.cwd(), "assets", "l2-l3-pilot", "john-4-6-candidate"));
    const candidateSet = await buildApprovedArtifactSet();
    const approvedCandidateIds = [...candidateSet.chapter4.steps, ...candidateSet.chapter5.steps, ...candidateSet.chapter6.steps]
      .map((step) => step.identity.record_id);
    expect(approvedCandidateIds).toEqual(approvedIds);
    const frozenIds = new Set<string>();
    for (const filename of ["john-1.l2.json", "john-2.l2.json", "john-3.l2.json"]) {
      const artifact = JSON.parse(await readFile(join(process.cwd(), "assets", "l2-l3-pilot", "john-1-3", filename), "utf8"));
      for (const step of artifact.steps as { identity: { record_id: string } }[]) frozenIds.add(step.identity.record_id);
    }
    expect(approvedIds.some((recordId) => frozenIds.has(recordId))).toBe(false);
  });

  it("generates byte-identical repeat approval runs and a matching manifest", async () => {
    const root = await mkdtemp(join(tmpdir(), "brm-john-46-l2-approval-"));
    try {
      const candidateDir = join(process.cwd(), "assets", "l2-l3-pilot", "john-4-6-candidate");
      const first = await prepareApproved(root);
      const second = await prepareApproved(root);
      expect(second).toEqual(first);
      await expect(checkApproved(root, candidateDir)).resolves.toEqual(first);
      const manifest = JSON.parse(await readFile(join(root, APPROVED_MANIFEST_NAME), "utf8"));
      expect(manifest.l2Approved).toBe(true);
      expect(manifest.ownerDecision).toBe("APPROVE_REVISED_L2_BATCH");
      expect(manifest.l3GenerationAuthorized).toBe(false);
      expect(manifest.productionRegistrationAuthorized).toBe(false);
      expect(manifest.userFacingProductExposureAuthorized).toBe(false);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 20000);

  it("rejects truncation, appended bytes, and middle-byte mutation", async () => {
    const root = await mkdtemp(join(tmpdir(), "brm-john-46-l2-mutation-"));
    try {
      const candidateDir = join(process.cwd(), "assets", "l2-l3-pilot", "john-4-6-candidate");
      await prepareApproved(root);
      const artifactPath = join(root, "john-4.l2.json");
      const artifact = await readFile(artifactPath);
      await writeFile(artifactPath, artifact.slice(0, artifact.byteLength - 1));
      await expect(checkApproved(root, candidateDir)).rejects.toThrow(/SAVED_OUTPUT_DIFFERS/u);

      await prepareApproved(root);
      const appended = await readFile(artifactPath);
      await writeFile(artifactPath, new Uint8Array([...appended, 0]));
      await expect(checkApproved(root, candidateDir)).rejects.toThrow(/SAVED_OUTPUT_DIFFERS/u);

      await prepareApproved(root);
      const mutated = new Uint8Array(await readFile(artifactPath));
      mutated[Math.floor(mutated.byteLength / 2)] ^= 1;
      await writeFile(artifactPath, mutated);
      await expect(checkApproved(root, candidateDir)).rejects.toThrow(/SAVED_OUTPUT_DIFFERS/u);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 20000);

  it("rejects missing approved files and preserves candidate, L3, production, and KJV boundaries", async () => {
    const root = await mkdtemp(join(tmpdir(), "brm-john-46-l2-missing-"));
    try {
      const candidateDir = join(process.cwd(), "assets", "l2-l3-pilot", "john-4-6-candidate");
      await prepareApproved(root);
      await rm(join(root, "john-5.l2.json"));
      await expect(checkApproved(root, candidateDir)).rejects.toThrow(/MISSING_OUTPUT/u);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
    await expect(readFile(join(process.cwd(), "assets", "l2-l3-pilot", "john-4-6-candidate", "l2-candidate-manifest.json"), "utf8")).resolves.toContain("PENDING_FINAL_OWNER_REVIEW");
    await expect(readFile(join(process.cwd(), "assets", "l2-l3-pilot", "john-1-3", "john-1.l2.json"), "utf8")).resolves.toContain("约翰福音");
    await expect(readFile(join(process.cwd(), "src", "platform", "browser", "approved-analysis", "johnApprovedAnalysisPackage.ts"), "utf8")).resolves.not.toContain("john-4-6");
  });
});
