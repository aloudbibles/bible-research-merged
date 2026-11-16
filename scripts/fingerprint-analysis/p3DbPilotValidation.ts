import { bookChapterToAbsoluteChapter } from "../../src/core/scripture/chapterCoordinates.js";
import type { P3ChapterIdentity, P3RunManifest } from "./p3DbPilotTypes.js";

export class P3PilotError extends Error {
  constructor(readonly code: string, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "P3PilotError";
  }
}

function record(value: unknown, field: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      Object.getPrototypeOf(value) !== Object.prototype) {
    throw new P3PilotError("MANIFEST_INVALID", `${field} must be a plain object.`);
  }
  return value as Record<string, unknown>;
}

function exactKeys(value: Record<string, unknown>, expected: readonly string[], field: string): void {
  if (Object.keys(value).length !== expected.length ||
      expected.some((key) => !Object.hasOwn(value, key))) {
    throw new P3PilotError("MANIFEST_INVALID", `${field} must contain exactly: ${expected.join(", ")}.`);
  }
}

function literal<T extends string>(value: unknown, expected: T, field: string): T {
  if (value !== expected) {
    throw new P3PilotError("MANIFEST_INVALID", `${field} must be ${JSON.stringify(expected)}.`);
  }
  return expected;
}

function positiveInteger(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1) {
    throw new P3PilotError("MANIFEST_INVALID", `${field} must be a positive safe integer.`);
  }
  return value;
}

function revisionId(value: unknown, field: string): string | null {
  if (value === null) return null;
  if (typeof value !== "string" || !/\S/u.test(value)) {
    throw new P3PilotError("MANIFEST_INVALID", `${field} must be null or a non-empty Revision ID.`);
  }
  return value;
}

function validateChapter<
  B extends P3ChapterIdentity["bookCode"],
  C extends P3ChapterIdentity["chapter"],
>(
  value: unknown,
  field: string,
  bookCode: B,
  chapterNumber: C,
): P3ChapterIdentity & { readonly bookCode: B; readonly chapter: C } {
  const chapter = record(value, field);
  exactKeys(chapter, ["bookCode", "chapter", "absoluteChapter"], field);
  literal(chapter.bookCode, bookCode, `${field}.bookCode`);
  if (chapter.chapter !== chapterNumber) {
    throw new P3PilotError("MANIFEST_INVALID", `${field}.chapter must be ${chapterNumber}.`);
  }
  const absoluteChapter = positiveInteger(chapter.absoluteChapter, `${field}.absoluteChapter`);
  const canonicalBookNumber = bookCode === "Ezek" ? 26 : 53;
  const canonical = bookChapterToAbsoluteChapter(canonicalBookNumber, chapterNumber);
  if (!canonical.valid || absoluteChapter !== canonical.value) {
    throw new P3PilotError("INPUT_IDENTITY_MISMATCH", `${field}.absoluteChapter does not match canonical Scripture coordinates.`);
  }
  return Object.freeze({ bookCode, chapter: chapterNumber, absoluteChapter });
}

export function validateP3RunManifest(value: unknown): P3RunManifest {
  const input = record(value, "manifest");
  exactKeys(input, [
    "runId", "workCode", "chapterA", "chapterB", "mapping", "protocolVersion",
    "modelRequested", "modelActual", "mode", "revisionSelection",
  ], "manifest");

  const chapterA = validateChapter(input.chapterA, "chapterA", "Ezek", 12);
  const chapterB = validateChapter(input.chapterB, "chapterB", "2Thess", 2);
  const mapping = record(input.mapping, "mapping");
  exactKeys(mapping, [
    "formula", "inputAbsoluteChapter", "expectedMappedChapter", "resultZeroPolicy",
  ], "mapping");
  literal(mapping.formula, "(1932-n)%1189", "mapping.formula");
  const inputAbsoluteChapter = positiveInteger(mapping.inputAbsoluteChapter, "mapping.inputAbsoluteChapter");
  if (inputAbsoluteChapter !== chapterA.absoluteChapter) {
    throw new P3PilotError("INPUT_IDENTITY_MISMATCH", "mapping.inputAbsoluteChapter must equal chapterA.absoluteChapter.");
  }
  const expectedMappedChapter = positiveInteger(mapping.expectedMappedChapter, "mapping.expectedMappedChapter");
  if (expectedMappedChapter > 1189) {
    throw new P3PilotError("MANIFEST_INVALID", "mapping.expectedMappedChapter must be within 1..1189.");
  }
  if (mapping.resultZeroPolicy !== "MAP_ZERO_TO_1189" && mapping.resultZeroPolicy !== "REJECT_ZERO") {
    throw new P3PilotError(
      "MANIFEST_INVALID",
      "mapping.resultZeroPolicy must explicitly be MAP_ZERO_TO_1189 or REJECT_ZERO.",
    );
  }
  const rawResult = (1932 - inputAbsoluteChapter) % 1189;
  if (rawResult === 0 && mapping.resultZeroPolicy === "REJECT_ZERO") {
    throw new P3PilotError("INPUT_IDENTITY_MISMATCH", "The declared mapping policy rejects this zero result.");
  }
  const mappedChapter = rawResult === 0 ? 1189 : rawResult;
  if (expectedMappedChapter !== mappedChapter) {
    throw new P3PilotError("INPUT_IDENTITY_MISMATCH", "mapping.expectedMappedChapter does not match the declared formula and zero policy.");
  }
  if (expectedMappedChapter !== chapterB.absoluteChapter) {
    throw new P3PilotError("INPUT_IDENTITY_MISMATCH", "mapping.expectedMappedChapter must equal chapterB.absoluteChapter.");
  }

  const selection = record(input.revisionSelection, "revisionSelection");
  exactKeys(selection, ["strategy", "chapterARevisionId", "chapterBRevisionId"], "revisionSelection");
  literal(selection.strategy, "SINGLE_OR_EXPLICIT_ID", "revisionSelection.strategy");

  return Object.freeze({
    runId: literal(input.runId, "p3-gca-db-v1", "runId"),
    workCode: literal(input.workCode, "KJV", "workCode"),
    chapterA,
    chapterB,
    mapping: Object.freeze({
      formula: literal(mapping.formula, "(1932-n)%1189", "mapping.formula"),
      inputAbsoluteChapter,
      expectedMappedChapter,
      resultZeroPolicy: mapping.resultZeroPolicy,
    }),
    protocolVersion: literal(input.protocolVersion, "V3.1+P2-C01-C06-PATCH-01", "protocolVersion"),
    modelRequested: literal(input.modelRequested, "GPT 6 Luna", "modelRequested"),
    modelActual: literal(input.modelActual, "MUST_BE_RECORDED_BY_RUNNER", "modelActual"),
    mode: literal(input.mode, "READ_ONLY_BOUNDED_PILOT", "mode"),
    revisionSelection: Object.freeze({
      strategy: literal(selection.strategy, "SINGLE_OR_EXPLICIT_ID", "revisionSelection.strategy"),
      chapterARevisionId: revisionId(selection.chapterARevisionId, "revisionSelection.chapterARevisionId"),
      chapterBRevisionId: revisionId(selection.chapterBRevisionId, "revisionSelection.chapterBRevisionId"),
    }),
  });
}
