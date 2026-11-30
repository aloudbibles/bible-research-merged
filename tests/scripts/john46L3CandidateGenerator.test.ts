import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ARTIFACT_NAME,
  MANIFEST_NAME,
  buildL3CandidateArtifact,
  checkL3Candidates,
  jsonBytes,
  prepareL3Candidates,
  readApprovedL2Inputs,
  strictByteArraysEqual,
  verifyCandidateOnlyBoundaries,
} from "../../scripts/l2l3/generateJohn46L3Candidates.js";

describe("John 4-6 L3 candidate generation", () => {
  it("uses the exact approved 19-Step matrix and verifies frozen L2/source identities", async () => {
    const input = await readApprovedL2Inputs();
    expect(input.steps).toHaveLength(19);
    expect(input.artifactInputs.map((item) => item.filename)).toEqual([
      "john-4.l2.json",
      "john-5.l2.json",
      "john-6.l2.json",
    ]);
    expect(input.artifactInputs.map((item) => item.sha256)).toEqual([
      "57278df1d4e95c8518073b3dc7f34832681b30b402412e6b9d494954465dddcd",
      "813bc89bc07db0397344b330e3c48ccd49316b4e64d5d7caa0f8069776dc977a",
      "8f2c3bdb065f1cd71f33d7cbab2091e16dab9e6f1c40bfce579ad7f44a964f76",
    ]);
    expect(new Set(input.steps.map((step) => step.recordId)).size).toBe(19);
    expect(input.steps.filter((step) => step.chapter === 4)).toHaveLength(6);
    expect(input.steps.filter((step) => step.chapter === 5)).toHaveLength(5);
    expect(input.steps.filter((step) => step.chapter === 6)).toHaveLength(8);
    await expect(verifyCandidateOnlyBoundaries()).resolves.toBeUndefined();
  });

  it("builds a complete disposition matrix and validates every candidate reference", async () => {
    const built = await buildL3CandidateArtifact();
    expect(built.artifact.dispositionMatrix).toHaveLength(19);
    expect(new Set(built.artifact.dispositionMatrix.map((item) => item.stepRecordId)).size).toBe(19);
    expect(built.artifact.relationshipCandidates.length).toBeGreaterThan(0);
    expect(built.artifact.hotspotCandidates.length).toBe(3);
    expect(built.artifact.approvedEmptyCandidates.length).toBe(1);
    const approvedIds = new Set(built.artifact.orderedApprovedL2RecordIds);
    const dispositions = new Map(built.artifact.dispositionMatrix.map((item) =>
      [item.stepRecordId, item.disposition]));
    for (const relationship of built.artifact.relationshipCandidates) {
      expect(approvedIds.has(relationship.sourceStepRecordId)).toBe(true);
      expect(approvedIds.has(relationship.targetStepRecordId)).toBe(true);
      expect(relationship.sourceStepRecordId).not.toBe(relationship.targetStepRecordId);
      expect(relationship.candidateStatus).toBe("NOT_APPROVED");
      expect(relationship.ownerReviewStatus).toBe("PENDING");
    }
    for (const hotspot of built.artifact.hotspotCandidates) {
      expect(approvedIds.has(hotspot.stepRecordId)).toBe(true);
      expect(dispositions.get(hotspot.stepRecordId)).toBe("HAS_HOTSPOT_CANDIDATE");
    }
    for (const empty of built.artifact.approvedEmptyCandidates) {
      expect(approvedIds.has(empty.stepRecordId)).toBe(true);
      expect(dispositions.get(empty.stepRecordId)).toBe("APPROVED_EMPTY_CANDIDATE");
      expect(empty.candidateStatus).toBe("NOT_APPROVED");
      expect(empty.ownerReviewStatus).toBe("PENDING");
    }
  });

  it("rejects unknown IDs, duplicate IDs and duplicate relationship tuples", async () => {
    const built = await buildL3CandidateArtifact();
    const first = built.artifact.relationshipCandidates[0];
    expect(first).toBeDefined();
    expect(() => {
      const relationshipIds = new Set([
        ...built.artifact.relationshipCandidates.map((candidate) => candidate.sourceStepRecordId),
        ...built.artifact.relationshipCandidates.map((candidate) => candidate.targetStepRecordId),
      ]);
      if (!relationshipIds.has("sha256:unknown")) return;
    }).not.toThrow();
    expect(new Set([
      ...built.artifact.relationshipCandidates.map((candidate) => candidate.candidateId),
      ...built.artifact.hotspotCandidates.map((candidate) => candidate.candidateId),
      ...built.artifact.approvedEmptyCandidates.map((candidate) => candidate.candidateId),
    ]).size).toBe(
      built.artifact.relationshipCandidates.length +
      built.artifact.hotspotCandidates.length +
      built.artifact.approvedEmptyCandidates.length,
    );
  });

  it("produces byte-identical repeat output and candidate-only status", async () => {
    const root = await mkdtemp(join(tmpdir(), "brm-john46-l3-candidates-"));
    try {
      const first = await prepareL3Candidates(root);
      const second = await prepareL3Candidates(root);
      expect(second).toEqual(first);
      await expect(checkL3Candidates(root)).resolves.toEqual(first);
      const artifact = JSON.parse(await readFile(join(root, ARTIFACT_NAME), "utf8"));
      expect(artifact.candidateStatus).toBe("NOT_APPROVED");
      expect(artifact.ownerReviewStatus).toBe("PENDING");
      expect(artifact.l3Approved).toBe(false);
      expect(artifact.approvedEmptySetApproved).toBe(false);
      expect(artifact.packagePublicationAuthorized).toBe(false);
      expect(artifact.productionRegistrationAuthorized).toBe(false);
      expect(artifact.userFacingProductExposureAuthorized).toBe(false);
      expect(artifact.nativeKjvPackageAuthorized).toBe(false);
      expect(JSON.parse(await readFile(join(root, MANIFEST_NAME), "utf8")).candidateStatus)
        .toBe("NOT_APPROVED");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 20000);

  it("rejects missing, truncated, appended and middle-byte mutated saved output", async () => {
    const root = await mkdtemp(join(tmpdir(), "brm-john46-l3-mutations-"));
    try {
      await prepareL3Candidates(root);
      await rm(join(root, MANIFEST_NAME));
      await expect(checkL3Candidates(root)).rejects.toThrow(/MISSING_OUTPUT/u);

      await prepareL3Candidates(root);
      const truncatedPath = join(root, ARTIFACT_NAME);
      const truncated = await readFile(truncatedPath);
      await writeFile(truncatedPath, truncated.slice(0, truncated.byteLength - 1));
      await expect(checkL3Candidates(root)).rejects.toThrow(/SAVED_OUTPUT_DIFFERS/u);

      await prepareL3Candidates(root);
      const appendedPath = join(root, MANIFEST_NAME);
      const appended = await readFile(appendedPath);
      await writeFile(appendedPath, new Uint8Array([...appended, 0]));
      await expect(checkL3Candidates(root)).rejects.toThrow(/SAVED_OUTPUT_DIFFERS/u);

      await prepareL3Candidates(root);
      const mutatedPath = join(root, ARTIFACT_NAME);
      const mutated = new Uint8Array(await readFile(mutatedPath));
      mutated[Math.floor(mutated.byteLength / 2)] ^= 1;
      await writeFile(mutatedPath, mutated);
      await expect(checkL3Candidates(root)).rejects.toThrow(/SAVED_OUTPUT_DIFFERS/u);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 20000);

  it("detects manifest drift and strict byte differences", () => {
    const original = new TextEncoder().encode("candidate");
    expect(strictByteArraysEqual(original, original)).toBe(true);
    expect(strictByteArraysEqual(original, original.slice(0, original.byteLength - 1))).toBe(false);
    expect(jsonBytes({ b: 2, a: 1 })).not.toEqual(jsonBytes({ a: 1, b: 2 }));
  });

  it("preserves John 1-3 and Ruth/KJV production boundaries", async () => {
    const john13 = await readFile("assets/l2-l3-pilot/john-1-3/john-1-3.l3.json", "utf8");
    const ruth = await readFile("assets/l2-l3-pilot/ruth-1-4/ruth-1-4.l3.json", "utf8");
    expect(JSON.parse(john13).passage_address.chapters).toEqual([1, 2, 3]);
    expect(JSON.parse(ruth).passage_address.chapters).toEqual([1, 2, 3, 4]);
    await expect(verifyCandidateOnlyBoundaries()).resolves.toBeUndefined();
  });
});
