import type {
  FingerprintJson, FingerprintRevision, FingerprintRevisionDraft, StoredFingerprintRevision,
} from "../FingerprintPersistence.js";
import {
  canonicalFingerprintJson, fingerprintJson, validateFingerprintRevisionDraft,
} from "../fingerprintPersistenceValidation.js";
import {
  FINGERPRINT_IMPORT_BOOKS, fingerprintImportDiagnostic,
  type FingerprintImportDiagnostic, type FingerprintImportSha256,
  type FingerprintPreparedImport, type FingerprintScriptureChapterIndex,
} from "./fingerprintImportTypes.js";
import { readSourceSelectionManifest } from "./sourceSelectionManifest.js";
import { validatePreparedFingerprintImport } from "./validatePreparedFingerprintImport.js";
import {
  validatePreparedFingerprintProject, type PrepareFingerprintProjectInput,
} from "../preparation/prepareFingerprintProject.js";
import { snapshotPreparation } from "../preparation/fingerprintPreparationTypes.js";

export const BRM_IMPORT_MAPPING = "BRM_FP_PROVISIONING_IMPORT_V1";
export const BRM_IMPORT_PRESSURE = Object.freeze({
  status: "NOT_ASSESSED",
  defaultBooleanEncoding: false,
  source: "FP_PROVISIONING_IMPORT_V1",
  dimensions: Object.freeze({
    multiActionPressure: "NOT_ASSESSED",
    multiParticipantPressure: "NOT_ASSESSED",
    granularityPressure: "NOT_ASSESSED",
  }),
});
export const BRM_IMPORT_VOCABULARY = Object.freeze({
  snapshotCode: "BRM_FP_UNRESOLVED_OBSERVATION_ONLY",
  snapshotVersion: "1",
  status: "FROZEN" as const,
  definition: Object.freeze({
    semanticRole: "PERSISTENCE_PROJECTION_BOUNDARY",
    source: "BRM persistence projection",
    purpose: "preserve unresolved observations without Concept adoption",
    generatorVocabularyClaim: false,
    concepts: Object.freeze([]),
  }),
});
const FIELDS = ["ACTOR_ROLE", "ACTION", "TARGET_ROLE", "RESULTING_STATE", "ORDERING"] as const;
const STEP_FIELDS = [
  "stepLabel", "stepOrder", "sourceRange", "canonicalRange", "sourceSummary", "actorObservation",
  "actionObservation", "targetObservation", "resultingStateObservation", "relationOrderObservation",
  "generatorSelfCheck", "extension", "source",
];

export interface VerifiedFingerprintSource {
  readonly sourceId: string;
  readonly fileName: string;
  readonly fileSha256: string;
  readonly byteLength: number;
  readonly lineCount: number;
}
export interface PreparedFingerprintProjectionInput {
  readonly preparedBytes: Uint8Array;
  readonly manifestBytes: Uint8Array;
  readonly evidence: {
    readonly preparedPackageSha256: string;
    readonly sourceSelectionManifestSha256: string;
    readonly corpusSha256: string;
    readonly sources: readonly VerifiedFingerprintSource[];
    readonly scripture: FingerprintScriptureChapterIndex;
  };
  readonly sha256: FingerprintImportSha256;
  readonly clock: () => string;
}
export interface PreparedFingerprintProjection {
  readonly importIdentity: string;
  readonly drafts: readonly FingerprintRevisionDraft[];
}
export interface PreparedProjectProjectionInput {
  readonly preparedBytes: Uint8Array;
  readonly preparedPackageSha256: string;
  readonly preparation: PrepareFingerprintProjectInput;
  readonly generator: Pick<FingerprintRevisionDraft, "generatorType" | "generatorIdentity">;
  readonly languageCode: string;
  readonly sha256: FingerprintImportSha256;
  readonly clock: () => string;
}

export interface ProjectionChapter {
  readonly artifactKey: string;
  readonly passage: Omit<FingerprintRevisionDraft["passage"], "createdAt">;
  readonly generatorType: FingerprintRevisionDraft["generatorType"];
  readonly generatorIdentity: string;
  readonly semanticPayload: unknown;
  readonly steps: readonly (Pick<FingerprintRevisionDraft["steps"][number],
    "stepLabel" | "stepOrder" | "sourceRange" | "sourceSummary" | "actorObservation" |
    "actionObservation" | "targetObservation" | "resultingStateObservation" | "relationOrderObservation"> & {
      readonly preparedMetadata: FingerprintJson;
      readonly importMetadata: Readonly<Record<string, FingerprintJson>>;
    })[];
}

function sorted(diagnostics: readonly FingerprintImportDiagnostic[]): readonly FingerprintImportDiagnostic[] {
  const books = FINGERPRINT_IMPORT_BOOKS.map((book) => book.bookCode);
  const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
  return Object.freeze([...diagnostics].sort((a, b) =>
    books.indexOf(a.bookCode!) - books.indexOf(b.bookCode!) ||
    (a.chapter ?? 0) - (b.chapter ?? 0) ||
    Number(a.stepLabel?.slice(1) ?? 0) - Number(b.stepLabel?.slice(1) ?? 0) ||
    compare(a.field ?? "", b.field ?? "") || compare(a.code, b.code),
  ));
}

export class PreparedFingerprintImportError extends Error {
  readonly diagnostics: readonly FingerprintImportDiagnostic[];
  constructor(diagnostics: readonly FingerprintImportDiagnostic[]) {
    const ordered = sorted(diagnostics);
    super(ordered.map((entry) => `${entry.code}: ${entry.message}`).join("\n"));
    this.name = "PreparedFingerprintImportError";
    this.diagnostics = ordered;
  }
}

export function failFingerprintImport(code: string, message: string): never {
  throw new PreparedFingerprintImportError([fingerprintImportDiagnostic(code, "ERROR", message)]);
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function positive(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}
function fileName(path: string): string {
  return path.split(/[\\/]/u).at(-1)!;
}
function extras(value: object, known: readonly string[]): FingerprintJson {
  return fingerprintJson(Object.fromEntries(Object.entries(value).filter(([key]) => !known.includes(key))));
}

function preparedShape(value: unknown): asserts value is FingerprintPreparedImport {
  if (!record(value) || !record(value.validation) || !Array.isArray(value.validation.errors) ||
      !Array.isArray(value.validation.warnings) || !Array.isArray(value.sourceFiles) ||
      !Array.isArray(value.inputAnomalies) || !Array.isArray(value.chapters)) {
    failFingerprintImport("PREPARED_PACKAGE_INVALID", "Required Prepared records/arrays are missing.");
  }
  for (const chapter of value.chapters) {
    if (!record(chapter) || !record(chapter.passage) || !record(chapter.artifact) ||
        !record(chapter.revision) || !record(chapter.source) ||
        !Array.isArray(chapter.revision.steps) ||
        chapter.revision.steps.some((step: unknown) =>
          !record(step) || !record(step.source) || !record(step.extension))) {
      failFingerprintImport("PREPARED_PACKAGE_INVALID", "Malformed chapter or Step records.");
    }
  }
  if (value.sourceFiles.some((source: unknown) => !record(source))) {
    failFingerprintImport("SOURCE_HASH_MISMATCH", "Malformed Prepared source evidence.");
  }
}

export async function projectPreparedFingerprintImport(
  input: PreparedFingerprintProjectionInput | PreparedProjectProjectionInput,
): Promise<PreparedFingerprintProjection> {
  if ("preparation" in input) {
    const bytes = new Uint8Array(input.preparedBytes);
    const expectedHash = input.preparedPackageSha256;
    const generator = snapshotPreparation(input.generator);
    const languageCode = input.languageCode;
    const preparation = {
      ...input.preparation,
      selection: snapshotPreparation(input.preparation.selection),
      inventoryBytes: new Uint8Array(input.preparation.inventoryBytes),
      sources: input.preparation.sources.map((source) => ({
        sourceId: source.sourceId, bytes: new Uint8Array(source.bytes),
      })),
      sha256: input.sha256,
    };
    if (!/^[0-9a-f]{64}$/u.test(expectedHash) || await input.sha256(bytes) !== expectedHash) {
      failFingerprintImport("PREPARED_PACKAGE_HASH_MISMATCH", "Raw Prepared project bytes differ from verified evidence.");
    }
    let value: unknown;
    try { value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)); }
    catch (error) { failFingerprintImport("PREPARED_PACKAGE_INVALID", String(error)); }
    const project = await validatePreparedFingerprintProject(value, preparation);
    const witness = {
      workCode: project.workCode, languageCode, sourceVersion: null,
      contentHash: project.scriptureEvidenceIdentity.content.sha256,
    };
    const hash = async (json: unknown) => input.sha256(new TextEncoder().encode(canonicalFingerprintJson(json)));
    const importIdentity = await hash({
      projectId: project.projectId, packageIdentity: project.packageIdentity,
      preparedPackageSha256: expectedHash, sourceAuthority: project.sourceAuthority,
      scriptureEvidenceIdentity: project.scriptureEvidenceIdentity, generator, languageCode,
      mappingContractVersion: BRM_IMPORT_MAPPING, vocabulary: BRM_IMPORT_VOCABULARY,
      pressurePolicy: BRM_IMPORT_PRESSURE,
    });
    const chapters: ProjectionChapter[] = project.chapters.map((chapter) => ({
      artifactKey: chapter.artifactKey,
      passage: {
        bookCode: chapter.bookCode, startChapter: chapter.chapter, endChapter: chapter.chapter,
        startVerse: 1, endVerse: chapter.verseIdentities.at(-1)!,
        canonicalLabel: `${chapter.bookCode}.${chapter.chapter}.1-${chapter.bookCode}.${chapter.chapter}.${chapter.verseIdentities.at(-1)!}`,
      },
      ...generator, semanticPayload: chapter,
      steps: chapter.steps.map((step): ProjectionChapter["steps"][number] => ({
        ...step,
        preparedMetadata: extras(step, []),
        importMetadata: step.stepOrder === 1 ? {
          chapterMetadata: extras(chapter, ["steps"]),
          packageMetadata: extras(project, ["chapters"]),
          preparedPackageSha256: expectedHash,
        } : {},
      })),
    }));
    return projectNormalizedImport(chapters, witness, importIdentity, input);
  }
  // Capture caller-owned bytes/evidence before awaiting an injected hash provider.
  const bytes = new Uint8Array(input.preparedBytes);
  const manifestBytes = new Uint8Array(input.manifestBytes);
  const evidence = structuredClone(input.evidence);
  for (const [actual, expected, code] of [
    [await input.sha256(bytes), evidence.preparedPackageSha256, "PREPARED_PACKAGE_HASH_MISMATCH"],
    [await input.sha256(manifestBytes), evidence.sourceSelectionManifestSha256, "MANIFEST_HASH_MISMATCH"],
  ]) {
    if (!/^[0-9a-f]{64}$/u.test(expected!) || actual !== expected) {
      failFingerprintImport(code!, "Raw-byte identity differs from supplied verified evidence.");
    }
  }
  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch (cause) {
    failFingerprintImport("PREPARED_PACKAGE_INVALID", `Prepared bytes are not strict UTF-8 JSON: ${String(cause)}`);
  }
  preparedShape(value);
  if (value.status !== "VALID" || value.validation.errors.length !== 0) {
    failFingerprintImport("PREPARED_STATUS_NOT_VALID", "Prepared status must be VALID with zero errors.");
  }
  const result = readSourceSelectionManifest(manifestBytes);
  if (!result.manifest) throw new PreparedFingerprintImportError(result.diagnostics);
  const manifest = result.manifest;
  if (manifest.scriptureWitness.workCode !== "CUVS" ||
      manifest.scriptureWitness.languageCode !== "zh-Hans" ||
      evidence.corpusSha256 !== manifest.scriptureWitness.corpusSha256 ||
      evidence.scripture.sha256 !== evidence.corpusSha256 ||
      evidence.scripture.diagnostics.some((entry) => entry.severity === "ERROR")) {
    failFingerprintImport("CORPUS_HASH_MISMATCH", "A validated supplied CUVS corpus index is required.");
  }
  const diagnostics = [...validatePreparedFingerprintImport(value, manifest, evidence.scripture)];
  const error = (code: string, message: string) =>
    diagnostics.push(fingerprintImportDiagnostic(code, "ERROR", message));
  if (value.chapters.length !== 117) error("CHAPTER_COUNT_MISMATCH", "Exactly 117 chapters are required.");
  if (value.chapters.reduce((sum, chapter) => sum + chapter.revision.steps.length, 0) !== 485) {
    error("STEP_COUNT_MISMATCH", "Exactly 485 Steps are required.");
  }
  const passageKeys = value.chapters.map(({ passage: p }) =>
    canonicalFingerprintJson([p.bookCode, p.startChapter, p.startVerse, p.endChapter, p.endVerse]));
  if (new Set(passageKeys).size !== passageKeys.length) error("PASSAGE_DUPLICATE", "Duplicate canonical Passage.");
  if (manifest.sources.length !== 4 || value.sourceFiles.length !== 4 || evidence.sources.length !== 4 ||
      new Set(evidence.sources.map((source) => source.sourceId)).size !== 4) {
    error("SOURCE_HASH_MISMATCH", "Exactly four unique verified sources are required.");
  }
  for (const source of manifest.sources) {
    const supplied = evidence.sources.find((entry) => entry.sourceId === source.sourceId);
    const prepared = value.sourceFiles.find((entry) => entry.sourceId === source.sourceId);
    if (!supplied || supplied.fileSha256 !== source.sha256 ||
        supplied.fileName !== fileName(source.path) || !positive(supplied.byteLength) ||
        !positive(supplied.lineCount) || !prepared || prepared.path !== source.path ||
        prepared.actualSha256 !== source.sha256 || prepared.expectedSha256 !== source.sha256 ||
        prepared.byteLength !== supplied.byteLength || prepared.hashMatch !== true ||
        prepared.generatorIdentity !== source.generatorIdentity || prepared.qcState !== source.qcState ||
        prepared.artifactClass !== source.artifactClass ||
        canonicalFingerprintJson(prepared.selectedChapterRanges) !== canonicalFingerprintJson(source.include)) {
      error("SOURCE_HASH_MISMATCH", `Source evidence does not match ${source.sourceId}.`);
    }
  }
  const anomalies = evidence.scripture.emptyVerses.map((verse) => ({
    type: "EMPTY_SCRIPTURE_TEXT", ...verse, source: "SUPPLIED_CUVS_CORPUS",
  }));
  if (canonicalFingerprintJson(value.inputAnomalies) !== canonicalFingerprintJson(anomalies)) {
    error("CORPUS_HASH_MISMATCH", "Prepared anomalies differ from the validated corpus.");
  }
  for (const chapter of value.chapters) {
    const source = evidence.sources.find((entry) => entry.sourceId === chapter.source.sourceId);
    const selected = manifest.sources.find((entry) => entry.sourceId === chapter.source.sourceId);
    const start = chapter.source.sourceChapterLineStart;
    const end = chapter.source.sourceChapterLineEnd;
    if (!source || chapter.source.fileName !== source.fileName ||
        !positive(start) || !positive(end) || end < start || end > source.lineCount) {
      error("SOURCE_RANGE_INVALID", `Invalid chapter source coordinates: ${chapter.passage.canonicalLabel}.`);
    }
    let previousEnd = start - 1;
    for (const step of chapter.revision.steps) {
      const location = step.source;
      if (!positive(location.lineStart) || !positive(location.lineEnd) ||
          location.lineStart <= previousEnd || location.lineEnd < location.lineStart ||
          location.lineEnd > end || location.file !== selected?.path ||
          location.fileSha256 !== source?.fileSha256) {
        diagnostics.push(fingerprintImportDiagnostic("SOURCE_RANGE_INVALID", "ERROR", "Invalid Step source coordinates.", {
          bookCode: chapter.passage.bookCode, chapter: chapter.passage.startChapter,
          stepLabel: step.stepLabel, field: "source",
        }));
      }
      previousEnd = location.lineEnd;
    }
  }
  if (diagnostics.length) throw new PreparedFingerprintImportError(diagnostics);
  const prepared = value;
  const hash = async (json: unknown) => input.sha256(new TextEncoder().encode(canonicalFingerprintJson(json)));
  const importIdentity = await hash({
    project: prepared.project,
    preparedPackageSha256: evidence.preparedPackageSha256,
    sourceSelectionManifestSha256: evidence.sourceSelectionManifestSha256,
    parser: prepared.parser,
    mappingContractVersion: BRM_IMPORT_MAPPING,
    vocabulary: BRM_IMPORT_VOCABULARY,
    pressurePolicy: BRM_IMPORT_PRESSURE,
    corpusSha256: evidence.corpusSha256,
    sources: manifest.sources.map((source) => ({ sourceId: source.sourceId, sha256: source.sha256 })),
  });
  const chapters: ProjectionChapter[] = prepared.chapters.map((chapter) => {
    const source = evidence.sources.find((entry) => entry.sourceId === chapter.source.sourceId)!;
    return {
      artifactKey: chapter.artifact.artifactKey, passage: chapter.passage,
      generatorType: chapter.revision.generatorType, generatorIdentity: chapter.revision.generatorIdentity,
      semanticPayload: chapter,
      steps: chapter.revision.steps.map((step): ProjectionChapter["steps"][number] => ({
        ...step,
        preparedMetadata: fingerprintJson({
          canonicalRange: step.canonicalRange, generatorSelfCheck: step.generatorSelfCheck,
          originalExtension: step.extension,
          source: { ...step.source, sourceId: chapter.source.sourceId, originalSource: step.source },
          unmappedFields: extras(step, STEP_FIELDS),
        }),
        importMetadata: step.stepOrder === 1 ? {
          chapterMetadata: fingerprintJson({
            passage: chapter.passage, artifact: chapter.artifact,
            revision: extras(chapter.revision, ["steps"]), source: chapter.source,
            unmappedFields: extras(chapter, ["passage", "artifact", "revision", "source"]),
          }),
          packageMetadata: extras(prepared, ["chapters", "inputAnomalies"]),
          manifestMetadata: fingerprintJson({ sha256: evidence.sourceSelectionManifestSha256, manifest }),
          corpusMetadata: fingerprintJson({ sha256: evidence.corpusSha256, byteLength: evidence.scripture.byteLength }),
          preparedPackageSha256: evidence.preparedPackageSha256,
          sourceEvidence: fingerprintJson({
            sourceId: source.sourceId, fileName: source.fileName,
            fileSha256: source.fileSha256, byteLength: source.byteLength,
            chapterLineStart: chapter.source.sourceChapterLineStart,
            chapterLineEnd: chapter.source.sourceChapterLineEnd,
          }),
          inputAnomalies: fingerprintJson(prepared.inputAnomalies.filter((entry) =>
            entry.bookCode === chapter.passage.bookCode && entry.chapter === chapter.passage.startChapter)),
        } : {},
      })),
    };
  });
  return projectNormalizedImport(chapters, prepared.witness, importIdentity, input);
}

export async function projectNormalizedImport(
  chapters: readonly ProjectionChapter[],
  witness: Omit<FingerprintRevisionDraft["witness"], "createdAt">,
  importIdentity: string,
  input: Pick<PreparedFingerprintProjectionInput, "sha256" | "clock">,
): Promise<PreparedFingerprintProjection> {
  const hash = async (json: unknown) => input.sha256(new TextEncoder().encode(canonicalFingerprintJson(json)));
  const passageKeys = chapters.map(({ passage: p }) =>
    canonicalFingerprintJson([p.bookCode, p.startChapter, p.startVerse, p.endChapter, p.endVerse]));
  const createdAt = input.clock();
  if (!createdAt || !Number.isFinite(Date.parse(createdAt))) {
    failFingerprintImport("IMPORT_TIMESTAMP_INVALID", "Import clock must supply a real timestamp.");
  }
  const vocabulary = Object.freeze({ ...BRM_IMPORT_VOCABULARY, createdAt });
  const drafts: FingerprintRevisionDraft[] = [];
  for (const chapter of chapters) {
    const revisionSemanticHash = await hash({ chapter: chapter.semanticPayload, importIdentity });
    const steps = [];
    for (const step of chapter.steps) {
      const identity = { importIdentity, artifactKey: chapter.artifactKey,
        passage: passageKeys[drafts.length], stepOrder: step.stepOrder };
      const resolutions = [];
      for (const fieldCode of FIELDS) {
        resolutions.push({
          resolutionId: `resolution:${await hash({ ...identity, fieldCode })}`,
          fieldCode, resolutionOutcome: "UNRESOLVED_OBSERVATION" as const,
          selectedConceptCode: null, alternatives: [], proposal: null, reason: null,
          textualAnchor: null, informationLost: null, addedPremise: null, forcedFitWarning: null, extension: null,
        });
      }
      steps.push({
        stepId: `step:${await hash(identity)}`, stepLabel: step.stepLabel, stepOrder: step.stepOrder,
        sourceRange: step.sourceRange, sourceSummary: step.sourceSummary,
        actorObservation: step.actorObservation, actionObservation: step.actionObservation,
        targetObservation: step.targetObservation, resultingStateObservation: step.resultingStateObservation,
        relationOrderObservation: step.relationOrderObservation, uncertainty: null,
        multiActionPressure: false, multiParticipantPressure: false, granularityPressure: false,
        resolutions,
        extension: fingerprintJson({
          prepared: step.preparedMetadata,
          brmPreparedImport: {
            mappingContractVersion: BRM_IMPORT_MAPPING, importIdentity, revisionSemanticHash,
            pressureAssessment: BRM_IMPORT_PRESSURE,
            ...step.importMetadata,
          },
        }),
      });
    }
    drafts.push(validateFingerprintRevisionDraft({
      artifactKey: chapter.artifactKey,
      passage: {
        bookCode: chapter.passage.bookCode, startChapter: chapter.passage.startChapter,
        startVerse: chapter.passage.startVerse, endChapter: chapter.passage.endChapter,
        endVerse: chapter.passage.endVerse, canonicalLabel: chapter.passage.canonicalLabel, createdAt,
      },
      witness: {
        workCode: witness.workCode, languageCode: witness.languageCode,
        sourceVersion: witness.sourceVersion, contentHash: witness.contentHash, createdAt,
      }, vocabulary,
      parentRevisionId: null, supersedesRevisionId: null, createdAt,
      methodCode: "FP_EFFICIENT_EXTRACTION", contractVersion: BRM_IMPORT_MAPPING,
      generatorType: chapter.generatorType, generatorIdentity: chapter.generatorIdentity,
      generationStatus: "COMPLETED", usabilityJudgment: null, steps,
    }));
  }
  return Object.freeze({ importIdentity, drafts: Object.freeze(drafts) });
}

export function fingerprintRevisionSemantics(value: FingerprintRevisionDraft | FingerprintRevision): FingerprintJson {
  const p = value.passage;
  const w = value.witness;
  const v = value.vocabulary;
  return fingerprintJson({
    artifactKey: "artifactKey" in value ? value.artifactKey : value.artifact.artifactKey,
    artifactType: "artifact" in value ? value.artifact.artifactType : "PASSAGE_FINGERPRINT",
    passage: { bookCode: p.bookCode, startChapter: p.startChapter, startVerse: p.startVerse,
      endChapter: p.endChapter, endVerse: p.endVerse, canonicalLabel: p.canonicalLabel },
    witness: { workCode: w.workCode, languageCode: w.languageCode, sourceVersion: w.sourceVersion, contentHash: w.contentHash },
    vocabulary: { snapshotCode: v.snapshotCode, snapshotVersion: v.snapshotVersion, status: v.status, definition: v.definition },
    methodCode: value.methodCode, contractVersion: value.contractVersion,
    generatorType: value.generatorType, generatorIdentity: value.generatorIdentity,
    generationStatus: value.generationStatus, usabilityJudgment: value.usabilityJudgment,
    steps: value.steps,
  });
}

export function comparePreparedFingerprintSemantics(
  drafts: readonly FingerprintRevisionDraft[], stored: readonly StoredFingerprintRevision[],
): boolean {
  return drafts.length === stored.length && drafts.every((draft, index) => {
    const revision = stored[index]!.revision;
    return revision.revisionNumber === 1 && revision.parentRevisionId === null &&
      revision.supersedesRevisionId === null &&
      canonicalFingerprintJson(fingerprintRevisionSemantics(draft)) ===
        canonicalFingerprintJson(fingerprintRevisionSemantics(revision));
  });
}

export function classifyPreparedFingerprintConflict(
  drafts: readonly FingerprintRevisionDraft[],
  existing: readonly {
    readonly inputIndex: number;
    readonly revisions: readonly StoredFingerprintRevision[];
    readonly witnessConflict?: boolean;
  }[],
): "ALREADY_IMPORTED" | "PARTIAL_TARGET_HISTORY_CONFLICT" | "CORRECTED_IMPORT_REQUIRES_AUTHORIZATION" {
  if (existing.some((entry) => entry.witnessConflict || entry.revisions.length !== 1 ||
      !drafts[entry.inputIndex] ||
      !comparePreparedFingerprintSemantics([drafts[entry.inputIndex]!], entry.revisions))) {
    return "CORRECTED_IMPORT_REQUIRES_AUTHORIZATION";
  }
  return existing.length === drafts.length ? "ALREADY_IMPORTED" : "PARTIAL_TARGET_HISTORY_CONFLICT";
}
