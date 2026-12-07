/// <reference types="node" />
import { basename } from "node:path";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import type {
  PreparedReviewedThemeDatasetModel,
  PreparedReviewedThemeChapter,
  PreparedReviewedThemeStep,
  PreparedReviewedThemeMember,
  PreparedReviewedThemeTransition,
  PreparedReviewedThemeNote,
  ReviewedThemeStrengthCode,
  ReviewedThemeStepRowType,
  ReviewedThemeReferenceKind,
  ReviewedThemeNoteType,
} from "./reviewedThemeChainPrepared.js";
import { prepareReviewedThemeRevision } from "./reviewedThemeChainPrepared.js";
import {
  fail,
  normalizeChapterStatus,
  normalizeEvidenceStrength,
  normalizeSupportAssessment,
  normalizeResearchConfidence,
  normalizeSourceProvider,
  validatePreparedModel,
  validatePreparedModelForPublication,
} from "./reviewedThemeChainValidation.js";
import {
  aggregateReviewedThemeSourceHash,
  hashReviewedThemeContent,
  normalizeReviewedThemeSourceIdentities,
} from "./reviewedThemeChainCanonicalJson.js";

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export const BRM_REVIEWED_THEME_CHAIN_JSON_IMPORTER_V1 = "BRM_REVIEWED_THEME_CHAIN_JSON_IMPORTER_V1";

const LUKE_VERSE_COUNTS: readonly number[] = [
  80, 52, 38, 44, 39, 49, 50, 56, 62, 42, 54, 59, 35, 35, 32, 31, 37, 43, 48, 47, 38,
];
const FIRST_SAMUEL_VERSE_COUNTS: readonly number[] = [
  28, 36, 21, 22, 12, 21, 17, 22, 27, 27, 15, 25, 23, 52, 35, 23, 58, 30, 24, 42, 15,
  23, 29, 22, 44, 25, 12, 25, 11, 31, 13,
];

function requiredString(value: unknown, pointer: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    fail("BATCH_REQUIRED_STRING", "A required string is missing.", { pointer });
  }
  return value;
}

function nullableString(value: unknown, pointer: string): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") fail("BATCH_REQUIRED_TYPE", "Expected a string or null.", { pointer });
  return value;
}

function positiveInteger(value: unknown, pointer: string): number {
  if (!Number.isSafeInteger(value) || (value as number) <= 0) {
    fail("BATCH_REQUIRED_TYPE", "Expected a positive integer.", { pointer });
  }
  return value as number;
}

function nullablePositiveInteger(value: unknown, pointer: string): number | null {
  if (value === null) return null;
  return positiveInteger(value, pointer);
}

function knownRowType(value: unknown, pointer: string): ReviewedThemeStepRowType {
  if (typeof value !== "string") fail("UNKNOWN_ROW_TYPE", "Unknown detailed-row type.", { pointer, value });
  const known: readonly ReviewedThemeStepRowType[] = [
    "BASELINE", "STEP", "ENHANCEMENT", "COUNTEREVIDENCE", "PROGRESSION",
    "LIMITATION", "BACKGROUND", "FREEZE_CANDIDATE", "FROZEN",
  ];
  if (!known.includes(value as ReviewedThemeStepRowType)) {
    fail("UNKNOWN_ROW_TYPE", "Unknown detailed-row type.", { pointer, value });
  }
  return value as ReviewedThemeStepRowType;
}

function knownReferenceKind(value: unknown, pointer: string): ReviewedThemeReferenceKind {
  if (typeof value !== "string") fail("UNKNOWN_REFERENCE_KIND", "Unknown reference kind.", { pointer, value });
  const known: readonly ReviewedThemeReferenceKind[] = [
    "VERSE", "VERSE_RANGE", "MULTI_RANGE", "WHOLE_CHAPTER", "NARRATIVE_SCOPE", "NONE", "UNPARSEABLE",
  ];
  if (!known.includes(value as ReviewedThemeReferenceKind)) {
    fail("UNKNOWN_REFERENCE_KIND", "Unknown reference kind.", { pointer, value });
  }
  return value as ReviewedThemeReferenceKind;
}

function knownNoteType(value: unknown, pointer: string): ReviewedThemeNoteType {
  if (typeof value !== "string") fail("UNKNOWN_NOTE_TYPE", "Unknown note type.", { pointer, value });
  const known: readonly ReviewedThemeNoteType[] = [
    "METHOD", "DISPLAY_GUIDANCE", "FIELD_GUIDANCE", "STEP_SUMMARY", "LIMITATION",
    "CROSS_CHAPTER_CHAIN", "SOURCE", "OTHER",
  ];
  if (!known.includes(value as ReviewedThemeNoteType)) {
    fail("UNKNOWN_NOTE_TYPE", "Unknown note type.", { pointer, value });
  }
  return value as ReviewedThemeNoteType;
}

function registerId(ids: Map<string, string>, id: string, pointer: string): void {
  if (ids.has(id)) {
    fail("DUPLICATE_ENTITY_ID", "Entity IDs must be globally unique.", {
      pointer,
      id,
      firstPointer: ids.get(id),
    });
  }
  ids.set(id, pointer);
}

function strengthCompatibility(
  evidenceStrength: PreparedReviewedThemeDatasetModel["chapters"][number]["steps"][number]["evidenceStrength"],
): ReviewedThemeStrengthCode | null {
  if (evidenceStrength === "EXTREME") return "EXTREME";
  if (evidenceStrength === "STRONG") return "STRONG";
  if (evidenceStrength === "MEDIUM_STRONG") return "MEDIUM_STRONG";
  return null;
}

export async function parseReviewedThemeChainResearchBatch(
  sourceFile: string,
  sourceSha256: string,
  fileSize: number,
): Promise<{ readonly model: PreparedReviewedThemeDatasetModel }> {
  const bytes = await readFile(sourceFile);
  if (bytes.length !== fileSize) {
    fail("RESEARCH_BATCH_FILE_SIZE_CHANGED", "The research batch changed during reading.", { expected: fileSize, actual: bytes.length });
  }
  const actualSha256 = createHash("sha256").update(bytes).digest("hex");
  if (actualSha256 !== sourceSha256) {
    fail("RESEARCH_BATCH_HASH_CHANGED", "The research batch SHA-256 changed during reading.");
  }
  let data: unknown;
  try {
    data = JSON.parse(bytes.toString("utf8"));
  } catch (error) {
    fail("RESEARCH_BATCH_JSON_INVALID", "Research Batch JSON is invalid.", { cause: String(error) });
  }
  if (!isObject(data)) fail("RESEARCH_BATCH_SCHEMA", "Research Batch must be a JSON object.");
  if (data.format !== "BRMReviewedThemeChainResearchBatch") {
    fail("RESEARCH_BATCH_FORMAT", "Unexpected Research Batch format.", { format: data.format });
  }
  if (data.version !== 1) fail("RESEARCH_BATCH_VERSION", "Unexpected Research Batch version.", { version: data.version });

  if (!isObject(data.dataset) || !isObject(data.dataset.revision) ||
      !isObject(data.batch) || !Array.isArray(data.members) ||
      !Array.isArray(data.chapters) || !Array.isArray(data.transitions) ||
      !Array.isArray(data.datasetNotes)) {
    fail("RESEARCH_BATCH_SCHEMA", "Required Research Batch objects or arrays are missing.");
  }

  const dataset = data.dataset;
  const revisionInput = dataset.revision;
  const batch = data.batch;
  if (revisionInput.publicationStatus !== "DRAFT") {
    fail("RESEARCH_BATCH_REVISION_STATUS", "The normative batch Revision must start as DRAFT.", { publicationStatus: revisionInput.publicationStatus });
  }
  if (revisionInput.sourceLockStatus !== "FROZEN_FOR_DEVELOPMENT") {
    fail("RESEARCH_BATCH_SOURCE_LOCK", "The source lock must be FROZEN_FOR_DEVELOPMENT.");
  }
  for (const field of ["sourceFileHash", "contentHash", "createdAt", "importerVersion"]) {
    if (revisionInput[field] !== null) {
      fail("RESEARCH_BATCH_TECHNICAL_FIELD", "Technical provenance fields must remain null in the research batch.", { field });
    }
  }

  const fromSequence = positiveInteger(batch.fromSequenceNo, "/batch/fromSequenceNo");
  const toSequence = positiveInteger(batch.toSequenceNo, "/batch/toSequenceNo");
  if (toSequence < fromSequence) fail("RESEARCH_BATCH_RANGE", "Batch sequence range is invalid.");

  const chapterSequences = (data.chapters as unknown[]).map((chapter) =>
    isObject(chapter) ? chapter.sequenceNo : null);
  for (let sequence = fromSequence; sequence <= toSequence; sequence += 1) {
    if (!chapterSequences.includes(sequence)) {
      fail("RESEARCH_BATCH_CONTINUITY", "Batch Chapters must be continuous.", { missingSequence: sequence });
    }
  }
  if (chapterSequences.length !== toSequence - fromSequence + 1 ||
      new Set(chapterSequences).size !== chapterSequences.length) {
    fail("RESEARCH_BATCH_CONTINUITY", "Batch Chapters must contain exactly the batch sequence range.");
  }

  const ids = new Map<string, string>();
  registerId(ids, requiredString(dataset.datasetId, "/dataset/datasetId"), "/dataset/datasetId");
  registerId(ids, requiredString(revisionInput.revisionId, "/dataset/revision/revisionId"), "/dataset/revision/revisionId");

  const members: PreparedReviewedThemeMember[] = [];
  for (let index = 0; index < data.members.length; index += 1) {
    const member = data.members[index];
    if (!isObject(member)) fail("RESEARCH_BATCH_MEMBER", "Member must be an object.", { index });
    const pointer = `/members/${index}`;
    const memberId = requiredString(member.memberId, `${pointer}/memberId`);
    registerId(ids, memberId, `${pointer}/memberId`);
    if (member.workCode !== "CUVS") {
      fail("RESEARCH_BATCH_WORK_BOOK_MISMATCH", "JSON batch WorkCode must be CUVS.", { pointer: `${pointer}/workCode` });
    }
    if (member.memberKey === "LUKE" && member.bookCode !== "Luke") {
      fail("RESEARCH_BATCH_WORK_BOOK_MISMATCH", "LUKE member must use Luke.", { pointer: `${pointer}/bookCode` });
    }
    if (member.memberKey === "FIRST_SAMUEL" && member.bookCode !== "1Sam") {
      fail("RESEARCH_BATCH_WORK_BOOK_MISMATCH", "FIRST_SAMUEL member must use 1Sam.", { pointer: `${pointer}/bookCode` });
    }
    members.push({
      memberId,
      memberKey: requiredString(member.memberKey, `${pointer}/memberKey`),
      workCode: requiredString(member.workCode, `${pointer}/workCode`),
      bookCode: requiredString(member.bookCode, `${pointer}/bookCode`),
      bookLabel: requiredString(member.bookLabel, `${pointer}/bookLabel`),
      startChapter: positiveInteger(member.startChapter, `${pointer}/startChapter`),
      endChapter: positiveInteger(member.endChapter, `${pointer}/endChapter`),
      canonicalOrder: positiveInteger(member.canonicalOrder, `${pointer}/canonicalOrder`),
    });
  }
  if (members.length < 2) fail("RESEARCH_BATCH_MEMBER_COUNT", "Prepared JSON batch requires at least two members.");
  const memberById = new Map(members.map((member) => [member.memberId, member]));

  const transitions: PreparedReviewedThemeTransition[] = [];
  for (let index = 0; index < data.transitions.length; index += 1) {
    const transition = data.transitions[index];
    if (!isObject(transition)) fail("RESEARCH_BATCH_TRANSITION", "Transition must be an object.", { index });
    const pointer = `/transitions/${index}`;
    const transitionId = requiredString(transition.transitionId, `${pointer}/transitionId`);
    registerId(ids, transitionId, `${pointer}/transitionId`);
    transitions.push({
      transitionId,
      fromChapterThemeId: requiredString(transition.fromChapterThemeId, `${pointer}/fromChapterThemeId`),
      toChapterThemeId: requiredString(transition.toChapterThemeId, `${pointer}/toChapterThemeId`),
      fromSequenceNo: positiveInteger(transition.fromSequenceNo, `${pointer}/fromSequenceNo`),
      toSequenceNo: positiveInteger(transition.toSequenceNo, `${pointer}/toSequenceNo`),
      transitionLabel: requiredString(transition.transitionLabel, `${pointer}/transitionLabel`),
      explanation: nullableString(transition.explanation, `${pointer}/explanation`),
      strengthLabel: nullableString(transition.strengthLabel, `${pointer}/strengthLabel`),
    });
  }

  const chapters: PreparedReviewedThemeChapter[] = [];
  for (let index = 0; index < data.chapters.length; index += 1) {
    const chapter = data.chapters[index];
    if (!isObject(chapter)) fail("RESEARCH_BATCH_CHAPTER", "Chapter must be an object.", { index });
    const pointer = `/chapters/${index}`;
    const chapterThemeId = requiredString(chapter.chapterThemeId, `${pointer}/chapterThemeId`);
    registerId(ids, chapterThemeId, `${pointer}/chapterThemeId`);

    const memberContent = (chapter.memberContent as unknown[]);
    if (!Array.isArray(memberContent) || memberContent.length !== members.length) {
      fail("RESEARCH_BATCH_CHAPTER_MEMBERS", "Chapter member content must cover every batch member.", { pointer: `${pointer}/memberContent` });
    }
    const normalizedMemberContent = memberContent.map((raw, memberIndex) => {
      if (!isObject(raw)) fail("RESEARCH_BATCH_CHAPTER_MEMBER", "Chapter member content must be an object.", { pointer: `${pointer}/memberContent/${memberIndex}` });
      const memberPointer = `${pointer}/memberContent/${memberIndex}`;
      const chapterMemberId = requiredString(raw.chapterMemberId, `${memberPointer}/chapterMemberId`);
      registerId(ids, chapterMemberId, `${memberPointer}/chapterMemberId`);
      const memberId = requiredString(raw.memberId, `${memberPointer}/memberId`);
      if (!memberById.has(memberId)) fail("RESEARCH_BATCH_MEMBER_REFERENCE", "Unknown memberId.", { pointer: `${memberPointer}/memberId`, memberId });
      return {
        chapterMemberId,
        memberId,
        chapterNumber: positiveInteger(raw.chapterNumber, `${memberPointer}/chapterNumber`),
        summary: requiredString(raw.summary, `${memberPointer}/summary`),
        actionChain: nullableString(raw.actionChain, `${memberPointer}/actionChain`),
      };
    });

    if (!Array.isArray(chapter.steps)) fail("RESEARCH_BATCH_STEPS", "Chapter steps must be an array.", { pointer: `${pointer}/steps` });
    const steps: PreparedReviewedThemeStep[] = [];
    for (let stepIndex = 0; stepIndex < chapter.steps.length; stepIndex += 1) {
      const step = chapter.steps[stepIndex];
      if (!isObject(step)) fail("RESEARCH_BATCH_STEP", "Step must be an object.", { pointer: `${pointer}/steps/${stepIndex}` });
      const stepPointer = `${pointer}/steps/${stepIndex}`;
      const themeStepId = requiredString(step.themeStepId, `${stepPointer}/themeStepId`);
      registerId(ids, themeStepId, `${stepPointer}/themeStepId`);
      const rowType = knownRowType(step.rowType, `${stepPointer}/rowType`);
      const evidenceStrength = normalizeEvidenceStrength(step.evidenceStrength, { pointer: `${stepPointer}/evidenceStrength` });
      const supportAssessment = normalizeSupportAssessment(step.supportAssessment, { pointer: `${stepPointer}/supportAssessment` });

      if (!Array.isArray(step.memberContent) || step.memberContent.length !== members.length) {
        fail("RESEARCH_BATCH_STEP_MEMBERS", "Step member content must cover every batch member.", { pointer: `${stepPointer}/memberContent` });
      }
      const stepMemberContent = step.memberContent.map((raw, memberIndex) => {
        if (!isObject(raw)) fail("RESEARCH_BATCH_STEP_MEMBER", "Step member content must be an object.", { pointer: `${stepPointer}/memberContent/${memberIndex}` });
        const memberPointer = `${stepPointer}/memberContent/${memberIndex}`;
        const stepMemberId = requiredString(raw.stepMemberId, `${memberPointer}/stepMemberId`);
        registerId(ids, stepMemberId, `${memberPointer}/stepMemberId`);
        const memberId = requiredString(raw.memberId, `${memberPointer}/memberId`);
        if (!memberById.has(memberId)) fail("RESEARCH_BATCH_MEMBER_REFERENCE", "Unknown memberId.", { pointer: `${memberPointer}/memberId`, memberId });
        const referenceKind = knownReferenceKind(raw.referenceKind, `${memberPointer}/referenceKind`);
        if (!Array.isArray(raw.anchors)) fail("RESEARCH_BATCH_ANCHORS", "Anchors must be an array.", { pointer: `${memberPointer}/anchors` });
        const anchors = raw.anchors.map((rawAnchor, anchorIndex) => {
          if (!isObject(rawAnchor)) fail("RESEARCH_BATCH_ANCHOR", "Anchor must be an object.", { pointer: `${memberPointer}/anchors/${anchorIndex}` });
          const anchorPointer = `${memberPointer}/anchors/${anchorIndex}`;
          const anchorId = requiredString(rawAnchor.anchorId, `${anchorPointer}/anchorId`);
          registerId(ids, anchorId, `${anchorPointer}/anchorId`);
          const member = memberById.get(memberId)!;
          if (rawAnchor.workCode !== member.workCode) {
            fail("RESEARCH_BATCH_WORK_BOOK_MISMATCH", "Anchor WorkCode must match its member.", { pointer: `${anchorPointer}/workCode` });
          }
          if (rawAnchor.bookCode !== member.bookCode) {
            fail("RESEARCH_BATCH_WORK_BOOK_MISMATCH", "Anchor bookCode must match its member.", { pointer: `${anchorPointer}/bookCode` });
          }
          const startChapter = positiveInteger(rawAnchor.startChapter, `${anchorPointer}/startChapter`);
          const endChapter = positiveInteger(rawAnchor.endChapter, `${anchorPointer}/endChapter`);
          const startVerse = nullablePositiveInteger(rawAnchor.startVerse, `${anchorPointer}/startVerse`);
          const endVerse = nullablePositiveInteger(rawAnchor.endVerse, `${anchorPointer}/endVerse`);
          if (startChapter !== chapter.sequenceNo || endChapter !== chapter.sequenceNo) {
            fail("RESEARCH_BATCH_ANCHOR_CHAPTER_SEQUENCE", "Anchor chapter must match the containing Chapter sequence.", {
              pointer: anchorPointer,
              chapterSequenceNo: chapter.sequenceNo,
              startChapter,
              endChapter,
            });
          }
          if (startChapter !== endChapter) {
            fail("RESEARCH_BATCH_ANCHOR_CHAPTER_RANGE", "An Anchor must remain in one Chapter.", { pointer: anchorPointer });
          }
          if (rawAnchor.bookCode === "Luke" && startChapter >= 1 && startChapter <= LUKE_VERSE_COUNTS.length) {
            const verseCount = LUKE_VERSE_COUNTS[startChapter - 1];
            if ((startVerse !== null && startVerse > verseCount) || (endVerse !== null && endVerse > verseCount)) {
              fail("RESEARCH_BATCH_ANCHOR_VERSE_LIMIT", "Luke Anchor verse exceeds the Chapter verse count.", {
                pointer: anchorPointer,
                chapter: startChapter,
                verseCount,
                startVerse,
                endVerse,
              });
            }
          }
          if (rawAnchor.bookCode === "1Sam" && startChapter >= 1 && startChapter <= FIRST_SAMUEL_VERSE_COUNTS.length) {
            const verseCount = FIRST_SAMUEL_VERSE_COUNTS[startChapter - 1];
            if ((startVerse !== null && startVerse > verseCount) || (endVerse !== null && endVerse > verseCount)) {
              fail("RESEARCH_BATCH_ANCHOR_VERSE_LIMIT", "1 Samuel Anchor verse exceeds the Chapter verse count.", {
                pointer: anchorPointer,
                chapter: startChapter,
                verseCount,
                startVerse,
                endVerse,
              });
            }
          }
          if (referenceKind === "WHOLE_CHAPTER" && (startVerse !== null || endVerse !== null)) {
            fail("RESEARCH_BATCH_WHOLE_CHAPTER", "WHOLE_CHAPTER anchors must use null verse bounds.", { pointer: anchorPointer });
          }
          if (startVerse !== null && endVerse !== null && startVerse > endVerse) {
            fail("RESEARCH_BATCH_VERSE_RANGE", "startVerse must not exceed endVerse.", { pointer: anchorPointer });
          }
          return {
            anchorId,
            anchorOrder: positiveInteger(rawAnchor.anchorOrder, `${anchorPointer}/anchorOrder`),
            workCode: requiredString(rawAnchor.workCode, `${anchorPointer}/workCode`),
            bookCode: requiredString(rawAnchor.bookCode, `${anchorPointer}/bookCode`),
            startChapter,
            startVerse,
            endChapter,
            endVerse,
            sourceReference: requiredString(rawAnchor.sourceReference, `${anchorPointer}/sourceReference`),
          };
        });
        for (let anchorIndex = 0; anchorIndex < anchors.length; anchorIndex += 1) {
          if (anchors[anchorIndex].anchorOrder !== anchorIndex + 1) {
            fail("RESEARCH_BATCH_ANCHOR_ORDER", "anchorOrder must be continuous from 1.", {
              pointer: `${memberPointer}/anchors`,
              expected: anchorIndex + 1,
              actual: anchors[anchorIndex].anchorOrder,
            });
          }
        }
        if (referenceKind === "NONE" && anchors.length !== 0) {
          fail("RESEARCH_BATCH_NONE_ANCHORS", "NONE must not carry Scripture anchors.", { pointer: `${memberPointer}/anchors` });
        }
        if (referenceKind === "WHOLE_CHAPTER" && (anchors.length !== 1 ||
            anchors[0].startVerse !== null || anchors[0].endVerse !== null)) {
          fail("RESEARCH_BATCH_WHOLE_CHAPTER", "WHOLE_CHAPTER requires exactly one verse-null anchor.", {
            pointer: `${memberPointer}/anchors`,
          });
        }
        if (referenceKind === "MULTI_RANGE" && anchors.length < 2) {
          fail("RESEARCH_BATCH_MULTI_RANGE", "MULTI_RANGE requires at least two anchors.", {
            pointer: `${memberPointer}/anchors`,
          });
        }
        if (referenceKind === "VERSE") {
          if (anchors.length !== 1) {
            fail("RESEARCH_BATCH_VERSE_ANCHOR", "VERSE requires exactly one anchor.", { pointer: `${memberPointer}/anchors` });
          } else if (anchors[0].startVerse !== anchors[0].endVerse) {
            fail("RESEARCH_BATCH_VERSE_RANGE", "VERSE startVerse and endVerse must be identical.", {
              pointer: `${memberPointer}/anchors`,
            });
          }
        }
        if (referenceKind === "VERSE_RANGE" && anchors.length > 1) {
          fail("RESEARCH_BATCH_MULTI_RANGE_REQUIRED", "Discontinuous anchors require MULTI_RANGE.", { pointer: `${memberPointer}/referenceKind` });
        }
        if (referenceKind === "VERSE_RANGE") {
          if (anchors.length !== 1) {
            fail("RESEARCH_BATCH_VERSE_RANGE_ANCHOR", "VERSE_RANGE requires exactly one anchor.", { pointer: `${memberPointer}/anchors` });
          }
          for (const anchor of anchors) {
            if (anchor.startChapter !== anchor.endChapter) {
              fail("RESEARCH_BATCH_VERSE_RANGE", "VERSE_RANGE must stay within one chapter.", { pointer: `${memberPointer}/anchors` });
            }
          }
        }
        if (rowType === "STEP" && raw.observation === step.correspondence) {
          fail("RESEARCH_BATCH_OBSERVATION_COPY", "Normal STEP Observation must not copy Step Correspondence.", { pointer: `${memberPointer}/observation` });
        }
        return {
          stepMemberId,
          memberId,
          sourceReference: nullableString(raw.sourceReference, `${memberPointer}/sourceReference`),
          observation: nullableString(raw.observation, `${memberPointer}/observation`),
          referenceKind,
          anchors,
        };
      });

      steps.push({
        themeStepId,
        rowType,
        sourceRowType: requiredString(step.sourceRowType, `${stepPointer}/sourceRowType`),
        stepNo: step.stepNo === null ? null : positiveInteger(step.stepNo, `${stepPointer}/stepNo`),
        focus: requiredString(step.focus, `${stepPointer}/focus`),
        correspondence: nullableString(step.correspondence, `${stepPointer}/correspondence`),
        strengthCode: strengthCompatibility(evidenceStrength),
        strengthLabel: nullableString(step.strengthLabel, `${stepPointer}/strengthLabel`),
        evidenceStrength,
        supportAssessment,
        anomaly: nullableString(step.anomaly, `${stepPointer}/anomaly`),
        interpretation: nullableString(step.interpretation, `${stepPointer}/interpretation`),
        displayOrder: positiveInteger(step.displayOrder, `${stepPointer}/displayOrder`),
        sourceSheet: requiredString(step.sourceSheet, `${stepPointer}/sourceSheet`),
        sourceRow: step.sourceRow === null ? null : positiveInteger(step.sourceRow, `${stepPointer}/sourceRow`),
        memberContent: stepMemberContent,
      });
    }

    const chapterNotesInput = chapter.chapterNotes;
    if (!Array.isArray(chapterNotesInput)) fail("RESEARCH_BATCH_CHAPTER_NOTES", "chapterNotes must be an array.", { pointer: `${pointer}/chapterNotes` });

    const incomingTransitionIds = Array.isArray(chapter.incomingTransitionIds)
      ? chapter.incomingTransitionIds.map((id: unknown) => requiredString(id, `${pointer}/incomingTransitionIds`))
      : [];
    const outgoingTransitionIds = Array.isArray(chapter.outgoingTransitionIds)
      ? chapter.outgoingTransitionIds.map((id: unknown) => requiredString(id, `${pointer}/outgoingTransitionIds`))
      : [];
    for (const id of [...incomingTransitionIds, ...outgoingTransitionIds]) {
      if (!transitions.some((transition) => transition.transitionId === id)) {
        fail("RESEARCH_BATCH_TRANSITION_REFERENCE", "Chapter references an unknown Transition ID.", { pointer, id });
      }
    }

    const chapterConfidence = normalizeResearchConfidence(chapter.researchConfidence, { pointer: `${pointer}/researchConfidence` });
    chapters.push({
      chapterThemeId,
      sequenceNo: positiveInteger(chapter.sequenceNo, `${pointer}/sequenceNo`),
      themeName: requiredString(chapter.themeName, `${pointer}/themeName`),
      themeShortLabel: requiredString(chapter.themeShortLabel, `${pointer}/themeShortLabel`),
      commonQuestion: requiredString(chapter.commonQuestion, `${pointer}/commonQuestion`),
      compactQuestion: nullableString(chapter.compactQuestion, `${pointer}/compactQuestion`),
      boundaryCounterevidence: nullableString(chapter.boundaryCounterevidence, `${pointer}/boundaryCounterevidence`),
      researchStatus: normalizeChapterStatus(chapter.researchStatus, { pointer: `${pointer}/researchStatus` }),
      researchConfidence: chapterConfidence,
      displayOrder: positiveInteger(chapter.displayOrder, `${pointer}/displayOrder`),
      sourceSheet: requiredString(chapter.sourceSheet, `${pointer}/sourceSheet`),
      sourceRow: positiveInteger(chapter.sourceRow, `${pointer}/sourceRow`),
      memberContent: normalizedMemberContent,
      steps,
      incomingTransitionIds,
      outgoingTransitionIds,
      researchProvenance: {
        themeName: {
          selectedSource: {
            sourceType: "JSON_RESEARCH_BATCH",
            sourceFileName: basename(sourceFile),
            sourcePointer: `${pointer}/themeName`,
          },
          sourceHistory: [],
        },
      },
    });
  }

  const notes: PreparedReviewedThemeNote[] = [];
  for (let index = 0; index < data.datasetNotes.length; index += 1) {
    const note = data.datasetNotes[index];
    if (!isObject(note)) fail("RESEARCH_BATCH_DATASET_NOTE", "Dataset note must be an object.", { index });
    const pointer = `/datasetNotes/${index}`;
    const noteId = requiredString(note.noteId, `${pointer}/noteId`);
    registerId(ids, noteId, `${pointer}/noteId`);
    notes.push({
      noteId,
      chapterThemeId: null,
      noteType: knownNoteType(note.noteType, `${pointer}/noteType`),
      title: requiredString(note.title, `${pointer}/title`),
      content: requiredString(note.content, `${pointer}/content`),
      displayOrder: positiveInteger(note.displayOrder, `${pointer}/displayOrder`),
    });
  }
  for (let ci = 0; ci < data.chapters.length; ci += 1) {
    const rawChapter = data.chapters[ci] as Record<string, unknown>;
    const chapterNotes = rawChapter.chapterNotes as unknown[];
    for (let index = 0; index < chapterNotes.length; index += 1) {
      const note = chapterNotes[index];
      if (!isObject(note)) fail("RESEARCH_BATCH_CHAPTER_NOTE", "Chapter note must be an object.", { ci, index });
      const pointer = `/chapters/${ci}/chapterNotes/${index}`;
      const noteId = requiredString(note.noteId, `${pointer}/noteId`);
      registerId(ids, noteId, `${pointer}/noteId`);
      notes.push({
        noteId,
        chapterThemeId: nullableString(note.chapterThemeId, `${pointer}/chapterThemeId`) ??
          chapters[ci].chapterThemeId,
        noteType: knownNoteType(note.noteType, `${pointer}/noteType`),
        title: requiredString(note.title, `${pointer}/title`),
        content: requiredString(note.content, `${pointer}/content`),
        displayOrder: positiveInteger(note.displayOrder, `${pointer}/displayOrder`),
      });
    }
  }

  requiredString(revisionInput.sourceFileName, "/dataset/revision/sourceFileName");
  const rawSourceFiles = revisionInput.sourceFiles;
  let sourceFileName = basename(sourceFile);
  let sourceFileHash = sourceSha256;
  let sourceIdentities;
  if (rawSourceFiles === undefined || rawSourceFiles === null ||
      (Array.isArray(rawSourceFiles) && rawSourceFiles.length === 0)) {
    sourceIdentities = normalizeReviewedThemeSourceIdentities([{
      sourceFileName,
      sourceFileHash,
    }]);
  } else {
    if (!Array.isArray(rawSourceFiles)) {
      fail("RESEARCH_BATCH_SOURCE_FILES_INVALID", "revision.sourceFiles must be an array or null.", {
        pointer: "/dataset/revision/sourceFiles",
      });
    }
    const mappedSourceIdentities: { sourceFileName: string; sourceFileHash: string }[] = [];
    for (let index = 0; index < rawSourceFiles.length; index += 1) {
      const pointer = `/dataset/revision/sourceFiles/${index}`;
      const rawSource = rawSourceFiles[index];
      if (!isObject(rawSource)) {
        fail("RESEARCH_BATCH_SOURCE_FILES_INVALID", "A sourceFiles entry must be an object.", { pointer });
      }
      const sourceIdentityFileName = requiredString(rawSource.fileName, `${pointer}/fileName`);
      if (sourceIdentityFileName.includes("/") || sourceIdentityFileName.includes("\\") ||
          /^[A-Za-z]:/.test(sourceIdentityFileName)) {
        fail("RESEARCH_BATCH_SOURCE_IDENTITY_INVALID", "Source filename must be a normalized basename.", {
          pointer: `${pointer}/fileName`,
          sourceFileName: sourceIdentityFileName,
        });
      }
      const sourceIdentityHash = requiredString(rawSource.sha256, `${pointer}/sha256`);
      if (!/^[0-9a-f]{64}$/.test(sourceIdentityHash)) {
        fail("RESEARCH_BATCH_SOURCE_IDENTITY_INVALID", "Source identity SHA-256 must be 64 lowercase hexadecimal characters.", {
          pointer: `${pointer}/sha256`,
          sourceFileName: sourceIdentityFileName,
          sourceFileHash: sourceIdentityHash,
        });
      }
      mappedSourceIdentities.push({
        sourceFileName: sourceIdentityFileName,
        sourceFileHash: sourceIdentityHash,
      });
    }
    sourceIdentities = normalizeReviewedThemeSourceIdentities(mappedSourceIdentities);
    sourceFileName = `${requiredString(dataset.datasetCode, "/dataset/datasetCode")}_RESEARCH_BATCH_SET_V1`;
    sourceFileHash = aggregateReviewedThemeSourceHash(sourceIdentities);
  }
  const revision = prepareReviewedThemeRevision({
    revisionId: requiredString(revisionInput.revisionId, "/dataset/revision/revisionId"),
    revisionNumber: positiveInteger(revisionInput.revisionNumber, "/dataset/revision/revisionNumber"),
    parentRevisionId: null,
    supersedesRevisionId: null,
    publicationStatus: "DRAFT",
    sourceLockStatus: "FROZEN_FOR_DEVELOPMENT",
    sourceFileName,
    sourceFileHash,
    sourceProvider: normalizeSourceProvider(requiredString(revisionInput.sourceProvider, "/dataset/revision/sourceProvider")),
    importerVersion: BRM_REVIEWED_THEME_CHAIN_JSON_IMPORTER_V1,
    createdAt: null,
    changeSummary: nullableString(revisionInput.changeSummary, "/dataset/revision/changeSummary"),
  });
  const revisionWithSourceIdentity = {
    ...revision,
    sourceIdentities,
  };

  const model: PreparedReviewedThemeDatasetModel = {
    canonicalVersion: "V1_RESEARCH_BATCH",
    dataset: {
      datasetId: requiredString(dataset.datasetId, "/dataset/datasetId"),
      datasetCode: requiredString(dataset.datasetCode, "/dataset/datasetCode"),
      title: requiredString(dataset.title, "/dataset/title"),
    },
    revision: revisionWithSourceIdentity,
    members,
    chapters,
    transitions,
    notes,
  };

  const prepared = {
    ...model,
    revision: {
      ...model.revision,
      contentHash: hashReviewedThemeContent(model),
    },
  } satisfies PreparedReviewedThemeDatasetModel;
  validatePreparedModel(prepared);
  return { model: prepared };
}

export function mergeReviewedThemeChainResearchBatches(
  batches: readonly PreparedReviewedThemeDatasetModel[],
): PreparedReviewedThemeDatasetModel {
  if (batches.length === 0) {
    fail("RESEARCH_BATCH_MERGE_EMPTY", "At least one Research Batch is required.");
  }
  const first = batches[0];

  for (const batch of batches) {
    if (JSON.stringify(batch.dataset) !== JSON.stringify(first.dataset)) {
      fail("RESEARCH_BATCH_MERGE_DATASET_MISMATCH", "Merged batches must use the exact same Dataset.");
    }
    const revisionIdentity = (revision: PreparedReviewedThemeDatasetModel["revision"]) => ({
      revisionId: revision.revisionId,
      revisionNumber: revision.revisionNumber,
      parentRevisionId: revision.parentRevisionId,
      supersedesRevisionId: revision.supersedesRevisionId,
      publicationStatus: revision.publicationStatus,
      sourceLockStatus: revision.sourceLockStatus,
      sourceProvider: revision.sourceProvider,
      importerVersion: revision.importerVersion,
      changeSummary: revision.changeSummary,
      createdAt: revision.createdAt,
    });
    if (JSON.stringify(revisionIdentity(batch.revision)) !== JSON.stringify(revisionIdentity(first.revision))) {
      fail("RESEARCH_BATCH_MERGE_REVISION_MISMATCH", "Merged batches must use the exact same Revision.");
    }
    if (JSON.stringify(batch.members) !== JSON.stringify(first.members)) {
      fail("RESEARCH_BATCH_MERGE_MEMBERS_MISMATCH", "Merged batches must use the exact same Members.");
    }
  }

  const sourceIdentities = normalizeReviewedThemeSourceIdentities(
    batches.flatMap((batch) => batch.revision.sourceIdentities && batch.revision.sourceIdentities.length > 0
      ? [...batch.revision.sourceIdentities]
      : [{
        sourceFileName: batch.revision.sourceFileName,
        sourceFileHash: batch.revision.sourceFileHash,
      }]),
  );
  const sourceFileHash = aggregateReviewedThemeSourceHash(sourceIdentities);
  const mergedSourceFileName = batches.length === 1
    ? first.revision.sourceFileName
    : `${first.dataset.datasetCode}_RESEARCH_BATCH_SET_V1`;

  const chapters = [...batches.flatMap((batch) => [...batch.chapters])]
    .sort((left, right) => left.sequenceNo - right.sequenceNo);
  if (chapters.length === 0) {
    fail("RESEARCH_BATCH_MERGE_CHAPTER_COUNT", "Merged batches must contain Chapters.");
  }
  const chapterIds = new Set(chapters.map((chapter) => chapter.chapterThemeId));
  if (chapterIds.size !== chapters.length) {
    fail("RESEARCH_BATCH_MERGE_CHAPTER_ID_DUPLICATE", "Merged batches contain duplicate Chapter IDs.");
  }
  for (let index = 0; index < chapters.length; index += 1) {
    const expectedSequence = index === 0 ? chapters[0].sequenceNo : chapters[index - 1].sequenceNo + 1;
    if (chapters[index].sequenceNo !== expectedSequence) {
      fail("RESEARCH_BATCH_MERGE_CHAPTER_CONTINUITY", "Merged Chapter ranges must be contiguous with no overlap or gap.", {
        sequenceNo: chapters[index].sequenceNo,
        expectedSequence,
      });
    }
  }

  const transitions = new Map<string, PreparedReviewedThemeTransition>();
  for (const batch of batches) {
    for (const transition of batch.transitions) {
      const existing = transitions.get(transition.transitionId);
      if (!existing) {
        transitions.set(transition.transitionId, transition);
        continue;
      }
      const fields = [
        ["fromChapterThemeId", existing.fromChapterThemeId, transition.fromChapterThemeId],
        ["toChapterThemeId", existing.toChapterThemeId, transition.toChapterThemeId],
        ["fromSequenceNo", existing.fromSequenceNo, transition.fromSequenceNo],
        ["toSequenceNo", existing.toSequenceNo, transition.toSequenceNo],
        ["transitionLabel", existing.transitionLabel, transition.transitionLabel],
        ["explanation", existing.explanation, transition.explanation],
        ["strengthLabel", existing.strengthLabel, transition.strengthLabel],
      ] as const;
      for (const [field, left, right] of fields) {
        if (left !== right) {
          fail("RESEARCH_BATCH_MERGE_TRANSITION_CONFLICT", "The same Transition ID has conflicting fields.", {
            transitionId: transition.transitionId,
            field,
            left,
            right,
          });
        }
      }
    }
  }

  const notes = new Map<string, PreparedReviewedThemeNote>();
  const contentToId = new Map<string, string>();
  const displayToId = new Map<number, string>();
  for (const batch of batches) {
    for (const note of batch.notes) {
      const existing = notes.get(note.noteId);
      if (existing && JSON.stringify(existing) !== JSON.stringify(note)) {
        fail("RESEARCH_BATCH_MERGE_NOTE_ID_CONFLICT", "The same Dataset Note ID has conflicting content.", {
          noteId: note.noteId,
        });
      }
      if (note.chapterThemeId === null) {
        const existingId = contentToId.get(note.content);
        if (existingId && existingId !== note.noteId) {
          fail("RESEARCH_BATCH_MERGE_NOTE_CONTENT_CONFLICT", "The same Dataset Note content has different IDs.", {
            content: note.content,
            firstId: existingId,
            otherId: note.noteId,
          });
        }
        const displayId = displayToId.get(note.displayOrder);
        if (displayId && displayId !== note.noteId) {
          fail("RESEARCH_BATCH_MERGE_NOTE_DISPLAY_ORDER_CONFLICT", "Dataset Note displayOrder conflicts across batches.", {
            displayOrder: note.displayOrder,
            firstId: displayId,
            otherId: note.noteId,
          });
        }
        contentToId.set(note.content, note.noteId);
        displayToId.set(note.displayOrder, note.noteId);
      }
      notes.set(note.noteId, note);
    }
  }

  const orderedNotes = [...notes.values()].sort((left, right) =>
    left.displayOrder - right.displayOrder || left.noteId.localeCompare(right.noteId));
  const merged = {
    ...first,
    chapters,
    transitions: [...transitions.values()].sort((left, right) =>
      left.fromSequenceNo - right.fromSequenceNo || left.toSequenceNo - right.toSequenceNo ||
      left.transitionId.localeCompare(right.transitionId)),
    notes: orderedNotes,
    revision: {
      ...first.revision,
      sourceFileName: mergedSourceFileName,
      sourceFileHash,
      sourceIdentities,
    },
  } satisfies PreparedReviewedThemeDatasetModel;
  const prepared = {
    ...merged,
    revision: {
      ...merged.revision,
      contentHash: hashReviewedThemeContent(merged),
    },
  } satisfies PreparedReviewedThemeDatasetModel;
  validatePreparedModel(prepared);
  return prepared;
}
