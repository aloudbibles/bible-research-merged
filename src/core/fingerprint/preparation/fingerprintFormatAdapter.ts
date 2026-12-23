import { CANONICAL_BOOKS } from "../../scripture/standardBookStructure.js";
import { bookChapterToAbsoluteChapter } from "../../scripture/chapterCoordinates.js";
import { canonicalFingerprintJson, fingerprintJson } from "../fingerprintPersistenceValidation.js";
import { GROK_PARSER_PROFILE, normalizeGrokProvisioning } from "./grokProvisioningNormalizer.js";
import { parseGrokProvisioningBytes } from "./grokProvisioningParser.js";
import { parseFingerprintTxt, requiredStepFieldNames } from "../import/parseFingerprintTxt.js";
import { resolvePreparationBookCode as bookCode } from "./fingerprintSourceRange.js";
export { parsePreparationSourceRange } from "./fingerprintSourceRange.js";
import type { FingerprintParsedChapter, FingerprintParsedSource } from "../import/fingerprintImportTypes.js";
import type { InventoryChapter } from "../inventory/fingerprintInventoryTypes.js";
import type { PreparationSourceAuthority } from "./preparationSourceAuthority.js";
import {
  canonicalChapter, chapterKey, failPreparation, snapshotPreparation,
  type ChapterCoordinate, type NormalizedFingerprintChapter, type ParserProfile,
  type SelectedPreparationSource,
} from "./fingerprintPreparationTypes.js";

function passage(value: string, profile: ParserProfile): ChapterCoordinate {
  const match = /^(.*?)\s+([1-9]\d*)(?:\s*\([^)]*\))?(?:\s*\/.*)?$/u.exec(value.trim());
  const code = match && bookCode(match[1]!, profile);
  if (!match || !code) failPreparation("PARSER_REQUIRED_FIELD_INVALID", "PASSAGE must identify one canonical chapter.");
  const identity = { bookCode: code, chapter: Number(match[2]) };
  canonicalChapter(identity);
  return identity;
}

const HEADER = /^\s*(?:#{1,6}\s*)?CHAPTER\s+(\d+)(?:\s*[-–—]\s*(.*))?\s*$/iu;
const FOOTER = /^\s*(?:(?:BATCH )?RUN SUMMARY|GENERATOR FOOTER|FINAL (?:MECHANICAL )?GATE|FINAL (?:QC )?AUDIT(?: TRAIL)?|END OF (?:GENERATOR ARTIFACT|BATCH CHECKPOINT|RUN|ARTIFACT)|RUN_SUMMARY:)/iu;
const REQUIRED_FIELDS = [
  "PASSAGE", "STATUS", "SUMMARY", ...requiredStepFieldNames(),
  "MAJOR_MOVEMENTS_IDENTIFIED", "MAJOR_MOVEMENTS_REPRESENTED",
];
const REQUIRED_PREFIXES = REQUIRED_FIELDS.map((name) => ({
  name,
  pattern: new RegExp(`^${name.replace(/([a-z])([A-Z])/gu, "$1_$2").split("_").join("[ _-]*")}(?=$|[^a-z0-9])`, "iu"),
}));
const MAX_MARKDOWN_FIELD_WRAPPER_DEPTH = 8;
const MARKDOWN_FIELD_WRAPPER = /^(?:>[ \t]*|[-+*][ \t]+|\d+[.)][ \t]+)/u;

function markdownFieldPosition(line: string): string | null {
  let position = line.trimStart().replace(/^#{1,6}\s+/u, "");
  for (let depth = 0; depth < MAX_MARKDOWN_FIELD_WRAPPER_DEPTH; depth++) {
    const wrapper = MARKDOWN_FIELD_WRAPPER.exec(position);
    if (!wrapper) return position;
    position = position.slice(wrapper[0].length).trimStart();
  }
  return MARKDOWN_FIELD_WRAPPER.test(position) ? null : position;
}

function requiredAttempt(line: string): string | undefined {
  const unescaped = line.replace(/\\_/gu, "_");
  const emphasis = /^(\*\*|\*|__|_|`)(?=\S).+?\1/u.exec(unescaped);
  const fieldPosition = emphasis ? unescaped.slice(emphasis[1]!.length) : unescaped;
  return REQUIRED_PREFIXES.find(({ pattern }) => pattern.test(fieldPosition))?.name;
}

function isTerminalAuditField(line: string): boolean {
  const field = /^([A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+):[ \t]*([0-9]+)$/u.exec(line.trim());
  if (!field || !Number.isSafeInteger(Number(field[2]))) return false;
  const name = field[1]!.replace(/_/gu, "").toLowerCase();
  return !REQUIRED_FIELDS.some((required) => required.replace(/_/gu, "").toLowerCase() === name);
}

function validateRequiredAttempts(
  lines: readonly string[], authority: PreparationSourceAuthority, source: SelectedPreparationSource,
): void {
  const footer = authority.parserProfile.family === "V05" ? lines.findIndex((line) => FOOTER.test(line)) : -1;
  for (const [index, line] of lines.entries()) {
    const position = markdownFieldPosition(line);
    const context = {
      stage: "parse", projectId: authority.projectId, workCode: authority.workCode,
      source: source.sourceId, line: index + 1,
    };
    if (position === null) {
      failPreparation("PARSER_REQUIRED_FIELD_INVALID", "Markdown field wrapper depth exceeds the supported limit.", {
        ...context, field: "markdownWrapperDepth",
      });
    }
    const trimmed = line.trim();
    if (footer >= 0 && index > footer && isTerminalAuditField(line)) continue;
    const required = requiredAttempt(position);
    if (!required) continue;
    // Match the frozen lexer's field syntax and aliases, not just its generic field acceptance.
    const field = /^\*\*([^*]+?):\*\*\s*(.*)$/u.exec(trimmed) ??
      /^([A-Za-z][A-Za-z0-9_\\ ]*?):\s*(.*)$/u.exec(trimmed);
    const name = field?.[1]?.trim().replace(/\\_/gu, "_").replace(/\s+/gu, " ");
    const normalized = name?.replace(/[\s_]/gu, "").toLowerCase();
    const expected = required.replace(/_/gu, "").toLowerCase();
    if (!field || normalized !== expected ||
        (required === "BOUNDED_FIDELITY_CHECK" && name?.toLowerCase() !== "bounded_fidelity_check")) {
      failPreparation("PARSER_REQUIRED_FIELD_INVALID", "Malformed required field cannot become optional provenance.", {
        ...context, field: required,
      });
    }
  }
}

interface ParsedBlock {
  readonly parsed: FingerprintParsedChapter;
  readonly evidence: FingerprintParsedSource;
  readonly identity: ChapterCoordinate;
  readonly offset: number;
  readonly originalLines: readonly string[];
  readonly header: { readonly ordinal: number; readonly line: number; readonly label: string | null } | null;
}

function v05Blocks(lines: readonly string[], source: SelectedPreparationSource, profile: ParserProfile): ParsedBlock[] {
  const footer = lines.findIndex((line) => FOOTER.test(line));
  const end = footer < 0 ? lines.length : footer;
  const headers = lines.flatMap((line, index) => index < end && HEADER.test(line) ? [index] : []);
  const starts = headers.length ? headers : lines.flatMap((line, index) =>
    index < end && /^\s*(?:\*\*)?PASSAGE:\s*/iu.test(line) ? [index] : []);
  if (!starts.length) failPreparation("CHAPTER_MISSING", "Source contains no chapter blocks.");
  return starts.map((start, index) => {
    const finish = starts[index + 1] ?? end;
    const block = lines.slice(start, finish);
    const header = HEADER.exec(block[0]!);
    const view = [...block];
    if (header) view[0] = "";
    const parsed = parseFingerprintTxt({
      sourceId: source.sourceId, path: source.sourceId, bytes: new TextEncoder().encode(view.join("\n")),
    });
    if (parsed.chapters.length !== 1 || !parsed.chapters[0]!.passageField) {
      failPreparation("PARSER_REQUIRED_FIELD_INVALID", "Chapter block requires exactly one PASSAGE.");
    }
    const chapter = parsed.chapters[0]!;
    const identity = passage(chapter.passageField!.normalizedValue, profile);
    const fields = [
      chapter.passageField!,
      ...chapter.fields.filter((field) => field.line !== chapter.passageField!.line),
    ];
    const stepFields = new Set(requiredStepFieldNames());
    for (const name of ["PASSAGE", "STATUS", "SUMMARY"]) {
      if (fields.filter((field) => field.normalizedFieldName === name).length !== 1 ||
          fields.some((field) => field.normalizedFieldName === name && field.line >= (chapter.steps[0]?.startLine ?? Infinity))) {
        failPreparation("PARSER_REQUIRED_FIELD_INVALID", `Required chapter field ${name} must appear once before Steps.`);
      }
      if (fields.some((field) => stepFields.has(field.normalizedFieldName) &&
          !chapter.steps.some((step) => step.fields.some((owned) => owned.line === field.line)))) {
        failPreparation("PARSER_REQUIRED_FIELD_INVALID", "Required Step fields must occur inside their Step.");
      }
    }
    for (const diagnostic of parsed.diagnostics.filter((entry) => entry.severity === "ERROR")) {
      // The delegated lexer has an FP01-only book catalog. V05 resolves PASSAGE above.
      if (diagnostic.code === "CHAPTER_PASSAGE_INVALID") continue;
      if (diagnostic.code === "PARSER_LINE_UNRECOGNIZED" && diagnostic.line !== null) {
        const preceding = [...fields].reverse().find((field) => field.line < diagnostic.line!);
        const required = new Set(["PASSAGE", "STATUS", "SUMMARY", ...requiredStepFieldNames()]);
        const line = block[diagnostic.line - 1]!;
        const attemptedRequired = requiredAttempt(markdownFieldPosition(line) ?? "") !== undefined;
        if (preceding && !required.has(preceding.normalizedFieldName) && !attemptedRequired &&
            (/^\s+\S/u.test(line) || preceding.normalizedValue === "")) continue;
      }
      failPreparation("PARSER_REQUIRED_FIELD_INVALID", diagnostic.message, {
        stage: "parse", source: source.sourceId, passage: chapterKey(identity),
        field: diagnostic.field, line: diagnostic.line === null ? null : diagnostic.line + start,
      });
    }
    return {
      parsed: chapter, evidence: parsed, identity, offset: start,
      originalLines: [
        ...lines.slice(0, starts[0]), ...block,
        ...(index === starts.length - 1 ? lines.slice(end) : []),
      ],
      header: header ? { ordinal: Number(header[1]), line: start + 1, label: header[2]?.split("|")[0]?.trim() ?? null } : null,
    };
  });
}

function isGrokProfile(profile: ParserProfile): boolean {
  return profile.family === "V05" && profile.ordinalMode === "PROJECT_LOCAL" &&
    canonicalFingerprintJson(profile.bookAliases) === canonicalFingerprintJson(GROK_PARSER_PROFILE.bookAliases);
}

// Grok V0.5/V0.5R artifacts keep the frozen Grok parser/normalizer; only selection and Inventory authority is added here.
function normalizeGrokSource(
  authority: PreparationSourceAuthority, source: SelectedPreparationSource, bytes: Uint8Array,
  inventoryChapters: readonly InventoryChapter[],
): readonly NormalizedFingerprintChapter[] {
  const parsed = parseGrokProvisioningBytes(bytes);
  const error = parsed.diagnostics.find((entry) => entry.severity === "ERROR");
  if (error) failPreparation("PARSER_REQUIRED_FIELD_INVALID", error.message, {
    source: source.sourceId, line: error.line, field: error.field, stage: "parse",
  });
  const normalized = normalizeGrokProvisioning(parsed, {
    projectId: authority.projectId, workCode: authority.workCode, source,
  });
  const selected = authority.chapters.map((chapter, index) => ({ chapter, index }))
    .filter(({ chapter }) => chapter.sourceId === source.sourceId);
  if (new Set(normalized.map(chapterKey)).size !== normalized.length) {
    failPreparation("CHAPTER_DUPLICATE", "Selected source contains duplicate chapters.", { source: source.sourceId });
  }
  if (normalized.length !== selected.length) {
    failPreparation("CHAPTER_MISSING", "Selected source does not contain every owned chapter.", { source: source.sourceId });
  }
  const result = normalized.map((chapter, position) => {
    const { chapter: owned, index } = selected[position]!;
    const parsedChapter = parsed.chapters[position]!;
    const context = {
      stage: "authority", projectId: authority.projectId, workCode: authority.workCode,
      source: source.sourceId, passage: chapterKey(chapter),
    };
    if (chapterKey(chapter) !== chapterKey(owned)) {
      failPreparation("CHAPTER_ORDER_MISMATCH", "Parsed source chapter order differs from selection.", context);
    }
    if (parsedChapter.ordinal !== index + 1) {
      failPreparation("PARSER_REQUIRED_FIELD_INVALID", "CHAPTER ordinal disagrees with the project-local profile.", {
        ...context, line: parsedChapter.headingLine, field: "CHAPTER",
      });
    }
    const span = authority.inventorySpans[index]!;
    const firstStepLine = parsedChapter.steps[0]!.lineStart;
    if (!Number.isSafeInteger(span.lineStart) || !Number.isSafeInteger(span.lineEnd) ||
        span.lineStart < parsedChapter.headingLine || span.lineStart >= firstStepLine ||
        span.lineEnd < firstStepLine || span.lineEnd > parsedChapter.lineEnd) {
      failPreparation("SOURCE_SELECTION_MISMATCH", "Inventory span must anchor PASSAGE within its actual source chapter region.", {
        ...context, field: "sourceChapterLineStart/sourceChapterLineEnd", line: span.lineStart,
      });
    }
    const fact = inventoryChapters.find((entry) => chapterKey(entry) === chapterKey(chapter));
    if (!fact || fact.stepCount !== chapter.steps.length) {
      failPreparation("SOURCE_SELECTION_MISMATCH", "Inventory Step count differs from the actual parsed chapter.", {
        ...context, field: "stepCount",
      });
    }
    return { ...chapter, inventorySelectedSpan: span };
  });
  return snapshotPreparation(result);
}

export function normalizeFingerprintSource(
  authority: PreparationSourceAuthority, source: SelectedPreparationSource, bytes: Uint8Array,
  inventoryChapters: readonly InventoryChapter[],
): readonly NormalizedFingerprintChapter[] {
  const profile = authority.parserProfile;
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch (cause) {
    failPreparation("PARSER_REQUIRED_FIELD_INVALID", `Source is not strict UTF-8: ${String(cause)}`, { source: source.sourceId });
  }
  if (isGrokProfile(profile)) return normalizeGrokSource(authority, source, bytes, inventoryChapters);
  const lines = text.replace(/\r\n?/gu, "\n").split("\n");
  validateRequiredAttempts(lines, authority, source);
  let blocks: ParsedBlock[];
  if (profile.family === "FP01_LEGACY") {
    const parsed = parseFingerprintTxt({ sourceId: source.sourceId, path: source.sourceId, bytes });
    const error = parsed.diagnostics.find((entry) => entry.severity === "ERROR");
    if (error) failPreparation("PARSER_REQUIRED_FIELD_INVALID", error.message, {
      source: source.sourceId, line: error.line, field: error.field, stage: "parse",
    });
    blocks = parsed.chapters.map((chapter) => {
      if (chapter.bookCode === null || chapter.chapter === null) {
        failPreparation("PARSER_REQUIRED_FIELD_INVALID", "Legacy chapter has no canonical identity.");
      }
      return {
        parsed: chapter, evidence: parsed, identity: { bookCode: chapter.bookCode, chapter: chapter.chapter },
        offset: 0, originalLines: [], header: null,
      };
    });
  } else if (profile.family === "V05") {
    blocks = v05Blocks(lines, source, profile);
  } else if (profile.family === "KJV_GATE_B") {
    failPreparation("FORMAT_FAMILY_UNSUPPORTED", "KJV_GATE_B is handled by the Gate B normalization bridge, not this inventory adapter.");
  } else {
    failPreparation("FORMAT_FAMILY_UNSUPPORTED", "Unsupported parser family.");
  }
  const selected = authority.chapters.filter((chapter) => chapter.sourceId === source.sourceId);
  const chosen = blocks.filter((block) => selected.some((chapter) => chapterKey(chapter) === chapterKey(block.identity)));
  if (new Set(chosen.map((block) => chapterKey(block.identity))).size !== chosen.length) {
    failPreparation("CHAPTER_DUPLICATE", "Selected source contains duplicate chapters.", { source: source.sourceId });
  }
  if (chosen.length !== selected.length) failPreparation("CHAPTER_MISSING", "Selected source does not contain every owned chapter.");
  if (chosen.some((block, index) => chapterKey(block.identity) !== chapterKey(selected[index]!))) {
    failPreparation("CHAPTER_ORDER_MISMATCH", "Parsed source chapter order differs from selection.");
  }
  return snapshotPreparation(chosen.map((block) => {
    const chapterIndex = authority.chapters.findIndex((chapter) => chapterKey(chapter) === chapterKey(block.identity));
    const { parsed, offset } = block;
    const span = authority.inventorySpans[chapterIndex]!;
    const passageLine = parsed.passageField!.line + offset;
    const nextBlock = blocks[blocks.indexOf(block) + 1];
    const regionStart = block.header?.line ?? parsed.startLine + offset;
    const regionEnd = nextBlock ? (nextBlock.header?.line ?? nextBlock.parsed.startLine + nextBlock.offset) - 1 : lines.length;
    const context = {
      stage: "authority", projectId: authority.projectId, workCode: authority.workCode,
      source: source.sourceId, passage: chapterKey(block.identity),
    };
    if (!Number.isSafeInteger(span.lineStart) || !Number.isSafeInteger(span.lineEnd) ||
        span.lineStart < regionStart || span.lineStart > passageLine ||
        span.lineEnd < passageLine || span.lineEnd > regionEnd || span.lineEnd > lines.length) {
      failPreparation("SOURCE_SELECTION_MISMATCH", "Inventory span must anchor PASSAGE within its actual source chapter region.", {
        ...context, field: "sourceChapterLineStart/sourceChapterLineEnd", line: span.lineStart,
      });
    }
    const fact = inventoryChapters.find((chapter) => chapterKey(chapter) === chapterKey(block.identity));
    if (!fact || fact.stepCount !== parsed.steps.length) {
      failPreparation("SOURCE_SELECTION_MISMATCH", "Inventory Step count differs from the actual parsed chapter.", {
        ...context, field: "stepCount", line: passageLine,
      });
    }
    if (block.header) {
      const book = CANONICAL_BOOKS.find((book) => book.osisId === block.identity.bookCode)!;
      const absolute = bookChapterToAbsoluteChapter(book.bookNumber, block.identity.chapter);
      if (!absolute.valid) failPreparation("SCRIPTURE_RANGE_INVALID", absolute.error);
      const expected = profile.ordinalMode === "CANONICAL" ? absolute.value : chapterIndex + 1;
      if (block.header.ordinal !== expected ||
          (block.header.label && chapterKey(passage(block.header.label, profile)) !== chapterKey(block.identity))) {
        failPreparation("PARSER_REQUIRED_FIELD_INVALID", "CHAPTER metadata disagrees with PASSAGE/profile.", {
          source: source.sourceId, line: block.header.line, field: "CHAPTER",
        });
      }
    }
    return {
      ...block.identity, workCode: authority.workCode, projectId: authority.projectId, source, parserProfile: profile,
      inventorySelectedSpan: authority.inventorySpans[chapterIndex]!,
      parsedChapterSpan: { lineStart: parsed.startLine + offset, lineEnd: parsed.endLine + offset },
      status: "COMPLETED" as const, summary: parsed.summaryField!.normalizedValue,
      steps: parsed.steps.map((step) => {
        const field = (name: string) => step.requiredFields[name]!.normalizedValue;
        return {
          stepLabel: step.label, stepOrder: Number(step.label.slice(1)), sourceRange: field("sourceRange"),
          sourceSummary: field("sourceSummary"), actorObservation: field("actorRole"),
          actionObservation: field("action"), targetObservation: field("target"),
          resultingStateObservation: field("stateChange"), relationOrderObservation: field("relationToPrevious"),
          generatorSelfCheck: field("BOUNDED_FIDELITY_CHECK"),
          parsedStepSpan: { lineStart: step.startLine + offset, lineEnd: step.endLine + offset },
          provenance: fingerprintJson({ fields: step.fields, unrecognizedFields: step.unrecognizedFields }),
        };
      }),
      pressureAssessment: {
        multiActionPressure: "NOT_ASSESSED" as const, multiParticipantPressure: "NOT_ASSESSED" as const,
        granularityPressure: "NOT_ASSESSED" as const,
      },
      provenance: fingerprintJson({
        delegatedParsedChapter: parsed, delegatedDiagnostics: block.evidence.diagnostics,
        originalLines: block.originalLines, chapterOrdinal: block.header, parserLineOffset: offset,
      }),
    };
  }));
}
