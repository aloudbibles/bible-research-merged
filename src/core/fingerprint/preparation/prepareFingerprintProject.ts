import { canonicalFingerprintJson } from "../fingerprintPersistenceValidation.js";
import { deterministicJson } from "../import/deterministicJson.js";
import type { FingerprintImportSha256 } from "../import/fingerprintImportTypes.js";
import { parsePreparationSourceRange } from "./fingerprintFormatAdapter.js";
import { resolvePreparationSourceAuthority, type PreparationSourceAuthority } from "./preparationSourceAuthority.js";
import {
  canonicalChapter, chapterKey, failPreparation, hashPreparation, preparationDigest, preparationRecord,
  snapshotPreparation, type ChapterCoordinate, type NormalizedFingerprintChapter, type PreparationDiagnostic,
} from "./fingerprintPreparationTypes.js";
import { validateEvidenceChapter, type ScriptureEvidence, type ScriptureEvidenceIdentity } from "./scriptureEvidence.js";

export interface PreparedProjectChapter extends NormalizedFingerprintChapter {
  readonly artifactKeyProfile: "WORK_AWARE_ARTIFACT_KEY_V1";
  readonly artifactKey: string;
  readonly rawChapterContentHash: string;
  readonly verseIdentities: readonly number[];
  readonly presentEmptyVerseIdentities: readonly number[];
}
export interface PreparedFingerprintProjectV1 {
  readonly format: "BRMPreparedFingerprintProject";
  readonly version: 1;
  readonly workCode: string;
  readonly projectId: string;
  readonly preparationProfile: "BRM_PREPARED_PROJECT_V1";
  readonly sourceAuthority: PreparationSourceAuthority;
  readonly scriptureEvidenceIdentity: ScriptureEvidenceIdentity;
  readonly orderedChapterIdentities: readonly ChapterCoordinate[];
  readonly chapters: readonly PreparedProjectChapter[];
  readonly diagnostics: readonly PreparationDiagnostic[];
  readonly packageIdentity: string;
}
export interface PrepareFingerprintProjectInput {
  readonly selection: unknown;
  readonly inventoryBytes: Uint8Array;
  readonly projectId: string;
  readonly evidence: ScriptureEvidence;
  readonly sources: readonly { readonly sourceId: string; readonly bytes: Uint8Array }[];
  readonly sha256: FingerprintImportSha256;
}

export async function workAwareArtifactKey(
  workCode: string, coordinate: ChapterCoordinate, sha256: FingerprintImportSha256,
): Promise<string> {
  canonicalChapter(coordinate);
  if (!/\S/u.test(workCode)) failPreparation("SCRIPTURE_WORK_MISMATCH", "WorkCode is required.");
  const digest = await hashPreparation({
    domain: "BRM_WORK_AWARE_ARTIFACT_KEY_V1", workCode, artifactType: "PASSAGE_FINGERPRINT",
    bookCode: coordinate.bookCode, chapter: coordinate.chapter,
  }, sha256);
  return `brm.fp.work.v1.${digest}`;
}

export async function preparedProjectIdentity(
  project: Omit<PreparedFingerprintProjectV1, "packageIdentity">, sha256: FingerprintImportSha256,
): Promise<string> {
  return hashPreparation({ domain: "BRM_PREPARED_PROJECT_IDENTITY_V1", project }, sha256);
}

export async function prepareFingerprintProject(input: PrepareFingerprintProjectInput): Promise<PreparedFingerprintProjectV1> {
  const selection = snapshotPreparation(input.selection);
  const inventoryBytes = new Uint8Array(input.inventoryBytes);
  const sources = input.sources.map((source) => ({ sourceId: source.sourceId, bytes: new Uint8Array(source.bytes) }));
  const evidenceIdentity = snapshotPreparation(input.evidence.identity);
  const { authority, chapters: normalized } = await resolvePreparationSourceAuthority({
    selection, inventoryBytes, sources, projectId: input.projectId, evidenceIdentity, sha256: input.sha256,
  });
  const chapters: PreparedProjectChapter[] = [];
  for (const selected of authority.chapters) {
    const chapter = normalized.find((chapter) => chapterKey(chapter) === chapterKey(selected))!;
    const scripture = snapshotPreparation(input.evidence.readChapter(chapter.bookCode, chapter.chapter));
    validateEvidenceChapter(scripture, chapter, authority.workCode);
    if (input.evidence.chapterContentHash(chapter.bookCode, chapter.chapter) !== scripture.rawChapterContentHash) {
      failPreparation("SCRIPTURE_EVIDENCE_IDENTITY_MISMATCH", "Chapter hash disagrees with evidence snapshot.");
    }
    let expectedVerse = 1;
    for (const step of chapter.steps) {
      const range = parsePreparationSourceRange(step.sourceRange, authority.parserProfile);
      if (chapterKey(range) !== chapterKey(chapter) || range.startVerse !== expectedVerse ||
          range.endVerse > scripture.verses.length) {
        failPreparation("SCRIPTURE_RANGE_INVALID", "Step ranges must cover the exact ordered chapter without gaps or overlaps.", {
          stage: "coverage", projectId: input.projectId, passage: chapterKey(chapter),
          source: chapter.source.sourceId, field: "sourceRange", line: step.parsedStepSpan.lineStart,
        });
      }
      if (step.stepOrder === 1 && step.relationOrderObservation !== "START") {
        failPreparation("PARSER_REQUIRED_FIELD_INVALID", "S01 must retain relationToPrevious START.");
      }
      expectedVerse = range.endVerse + 1;
    }
    if (expectedVerse !== scripture.verses.length + 1) {
      failPreparation("SCRIPTURE_RANGE_INVALID", "Steps do not cover the complete verse inventory.");
    }
    chapters.push({
      ...chapter, artifactKeyProfile: "WORK_AWARE_ARTIFACT_KEY_V1",
      artifactKey: await workAwareArtifactKey(authority.workCode, chapter, input.sha256),
      rawChapterContentHash: scripture.rawChapterContentHash,
      verseIdentities: scripture.verses.map((verse) => verse.identity.verse),
      presentEmptyVerseIdentities: scripture.verses.filter((verse) => verse.state === "PRESENT_EMPTY")
        .map((verse) => verse.identity.verse),
    });
  }
  if (canonicalFingerprintJson(input.evidence.identity) !== canonicalFingerprintJson(evidenceIdentity)) {
    failPreparation("SCRIPTURE_EVIDENCE_IDENTITY_MISMATCH", "Evidence identity changed during preparation.");
  }
  const payload: Omit<PreparedFingerprintProjectV1, "packageIdentity"> = {
    format: "BRMPreparedFingerprintProject", version: 1, workCode: authority.workCode,
    projectId: authority.projectId, preparationProfile: "BRM_PREPARED_PROJECT_V1",
    sourceAuthority: authority, scriptureEvidenceIdentity: evidenceIdentity,
    orderedChapterIdentities: authority.chapters.map(({ bookCode, chapter }) => ({ bookCode, chapter })),
    chapters, diagnostics: [],
  };
  return snapshotPreparation({ ...payload, packageIdentity: await preparedProjectIdentity(payload, input.sha256) });
}

export async function validatePreparedFingerprintProject(
  value: unknown, input: PrepareFingerprintProjectInput,
): Promise<PreparedFingerprintProjectV1> {
  const record = preparationRecord(snapshotPreparation(value));
  if (record.workCode !== input.evidence.identity.workCode) {
    failPreparation("PREPARED_PACKAGE_WORK_CODE_CONFLICT", "Prepared package uses a different WorkCode.");
  }
  const expected = await prepareFingerprintProject(input);
  if (canonicalFingerprintJson(record) !== canonicalFingerprintJson(expected)) {
    failPreparation("PREPARED_PACKAGE_STALE", "Package differs from current verified preparation.");
  }
  return expected;
}

export async function serializePreparedFingerprintProject(
  project: PreparedFingerprintProjectV1, sha256: FingerprintImportSha256,
): Promise<{ readonly bytes: Uint8Array; readonly contentHash: string }> {
  const captured = snapshotPreparation(project);
  const { packageIdentity, ...payload } = captured;
  if (packageIdentity !== await preparedProjectIdentity(payload, sha256)) {
    failPreparation("PREPARED_PACKAGE_STALE", "Cannot serialize a stale package identity.");
  }
  const bytes = new TextEncoder().encode(deterministicJson(captured));
  return { bytes, contentHash: preparationDigest(await sha256(bytes)) };
}
