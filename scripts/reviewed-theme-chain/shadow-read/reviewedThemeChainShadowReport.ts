import { createHash } from "node:crypto";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { canonicalNormalizationJson } from "../normalization/canonicalNormalizationManifest.js";
import {
  assessShadowOutcomes,
  sortDifferences,
  type ReviewedThemeChainShadowDifference,
  type ReviewedThemeChainHarnessGate,
} from "./reviewedThemeChainShadowComparison.js";

export interface ReviewedThemeChainShadowReportInput {
  readonly profileId: string;
  readonly executionStatus: "COMPLETED" | "INCOMPLETE" | "PROFILE_OR_SOURCE_MISMATCH" | "READ_OR_INTEGRITY_FAILURE";
  readonly expectedProfile: Readonly<Record<string, unknown>>;
  readonly sourceIdentity: Readonly<Record<string, unknown>>;
  readonly readerOperations: readonly Readonly<Record<string, unknown>>[];
  readonly businessTables: readonly Readonly<Record<string, unknown>>[];
  readonly fieldStateCounts: Readonly<Record<string, number>>;
  readonly identityStateCounts: Readonly<Record<string, number>>;
  readonly identityPolicyValid: boolean;
  readonly presentation: Readonly<Record<string, unknown>>;
  readonly revisionCapability: Readonly<Record<string, unknown>>;
  readonly sideEffects: Readonly<Record<string, boolean>>;
  readonly gates: readonly ReviewedThemeChainHarnessGate[];
  readonly invalidFindings: readonly string[];
  readonly differences: readonly ReviewedThemeChainShadowDifference[];
}

export interface WrittenReviewedThemeChainShadowReport {
  readonly path: string;
  readonly bytes: Uint8Array;
  readonly sha256: string;
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function makeReport(input: ReviewedThemeChainShadowReportInput): Readonly<Record<string, unknown>> {
  const sortedDifferences = sortDifferences(input.differences);
  const classificationCounts: Record<string, number> = {};
  for (const difference of sortedDifferences) {
    classificationCounts[difference.classification] =
      (classificationCounts[difference.classification] ?? 0) + 1;
  }
  const outcomes = assessShadowOutcomes({
    gates: input.gates,
    invalidFindings: input.invalidFindings,
    differences: sortedDifferences,
  });
  const blockingDifferenceCount = sortedDifferences
    .filter((item) => item.blocksProductCompatibility).length;
  return Object.freeze({
    format: "BRM_REVIEWED_THEME_CHAIN_SHADOW_READ_V1",
    profileId: input.profileId,
    executionStatus: input.executionStatus,
    expectedProfile: input.expectedProfile,
    sourceIdentity: input.sourceIdentity,
    businessTables: input.businessTables,
    businessShadow: Object.freeze({
      comparedTableCount: input.businessTables.length,
      allOriginalFieldsEqual: input.businessTables.length === 10 &&
        input.businessTables.every((table) => table.equal === true),
    }),
    readerOperations: input.readerOperations,
    readerShadow: Object.freeze({
      operationCount: input.readerOperations.length,
      executed: input.readerOperations.length > 0,
    }),
    fieldStateCounts: input.fieldStateCounts,
    identityStateCounts: input.identityStateCounts,
    identityPolicyValid: input.identityPolicyValid,
    presentationProjection: input.presentation,
    revisionCapability: input.revisionCapability,
    sideEffects: input.sideEffects,
    harnessAssessment: outcomes.harnessAssessment,
    productCompatibility: outcomes.productCompatibility,
    determinism: Object.freeze({
      canonicalUtf8Json: true,
      fixedKeyOrdering: true,
      stableArrayOrdering: true,
      trailingNewline: true,
      runtimeFieldsOmitted: true,
      repeatedRunByteIdentity: "verified-by-focused-test",
    }),
    summary: Object.freeze({
      differenceCount: sortedDifferences.length,
      blockingDifferenceCount,
      harnessBlockingFindingCount: outcomes.harnessAssessment.blockingFindings.length,
      harnessStatus: outcomes.harnessAssessment.status,
      productCompatibilityStatus: outcomes.productCompatibility.status,
      classificationCounts: Object.freeze(classificationCounts),
    }),
    differences: sortedDifferences,
  });
}

export async function writeReviewedThemeChainShadowReport(
  input: ReviewedThemeChainShadowReportInput,
): Promise<WrittenReviewedThemeChainShadowReport> {
  const outputDirectory = await mkdtemp(join(tmpdir(), "brm-r3b-shadow-read-"));
  const path = join(outputDirectory, "shadow-comparison.json");
  const serialized = canonicalNormalizationJson(makeReport(input));
  const bytes = new TextEncoder().encode(serialized);
  await writeFile(path, bytes, { flag: "wx" });
  return Object.freeze({ path, bytes, sha256: sha256(bytes) });
}
