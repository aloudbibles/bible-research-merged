/// <reference types="node" />
import { createHash } from "node:crypto";
import { CANONICAL_BOOKS } from "../../src/core/scripture/standardBookStructure.js";
import { bookChapterToAbsoluteChapter } from "../../src/core/scripture/chapterCoordinates.js";
import { canonicalFingerprintJson } from "../../src/core/fingerprint/fingerprintPersistenceValidation.js";
import { deterministicJson } from "../../src/core/fingerprint/import/deterministicJson.js";

const CORPUS_NAME = "BRM-V061-RAW-FINGERPRINT-CORPUS-GATE-B.txt";
const MANIFEST_NAME = "BRM-V061-RAW-FINGERPRINT-CORPUS-GATE-B-MANIFEST.txt";
const CORPUS_SHA256 = "32f240b8ce6cc7ee4742d9d0da6fad50fab04f136054e4f75533fbcd032063bf";
const CORPUS_LENGTH = 7127413;
const MANIFEST_SHA256 = "7814ca3376e0ee8bf90568d3a2dbe683c2fbe8ed690bffa0cf61e13a7c29004b";
const MANIFEST_LENGTH = 18244;
const SCRIPTURE_SHA256 = "8385c53308884812ef058629e5e0df0cd1e854faeecebe45676010d29cc66715";

export const kjvHash = (bytes: Uint8Array): string =>
  createHash("sha256").update(bytes).digest("hex");

function requireKjv(condition: unknown, code: string, detail: string): asserts condition {
  if (!condition) throw new Error(`${code}: ${detail}`);
}

export interface KjvSource {
  readonly index: number;
  readonly fileName: string;
  readonly byteLength: number;
  readonly sha256: string;
}
export interface KjvStep {
  readonly stepOrder: number;
  readonly sourceRange: string;
  readonly originalSourceRange: string;
  readonly sourceSummary: string | null;
  readonly actorRole: string;
  readonly action: string;
  readonly target: string;
  readonly stateChange: string;
  readonly relationToPrevious: string;
  readonly discourseMode: string | null;
  readonly temporalOrientation: string | null;
  readonly boundedFidelityCheck: string;
  readonly line: number;
}
export interface KjvChapter {
  readonly bookCode: string;
  readonly chapter: number;
  readonly absoluteChapterNumber: number;
  readonly endVerse: number;
  readonly summary: string;
  readonly status: string | null;
  readonly sourceIndex: number;
  readonly line: number;
  readonly steps: readonly KjvStep[];
}
export interface KjvPrepared {
  readonly format: "BRMKjvNativePrepared";
  readonly version: 1;
  readonly workCode: "KJV";
  readonly locale: "en-UK";
  readonly scriptureContentSha256: string;
  readonly corpus: { readonly fileName: string; readonly byteLength: number; readonly sha256: string };
  readonly manifest: { readonly fileName: string; readonly sha256: string };
  readonly sources: readonly KjvSource[];
  readonly chapters: readonly KjvChapter[];
  readonly packageIdentity: string;
}

export interface GateBSourceSpan {
  readonly lineStart: number;
  readonly lineEnd: number;
}
export interface GateBParsedFieldOccurrence {
  readonly name: string;
  readonly value: string;
  readonly sourceSpan: GateBSourceSpan;
  readonly originalOrder: number;
}
export interface ParsedGateBStep {
  readonly stepOrder: number;
  readonly sourceRange: string;
  readonly originalSourceRange: string;
  readonly sourceSummary: string | null;
  readonly actorRole: string;
  readonly action: string;
  readonly target: string;
  readonly stateChange: string;
  readonly relationToPrevious: string;
  readonly discourseMode: string | null;
  readonly temporalOrientation: string | null;
  readonly boundedFidelityCheck: string;
  readonly corpusLine: number;
  readonly sourceSpan: GateBSourceSpan;
  readonly rawFieldOccurrences: readonly GateBParsedFieldOccurrence[];
  readonly recognizedFields: readonly GateBParsedFieldOccurrence[];
  readonly unrecognizedFields: readonly GateBParsedFieldOccurrence[];
}
export interface ParsedGateBChapter {
  readonly bookCode: string;
  readonly chapter: number;
  readonly absoluteChapterNumber: number;
  readonly endVerse: number;
  readonly summary: string;
  readonly status: string | null;
  readonly sourceIndex: number;
  readonly corpusLine: number;
  readonly sourceSpan: GateBSourceSpan;
  readonly rawFieldOccurrences: readonly GateBParsedFieldOccurrence[];
  readonly recognizedFields: readonly GateBParsedFieldOccurrence[];
  readonly unrecognizedFields: readonly GateBParsedFieldOccurrence[];
  readonly steps: readonly ParsedGateBStep[];
}
export interface ParsedGateBSource {
  readonly index: number;
  readonly fileName: string;
  readonly byteLength: number;
  readonly sha256: string;
}
export interface ParsedGateBCorpus {
  readonly corpus: { readonly fileName: string; readonly byteLength: number; readonly sha256: string };
  readonly manifest: { readonly fileName: string; readonly byteLength: number; readonly sha256: string };
  readonly sources: readonly ParsedGateBSource[];
  readonly chapters: readonly ParsedGateBChapter[];
  readonly prepared: KjvPrepared;
  readonly preparedBytes: Uint8Array;
  readonly preparedSha256: string;
}

export const GATE_B_KNOWN_FIELDS = new Set([
  "STATUS", "SUMMARY", "sourceRange", "sourceSummary", "actorRole", "action", "target",
  "stateChange", "relationToPrevious", "discourseMode", "temporalOrientation",
  "BOUNDED_FIDELITY_CHECK",
]);
export const GATE_B_CHAPTER_FOOTER_FIELDS = new Set([
  "VERSE_COVERAGE_GAPS",
  "VERSE_COVERAGE_OVERLAPS",
  "MAJOR_MOVEMENTS_REPRESENTED",
  "MOVEMENT_COVERAGE_GAPS",
  "OUTPUT_LANGUAGE_CHECK",
]);

export function splitGateBLogicalLines(text: string): readonly string[] {
  return text.split(/\r\n|\n|\r/u);
}

export function parseGateBFieldOccurrences(
  lines: readonly string[],
  lineStartIndex: number,
  lineEndIndex: number,
  sourceLineOffset: number,
): readonly GateBParsedFieldOccurrence[] {
  const occurrences: GateBParsedFieldOccurrence[] = [];
  for (let index = lineStartIndex; index < lineEndIndex; index++) {
    const match = /^\s*([A-Za-z][A-Za-z0-9_]*):\s*(.*?)\s*$/u.exec(lines[index]!);
    if (!match) continue;
    const sourceLine = index + 1 - sourceLineOffset;
    occurrences.push({
      name: match[1]!,
      value: match[2]!,
      sourceSpan: { lineStart: sourceLine, lineEnd: sourceLine },
      originalOrder: occurrences.length + 1,
    });
  }
  return occurrences;
}

function fields(lines: readonly string[], from: number, to: number): Map<string, string> {
  return parseGateBKnownFields(lines, from, to);
}

export function parseGateBKnownFields(
  lines: readonly string[], from: number, to: number,
): Map<string, string> {
  const found = new Map<string, string>();
  for (let index = from; index < to; index++) {
    const match = /^\s*([A-Za-z][A-Za-z0-9_]*):\s*(.*?)\s*$/u.exec(lines[index]!);
    if (!match) continue;
    const key = match[1]!;
    if (found.has(key) && GATE_B_KNOWN_FIELDS.has(key)) {
      requireKjv(false, "KJV_CORPUS_STRUCTURE_ACCOUNTING_MISMATCH",
        `Duplicate ${key} at line ${index + 1}`);
    }
    found.set(key, match[2]!);
  }
  return found;
}

function required(found: Map<string, string>, name: string, line: number): string {
  const value = found.get(name);
  requireKjv(value && value.trim(), "KJV_CORPUS_STRUCTURE_ACCOUNTING_MISMATCH",
    `Missing ${name} near line ${line}`);
  return value;
}

function coordinate(name: string) {
  const match = /^(.*?)\s+([1-9]\d*)$/u.exec(name);
  const book = CANONICAL_BOOKS.find((item) =>
    item.title.toLowerCase() === match?.[1]?.toLowerCase() ||
    (item.osisId === "Ps" && match?.[1] === "Psalm"));
  const chapter = Number(match?.[2]);
  requireKjv(book && chapter <= book.chapterCount, "KJV_CORPUS_STRUCTURE_ACCOUNTING_MISMATCH",
    `Unknown canonical Chapter: ${name}`);
  return { book, chapter };
}

function range(source: string, bookCode: string, chapter: number, expectedVerse: number) {
  const match = /^(.*?)\s+([1-9]\d*):([1-9]\d*)(?:\s*[-–—]\s*([1-9]\d*))?$/u.exec(source);
  requireKjv(match, "KJV_CORPUS_STRUCTURE_ACCOUNTING_MISMATCH", `Unparseable sourceRange: ${source}`);
  const prefix = match[1]!;
  const book = CANONICAL_BOOKS.find((item) =>
    item.title.toLowerCase() === prefix.toLowerCase() ||
    (item.osisId === "Ps" && prefix === "Psalm") ||
    `${item.title} ${chapter}`.toLowerCase() === prefix.toLowerCase());
  const start = Number(match[3]);
  const end = Number(match[4] ?? match[3]);
  requireKjv(book?.osisId === bookCode && Number(match[2]) === chapter &&
    start === expectedVerse && end >= start && Number.isSafeInteger(end),
  "KJV_CORPUS_STRUCTURE_ACCOUNTING_MISMATCH", `Wrong owner or range gap/overlap: ${source}`);
  return { end, canonical: `${book.title} ${chapter}:${start}${end === start ? "" : `-${end}`}` };
}

function manifestSources(text: string): readonly KjvSource[] {
  const expected = new Map([
    ["CORPUS_FILE", CORPUS_NAME], ["SOURCE_FILE_COUNT", "91"],
    ["CORPUS_BYTE_LENGTH", String(CORPUS_LENGTH)], ["CORPUS_SHA256", CORPUS_SHA256],
    ["CONSTRUCTION_METHOD", "MECHANICAL_CONCATENATION_ONLY"], ["SEMANTIC_TRANSFORMATION", "NONE"],
  ]);
  for (const [key, value] of expected) {
    requireKjv(text.includes(`${key}: ${value}\n`) || text.endsWith(`${key}: ${value}`),
      "KJV_GATE_B_CORPUS_IDENTITY_MISMATCH", `Manifest ${key}`);
  }
  const sourcePattern = /^SOURCE_ARTIFACT_INDEX: (\d+)\r?\nFILE_NAME: ([^\r\n]+)\r?\nBYTE_LENGTH: (\d+)\r?\nSHA256: ([0-9a-f]{64})/gmu;
  const sources = [...text.matchAll(sourcePattern)].map((match): KjvSource => ({
    index: Number(match[1]), fileName: match[2]!, byteLength: Number(match[3]), sha256: match[4]!,
  }));
  requireKjv(sources.length === 91 && sources.every((item, index) =>
    item.index === index + 1 && item.byteLength > 0 &&
    !/GROK-GENERATION-GEN001-LEV027-V05R|NUM001-NUM012-GENERATOR-ORIGINAL/u.test(item.fileName)),
  "KJV_GATE_B_CORPUS_IDENTITY_MISMATCH", "91 ordered selected sources, excluding superseded artifacts");
  return sources;
}

function trimStepEnd(lines: readonly string[], endIndex: number): number {
  let end = endIndex;
  while (end > 0 && lines[end - 1]!.trim() === "") end--;
  return end;
}

export function parseGateBCorpus(corpusBytes: Uint8Array, manifestBytes: Uint8Array): ParsedGateBCorpus {
  requireKjv(corpusBytes.byteLength === CORPUS_LENGTH && kjvHash(corpusBytes) === CORPUS_SHA256,
    "KJV_GATE_B_CORPUS_IDENTITY_MISMATCH", "Raw corpus length or SHA-256");
  requireKjv(manifestBytes.byteLength === MANIFEST_LENGTH && kjvHash(manifestBytes) === MANIFEST_SHA256,
    "KJV_GATE_B_CORPUS_IDENTITY_MISMATCH", "Raw manifest length or SHA-256");

  const corpus = new TextDecoder("utf-8", { fatal: true }).decode(corpusBytes);
  const scriptureHashes = [...corpus.matchAll(/^CONTENT_SHA256:\s*([0-9a-f]{64})\s*$/gmu)];
  const scriptureLengths = [...corpus.matchAll(/^CONTENT_BYTE_LENGTH:\s*(\d+)\s*$/gmu)];
  requireKjv(scriptureHashes.length > 0 && scriptureHashes.every((match) => match[1] === SCRIPTURE_SHA256) &&
    scriptureLengths.length > 0 && scriptureLengths.every((match) => match[1] === "4106803"),
  "KJV_GATE_B_CORPUS_IDENTITY_MISMATCH", "KJV Scripture witness content identity");

  const manifest = new TextDecoder("utf-8", { fatal: true }).decode(manifestBytes);
  const sources = manifestSources(manifest);
  const raw = Buffer.from(corpusBytes);
  let previousSourceEnd = 0;
  const sourceLineOffsets = new Map<number, number>();
  for (const source of sources) {
    const marker = Buffer.from(
      `BEGIN_SOURCE_ARTIFACT: ${source.fileName}\nSOURCE_ARTIFACT_INDEX: ${source.index}\n` +
      `SOURCE_ARTIFACT_BYTE_LENGTH: ${source.byteLength}\nSOURCE_ARTIFACT_SHA256: ${source.sha256}\n` +
      `${"=".repeat(64)}\n\n`,
    );
    const markerStart = raw.indexOf(marker, previousSourceEnd);
    requireKjv(markerStart >= previousSourceEnd, "KJV_GATE_B_CORPUS_IDENTITY_MISMATCH",
      `Source marker ${source.index} differs from manifest`);
    const start = markerStart + marker.length;
    const end = start + source.byteLength;
    requireKjv(kjvHash(raw.subarray(start, end)) === source.sha256 &&
      raw.indexOf(`END_SOURCE_ARTIFACT: ${source.fileName}`, end) >= end,
    "KJV_GATE_B_CORPUS_IDENTITY_MISMATCH", `Source artifact ${source.index} raw-byte identity`);
    const prefix = new TextDecoder("utf-8", { fatal: true }).decode(raw.subarray(0, start));
    const sourceLineStart = [...prefix.matchAll(/\r\n|\n|\r/gu)].length + 1;
    sourceLineOffsets.set(source.index, sourceLineStart - 1);
    previousSourceEnd = end;
  }

  const lines = splitGateBLogicalLines(corpus);
  let sourceIndex = 0;
  let sourceLineOffset = 0;
  const preparedChapters: KjvChapter[] = [];
  const parsedChapters: ParsedGateBChapter[] = [];
  let current: {
    name: string;
    sourceIndex: number;
    line: number;
    sourceLineOffset: number;
    lines: string[];
  } | null = null;

  function finish() {
    if (!current) return;
    const block = current;
    current = null;
    const { book, chapter } = coordinate(block.name);
    const headings = block.lines.flatMap((line, index) => {
      const short = /^(S(\d+))(?:\s+sourceRange:\s*(.+))?$/u.exec(line);
      const numbered = /^(?:STEP\s*:?\s*(\d+)|Step\s+(\d+)|STEP_ID:\s*\S+-S(\d+))$/u.exec(line);
      return short || numbered ? [{
        index,
        order: Number(short?.[2] ?? numbered?.[1] ?? numbered?.[2] ?? numbered?.[3]),
        inlineRange: short?.[3],
      }] : [];
    });
    requireKjv(headings.length > 0, "KJV_CORPUS_STRUCTURE_ACCOUNTING_MISMATCH", `No Steps: ${block.name}`);

    let footerIndex = block.lines.length;
    for (let index = headings[0]!.index; index < block.lines.length; index++) {
      const match = /^([A-Za-z][A-Za-z0-9_]*):/u.exec(block.lines[index]!);
      if (match && GATE_B_CHAPTER_FOOTER_FIELDS.has(match[1]!)) {
        footerIndex = index;
        break;
      }
    }

    const chapterFields = fields(block.lines, 0, headings[0]!.index);
    const status = chapterFields.get("STATUS");
    requireKjv(status === undefined || status === "COMPLETED" || status === "COMPLETE" || status === "GENERATED",
      "KJV_CORPUS_STRUCTURE_ACCOUNTING_MISMATCH", `Invalid status: ${block.name}`);
    const summary = required(chapterFields, "SUMMARY", block.line);

    let expectedVerse = 1;
    const preparedSteps: KjvStep[] = [];
    const parsedSteps: ParsedGateBStep[] = [];
    for (let position = 0; position < headings.length; position++) {
      const heading = headings[position]!;
      const nextHeadingIndex = headings[position + 1]?.index;
      const endIndex = trimStepEnd(
        block.lines,
        nextHeadingIndex ?? (footerIndex < block.lines.length ? footerIndex : block.lines.length),
      );
      const found = fields(block.lines, heading.index + 1, endIndex);
      const occurrenceStart = heading.index + 1;
      const rawFieldOccurrences = parseGateBFieldOccurrences(
        block.lines, occurrenceStart, endIndex, block.sourceLineOffset,
      );
      requireKjv(rawFieldOccurrences.length === rawFieldOccurrences.filter((item, index, list) =>
        list.findIndex((candidate) => candidate.originalOrder === item.originalOrder) === index).length,
        "KJV_CORPUS_STRUCTURE_ACCOUNTING_MISMATCH", "Duplicate field occurrence sequence");
      const recognizedFields = rawFieldOccurrences.filter((item) => GATE_B_KNOWN_FIELDS.has(item.name));
      const unrecognizedFields = rawFieldOccurrences
        .filter((item) => !GATE_B_KNOWN_FIELDS.has(item.name))
        .map((item, index) => ({ ...item, originalOrder: index + 1 }));

      requireKjv(heading.order === position + 1,
        "KJV_CORPUS_STRUCTURE_ACCOUNTING_MISMATCH",
        `Noncontiguous Step order: ${block.name}, line ${block.line + heading.index}`);

      const originalSourceRange = heading.inlineRange ?? required(found, "sourceRange", block.line + heading.index);
      requireKjv(!heading.inlineRange || !found.has("sourceRange"),
        "KJV_CORPUS_STRUCTURE_ACCOUNTING_MISMATCH", `Duplicate inline sourceRange: ${block.name}`);
      const parsedRange = range(originalSourceRange, book.osisId, chapter, expectedVerse);
      expectedVerse = parsedRange.end + 1;

      const fidelity = required(found, "BOUNDED_FIDELITY_CHECK", block.line + heading.index);
      requireKjv(/^PASS\b/u.test(fidelity),
        "KJV_CORPUS_STRUCTURE_ACCOUNTING_MISMATCH", `Failed fidelity check: ${block.name}`);
      const relationToPrevious = required(found, "relationToPrevious", block.line + heading.index);
      const sourceSummary = found.get("sourceSummary") ?? null;
      const corpusStart = block.line + heading.index;
      const corpusEnd = block.line + endIndex - 1;

      preparedSteps.push({
        stepOrder: heading.order,
        sourceRange: parsedRange.canonical,
        originalSourceRange,
        sourceSummary,
        actorRole: required(found, "actorRole", block.line + heading.index),
        action: required(found, "action", block.line + heading.index),
        target: required(found, "target", block.line + heading.index),
        stateChange: required(found, "stateChange", block.line + heading.index),
        relationToPrevious,
        discourseMode: found.get("discourseMode") ?? null,
        temporalOrientation: found.get("temporalOrientation") ?? null,
        boundedFidelityCheck: fidelity,
        line: corpusStart,
      });
      parsedSteps.push({
        stepOrder: heading.order,
        sourceRange: parsedRange.canonical,
        originalSourceRange,
        sourceSummary,
        actorRole: required(found, "actorRole", block.line + heading.index),
        action: required(found, "action", block.line + heading.index),
        target: required(found, "target", block.line + heading.index),
        stateChange: required(found, "stateChange", block.line + heading.index),
        relationToPrevious,
        discourseMode: found.get("discourseMode") ?? null,
        temporalOrientation: found.get("temporalOrientation") ?? null,
        boundedFidelityCheck: fidelity,
        corpusLine: corpusStart,
        sourceSpan: {
          lineStart: corpusStart - block.sourceLineOffset,
          lineEnd: corpusEnd - block.sourceLineOffset,
        },
        rawFieldOccurrences,
        recognizedFields,
        unrecognizedFields,
      });
    }

    let chapterRawEndIndex = trimStepEnd(block.lines, block.lines.length);
    while (chapterRawEndIndex > 0 && block.lines[chapterRawEndIndex - 1]!.trim() === "") {
      chapterRawEndIndex--;
    }

    const chapterScopeIndexRanges: Array<[number, number]> = [[0, headings[0]!.index]];
    if (footerIndex < chapterRawEndIndex) {
      chapterScopeIndexRanges.push([footerIndex, chapterRawEndIndex]);
    }
    const chapterOccurrences: GateBParsedFieldOccurrence[] = [];
    for (const [start, end] of chapterScopeIndexRanges) {
      for (const occurrence of parseGateBFieldOccurrences(
        block.lines, start, end, block.sourceLineOffset,
      )) {
        chapterOccurrences.push({ ...occurrence, originalOrder: chapterOccurrences.length + 1 });
      }
    }
    const chapterRecognized = chapterOccurrences.filter((item) => GATE_B_KNOWN_FIELDS.has(item.name));
    const chapterUnrecognized = chapterOccurrences
      .filter((item) => !GATE_B_KNOWN_FIELDS.has(item.name))
      .map((item, index) => ({ ...item, originalOrder: index + 1 }));

    const absolute = bookChapterToAbsoluteChapter(book.bookNumber, chapter);
    requireKjv(absolute.valid, "KJV_CORPUS_STRUCTURE_ACCOUNTING_MISMATCH", block.name);
    preparedChapters.push({
      bookCode: book.osisId,
      chapter,
      absoluteChapterNumber: absolute.value,
      endVerse: expectedVerse - 1,
      summary,
      status: status ?? null,
      sourceIndex: block.sourceIndex,
      line: block.line,
      steps: preparedSteps,
    });
    parsedChapters.push({
      bookCode: book.osisId,
      chapter,
      absoluteChapterNumber: absolute.value,
      endVerse: expectedVerse - 1,
      summary,
      status: status ?? null,
      sourceIndex: block.sourceIndex,
      corpusLine: block.line,
      sourceSpan: {
        lineStart: block.line - block.sourceLineOffset,
        lineEnd: (block.line + chapterRawEndIndex - 1) - block.sourceLineOffset,
      },
      rawFieldOccurrences: chapterOccurrences,
      recognizedFields: chapterRecognized,
      unrecognizedFields: chapterUnrecognized,
      steps: parsedSteps,
    });
  }

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]!;
    const begin = /^BEGIN_SOURCE_ARTIFACT: (.+)$/u.exec(line);
    const end = /^END_SOURCE_ARTIFACT: (.+)$/u.exec(line);
    if (begin) {
      finish();
      const source = sources[sourceIndex];
      requireKjv(source?.fileName === begin[1],
        "KJV_GATE_B_CORPUS_IDENTITY_MISMATCH", `Unexpected source marker at ${index + 1}`);
      sourceIndex++;
      sourceLineOffset = sourceLineOffsets.get(source.index)!;
    } else if (end) {
      finish();
      requireKjv(sources[sourceIndex - 1]?.fileName === end[1],
        "KJV_GATE_B_CORPUS_IDENTITY_MISMATCH", `Unexpected source end at ${index + 1}`);
    } else {
      const heading = /^(?:PASSAGE|CHAPTER):\s*(.+)$/u.exec(line);
      if (heading && sourceIndex) {
        finish();
        current = {
          name: heading[1]!,
          sourceIndex,
          line: index + 1,
          sourceLineOffset,
          lines: [line],
        };
      } else if (current) {
        current.lines.push(line);
      }
    }
  }
  finish();

  requireKjv(sourceIndex === 91 && preparedChapters.length === 1189 &&
    preparedChapters.reduce((total, chapter) => total + chapter.steps.length, 0) === 5361 &&
    parsedChapters.length === 1189,
  "KJV_CORPUS_STRUCTURE_ACCOUNTING_MISMATCH", "Whole-corpus Chapter/Step counts");
  preparedChapters.sort((a, b) => a.absoluteChapterNumber - b.absoluteChapterNumber);
  parsedChapters.sort((a, b) => a.absoluteChapterNumber - b.absoluteChapterNumber);
  requireKjv(preparedChapters.every((chapter, index) => chapter.absoluteChapterNumber === index + 1) &&
    parsedChapters.every((chapter, index) => chapter.absoluteChapterNumber === index + 1),
    "KJV_CORPUS_STRUCTURE_ACCOUNTING_MISMATCH", "Duplicate or missing canonical Chapter");

  const payload = {
    format: "BRMKjvNativePrepared" as const,
    version: 1 as const,
    workCode: "KJV" as const,
    locale: "en-UK" as const,
    scriptureContentSha256: SCRIPTURE_SHA256,
    corpus: { fileName: CORPUS_NAME, byteLength: CORPUS_LENGTH, sha256: CORPUS_SHA256 },
    manifest: { fileName: MANIFEST_NAME, sha256: kjvHash(manifestBytes) },
    sources,
    chapters: preparedChapters,
  };
  const packageIdentity = kjvHash(new TextEncoder().encode(canonicalFingerprintJson(payload)));
  const prepared: KjvPrepared = { ...payload, manifest: { fileName: MANIFEST_NAME, sha256: kjvHash(manifestBytes) }, packageIdentity };
  const preparedBytes = new TextEncoder().encode(deterministicJson(prepared));

  return {
    corpus: { fileName: CORPUS_NAME, byteLength: CORPUS_LENGTH, sha256: CORPUS_SHA256 },
    manifest: { fileName: MANIFEST_NAME, byteLength: manifestBytes.byteLength, sha256: kjvHash(manifestBytes) },
    sources: sources.map((source) => ({
      index: source.index,
      fileName: source.fileName,
      byteLength: source.byteLength,
      sha256: source.sha256,
    })),
    chapters: parsedChapters,
    prepared,
    preparedBytes,
    preparedSha256: kjvHash(preparedBytes),
  };
}

export function prepareKjvCorpus(corpusBytes: Uint8Array, manifestBytes: Uint8Array) {
  const parsed = parseGateBCorpus(corpusBytes, manifestBytes);
  return {
    prepared: parsed.prepared,
    bytes: parsed.preparedBytes,
    sha256: parsed.preparedSha256,
  };
}
