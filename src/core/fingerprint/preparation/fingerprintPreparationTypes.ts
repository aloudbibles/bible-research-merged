import type { FingerprintJson } from "../FingerprintPersistence.js";
import { canonicalFingerprintJson, fingerprintJson } from "../fingerprintPersistenceValidation.js";
import type { FingerprintImportSha256 } from "../import/fingerprintImportTypes.js";
import { CANONICAL_BOOKS } from "../../scripture/standardBookStructure.js";

export type PreparationDiagnosticCode =
  | "SCRIPTURE_EVIDENCE_IDENTITY_MISMATCH" | "SCRIPTURE_WORK_MISMATCH"
  | "SCRIPTURE_CHAPTER_MISSING" | "SCRIPTURE_VERSE_MISSING" | "SCRIPTURE_RANGE_INVALID"
  | "SOURCE_SELECTION_MISMATCH" | "SOURCE_ARTIFACT_HASH_MISMATCH"
  | "FORMAT_FAMILY_UNSUPPORTED" | "PARSER_REQUIRED_FIELD_INVALID"
  | "CHAPTER_MISSING" | "CHAPTER_DUPLICATE" | "CHAPTER_ORDER_MISMATCH" | "CHAPTER_OWNER_MISMATCH"
  | "PREPARED_PACKAGE_WORK_CODE_CONFLICT" | "PREPARED_PACKAGE_STALE"
  | "WHOLE_BIBLE_IDENTITY_MISMATCH";

export interface PreparationDiagnostic {
  readonly code: PreparationDiagnosticCode;
  readonly stage: string;
  readonly projectId: string | null;
  readonly workCode: string | null;
  readonly passage: string | null;
  readonly source: string | null;
  readonly field: string | null;
  readonly line: number | null;
  readonly message: string;
}

export class FingerprintPreparationError extends Error {
  readonly diagnostics: readonly PreparationDiagnostic[];
  constructor(
    code: PreparationDiagnosticCode, message: string,
    context: Partial<Omit<PreparationDiagnostic, "code" | "message">> = {},
  ) {
    super(`${code}: ${message}`);
    this.name = "FingerprintPreparationError";
    this.diagnostics = Object.freeze([Object.freeze({
      code, message, stage: context.stage ?? "validation",
      projectId: context.projectId ?? null, workCode: context.workCode ?? null,
      passage: context.passage ?? null, source: context.source ?? null,
      field: context.field ?? null, line: context.line ?? null,
    })]);
  }
}

export function failPreparation(
  code: PreparationDiagnosticCode, message: string,
  context?: Partial<Omit<PreparationDiagnostic, "code" | "message">>,
): never {
  throw new FingerprintPreparationError(code, message, context);
}

export interface ChapterCoordinate {
  readonly bookCode: string;
  readonly chapter: number;
}
export interface SourceSpan {
  readonly lineStart: number;
  readonly lineEnd: number;
}
export interface RawEvidenceIdentity {
  readonly sha256: string;
  readonly byteLength: number;
}
export interface ParserProfile {
  readonly family: "FP01_LEGACY" | "V05" | "KJV_GATE_B";
  readonly version: 1;
  readonly ordinalMode: "CANONICAL" | "PROJECT_LOCAL";
  readonly bookAliases: Readonly<Record<string, string>>;
}
export const KJV_GATE_B_PARSER_PROFILE: ParserProfile = {
  family: "KJV_GATE_B",
  version: 1,
  ordinalMode: "CANONICAL",
  bookAliases: {},
};
export interface SelectedPreparationSource extends RawEvidenceIdentity {
  readonly sourceId: string;
  readonly manifestIndex?: number;
}
export interface SelectedPreparationChapter extends ChapterCoordinate {
  readonly sourceId: string;
}
export interface PreparationProjectSelection {
  readonly projectId: string;
  readonly parserProfile: ParserProfile;
  readonly sources: readonly SelectedPreparationSource[];
  readonly chapters: readonly SelectedPreparationChapter[];
}
export interface PreparationSourceSelectionV1 {
  readonly format: "BRMPreparationSourceSelection";
  readonly version: 1;
  readonly workCode: string;
  readonly canonicalCatalogIdentity: string;
  readonly inventoryIdentity: string;
  readonly scriptureEvidenceIdentity: import("./scriptureEvidence.js").ScriptureEvidenceIdentity;
  readonly projects: readonly PreparationProjectSelection[];
}
export interface NormalizedFingerprintStep {
  readonly stepLabel: string;
  readonly stepOrder: number;
  readonly sourceRange: string;
  readonly sourceSummary: string;
  readonly actorObservation: string;
  readonly actionObservation: string;
  readonly targetObservation: string;
  readonly resultingStateObservation: string;
  readonly relationOrderObservation: string;
  readonly generatorSelfCheck: string;
  readonly parsedStepSpan: SourceSpan;
  readonly provenance: FingerprintJson;
}
export interface NormalizedFingerprintChapter extends ChapterCoordinate {
  readonly workCode: string;
  readonly projectId: string;
  readonly source: SelectedPreparationSource;
  readonly parserProfile: ParserProfile;
  readonly inventorySelectedSpan: SourceSpan;
  readonly parsedChapterSpan: SourceSpan;
  readonly status: "COMPLETED";
  readonly summary: string;
  readonly steps: readonly NormalizedFingerprintStep[];
  readonly pressureAssessment: {
    readonly multiActionPressure: "NOT_ASSESSED";
    readonly multiParticipantPressure: "NOT_ASSESSED";
    readonly granularityPressure: "NOT_ASSESSED";
  };
  readonly provenance: FingerprintJson;
}

export function preparationRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      Object.getPrototypeOf(value) !== Object.prototype) {
    failPreparation("SOURCE_SELECTION_MISMATCH", "Expected a plain record.");
  }
  return value as Record<string, unknown>;
}
export function preparationText(value: unknown): string {
  if (typeof value !== "string" || !/\S/u.test(value)) {
    failPreparation("SOURCE_SELECTION_MISMATCH", "Expected non-empty text.");
  }
  return value;
}
export function preparationInteger(value: unknown, minimum = 1): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < minimum) {
    failPreparation("SOURCE_SELECTION_MISMATCH", "Invalid integer.");
  }
  return value;
}
export function preparationArray(value: unknown): readonly unknown[] {
  if (!Array.isArray(value)) failPreparation("SOURCE_SELECTION_MISMATCH", "Expected an array.");
  return value;
}
export function preparationDigest(value: unknown): string {
  if (typeof value !== "string" || !/^[0-9a-f]{64}$/u.test(value)) {
    failPreparation("SOURCE_SELECTION_MISMATCH", "Expected lowercase SHA-256.");
  }
  return value;
}
export function exactPreparationKeys(record: Record<string, unknown>, keys: readonly string[]): void {
  if (Object.keys(record).length !== keys.length || keys.some((key) => !Object.hasOwn(record, key))) {
    failPreparation("SOURCE_SELECTION_MISMATCH", `Expected exactly ${keys.join(", ")}.`);
  }
}
export function snapshotPreparation<T>(value: T): T {
  fingerprintJson(value);
  const copy = structuredClone(value);
  const freeze = (item: unknown): void => {
    if (item !== null && typeof item === "object") {
      Object.values(item).forEach(freeze);
      Object.freeze(item);
    }
  };
  freeze(copy);
  return copy;
}
export function chapterKey(value: ChapterCoordinate): string {
  return `${value.bookCode}.${value.chapter}`;
}
export function canonicalChapter(value: ChapterCoordinate): void {
  const book = CANONICAL_BOOKS.find((entry) => entry.osisId === value.bookCode);
  if (!book || !Number.isSafeInteger(value.chapter) || value.chapter < 1 || value.chapter > book.chapterCount) {
    failPreparation("SCRIPTURE_RANGE_INVALID", "Invalid canonical chapter.", { passage: chapterKey(value) });
  }
}
export function canonicalChapterCoordinates(): readonly ChapterCoordinate[] {
  return CANONICAL_BOOKS.flatMap((book) => Array.from(
    { length: book.chapterCount }, (_, index) => ({ bookCode: book.osisId, chapter: index + 1 }),
  ));
}
export async function hashPreparation(value: unknown, sha256: FingerprintImportSha256): Promise<string> {
  return preparationDigest(await sha256(new TextEncoder().encode(canonicalFingerprintJson(value))));
}
export async function canonicalCatalogIdentity(sha256: FingerprintImportSha256): Promise<string> {
  return hashPreparation({
    domain: "BRM_CANONICAL_CATALOG_V1",
    books: CANONICAL_BOOKS.map(({ bookNumber, osisId, chapterCount, chaptersOffset }) =>
      ({ bookNumber, bookCode: osisId, chapterCount, chaptersOffset })),
  }, sha256);
}
