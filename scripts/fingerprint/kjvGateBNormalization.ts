/// <reference types="node" />
import { CANONICAL_BOOKS } from "../../src/core/scripture/standardBookStructure.js";
import { canonicalFingerprintJson } from "../../src/core/fingerprint/fingerprintPersistenceValidation.js";
import { deterministicJson } from "../../src/core/fingerprint/import/deterministicJson.js";
import { KJV_GATE_B_PARSER_PROFILE, type NormalizedFingerprintChapter } from "../../src/core/fingerprint/preparation/fingerprintPreparationTypes.js";
import {
  parseGateBCorpus,
  type GateBSourceSpan,
  type ParsedGateBChapter,
  type ParsedGateBStep,
} from "./kjvNativeCorpus.js";

export interface GateBPreparationAuthorityV1 {
  readonly format: "BRMGateBPreparationAuthority";
  readonly version: 1;
  readonly projectId: "FP-PROVISIONING-KJV-GATE-B-V061";
  readonly workCode: "KJV";
  readonly parserProfile: typeof KJV_GATE_B_PARSER_PROFILE;
  readonly corpus: {
    readonly fileName: string;
    readonly byteLength: number;
    readonly sha256: string;
  };
  readonly manifest: {
    readonly fileName: string;
    readonly byteLength: number;
    readonly sha256: string;
  };
  readonly sourceSelection: readonly {
    readonly sourceId: string;
    readonly manifestIndex: number;
    readonly byteLength: number;
    readonly sha256: string;
  }[];
}

export interface GateBKjvScriptureEvidence {
  readonly workCode: "KJV";
  readonly sha256: string;
  readonly chapters: readonly {
    readonly bookCode: "1Kgs";
    readonly chapter: number;
    readonly endVerse: number;
  }[];
}

export type GateBNormalizationStatus =
  | "GATE_B_NORMALIZATION_COMPLETE"
  | "GATE_B_NORMALIZATION_PARTIAL"
  | "GATE_B_NORMALIZATION_BLOCKED";

export type GateBBridgeIssueCode =
  | "GATE_B_SOURCE_SUMMARY_MISSING"
  | "GATE_B_CHAPTER_SPAN_INVALID"
  | "GATE_B_STEP_SPAN_INVALID"
  | "GATE_B_SOURCE_ID_UNRESOLVED"
  | "GATE_B_PROJECT_ID_UNRESOLVED"
  | "GATE_B_UNRECOGNIZED_FIELD_CAPTURE_FAILED";

export interface GateBBridgeIssue {
  readonly code: GateBBridgeIssueCode;
  readonly severity: "error";
  readonly sourceId: string | null;
  readonly bookCode: string | null;
  readonly chapter: number | null;
  readonly stepOrder: number | null;
  readonly message: string;
}

export interface GateBNormalizationResult {
  readonly status: GateBNormalizationStatus;
  readonly authority: GateBPreparationAuthorityV1;
  readonly chapters: readonly NormalizedFingerprintChapter[];
  readonly issues: readonly GateBBridgeIssue[];
  readonly deterministicBytes: Uint8Array;
  readonly sha256: string;
}

export type GateBNormalizationSelection = readonly {
  readonly bookCode: "1Kgs";
  readonly chapter: number;
}[];

export type GateBSha256 = (bytes: Uint8Array) => Promise<string>;

const PROJECT_ID = "FP-PROVISIONING-KJV-GATE-B-V061" as const;
const CORPUS_NAME = "BRM-V061-RAW-FINGERPRINT-CORPUS-GATE-B.txt";
const MANIFEST_NAME = "BRM-V061-RAW-FINGERPRINT-CORPUS-GATE-B-MANIFEST.txt";
const CORPUS_LENGTH = 7127413;
const CORPUS_SHA256 = "32f240b8ce6cc7ee4742d9d0da6fad50fab04f136054e4f75533fbcd032063bf";
const MANIFEST_LENGTH = 18244;
const MANIFEST_SHA256 = "7814ca3376e0ee8bf90568d3a2dbe683c2fbe8ed690bffa0cf61e13a7c29004b";

export function createGateBPreparationAuthority(
  corpusBytes: Uint8Array,
  manifestBytes: Uint8Array,
): GateBPreparationAuthorityV1 {
  const parsed = parseGateBCorpus(corpusBytes, manifestBytes);
  if (parsed.corpus.fileName !== CORPUS_NAME || parsed.corpus.byteLength !== CORPUS_LENGTH ||
      parsed.corpus.sha256 !== CORPUS_SHA256 ||
      parsed.manifest.fileName !== MANIFEST_NAME || parsed.manifest.byteLength !== MANIFEST_LENGTH ||
      parsed.manifest.sha256 !== MANIFEST_SHA256 || parsed.sources.length !== 91) {
    throw new Error("GATE_B_PROJECT_ID_UNRESOLVED: Gate B authority identity mismatch");
  }
  return Object.freeze({
    format: "BRMGateBPreparationAuthority",
    version: 1,
    projectId: PROJECT_ID,
    workCode: "KJV",
    parserProfile: KJV_GATE_B_PARSER_PROFILE,
    corpus: Object.freeze({ ...parsed.corpus }),
    manifest: Object.freeze({ ...parsed.manifest }),
    sourceSelection: Object.freeze(parsed.sources.map((source) => Object.freeze({
      sourceId: source.fileName,
      manifestIndex: source.index,
      byteLength: source.byteLength,
      sha256: source.sha256,
    }))),
  });
}

function validSpan(span: GateBSourceSpan): boolean {
  return Number.isSafeInteger(span.lineStart) && span.lineStart >= 1 &&
    Number.isSafeInteger(span.lineEnd) && span.lineEnd >= span.lineStart;
}

function parseCanonicalRange(range: string, bookCode: string, chapter: number): { start: number; end: number } | null {
  const match = /^(.*?)\s+([1-9]\d*):([1-9]\d*)(?:-([1-9]\d*))?$/u.exec(range);
  if (!match) return null;
  const book = CANONICAL_BOOKS.find((item) =>
    item.osisId === bookCode || item.title === match[1] ||
    (item.osisId === "Ps" && match[1] === "Psalm"));
  if (!book || Number(match[2]) !== chapter) return null;
  const start = Number(match[3]);
  const end = Number(match[4] ?? match[3]);
  return Number.isSafeInteger(start) && Number.isSafeInteger(end) && end >= start
    ? { start, end } : null;
}

function issue(
  code: GateBBridgeIssueCode,
  sourceId: string | null,
  bookCode: string | null,
  chapter: number | null,
  stepOrder: number | null,
  message: string,
): GateBBridgeIssue {
  return { code, severity: "error", sourceId, bookCode, chapter, stepOrder, message };
}

export function validateGateBNormalization(
  authority: GateBPreparationAuthorityV1,
  scriptureEvidence: GateBKjvScriptureEvidence,
  chapter: ParsedGateBChapter,
  sourceId: string,
): readonly GateBBridgeIssue[] {
  const issues: GateBBridgeIssue[] = [];
  if (authority.projectId !== PROJECT_ID) {
    issues.push(issue("GATE_B_PROJECT_ID_UNRESOLVED", sourceId, chapter.bookCode, chapter.chapter, null,
      "Project authority is not Gate B V061."));
  }
  if (authority.workCode !== "KJV" || scriptureEvidence.workCode !== "KJV") {
    issues.push(issue("GATE_B_PROJECT_ID_UNRESOLVED", sourceId, chapter.bookCode, chapter.chapter, null,
      "Gate B bridge work must be KJV."));
  }
  if (!authority.sourceSelection.some((source) =>
      source.sourceId === sourceId &&
      source.manifestIndex === chapter.sourceIndex &&
      source.byteLength > 0 && /^[0-9a-f]{64}$/u.test(source.sha256))) {
    issues.push(issue("GATE_B_SOURCE_ID_UNRESOLVED", sourceId, chapter.bookCode, chapter.chapter, null,
      "Chapter source is not in Gate B authority."));
  }
  if (!validSpan(chapter.sourceSpan)) {
    issues.push(issue("GATE_B_CHAPTER_SPAN_INVALID", sourceId, chapter.bookCode, chapter.chapter, null,
      "Chapter source span is invalid."));
  }
  let expectedStart = 1;
  for (const step of chapter.steps) {
    if (!validSpan(step.sourceSpan)) {
      issues.push(issue("GATE_B_STEP_SPAN_INVALID", sourceId, chapter.bookCode, chapter.chapter, step.stepOrder,
        "Step source span is invalid."));
    }
    if (step.sourceSpan.lineStart < chapter.sourceSpan.lineStart ||
        step.sourceSpan.lineEnd > chapter.sourceSpan.lineEnd) {
      issues.push(issue("GATE_B_STEP_SPAN_INVALID", sourceId, chapter.bookCode, chapter.chapter, step.stepOrder,
        "Step source span is outside Chapter source span."));
    }
    const parsed = parseCanonicalRange(step.sourceRange, chapter.bookCode, chapter.chapter);
    if (!parsed || parsed.start !== expectedStart) {
      issues.push(issue("GATE_B_STEP_SPAN_INVALID", sourceId, chapter.bookCode, chapter.chapter, step.stepOrder,
        "Step source range is not contiguous or chapter-owned."));
    } else {
      expectedStart = parsed.end + 1;
    }
    if (step.sourceSummary === null) {
      issues.push(issue("GATE_B_SOURCE_SUMMARY_MISSING", sourceId, chapter.bookCode, chapter.chapter, step.stepOrder,
        "Gate B Step sourceSummary is missing."));
    }
  }
  const evidence = scriptureEvidence.chapters.find((item) =>
    item.bookCode === chapter.bookCode && item.chapter === chapter.chapter);
  if (evidence && expectedStart - 1 !== evidence.endVerse) {
    issues.push(issue("GATE_B_STEP_SPAN_INVALID", sourceId, chapter.bookCode, chapter.chapter, null,
      "Final Step range does not equal the KJV Chapter end verse."));
  }
  return issues;
}

function normalizedStep(
  authority: GateBPreparationAuthorityV1,
  chapter: ParsedGateBChapter,
  source: GateBPreparationAuthorityV1["sourceSelection"][number],
  step: ParsedGateBStep,
): NormalizedFingerprintChapter["steps"][number] {
  const fieldOccurrences = (occurrences: ParsedGateBStep["rawFieldOccurrences"]) =>
    occurrences.map((occurrence) => ({
      name: occurrence.name,
      value: occurrence.value,
      sourceSpan: {
        lineStart: occurrence.sourceSpan.lineStart,
        lineEnd: occurrence.sourceSpan.lineEnd,
      },
      originalOrder: occurrence.originalOrder,
    }));
  return Object.freeze({
    stepLabel: `S${String(step.stepOrder).padStart(2, "0")}`,
    stepOrder: step.stepOrder,
    sourceRange: step.sourceRange,
    sourceSummary: step.sourceSummary!,
    actorObservation: step.actorRole,
    actionObservation: step.action,
    targetObservation: step.target,
    resultingStateObservation: step.stateChange,
    relationOrderObservation: step.relationToPrevious,
    generatorSelfCheck: step.boundedFidelityCheck,
    parsedStepSpan: Object.freeze({ ...step.sourceSpan }),
    provenance: Object.freeze({
      sourceId: source.sourceId,
      manifestIndex: source.manifestIndex,
      corpusLine: step.corpusLine,
      originalSourceRange: step.originalSourceRange,
      rawFieldOccurrences: fieldOccurrences(step.rawFieldOccurrences),
      unrecognizedFields: fieldOccurrences(step.unrecognizedFields),
      discourseMode: step.discourseMode,
      temporalOrientation: step.temporalOrientation,
      chapterSourceSpan: {
        lineStart: chapter.sourceSpan.lineStart,
        lineEnd: chapter.sourceSpan.lineEnd,
      },
    }),
  });
}

export function normalizeGateBChapters(
  corpusBytes: Uint8Array,
  manifestBytes: Uint8Array,
  authority: GateBPreparationAuthorityV1,
  scriptureEvidence: GateBKjvScriptureEvidence,
  selection: GateBNormalizationSelection,
): GateBNormalizationResult {
  const parsed = parseGateBCorpus(corpusBytes, manifestBytes);
  const issues: GateBBridgeIssue[] = [];
  const admitted: NormalizedFingerprintChapter[] = [];

  for (const selected of selection) {
    if (!CANONICAL_BOOKS.some((book) => book.osisId === selected.bookCode &&
        selected.chapter >= 1 && selected.chapter <= book.chapterCount)) {
      issues.push(issue("GATE_B_CHAPTER_SPAN_INVALID", null, selected.bookCode, selected.chapter, null,
        "Selected canonical Chapter is invalid."));
      continue;
    }
    const chapter = parsed.chapters.find((item) =>
      item.bookCode === selected.bookCode && item.chapter === selected.chapter);
    if (!chapter) {
      issues.push(issue("GATE_B_CHAPTER_SPAN_INVALID", null, selected.bookCode, selected.chapter, null,
        "Selected Chapter is absent from the parsed corpus."));
      continue;
    }
    const source = parsed.sources.find((item) => item.index === chapter.sourceIndex);
    if (!source) {
      issues.push(issue("GATE_B_SOURCE_ID_UNRESOLVED", null, selected.bookCode, selected.chapter, null,
        "Parsed Chapter source cannot be resolved."));
      continue;
    }
    const authoritySource = authority.sourceSelection.find((item) =>
      item.sourceId === source.fileName && item.manifestIndex === source.index);
    if (!authoritySource) {
      issues.push(issue("GATE_B_SOURCE_ID_UNRESOLVED", source.fileName, selected.bookCode, selected.chapter, null,
        "Parsed source is absent from authority."));
      continue;
    }
    const chapterIssues = validateGateBNormalization(authority, scriptureEvidence, chapter, source.fileName);
    issues.push(...chapterIssues);
    if (chapterIssues.length > 0) continue;

    admitted.push(Object.freeze({
      workCode: "KJV",
      projectId: PROJECT_ID,
      bookCode: chapter.bookCode,
      chapter: chapter.chapter,
      source: Object.freeze({
        sourceId: authoritySource.sourceId,
        manifestIndex: authoritySource.manifestIndex,
        sha256: authoritySource.sha256,
        byteLength: authoritySource.byteLength,
      }),
      parserProfile: KJV_GATE_B_PARSER_PROFILE,
      inventorySelectedSpan: Object.freeze({ ...chapter.sourceSpan }),
      parsedChapterSpan: Object.freeze({ ...chapter.sourceSpan }),
      status: "COMPLETED",
      summary: chapter.summary,
      steps: Object.freeze(chapter.steps.map((step) =>
        normalizedStep(authority, chapter, authoritySource, step))),
      pressureAssessment: Object.freeze({
        multiActionPressure: "NOT_ASSESSED",
        multiParticipantPressure: "NOT_ASSESSED",
        granularityPressure: "NOT_ASSESSED",
      }),
      provenance: Object.freeze({
        corpusLine: chapter.corpusLine,
        rawFieldOccurrences: chapter.rawFieldOccurrences.map((occurrence) => ({
          name: occurrence.name,
          value: occurrence.value,
          sourceSpan: {
            lineStart: occurrence.sourceSpan.lineStart,
            lineEnd: occurrence.sourceSpan.lineEnd,
          },
          originalOrder: occurrence.originalOrder,
        })),
        unrecognizedFields: chapter.unrecognizedFields.map((occurrence) => ({
          name: occurrence.name,
          value: occurrence.value,
          sourceSpan: {
            lineStart: occurrence.sourceSpan.lineStart,
            lineEnd: occurrence.sourceSpan.lineEnd,
          },
          originalOrder: occurrence.originalOrder,
        })),
        sourceSpan: {
          lineStart: chapter.sourceSpan.lineStart,
          lineEnd: chapter.sourceSpan.lineEnd,
        },
        authority: canonicalFingerprintJson(authority),
      }),
    }));
  }

  const bytes = new TextEncoder().encode(deterministicJson(admitted));
  const status: GateBNormalizationStatus =
    issues.length === 0 ? "GATE_B_NORMALIZATION_COMPLETE" :
    admitted.length > 0 ? "GATE_B_NORMALIZATION_PARTIAL" :
    "GATE_B_NORMALIZATION_BLOCKED";
  return {
    status,
    authority,
    chapters: Object.freeze(admitted),
    issues: Object.freeze(issues),
    deterministicBytes: bytes,
    sha256: "",
  };
}

export async function normalizeGateBChaptersAsync(
  corpusBytes: Uint8Array,
  manifestBytes: Uint8Array,
  authority: GateBPreparationAuthorityV1,
  scriptureEvidence: GateBKjvScriptureEvidence,
  selection: GateBNormalizationSelection,
  sha256: GateBSha256,
): Promise<GateBNormalizationResult> {
  const result = normalizeGateBChapters(
    corpusBytes, manifestBytes, authority, scriptureEvidence, selection,
  );
  return { ...result, sha256: await sha256(result.deterministicBytes) };
}
