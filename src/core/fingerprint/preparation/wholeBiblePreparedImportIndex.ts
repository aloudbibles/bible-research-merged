import { canonicalFingerprintJson } from "../fingerprintPersistenceValidation.js";
import type { FingerprintImportSha256 } from "../import/fingerprintImportTypes.js";
import {
  canonicalChapterCoordinates, chapterKey, failPreparation, hashPreparation, preparationArray, preparationRecord,
  snapshotPreparation, type ChapterCoordinate, type PreparationDiagnostic,
} from "./fingerprintPreparationTypes.js";
import { validatePreparationSourceSelection } from "./preparationSourceAuthority.js";
import {
  validatePreparedFingerprintProject, type PreparedFingerprintProjectV1, type PrepareFingerprintProjectInput,
} from "./prepareFingerprintProject.js";
import type { ScriptureEvidenceIdentity } from "./scriptureEvidence.js";

export interface WholeBiblePreparedImportIndexV1 {
  readonly format: "BRMWholeBiblePreparedImportIndex";
  readonly version: 1;
  readonly workCode: string;
  readonly inventoryIdentity: string;
  readonly selectionContractIdentity: string;
  readonly scriptureEvidenceIdentity: ScriptureEvidenceIdentity;
  readonly projects: readonly { readonly projectId: string; readonly packageIdentity: string }[];
  readonly chapters: readonly (ChapterCoordinate & { readonly projectId: string })[];
  readonly totals: { readonly books: 66; readonly chapters: 1189; readonly steps: number };
  readonly diagnostics: readonly PreparationDiagnostic[];
  readonly wholeBibleIdentity: string;
}

export async function wholeBiblePreparedIdentity(
  value: Omit<WholeBiblePreparedImportIndexV1, "wholeBibleIdentity">, sha256: FingerprintImportSha256,
): Promise<string> {
  return hashPreparation({ domain: "BRM_WHOLE_BIBLE_PREPARED_INDEX_V1", index: value }, sha256);
}

export async function validateWholeBiblePreparedImportIndex(
  value: unknown,
  inputs: readonly {
    readonly project: PreparedFingerprintProjectV1;
    readonly input: PrepareFingerprintProjectInput;
  }[],
  sha256: FingerprintImportSha256,
): Promise<void> {
  const record = preparationRecord(snapshotPreparation(value));
  if (record.format !== "BRMWholeBiblePreparedImportIndex" || record.version !== 1 || inputs.length === 0) {
    failPreparation("WHOLE_BIBLE_IDENTITY_MISMATCH", "Unsupported or empty index.");
  }
  const captured = inputs.map(({ project, input }) => ({
    project: snapshotPreparation(project), input: {
      ...input, selection: snapshotPreparation(input.selection), inventoryBytes: new Uint8Array(input.inventoryBytes),
      sources: input.sources.map((source) => ({ ...source, bytes: new Uint8Array(source.bytes) })),
    },
  }));
  const selection = validatePreparationSourceSelection(captured[0]!.input.selection);
  const projectIds = selection.projects.map((project) => project.projectId);
  if (canonicalFingerprintJson(captured.map(({ project }) => project.projectId)) !== canonicalFingerprintJson(projectIds)) {
    failPreparation("CHAPTER_ORDER_MISMATCH", "Packages must follow explicit selection project order.");
  }
  const selectedChapters = selection.projects.flatMap((project) => project.chapters.map(({ bookCode, chapter }) => ({
    bookCode, chapter, projectId: project.projectId,
  })));
  const expected = canonicalChapterCoordinates();
  if (selectedChapters.length !== expected.length) {
    failPreparation("CHAPTER_MISSING", "Whole-Bible selection must own every canonical chapter.");
  }
  if (canonicalFingerprintJson(selectedChapters.map(chapterKey)) !== canonicalFingerprintJson(expected.map(chapterKey))) {
    failPreparation("CHAPTER_ORDER_MISMATCH", "Whole-Bible selection order must be canonical.");
  }
  const indexedChapters = preparationArray(record.chapters).map(preparationRecord);
  const indexedKeys = indexedChapters.map((chapter) => `${chapter.bookCode}.${chapter.chapter}`);
  if (new Set(indexedKeys).size !== indexedKeys.length) {
    failPreparation("CHAPTER_DUPLICATE", "Whole-Bible index repeats a chapter.");
  }
  if (indexedKeys.length !== expected.length) {
    failPreparation("CHAPTER_MISSING", "Whole-Bible index must contain every canonical chapter.");
  }
  if (canonicalFingerprintJson(indexedKeys) !== canonicalFingerprintJson(expected.map(chapterKey))) {
    failPreparation("CHAPTER_ORDER_MISMATCH", "Whole-Bible index chapter order must be canonical.");
  }
  if (canonicalFingerprintJson(indexedChapters) !== canonicalFingerprintJson(selectedChapters)) {
    failPreparation("CHAPTER_OWNER_MISMATCH", "Index ownership differs from selection.");
  }
  if (canonicalFingerprintJson(preparationArray(record.projects).map((value) => preparationRecord(value).projectId)) !==
      canonicalFingerprintJson(projectIds)) {
    failPreparation("WHOLE_BIBLE_IDENTITY_MISMATCH", "Index package order differs from selection.");
  }
  const { wholeBibleIdentity, ...indexedPayload } = record;
  if (wholeBibleIdentity !== await hashPreparation({ domain: "BRM_WHOLE_BIBLE_PREPARED_INDEX_V1", index: indexedPayload }, sha256)) {
    failPreparation("WHOLE_BIBLE_IDENTITY_MISMATCH", "Index identity is stale.");
  }
  for (const { project, input } of captured) {
    if (canonicalFingerprintJson(validatePreparationSourceSelection(input.selection)) !== canonicalFingerprintJson(selection)) {
      failPreparation("SOURCE_SELECTION_MISMATCH", "Packages must consume the same selection contract.");
    }
    await validatePreparedFingerprintProject(project, input);
  }
  const chapters = captured.flatMap(({ project }) => project.chapters.map((chapter) => ({
    bookCode: chapter.bookCode, chapter: chapter.chapter, projectId: project.projectId,
  })));
  if (new Set(chapters.map(chapterKey)).size !== chapters.length) {
    failPreparation("CHAPTER_DUPLICATE", "Whole-Bible index repeats a chapter.");
  }
  if (expected.some((coordinate) => !chapters.some((chapter) => chapterKey(chapter) === chapterKey(coordinate)))) {
    failPreparation("CHAPTER_MISSING", "Whole-Bible index is missing canonical chapters.");
  }
  if (canonicalFingerprintJson(chapters.map(chapterKey)) !== canonicalFingerprintJson(expected.map(chapterKey))) {
    failPreparation("CHAPTER_ORDER_MISMATCH", "Whole-Bible chapter order must be canonical.");
  }
  const first = captured[0]!.project;
  if (captured.some(({ project }) =>
    project.workCode !== first.workCode || project.sourceAuthority.inventoryIdentity !== first.sourceAuthority.inventoryIdentity ||
    project.sourceAuthority.selectionContractIdentity !== first.sourceAuthority.selectionContractIdentity ||
    canonicalFingerprintJson(project.scriptureEvidenceIdentity) !== canonicalFingerprintJson(first.scriptureEvidenceIdentity))) {
    failPreparation("PREPARED_PACKAGE_WORK_CODE_CONFLICT", "Project authority identities disagree.");
  }
  const payload: Omit<WholeBiblePreparedImportIndexV1, "wholeBibleIdentity"> = {
    format: "BRMWholeBiblePreparedImportIndex", version: 1, workCode: first.workCode,
    inventoryIdentity: first.sourceAuthority.inventoryIdentity,
    selectionContractIdentity: first.sourceAuthority.selectionContractIdentity,
    scriptureEvidenceIdentity: first.scriptureEvidenceIdentity,
    projects: captured.map(({ project }) => ({ projectId: project.projectId, packageIdentity: project.packageIdentity })),
    chapters, totals: {
      books: 66, chapters: 1189,
      steps: captured.reduce((sum, { project }) =>
        sum + project.chapters.reduce((count, chapter) => count + chapter.steps.length, 0), 0),
    }, diagnostics: [],
  };
  const expectedIndex = { ...payload, wholeBibleIdentity: await wholeBiblePreparedIdentity(payload, sha256) };
  if (canonicalFingerprintJson(record.chapters) !== canonicalFingerprintJson(chapters)) {
    failPreparation("CHAPTER_OWNER_MISMATCH", "Index chapter identity/order/ownership differs from validated packages.");
  }
  if (canonicalFingerprintJson(record) !== canonicalFingerprintJson(expectedIndex)) {
    failPreparation("WHOLE_BIBLE_IDENTITY_MISMATCH", "Index is stale, reordered or mismatched.");
  }
}
