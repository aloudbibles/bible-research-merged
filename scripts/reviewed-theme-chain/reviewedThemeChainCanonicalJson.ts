import { createHash } from "node:crypto";
import type { PreparedReviewedThemeDatasetModel, ReviewedThemeSourceIdentity } from "./reviewedThemeChainPrepared.js";
import { fail } from "./reviewedThemeChainValidation.js";

export function compareReviewedThemeSourceIdentity(
  left: ReviewedThemeSourceIdentity,
  right: ReviewedThemeSourceIdentity,
): number {
  if (left.sourceFileName < right.sourceFileName) return -1;
  if (left.sourceFileName > right.sourceFileName) return 1;
  if (left.sourceFileHash < right.sourceFileHash) return -1;
  if (left.sourceFileHash > right.sourceFileHash) return 1;
  return 0;
}

export function normalizeReviewedThemeSourceIdentities(
  identities: readonly ReviewedThemeSourceIdentity[],
): readonly ReviewedThemeSourceIdentity[] {
  if (identities.length === 0) {
    fail("RESEARCH_BATCH_SOURCE_IDENTITIES_REQUIRED", "At least one source identity is required.");
  }
  const hashByFileName = new Map<string, string>();
  const fileNameByHash = new Map<string, string>();
  const unique = new Map<string, ReviewedThemeSourceIdentity>();
  for (const identity of identities) {
    if (typeof identity?.sourceFileName !== "string" || identity.sourceFileName.trim().length === 0 ||
      identity.sourceFileName.includes("/") || identity.sourceFileName.includes("\\") ||
      /^[A-Za-z]:/.test(identity.sourceFileName)) {
      fail("RESEARCH_BATCH_SOURCE_IDENTITY_INVALID", "Source identity filename must be a normalized basename.", {
        sourceFileName: identity?.sourceFileName,
      });
    }
    if (typeof identity.sourceFileHash !== "string" || !/^[0-9a-f]{64}$/.test(identity.sourceFileHash)) {
      fail("RESEARCH_BATCH_SOURCE_IDENTITY_INVALID", "Source identity SHA-256 must be 64 lowercase hexadecimal characters.", {
        sourceFileName: identity.sourceFileName,
        sourceFileHash: identity.sourceFileHash,
      });
    }
    const priorHash = hashByFileName.get(identity.sourceFileName);
    if (priorHash !== undefined && priorHash !== identity.sourceFileHash) {
      fail("RESEARCH_BATCH_SOURCE_FILENAME_CONFLICT", "The same source filename has different hashes.", {
        sourceFileName: identity.sourceFileName,
        firstHash: priorHash,
        secondHash: identity.sourceFileHash,
      });
    }
    const priorFileName = fileNameByHash.get(identity.sourceFileHash);
    if (priorFileName !== undefined && priorFileName !== identity.sourceFileName) {
      fail("RESEARCH_BATCH_SOURCE_HASH_ALIAS_CONFLICT", "The same source hash has different filenames.", {
        sourceFileHash: identity.sourceFileHash,
        firstFileName: priorFileName,
        secondFileName: identity.sourceFileName,
      });
    }
    hashByFileName.set(identity.sourceFileName, identity.sourceFileHash);
    fileNameByHash.set(identity.sourceFileHash, identity.sourceFileName);
    unique.set(`${identity.sourceFileName}\u0000${identity.sourceFileHash}`, {
      sourceFileName: identity.sourceFileName,
      sourceFileHash: identity.sourceFileHash,
    });
  }
  return [...unique.values()].sort(compareReviewedThemeSourceIdentity);
}

export function aggregateReviewedThemeSourceHash(
  identities: readonly ReviewedThemeSourceIdentity[],
): string {
  const normalized = normalizeReviewedThemeSourceIdentities(identities);
  const aggregate = {
    version: 1,
    sources: normalized.map((identity) => ({
      fileName: identity.sourceFileName,
      sha256: identity.sourceFileHash,
    })),
  };
  return createHash("sha256").update(JSON.stringify(aggregate), "utf8").digest("hex");
}

function canonicalObject(model: PreparedReviewedThemeDatasetModel): unknown {
  const memberOrder = new Map(model.members.map((member) => [member.memberId, member.canonicalOrder]));
  const orderedMembers = [...model.members].sort((left, right) => left.canonicalOrder - right.canonicalOrder);
  return {
    dataset: {
      datasetId: model.dataset.datasetId,
      datasetCode: model.dataset.datasetCode,
      title: model.dataset.title,
    },
    revision: {
      revisionId: model.revision.revisionId,
      revisionNumber: model.revision.revisionNumber,
      ...(model.revision.revisionNumber === 1 ? {} : {
        parentRevisionId: model.revision.parentRevisionId,
        supersedesRevisionId: model.revision.supersedesRevisionId,
      }),
      publicationStatus: model.revision.publicationStatus,
      sourceLockStatus: model.revision.sourceLockStatus,
      sourceFileName: model.revision.sourceFileName,
      sourceFileHash: model.revision.sourceFileHash,
      importerVersion: model.revision.importerVersion,
      sourceProvider: model.revision.sourceProvider,
      createdAt: model.revision.createdAt,
      ...(model.revision.sourceIdentities ? {
        sourceIdentities: [...normalizeReviewedThemeSourceIdentities(model.revision.sourceIdentities)],
      } : {}),
    },
    members: orderedMembers.map((member) => ({
      memberId: member.memberId,
      memberKey: member.memberKey,
      workCode: member.workCode,
      bookCode: member.bookCode,
      bookLabel: member.bookLabel,
      startChapter: member.startChapter,
      endChapter: member.endChapter,
      canonicalOrder: member.canonicalOrder,
    })),
    chapters: model.chapters.map((chapter) => ({
      chapterThemeId: chapter.chapterThemeId,
      sequenceNo: chapter.sequenceNo,
      themeName: chapter.themeName,
      themeShortLabel: chapter.themeShortLabel,
      commonQuestion: chapter.commonQuestion,
      compactQuestion: chapter.compactQuestion,
      boundaryCounterevidence: chapter.boundaryCounterevidence,
      researchStatus: chapter.researchStatus,
      researchConfidence: chapter.researchConfidence,
      displayOrder: chapter.displayOrder,
      sourceSheet: chapter.sourceSheet,
      sourceRow: chapter.sourceRow,
      memberContent: [...chapter.memberContent].sort((left, right) =>
        (memberOrder.get(left.memberId) ?? Number.MAX_SAFE_INTEGER) -
        (memberOrder.get(right.memberId) ?? Number.MAX_SAFE_INTEGER)
      ).map((member) => ({
        chapterMemberId: member.chapterMemberId,
        memberId: member.memberId,
        chapterNumber: member.chapterNumber,
        summary: member.summary,
        actionChain: member.actionChain,
      })),
      incomingTransitionIds: [...chapter.incomingTransitionIds],
      outgoingTransitionIds: [...chapter.outgoingTransitionIds],
      ...(chapter.researchProvenance ? { researchProvenance: chapter.researchProvenance } : {}),
      steps: chapter.steps.map((step) => ({
        themeStepId: step.themeStepId,
        rowType: step.rowType,
        sourceRowType: step.sourceRowType,
        stepNo: step.stepNo,
        focus: step.focus,
        correspondence: step.correspondence,
        strengthCode: step.strengthCode,
        strengthLabel: step.strengthLabel,
        evidenceStrength: step.evidenceStrength,
        supportAssessment: step.supportAssessment,
        anomaly: step.anomaly,
        interpretation: step.interpretation,
        displayOrder: step.displayOrder,
        sourceSheet: step.sourceSheet,
        sourceRow: step.sourceRow,
        memberContent: [...step.memberContent].sort((left, right) =>
          (memberOrder.get(left.memberId) ?? Number.MAX_SAFE_INTEGER) -
          (memberOrder.get(right.memberId) ?? Number.MAX_SAFE_INTEGER)
        ).map((member) => ({
          stepMemberId: member.stepMemberId,
          memberId: member.memberId,
          sourceReference: member.sourceReference,
          observation: member.observation,
          referenceKind: member.referenceKind,
          anchors: member.anchors.map((anchor) => ({
            anchorId: anchor.anchorId,
            anchorOrder: anchor.anchorOrder,
            workCode: anchor.workCode,
            bookCode: anchor.bookCode,
            startChapter: anchor.startChapter,
            startVerse: anchor.startVerse,
            endChapter: anchor.endChapter,
            endVerse: anchor.endVerse,
            sourceReference: anchor.sourceReference,
          })),
        })),
        ...(step.researchProvenance ? { researchProvenance: step.researchProvenance } : {}),
      })),
    })),
    transitions: model.transitions.map((transition) => ({
      transitionId: transition.transitionId,
      fromChapterThemeId: transition.fromChapterThemeId,
      toChapterThemeId: transition.toChapterThemeId,
      fromSequenceNo: transition.fromSequenceNo,
      toSequenceNo: transition.toSequenceNo,
      transitionLabel: transition.transitionLabel,
      explanation: transition.explanation,
      strengthLabel: transition.strengthLabel,
    })),
    notes: model.notes.map((note) => ({
      noteId: note.noteId,
      chapterThemeId: note.chapterThemeId,
      noteType: note.noteType,
      title: note.title,
      content: note.content,
      displayOrder: note.displayOrder,
    })),
  };
}

export function serializeCanonicalReviewedThemeModel(model: PreparedReviewedThemeDatasetModel): string {
  return JSON.stringify(canonicalObject(model));
}

export function hashReviewedThemeBytes(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export function hashReviewedThemeContent(model: PreparedReviewedThemeDatasetModel): string {
  return createHash("sha256").update(serializeCanonicalReviewedThemeModel(model), "utf8").digest("hex");
}
