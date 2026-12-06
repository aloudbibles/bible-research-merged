import { createHash } from "node:crypto";
import type { PreparedReviewedThemeDatasetModel } from "./reviewedThemeChainPrepared.js";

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
      ...(model.revision.revisionNumber >= 3 ? { sourceProvider: model.revision.sourceProvider } : {}),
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
      ...(model.canonicalVersion === "V1_RESEARCH_BATCH" ? { researchConfidence: chapter.researchConfidence } : {}),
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
      ...(model.canonicalVersion === "V1_RESEARCH_BATCH" ? {
        incomingTransitionIds: [...chapter.incomingTransitionIds],
        outgoingTransitionIds: [...chapter.outgoingTransitionIds],
        ...(chapter.researchProvenance ? { researchProvenance: chapter.researchProvenance } : {}),
      } : {}),
      steps: chapter.steps.map((step) => ({
        themeStepId: step.themeStepId,
        rowType: step.rowType,
        sourceRowType: step.sourceRowType,
        stepNo: step.stepNo,
        focus: step.focus,
        correspondence: step.correspondence,
        strengthCode: step.strengthCode,
        strengthLabel: step.strengthLabel,
        ...(model.canonicalVersion === "V1_RESEARCH_BATCH" ? {
          evidenceStrength: step.evidenceStrength,
          supportAssessment: step.supportAssessment,
        } : {}),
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
        ...(model.canonicalVersion === "V1_RESEARCH_BATCH" && step.researchProvenance
          ? { researchProvenance: step.researchProvenance }
          : {}),
      })),
    })),
    transitions: model.transitions.map((transition) => ({
      transitionId: transition.transitionId,
      fromChapterThemeId: transition.fromChapterThemeId,
      toChapterThemeId: transition.toChapterThemeId,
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
