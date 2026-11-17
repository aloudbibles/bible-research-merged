import {
  EVALUATION_ASSESSMENT_FORMAT,
  EVALUATION_ASSESSMENT_VERSION,
  validateEvaluationAssessmentDataset,
} from "../application/research/evaluationAssessmentPersistence.js";
import type {
  EvaluationAssessmentPersistenceLoadResult,
} from "../application/research/evaluationAssessmentPersistence.js";
import { validateResearchState } from "../core/research/index.js";
import type { ResearchState } from "../core/research/index.js";
import type { ResearchLoadResult } from "../application/research/researchPersistence.js";

export const RESEARCH_SNAPSHOT_FILES = Object.freeze({
  evaluationAssessment: "evaluation-assessment-dataset.v2.json",
  researchState: "research-state.json",
  proof: "snapshot-proof.json",
});

export const RESEARCH_SNAPSHOT_SOURCES = Object.freeze({
  evaluationAssessment: Object.freeze({
    databaseName: "bible-research-evaluation-assessment",
    storeName: "evaluation-assessment",
    key: "active-dataset",
  }),
  researchState: Object.freeze({
    databaseName: "bible-research-research",
    storeName: "research",
    key: "active-dataset",
  }),
});

export interface SnapshotReadCapabilities {
  readonly evaluationAssessment: {
    loadExistingOnly(): Promise<EvaluationAssessmentPersistenceLoadResult>;
  };
  readonly research: {
    loadExistingOnly(): Promise<ResearchLoadResult>;
  };
}

export type SnapshotFileSet = Readonly<Record<string, Uint8Array>>;

export type ResearchSnapshotExportResult =
  | {
      readonly status: "ready";
      readonly files: SnapshotFileSet;
      readonly evaluationCount: number;
      readonly assessmentCount: number;
      readonly researchRunCount: number;
      readonly observationCount: number;
      readonly evaluationAssessmentSha256: string;
      readonly researchStateSha256: string;
    }
  | {
      readonly status: "source-empty";
      readonly emptyStores: readonly ("evaluation-assessment" | "research")[];
    }
  | {
      readonly status: "failed";
      readonly source: "evaluation-assessment" | "research" | "repeat-read";
      readonly outcome: string;
      readonly error: string;
    };

interface ValidatedSources {
  readonly dataset: NonNullable<
    Extract<EvaluationAssessmentPersistenceLoadResult, { status: "decoded" }>["dataset"]
  >;
  readonly researchState: ResearchState;
}

interface DatasetProof {
  readonly databaseName: string;
  readonly storeName: string;
  readonly key: string;
  readonly format: string;
  readonly version: number;
  readonly evaluationCount: number;
  readonly assessmentCount: number;
  readonly byteLength: number;
  readonly sha256: string;
  readonly validationStatus: "valid";
}

interface ResearchProof {
  readonly databaseName: string;
  readonly storeName: string;
  readonly key: string;
  readonly runCount: number;
  readonly observationCount: number;
  readonly byteLength: number;
  readonly sha256: string;
  readonly validationStatus: "valid";
}

interface ResearchSnapshotProof {
  readonly format: "BRMResearchSnapshotProof";
  readonly version: 1;
  readonly evaluationAssessment: DatasetProof;
  readonly researchState: ResearchProof;
  readonly transactions: {
    readonly evaluationAssessmentMode: "readonly";
    readonly researchMode: "readonly";
  };
  readonly writesPerformed: false;
  readonly databaseUpgradePerformed: false;
  readonly objectStoreCreated: false;
  readonly result: "RESEARCH_SNAPSHOT_EXPORT_READY";
}

export async function exportResearchSnapshot(
  readers: SnapshotReadCapabilities,
  sha256: (bytes: Uint8Array) => Promise<string> = sha256Hex,
): Promise<ResearchSnapshotExportResult> {
  const first = await loadValidatedSources(readers);
  if (first.status !== "validated") return first.result;
  const firstFiles = await createFiles(first.sources, sha256);

  const second = await loadValidatedSources(readers);
  if (second.status !== "validated") return second.result;
  const secondFiles = await createFiles(second.sources, sha256);

  for (const name of Object.values(RESEARCH_SNAPSHOT_FILES)) {
    if (!equalBytes(firstFiles.files[name], secondFiles.files[name])) {
      return {
        status: "failed",
        source: "repeat-read",
        outcome: "read-failure",
        error: `IndexedDB source changed between deterministic reads (${name}).`,
      };
    }
  }

  return {
    status: "ready",
    files: firstFiles.files,
    evaluationCount: firstFiles.evaluationCount,
    assessmentCount: firstFiles.assessmentCount,
    researchRunCount: firstFiles.researchRunCount,
    observationCount: firstFiles.observationCount,
    evaluationAssessmentSha256: firstFiles.evaluationAssessmentSha256,
    researchStateSha256: firstFiles.researchStateSha256,
  };
}

export async function exportAndPublishResearchSnapshot(
  readers: SnapshotReadCapabilities,
  publish: (files: SnapshotFileSet) => Promise<void>,
  sha256: (bytes: Uint8Array) => Promise<string> = sha256Hex,
): Promise<ResearchSnapshotExportResult> {
  const result = await exportResearchSnapshot(readers, sha256);
  if (result.status === "ready") await publish(result.files);
  return result;
}

async function loadValidatedSources(
  readers: SnapshotReadCapabilities,
): Promise<
  | { readonly status: "validated"; readonly sources: ValidatedSources }
  | { readonly status: "result"; readonly result: Exclude<ResearchSnapshotExportResult, { status: "ready" }> }
> {
  const [datasetLoad, researchLoad] = await Promise.all([
    readers.evaluationAssessment.loadExistingOnly(),
    readers.research.loadExistingOnly(),
  ]);
  if (datasetLoad.status === "no-data" || researchLoad.status === "no-data") {
    const emptyStores: ("evaluation-assessment" | "research")[] = [];
    if (datasetLoad.status === "no-data") emptyStores.push("evaluation-assessment");
    if (researchLoad.status === "no-data") emptyStores.push("research");
    return { status: "result", result: { status: "source-empty", emptyStores } };
  }

  if (datasetLoad.status !== "decoded") {
    return {
      status: "result",
      result: {
        status: "failed",
        source: "evaluation-assessment",
        outcome: datasetLoad.status,
        error: datasetLoad.error,
      },
    };
  }
  if (researchLoad.status !== "loaded-empty" && researchLoad.status !== "loaded-non-empty") {
    return {
      status: "result",
      result: {
        status: "failed",
        source: "research",
        outcome: researchLoad.status,
        error: researchLoad.error,
      },
    };
  }
  if (
    datasetLoad.dataset.format !== EVALUATION_ASSESSMENT_FORMAT ||
    datasetLoad.dataset.version !== EVALUATION_ASSESSMENT_VERSION
  ) {
    return {
      status: "result",
      result: {
        status: "failed",
        source: "evaluation-assessment",
        outcome: "unsupported-format",
        error: `Expected ${EVALUATION_ASSESSMENT_FORMAT} version ${EVALUATION_ASSESSMENT_VERSION}.`,
      },
    };
  }

  const researchValidation = validateResearchState(researchLoad.state);
  if (!researchValidation.valid) {
    return {
      status: "result",
      result: {
        status: "failed",
        source: "research",
        outcome: "malformed-or-invalid",
        error: researchValidation.error,
      },
    };
  }
  const datasetValidation = validateEvaluationAssessmentDataset(
    datasetLoad.dataset,
    researchValidation.value,
  );
  if (!datasetValidation.valid) {
    return {
      status: "result",
      result: {
        status: "failed",
        source: "evaluation-assessment",
        outcome: "malformed-or-invalid",
        error: datasetValidation.error,
      },
    };
  }
  return {
    status: "validated",
    sources: {
      dataset: datasetValidation.value,
      researchState: researchValidation.value,
    },
  };
}

async function createFiles(
  sources: ValidatedSources,
  sha256: (bytes: Uint8Array) => Promise<string>,
): Promise<{
  readonly files: SnapshotFileSet;
  readonly evaluationCount: number;
  readonly assessmentCount: number;
  readonly researchRunCount: number;
  readonly observationCount: number;
  readonly evaluationAssessmentSha256: string;
  readonly researchStateSha256: string;
}> {
  const datasetBytes = jsonBytes(sources.dataset);
  const researchBytes = jsonBytes(sources.researchState);
  const [datasetHash, researchHash] = await Promise.all([
    sha256(datasetBytes),
    sha256(researchBytes),
  ]);
  const proof: ResearchSnapshotProof = {
    format: "BRMResearchSnapshotProof",
    version: 1,
    evaluationAssessment: {
      ...RESEARCH_SNAPSHOT_SOURCES.evaluationAssessment,
      format: sources.dataset.format,
      version: sources.dataset.version,
      evaluationCount: sources.dataset.evaluations.length,
      assessmentCount: sources.dataset.assessments.length,
      byteLength: datasetBytes.byteLength,
      sha256: datasetHash,
      validationStatus: "valid",
    },
    researchState: {
      ...RESEARCH_SNAPSHOT_SOURCES.researchState,
      runCount: sources.researchState.runs.length,
      observationCount: sources.researchState.observations.length,
      byteLength: researchBytes.byteLength,
      sha256: researchHash,
      validationStatus: "valid",
    },
    transactions: {
      evaluationAssessmentMode: "readonly",
      researchMode: "readonly",
    },
    writesPerformed: false,
    databaseUpgradePerformed: false,
    objectStoreCreated: false,
    result: "RESEARCH_SNAPSHOT_EXPORT_READY",
  };
  const files: SnapshotFileSet = Object.freeze({
    [RESEARCH_SNAPSHOT_FILES.evaluationAssessment]: datasetBytes,
    [RESEARCH_SNAPSHOT_FILES.researchState]: researchBytes,
    [RESEARCH_SNAPSHOT_FILES.proof]: jsonBytes(proof),
  });
  return {
    files,
    evaluationCount: sources.dataset.evaluations.length,
    assessmentCount: sources.dataset.assessments.length,
    researchRunCount: sources.researchState.runs.length,
    observationCount: sources.researchState.observations.length,
    evaluationAssessmentSha256: datasetHash,
    researchStateSha256: researchHash,
  };
}

function jsonBytes(value: unknown): Uint8Array {
  return new TextEncoder().encode(`${stableStringify(value)}\n`);
}

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(",")}]`;
  }
  if (typeof value === "object" && value !== null) {
    const record = value as Record<string, unknown>;
    const entries = Object.keys(record)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`);
    return `{${entries.join(",")}}`;
  }
  const encoded = JSON.stringify(value);
  if (encoded === undefined) throw new Error("Snapshot contains a non-JSON value.");
  return encoded;
}

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", Uint8Array.from(bytes).buffer);
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

function equalBytes(left: Uint8Array | undefined, right: Uint8Array | undefined): boolean {
  if (left === undefined || right === undefined || left.byteLength !== right.byteLength) {
    return false;
  }
  return left.every((byte, index) => byte === right[index]);
}
