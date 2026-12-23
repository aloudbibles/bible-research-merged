import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  ARTIFACT_NAME,
  MANIFEST_NAME,
  buildL3CandidateArtifact,
  checkL3Candidates,
  jsonBytes,
  prepareL3Candidates,
  readApprovedL2Inputs,
  strictByteArraysEqual,
  validateL3CandidateArtifact,
} from "../../scripts/l2l3/generateJohn46L3Candidates.js";
import { assertNoJohn46ProductionRegistration } from "../../scripts/l2l3/productionNonRegistration.js";

function cloneArtifact<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

describe("John 4-6 L3 candidate generation", () => {
  let built!: Awaited<ReturnType<typeof buildL3CandidateArtifact>>;
  let preparedArtifactRoot: string;
  let preparedArtifactBytes: Uint8Array;
  let preparedManifestBytes: Uint8Array;

  beforeAll(async () => {
    built = await buildL3CandidateArtifact();
    preparedArtifactRoot = await mkdtemp(join(tmpdir(), "brm-john46-l3-beforeall-"));
    await prepareL3Candidates(preparedArtifactRoot);
    preparedArtifactBytes = await readFile(join(preparedArtifactRoot, ARTIFACT_NAME));
    preparedManifestBytes = await readFile(join(preparedArtifactRoot, MANIFEST_NAME));
  });

  afterAll(async () => {
    if (preparedArtifactRoot) {
      await rm(preparedArtifactRoot, { recursive: true, force: true });
    }
  });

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
  });

  it("builds a complete disposition matrix and validates every candidate reference", async () => {
    expect(built.artifact.dispositionMatrix).toHaveLength(19);
    expect(new Set(built.artifact.dispositionMatrix.map((item) => item.stepRecordId)).size).toBe(19);
    expect(built.artifact.relationshipCandidates.length).toBeGreaterThan(0);
    expect(built.artifact.relationshipCandidates.length).toBe(14);
    expect(built.artifact.hotspotCandidates.length).toBe(3);
    expect(built.artifact.approvedEmptyCandidates.length).toBe(0);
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

  it("uses the corrected John 5 and John 6 relationship rationales", async () => {
    const john5 = built.artifact.relationshipCandidates.find((candidate) =>
      candidate.sourceRange === "John 5:19-30" && candidate.targetRange === "John 5:31-47");
    expect(john5).toBeDefined();
    expect(john5?.relationshipType).toBe("EXPLANATION");
    expect(john5?.rationale).toContain("约翰");
    expect(john5?.rationale).toContain("摩西");

    const john64151 = built.artifact.relationshipCandidates.find((candidate) =>
      candidate.sourceRange === "John 6:41-51" && candidate.targetRange === "John 6:60-66");
    expect(john64151?.rationale).toContain("教导");
    expect(john64151?.rationale).toContain("离");
    expect(john64151?.rationale).not.toContain("彼得");

    const john66066 = built.artifact.relationshipCandidates.find((candidate) =>
      candidate.sourceRange === "John 6:60-66" && candidate.targetRange === "John 6:67-71");
    expect(john66066?.rationale).toContain("离去门徒");
    expect(john66066?.rationale).toContain("剩下门徒");
  });

  it("rejects controlled unknown-reference mutations", async () => {
    const unknownSource = cloneArtifact(built.artifact);
    (unknownSource.relationshipCandidates as unknown as Record<string, unknown>[])[0].sourceStepRecordId =
      "sha256:unknown-source";
    expect(() => validateL3CandidateArtifact(unknownSource)).toThrow(/unknown relationship source ID/u);

    const unknownTarget = cloneArtifact(built.artifact);
    (unknownTarget.relationshipCandidates as unknown as Record<string, unknown>[])[0].targetStepRecordId =
      "sha256:unknown-target";
    expect(() => validateL3CandidateArtifact(unknownTarget)).toThrow(/unknown relationship target ID/u);

    const unknownHotspot = cloneArtifact(built.artifact);
    (unknownHotspot.hotspotCandidates as unknown as Record<string, unknown>[])[0].stepRecordId =
      "sha256:unknown-hotspot";
    expect(() => validateL3CandidateArtifact(unknownHotspot)).toThrow(/unknown hotspot Step ID/u);

    const unknownEmpty = cloneArtifact(built.artifact);
    (unknownEmpty.approvedEmptyCandidates as unknown as Record<string, unknown>[]).push({
      candidateId: "sha256:unknown-empty",
      candidateType: "APPROVED_EMPTY_CANDIDATE",
      stepRecordId: "sha256:unknown-empty-step",
      chapter: 5,
      stepOrder: 5,
      sourceRange: "John 5:31-47",
      rationale: "controlled mutation",
      candidateStatus: "NOT_APPROVED",
      ownerReviewStatus: "PENDING",
    });
    expect(() => validateL3CandidateArtifact(unknownEmpty)).toThrow(/unknown approved-empty Step ID/u);
  });

  it("rejects duplicate candidate IDs and relationship tuples", async () => {
    const duplicateId = cloneArtifact(built.artifact);
    (duplicateId.hotspotCandidates as unknown as Record<string, unknown>[])[0].candidateId =
      (duplicateId.relationshipCandidates as unknown as Record<string, unknown>[])[0].candidateId;
    expect(() => validateL3CandidateArtifact(duplicateId)).toThrow(/duplicate candidate ID/u);

    const duplicateTuple = cloneArtifact(built.artifact);
    const first = (duplicateTuple.relationshipCandidates as unknown as Record<string, unknown>[])[0];
    const second = (duplicateTuple.relationshipCandidates as unknown as Record<string, unknown>[])[1];
    second.sourceStepRecordId = first.sourceStepRecordId;
    second.targetStepRecordId = first.targetStepRecordId;
    second.relationshipType = first.relationshipType;
    expect(() => validateL3CandidateArtifact(duplicateTuple)).toThrow(/duplicate relationship/u);
  });

  it("rejects self-relations", async () => {
    const mutated = cloneArtifact(built.artifact);
    const relationship = (mutated.relationshipCandidates as unknown as Record<string, unknown>[])[0];
    relationship.targetStepRecordId = relationship.sourceStepRecordId;
    expect(() => validateL3CandidateArtifact(mutated)).toThrow(/self-relation/u);
  });

  it("rejects missing and double dispositions", async () => {
    const missing = cloneArtifact(built.artifact);
    (missing.dispositionMatrix as unknown as Record<string, unknown>[]).pop();
    expect(() => validateL3CandidateArtifact(missing)).toThrow(/complete 19-Step disposition|missing disposition/u);

    const double = cloneArtifact(built.artifact);
    const firstRelationship = (double.relationshipCandidates as unknown as Record<string, unknown>[])[0];
    (double.hotspotCandidates as unknown as Record<string, unknown>[]).push({
      candidateId: "sha256:controlled-double-disposition",
      candidateType: "INTERPRETIVE_HOTSPOT",
      stepRecordId: firstRelationship.sourceStepRecordId,
      chapter: 4,
      stepOrder: 1,
      sourceRange: "John 4:1-3",
      hotspotType: "OTHER",
      issue: "controlled double-disposition mutation",
      observableEvidence: ["controlled mutation"],
      reviewQuestion: "controlled mutation",
      candidateStatus: "NOT_APPROVED",
      ownerReviewStatus: "PENDING",
    });
    expect(() => validateL3CandidateArtifact(double)).toThrow(/double disposition/u);
  });

  it("rejects invalid relationship types and authorization flags", async () => {
    const invalidType = cloneArtifact(built.artifact);
    (invalidType.relationshipCandidates as unknown as Record<string, unknown>[])[0].relationshipType =
      "UNKNOWN_RELATIONSHIP";
    expect(() => validateL3CandidateArtifact(invalidType)).toThrow(/invalid relationship type/u);

    const invalidHotspotType = cloneArtifact(built.artifact);
    (invalidHotspotType.hotspotCandidates as unknown as Record<string, unknown>[])[0].hotspotType =
      "UNKNOWN_HOTSPOT";
    expect(() => validateL3CandidateArtifact(invalidHotspotType)).toThrow(/invalid hotspot type/u);

    const invalidCandidateStatus = cloneArtifact(built.artifact);
    (invalidCandidateStatus.relationshipCandidates as unknown as Record<string, unknown>[])[0].candidateStatus =
      "APPROVED";
    expect(() => validateL3CandidateArtifact(invalidCandidateStatus)).toThrow(/candidate status/u);

    for (const field of [
      "l3Approved",
      "productionRegistrationAuthorized",
    ] as const) {
      const mutated = cloneArtifact(built.artifact) as unknown as Record<string, unknown>;
      mutated[field] = true;
      expect(() => validateL3CandidateArtifact(mutated)).toThrow(new RegExp(`${field} must be false`, "u"));
    }
  });

  it("produces byte-identical repeat output and candidate-only status", async () => {
    const root = await mkdtemp(join(tmpdir(), "brm-john46-l3-candidates-"));
    try {
      const first = await prepareL3Candidates(root);
      const second = await prepareL3Candidates(root);
      expect(second).toEqual(first);
      await expect(checkL3Candidates(root)).resolves.toEqual(first);
      const artifact = JSON.parse(await readFile(join(root, ARTIFACT_NAME), "utf8"));
      expect(() => validateL3CandidateArtifact(artifact)).not.toThrow();
      expect(artifact.candidateContract).toBe("brm.l3.candidate-review.v1");
      expect(artifact.package.l3Contract).toBe("brm.l3.relational.v0.6.2");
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
  }, 60000);

  it("rejects missing, truncated, appended and middle-byte mutated saved output", async () => {
    const root = await mkdtemp(join(tmpdir(), "brm-john46-l3-mutations-"));
    try {
      await writeFile(join(root, ARTIFACT_NAME), preparedArtifactBytes);
      await writeFile(join(root, MANIFEST_NAME), preparedManifestBytes);
      await rm(join(root, MANIFEST_NAME));
      await expect(checkL3Candidates(root)).rejects.toThrow(/MISSING_OUTPUT/u);

      await writeFile(join(root, ARTIFACT_NAME), preparedArtifactBytes);
      await writeFile(join(root, MANIFEST_NAME), preparedManifestBytes);
      const truncatedPath = join(root, ARTIFACT_NAME);
      const truncated = await readFile(truncatedPath);
      await writeFile(truncatedPath, truncated.slice(0, truncated.byteLength - 1));
      await expect(checkL3Candidates(root)).rejects.toThrow(/SAVED_OUTPUT_DIFFERS/u);

      await writeFile(join(root, ARTIFACT_NAME), preparedArtifactBytes);
      await writeFile(join(root, MANIFEST_NAME), preparedManifestBytes);
      const appendedPath = join(root, MANIFEST_NAME);
      const appended = await readFile(appendedPath);
      await writeFile(appendedPath, new Uint8Array([...appended, 0]));
      await expect(checkL3Candidates(root)).rejects.toThrow(/SAVED_OUTPUT_DIFFERS/u);

      await writeFile(join(root, ARTIFACT_NAME), preparedArtifactBytes);
      await writeFile(join(root, MANIFEST_NAME), preparedManifestBytes);
      const mutatedPath = join(root, ARTIFACT_NAME);
      const mutated = new Uint8Array(await readFile(mutatedPath));
      mutated[Math.floor(mutated.byteLength / 2)] ^= 1;
      await writeFile(mutatedPath, mutated);
      await expect(checkL3Candidates(root)).rejects.toThrow(/SAVED_OUTPUT_DIFFERS/u);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 60000);

  it("rejects injectable production-root registration mutations", async () => {
    const root = await mkdtemp(join(tmpdir(), "brm-john46-l3-production-root-"));
    try {
      await writeFile(join(root, "main.tsx"), [
        "import { john46 } from \"approved-analysis-package\";",
        "export const packageId = \"brm.analysis.cuvs.john.4-6\";",
        "export const nativeScope = { workCode: \"CUVS\", osisBookCode: \"John\", chapters: [4, 5, 6] };",
      ].join("\n"));
      // This guard rejects candidate identity or candidate assets entering production-visible sources,
      // so the formal assertion uses the candidate production exposure error code.
      await expect(assertNoJohn46ProductionRegistration(root)).rejects.toThrow(
        /JOHN_4_6_CANDIDATE_PRODUCTION_EXPOSURE_VIOLATION/u,
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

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
    expect(built.artifact.candidateStatus).toBe("NOT_APPROVED");
    expect(built.artifact.productionRegistrationAuthorized).toBe(false);
  });
});
