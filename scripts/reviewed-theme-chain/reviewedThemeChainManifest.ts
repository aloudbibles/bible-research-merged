import type { PreparedReviewedThemeDatasetModel } from "./reviewedThemeChainPrepared.js";
import { fail } from "./reviewedThemeChainValidation.js";
import {
  aggregateReviewedThemeSourceHash,
  normalizeReviewedThemeSourceIdentities,
} from "./reviewedThemeChainCanonicalJson.js";

export interface ReviewedThemeChainManifest {
  readonly assetType: "BRM_REVIEWED_THEME_CHAIN";
  readonly schemaVersion: 3;
  readonly applicationId: number;
  readonly userVersion: 2;
  readonly datasetCode: string;
  readonly revisionNumber: number;
  readonly currentRevisionNumber: number;
  readonly currentRevisionId: string;
  readonly revisionCount: number;
  readonly revisions: readonly {
    readonly revisionId: string;
    readonly revisionNumber: number;
    readonly publicationStatus: "DRAFT" | "PUBLISHED" | "SUPERSEDED";
    readonly sourceLockStatus: "WORKING" | "FROZEN_FOR_DEVELOPMENT" | "SUPERSEDED";
    readonly parentRevisionId: string | null;
    readonly supersedesRevisionId: string | null;
    readonly sourceFileSha256: string;
    readonly sourceIdentities: readonly {
      readonly sourceFileName: string;
      readonly sourceFileHash: string;
    }[];
    readonly sourceProvider: string;
    readonly importerVersion: string;
    readonly preparedContentSha256: string;
  }[];
  readonly parentRevisionId: string | null;
  readonly supersedesRevisionId: string | null;
  readonly publicationStatus: "PUBLISHED";
  readonly sourceLockStatus: "FROZEN_FOR_DEVELOPMENT";
  readonly sourceFileName: string;
  readonly sourceFileSha256: string;
  readonly sourceProvider: string;
  readonly importerVersion: string;
  readonly preparedContentSha256: string;
  readonly sqliteSha256: string;
  readonly memberCount: number;
  readonly chapterThemeCount: number;
  readonly chapterMemberCount: number;
  readonly stepCount: number;
  readonly stepMemberCount: number;
  readonly anchorCount: number;
  readonly transitionCount: number;
  readonly noteCount: number;
  readonly tableRangeMismatchCount: number;
  readonly populatedBusinessRowCount: number;
  readonly importedBusinessRowCount: number;
  readonly wholeChapterReferenceCount: number;
  readonly narrativeScopeCount: number;
  readonly unparseableReferenceCount: number;
  readonly referenceKindCounts: Record<string, number>;
  readonly generatedAt: string;
}

export function buildReviewedThemeChainManifest(
  model: PreparedReviewedThemeDatasetModel,
  sqliteSha256: string,
  revisionRows: readonly {
    readonly revisionId: string;
    readonly revisionNumber: number;
    readonly publicationStatus: "DRAFT" | "PUBLISHED" | "SUPERSEDED";
    readonly sourceLockStatus: "WORKING" | "FROZEN_FOR_DEVELOPMENT" | "SUPERSEDED";
    readonly parentRevisionId: string | null;
    readonly supersedesRevisionId: string | null;
    readonly sourceFileHash: string;
    readonly sourceProvider: string;
    readonly importerVersion: string;
    readonly contentHash: string;
  }[],
  diagnostics: {
    readonly tableRangeMismatchCount: number;
    readonly populatedBusinessRowCount: number;
    readonly importedBusinessRowCount: number;
  },
  applicationId: number,
): ReviewedThemeChainManifest {
  if (model.revision.createdAt === null) {
    fail("PUBLICATION_CREATED_AT_REQUIRED", "Formal publication requires a pre-bound createdAt.");
  }
  const sourceIdentities = normalizeReviewedThemeSourceIdentities(
    model.revision.sourceIdentities && model.revision.sourceIdentities.length > 0
      ? model.revision.sourceIdentities
      : [{
        sourceFileName: model.revision.sourceFileName,
        sourceFileHash: model.revision.sourceFileHash,
      }],
  );
  const sourceFileSha256 = sourceIdentities.length === 1
    ? sourceIdentities[0].sourceFileHash
    : aggregateReviewedThemeSourceHash(sourceIdentities);
  if (model.revision.sourceIdentities && model.revision.sourceIdentities.length > 0 &&
      model.revision.sourceFileHash !== sourceFileSha256) {
    fail("MANIFEST_SOURCE_AGGREGATE_HASH_MISMATCH", "Prepared revision source hash does not match source identities.");
  }
  let stepCount = 0;
  let stepMemberCount = 0;
  let anchorCount = 0;
  let wholeChapterReferenceCount = 0;
  let narrativeScopeCount = 0;
  let unparseableReferenceCount = 0;
  const referenceKindCounts: Record<string, number> = {};
  for (const chapter of model.chapters) {
    stepCount += chapter.steps.length;
    for (const step of chapter.steps) {
      stepMemberCount += step.memberContent.length;
      for (const member of step.memberContent) {
        referenceKindCounts[member.referenceKind] = (referenceKindCounts[member.referenceKind] ?? 0) + 1;
        if (member.referenceKind === "WHOLE_CHAPTER") wholeChapterReferenceCount += 1;
        if (member.referenceKind === "NARRATIVE_SCOPE") narrativeScopeCount += 1;
        if (member.referenceKind === "UNPARSEABLE") unparseableReferenceCount += 1;
        anchorCount += member.anchors.length;
      }
    }
  }
  return {
    assetType: "BRM_REVIEWED_THEME_CHAIN",
    schemaVersion: 3,
    applicationId,
    userVersion: 2,
    datasetCode: model.dataset.datasetCode,
    revisionNumber: model.revision.revisionNumber,
    currentRevisionNumber: model.revision.revisionNumber,
    currentRevisionId: model.revision.revisionId,
    revisionCount: revisionRows.length,
    revisions: revisionRows.map((revision) => ({
      revisionId: revision.revisionId,
      revisionNumber: revision.revisionNumber,
      publicationStatus: revision.publicationStatus,
      sourceLockStatus: revision.sourceLockStatus,
      parentRevisionId: revision.parentRevisionId,
      supersedesRevisionId: revision.supersedesRevisionId,
      sourceFileSha256: revision.sourceFileHash,
      sourceProvider: revision.sourceProvider,
      importerVersion: revision.importerVersion,
      preparedContentSha256: revision.contentHash,
    })),
    parentRevisionId: model.revision.parentRevisionId,
    supersedesRevisionId: model.revision.supersedesRevisionId,
    publicationStatus: "PUBLISHED",
    sourceLockStatus: "FROZEN_FOR_DEVELOPMENT",
    sourceFileName: model.revision.sourceFileName,
    sourceFileSha256,
    sourceIdentities,
    sourceProvider: model.revision.sourceProvider,
    importerVersion: model.revision.importerVersion,
    preparedContentSha256: model.revision.contentHash,
    sqliteSha256,
    memberCount: model.members.length,
    chapterThemeCount: model.chapters.length,
    chapterMemberCount: model.chapters.reduce((count, chapter) => count + chapter.memberContent.length, 0),
    stepCount,
    stepMemberCount,
    anchorCount,
    transitionCount: model.transitions.length,
    noteCount: model.notes.length,
    tableRangeMismatchCount: diagnostics.tableRangeMismatchCount,
    populatedBusinessRowCount: diagnostics.populatedBusinessRowCount,
    importedBusinessRowCount: diagnostics.importedBusinessRowCount,
    wholeChapterReferenceCount,
    narrativeScopeCount,
    unparseableReferenceCount,
    referenceKindCounts,
    generatedAt: model.revision.createdAt,
  };
}
