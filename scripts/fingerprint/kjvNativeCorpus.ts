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
const SCRIPTURE_SHA256 = "8385c53308884812ef058629e5e0df0cd1e854faeecebe45676010d29cc66715";
export const kjvHash = (bytes: Uint8Array): string => createHash("sha256").update(bytes).digest("hex");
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

function fields(lines: readonly string[], from: number, to: number): Map<string, string> {
  const found = new Map<string, string>();
  for (let index = from; index < to; index++) {
    const match = /^\s*([A-Za-z][A-Za-z0-9_]*):\s*(.*?)\s*$/u.exec(lines[index]!);
    if (!match) continue;
    const key = match[1]!;
    if (found.has(key) && new Set([
      "STATUS", "SUMMARY", "sourceRange", "sourceSummary", "actorRole", "action", "target",
      "stateChange", "relationToPrevious", "discourseMode", "temporalOrientation",
      "BOUNDED_FIDELITY_CHECK",
    ]).has(key)) {
      requireKjv(false, "KJV_CORPUS_STRUCTURE_ACCOUNTING_MISMATCH", `Duplicate ${key} at line ${index + 1}`);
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

export function prepareKjvCorpus(corpusBytes: Uint8Array, manifestBytes: Uint8Array) {
  requireKjv(corpusBytes.byteLength === CORPUS_LENGTH && kjvHash(corpusBytes) === CORPUS_SHA256,
    "KJV_GATE_B_CORPUS_IDENTITY_MISMATCH", "Raw corpus length or SHA-256");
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
    previousSourceEnd = end;
  }
  const lines = corpus.split(/\r?\n/u);
  let sourceIndex = 0;
  const chapters: KjvChapter[] = [];
  let current: { name: string; sourceIndex: number; line: number; lines: string[] } | null = null;
  function finish() {
    if (!current) return;
    const block = current;
    current = null;
    const { book, chapter } = coordinate(block.name);
    const headings = block.lines.flatMap((line, index) => {
      const short = /^(S(\d+))(?:\s+sourceRange:\s*(.+))?$/u.exec(line);
      const numbered = /^(?:STEP\s*:?\s*(\d+)|Step\s+(\d+)|STEP_ID:\s*\S+-S(\d+))$/u.exec(line);
      return short || numbered ? [{
        index, order: Number(short?.[2] ?? numbered?.[1] ?? numbered?.[2] ?? numbered?.[3]),
        inlineRange: short?.[3],
      }] : [];
    });
    requireKjv(headings.length > 0, "KJV_CORPUS_STRUCTURE_ACCOUNTING_MISMATCH", `No Steps: ${block.name}`);
    const chapterFields = fields(block.lines, 0, headings[0]!.index);
    const status = chapterFields.get("STATUS");
    requireKjv(status === undefined || status === "COMPLETED" || status === "COMPLETE" || status === "GENERATED",
      "KJV_CORPUS_STRUCTURE_ACCOUNTING_MISMATCH", `Invalid status: ${block.name}`);
    const summary = required(chapterFields, "SUMMARY", block.line);
    let expectedVerse = 1;
    const steps = headings.map(({ index, order, inlineRange }, position): KjvStep => {
      requireKjv(order === position + 1, "KJV_CORPUS_STRUCTURE_ACCOUNTING_MISMATCH",
        `Noncontiguous Step order: ${block.name}, line ${block.line + index}`);
      const found = fields(block.lines, index + 1, headings[position + 1]?.index ?? block.lines.length);
      const originalSourceRange = inlineRange ?? required(found, "sourceRange", block.line + index);
      requireKjv(!inlineRange || !found.has("sourceRange"), "KJV_CORPUS_STRUCTURE_ACCOUNTING_MISMATCH",
        `Duplicate inline sourceRange: ${block.name}`);
      const parsed = range(originalSourceRange, book.osisId, chapter, expectedVerse);
      expectedVerse = parsed.end + 1;
      const fidelity = required(found, "BOUNDED_FIDELITY_CHECK", block.line + index);
      requireKjv(/^PASS\b/u.test(fidelity), "KJV_CORPUS_STRUCTURE_ACCOUNTING_MISMATCH",
        `Failed fidelity check: ${block.name}`);
      const relationToPrevious = required(found, "relationToPrevious", block.line + index);
      return {
        stepOrder: order, sourceRange: parsed.canonical, originalSourceRange,
        sourceSummary: found.get("sourceSummary") ?? null,
        actorRole: required(found, "actorRole", block.line + index),
        action: required(found, "action", block.line + index),
        target: required(found, "target", block.line + index),
        stateChange: required(found, "stateChange", block.line + index),
        relationToPrevious, discourseMode: found.get("discourseMode") ?? null,
        temporalOrientation: found.get("temporalOrientation") ?? null,
        boundedFidelityCheck: fidelity, line: block.line + index,
      };
    });
    const absolute = bookChapterToAbsoluteChapter(book.bookNumber, chapter);
    requireKjv(absolute.valid, "KJV_CORPUS_STRUCTURE_ACCOUNTING_MISMATCH", block.name);
    chapters.push({
      bookCode: book.osisId, chapter,
      absoluteChapterNumber: absolute.value,
      endVerse: expectedVerse - 1, summary, status: status ?? null, sourceIndex: block.sourceIndex,
      line: block.line, steps,
    });
  }
  for (const [index, line] of lines.entries()) {
    const begin = /^BEGIN_SOURCE_ARTIFACT: (.+)$/u.exec(line);
    const end = /^END_SOURCE_ARTIFACT: (.+)$/u.exec(line);
    if (begin) {
      finish();
      const source = sources[sourceIndex];
      requireKjv(source?.fileName === begin[1], "KJV_GATE_B_CORPUS_IDENTITY_MISMATCH",
        `Unexpected source marker at ${index + 1}`);
      sourceIndex++;
    } else if (end) {
      finish();
      requireKjv(sources[sourceIndex - 1]?.fileName === end[1],
        "KJV_GATE_B_CORPUS_IDENTITY_MISMATCH", `Unexpected source end at ${index + 1}`);
    } else {
      const heading = /^(?:PASSAGE|CHAPTER):\s*(.+)$/u.exec(line);
      if (heading && sourceIndex) {
        finish();
        current = { name: heading[1]!, sourceIndex, line: index + 1, lines: [line] };
      } else if (current) current.lines.push(line);
    }
  }
  finish();
  requireKjv(sourceIndex === 91 && chapters.length === 1189 &&
    chapters.reduce((total, chapter) => total + chapter.steps.length, 0) === 5361,
  "KJV_CORPUS_STRUCTURE_ACCOUNTING_MISMATCH", "Whole-corpus Chapter/Step counts");
  chapters.sort((a, b) => a.absoluteChapterNumber - b.absoluteChapterNumber);
  requireKjv(chapters.every((chapter, index) => chapter.absoluteChapterNumber === index + 1),
    "KJV_CORPUS_STRUCTURE_ACCOUNTING_MISMATCH", "Duplicate or missing canonical Chapter");
  const payload = {
    format: "BRMKjvNativePrepared" as const, version: 1 as const, workCode: "KJV" as const,
    locale: "en-UK" as const, scriptureContentSha256: SCRIPTURE_SHA256,
    corpus: { fileName: CORPUS_NAME, byteLength: CORPUS_LENGTH, sha256: CORPUS_SHA256 },
    manifest: { fileName: MANIFEST_NAME, sha256: kjvHash(manifestBytes) },
    sources, chapters,
  };
  const packageIdentity = kjvHash(new TextEncoder().encode(canonicalFingerprintJson(payload)));
  const prepared: KjvPrepared = { ...payload, packageIdentity };
  const bytes = new TextEncoder().encode(deterministicJson(prepared));
  return { prepared, bytes, sha256: kjvHash(bytes) };
}
