import {
  EVALUATION_ASSESSMENT_FORMAT,
  EVALUATION_ASSESSMENT_VERSION,
  decodeEvaluationAssessmentDataset,
  validateEvaluationAssessmentDataset,
  validateEvaluationAssessmentDatasetEvolution,
} from "../application/research/evaluationAssessmentPersistence.js";
import type {
  EvaluationAssessmentDataset,
  EvaluationAssessmentPersistenceLoadResult,
  EvaluationAssessmentPersistencePort,
  EvaluationAssessmentPersistenceSaveResult,
} from "../application/research/evaluationAssessmentPersistence.js";
import { ResearchHistoryReadService } from "../application/research/ResearchHistoryReadService.js";
import type {
  ResearchLoadResult,
  ResearchPersistencePort,
  ResearchSaveResult,
} from "../application/research/researchPersistence.js";
import {
  validateResearchState,
} from "../core/research/index.js";
import type { ResearchState } from "../core/research/index.js";
import {
  P3_ASSESSMENT_ID,
  P3_EVALUATION_ID,
  P3_QUESTION_HINT_IDS,
  P3_RESEARCH_RUN_ID,
  P3_VALIDATED_RESULT_SHA256,
  canonicalJson,
  validateBRMScriptureQuestionHint,
} from "../../scripts/research/p3QuestionHintImport.js";

export const P3_FIRST_DATASET_APPLY_FILES = Object.freeze({
  proof: "apply-proof.json",
  summary: "apply-summary.md",
});

export interface P3ApplyFileHandle {
  readonly kind?: "file" | "directory";
  getFile(): Promise<Blob>;
  createWritable(): Promise<{
    write(data: Uint8Array): Promise<void>;
    close(): Promise<void>;
  }>;
}

export interface P3ApplyDirectoryHandle {
  readonly kind?: "file" | "directory";
  getDirectoryHandle(
    name: string,
    options?: { readonly create?: boolean },
  ): Promise<P3ApplyDirectoryHandle>;
  getFileHandle(
    name: string,
    options?: { readonly create?: boolean },
  ): Promise<P3ApplyFileHandle>;
}

export interface P3FirstDatasetApplyInputs {
  readonly researchStateInitial: unknown;
  readonly evaluationAssessmentInitial: unknown;
  readonly bootstrapProof: unknown;
  readonly evaluationAssessmentCandidate: unknown;
  readonly questionHints: unknown;
  readonly importProof: unknown;
  readonly importSummary: string;
  readonly sliceCAcceptance: unknown;
}

export interface P3FirstDatasetApplyPersistence {
  readonly research: ResearchPersistencePort & {
    loadExistingOnly(): Promise<ResearchLoadResult>;
  };
  readonly evaluationAssessment: EvaluationAssessmentPersistencePort & {
    loadExistingOnly(): Promise<EvaluationAssessmentPersistenceLoadResult>;
  };
}

export type P3FirstDatasetApplyPersistenceFactory =
  () => P3FirstDatasetApplyPersistence;

export type P3FirstDatasetApplyResult =
  | {
      readonly status: "complete";
      readonly result:
        | "P3_FIRST_DATASET_APPLIED"
        | "P3_FIRST_DATASET_ALREADY_APPLIED";
      readonly proof: P3FirstDatasetApplyProof;
      readonly summary: string;
    }
  | {
      readonly status: "blocked";
      readonly code: string;
      readonly error: string;
    };

type StartingState = "CASE_A" | "CASE_B" | "CASE_C";

export interface P3FirstDatasetApplyProof {
  readonly format: "BRMP3FirstDatasetApplyProof";
  readonly version: 1;
  readonly startingState: StartingState;
  readonly researchWrite: {
    readonly attempted: boolean;
    readonly acknowledged: boolean;
    readonly uncertainResolvedByReload: boolean;
  };
  readonly evaluationAssessmentWrite: {
    readonly attempted: boolean;
    readonly acknowledged: boolean;
    readonly uncertainResolvedByReload: boolean;
  };
  readonly reopen: {
    readonly researchValid: true;
    readonly researchExact: true;
    readonly evaluationAssessmentValid: true;
    readonly evaluationAssessmentExact: true;
    readonly readServiceValid: true;
  };
  readonly counts: {
    readonly researchRuns: 1;
    readonly observations: 0;
    readonly evaluations: 1;
    readonly assessments: 1;
    readonly questionHintResults: 2;
  };
  readonly identities: {
    readonly researchRunId: typeof P3_RESEARCH_RUN_ID;
    readonly evaluationId: typeof P3_EVALUATION_ID;
    readonly assessmentId: typeof P3_ASSESSMENT_ID;
    readonly questionHintIds: readonly string[];
  };
  readonly secondExecution: {
    readonly result: "P3_FIRST_DATASET_ALREADY_APPLIED";
    readonly writesPerformed: 0;
  };
  readonly productionBundleApplyExposed: false;
  readonly modelExecuted: false;
  readonly uiImplemented: false;
  readonly p1Imported: false;
  readonly p2Imported: false;
  readonly result:
    | "P3_FIRST_DATASET_APPLIED"
    | "P3_FIRST_DATASET_ALREADY_APPLIED";
}

export interface ValidatedInputs {
  readonly researchState: ResearchState;
  readonly initialDataset: EvaluationAssessmentDataset;
  readonly candidateDataset: EvaluationAssessmentDataset;
}

type CurrentCase =
  | { readonly status: "classified"; readonly value: StartingState }
  | { readonly status: "conflict"; readonly error: string };

export type P3FirstDatasetApplyOutputState = "none" | "previously-published";

export async function readP3FirstDatasetApplyInputs(
  root: P3ApplyDirectoryHandle,
): Promise<P3FirstDatasetApplyInputs> {
  requireDirectory(root, "Selected repository root");
  const packageJson = await readJsonFromRoot(root, ["package.json"]);
  if (
    !isRecord(packageJson) ||
    packageJson.name !== "bible-research" ||
    !isRecord(packageJson.scripts) ||
    !Object.hasOwn(packageJson.scripts, "research:import-p3-question-hints")
  ) {
    throw new Error("The selected directory is not the expected Bible Research Workbench repository.");
  }

  const [
    researchStateInitial,
    evaluationAssessmentInitial,
    bootstrapProof,
    evaluationAssessmentCandidate,
    questionHints,
    importProof,
    importSummary,
    sliceCAcceptance,
  ] = await Promise.all([
    readJsonFromLocalOutput(root, ["research-bootstrap", "p3", "research-state.initial.json"]),
    readJsonFromLocalOutput(root, ["research-bootstrap", "p3", "evaluation-assessment-dataset.initial.json"]),
    readJsonFromLocalOutput(root, ["research-bootstrap", "p3", "bootstrap-proof.json"]),
    readJsonFromLocalOutput(root, ["research-import", "p3", "evaluation-assessment-candidate.json"]),
    readJsonFromLocalOutput(root, ["research-import", "p3", "question-hints.json"]),
    readJsonFromLocalOutput(root, ["research-import", "p3", "import-proof.json"]),
    readTextFromLocalOutput(root, ["research-import", "p3", "import-summary.md"]),
    readJsonFromLocalOutput(root, ["fingerprint-analysis", "p3-gca-db-v1", "slice-c-acceptance.json"]),
  ]);
  return {
    researchStateInitial,
    evaluationAssessmentInitial,
    bootstrapProof,
    evaluationAssessmentCandidate,
    questionHints,
    importProof,
    importSummary,
    sliceCAcceptance,
  };
}

export async function inspectP3FirstDatasetApplyOutputs(
  root: P3ApplyDirectoryHandle,
): Promise<P3FirstDatasetApplyOutputState> {
  const directory = await getLocalOutputDirectory(root, ["research-import", "p3"]);
  const proofBytes = await readOptionalOutput(directory, P3_FIRST_DATASET_APPLY_FILES.proof);
  const summaryBytes = await readOptionalOutput(directory, P3_FIRST_DATASET_APPLY_FILES.summary);
  if (proofBytes === null && summaryBytes === null) return "none";
  if (proofBytes === null || summaryBytes === null) {
    throw new Error("P3 Apply proof outputs are incomplete; existing files were preserved.");
  }

  const proof = parseJsonBytes(proofBytes, P3_FIRST_DATASET_APPLY_FILES.proof);
  const summary = new TextDecoder("utf-8", { fatal: true }).decode(summaryBytes);
  if (
    !isRecord(proof) ||
    proof.format !== "BRMP3FirstDatasetApplyProof" ||
    proof.version !== 1 ||
    (proof.result !== "P3_FIRST_DATASET_APPLIED" &&
      proof.result !== "P3_FIRST_DATASET_ALREADY_APPLIED") ||
    !summary.includes(proof.result)
  ) {
    throw new Error("Existing P3 Apply proof files are malformed or unrelated; existing files were preserved.");
  }
  return "previously-published";
}

export async function applyP3FirstDataset(
  inputs: P3FirstDatasetApplyInputs,
  createPersistence: P3FirstDatasetApplyPersistenceFactory,
  allowWrites = true,
): Promise<P3FirstDatasetApplyResult> {
  return runP3FirstDatasetApply(inputs, createPersistence, allowWrites, true);
}

async function runP3FirstDatasetApply(
  inputs: P3FirstDatasetApplyInputs,
  createPersistence: P3FirstDatasetApplyPersistenceFactory,
  allowWrites: boolean,
  verifySecondExecution: boolean,
): Promise<P3FirstDatasetApplyResult> {
  let validated: ValidatedInputs;
  try {
    validated = validateP3FirstDatasetApplyInputs(inputs);
  } catch (error) {
    return blocked(
      "P3_FIRST_DATASET_PREWRITE_VALIDATION_FAILED",
      errorMessage(error),
    );
  }

  const initialCase = await classifyCurrentCase(createPersistence, validated);
  if (initialCase.status === "conflict") {
    return blocked("P3_FIRST_DATASET_APPLY_CONFLICT", initialCase.error);
  }
  if (!allowWrites && initialCase.value !== "CASE_C") {
    return blocked(
      "P3_FIRST_DATASET_APPLY_CONFLICT",
      "Existing Apply outputs prohibit a new persistence write unless the exact P3 dataset is already applied.",
    );
  }

  let researchWrite = emptyWriteProof();
  let evaluationAssessmentWrite = emptyWriteProof();
  if (initialCase.value !== "CASE_C") {
    const persistence = createPersistence();
    if (initialCase.value === "CASE_A") {
      const result = await saveResearch(
        persistence.research,
        validated.researchState,
        createPersistence,
      );
      if (isBlockedApplyResult(result)) return result;
      researchWrite = result;
    }

    const researchReopen = await reopenResearch(createPersistence, validated);
    if (!researchReopen.valid) {
      return blocked("P3_RESEARCH_REOPEN_FAILED", researchReopen.error);
    }

    const latestDataset = await loadExistingDataset(createPersistence, validated);
    if (latestDataset.status === "conflict") {
      return blocked("P3_FIRST_DATASET_APPLY_CONFLICT", latestDataset.error);
    }
    if (latestDataset.status === "no-data") {
      const result = await saveEvaluationAssessment(
        persistence.evaluationAssessment,
        validated.candidateDataset,
        validated.researchState,
        createPersistence,
      );
      if (isBlockedApplyResult(result)) return result;
      evaluationAssessmentWrite = result;
    }
  }

  const reopened = await proveFullReopen(createPersistence, validated);
  if (reopened.status === "failed") {
    return blocked("P3_FIRST_DATASET_REOPEN_FAILED", reopened.error);
  }

  let secondExecutionResult: P3FirstDatasetApplyProof["secondExecution"]["result"];
  if (verifySecondExecution) {
    const secondExecution = await runP3FirstDatasetApply(
      inputs,
      createPersistence,
      false,
      false,
    );
    if (
      secondExecution.status !== "complete" ||
      secondExecution.result !== "P3_FIRST_DATASET_ALREADY_APPLIED" ||
      secondExecution.proof.researchWrite.attempted ||
      secondExecution.proof.evaluationAssessmentWrite.attempted
    ) {
      return blocked(
        "P3_FIRST_DATASET_SECOND_EXECUTION_FAILED",
        secondExecution.status === "blocked"
          ? secondExecution.error
          : "The second complete Apply execution was not an exact zero-write idempotent run.",
      );
    }
    secondExecutionResult = secondExecution.result;
  } else {
    const secondClassification = await classifyCurrentCase(createPersistence, validated);
    if (
      secondClassification.status !== "classified" ||
      secondClassification.value !== "CASE_C"
    ) {
      return blocked(
        "P3_FIRST_DATASET_SECOND_EXECUTION_FAILED",
        secondClassification.status === "conflict"
          ? secondClassification.error
          : "A second read-only classification did not find the exact applied P3 dataset.",
      );
    }
    secondExecutionResult = "P3_FIRST_DATASET_ALREADY_APPLIED";
  }

  const result: P3FirstDatasetApplyProof["result"] =
    initialCase.value === "CASE_C"
      ? "P3_FIRST_DATASET_ALREADY_APPLIED"
      : "P3_FIRST_DATASET_APPLIED";
  const proof: P3FirstDatasetApplyProof = Object.freeze({
    format: "BRMP3FirstDatasetApplyProof",
    version: 1,
    startingState: initialCase.value,
    researchWrite,
    evaluationAssessmentWrite,
    reopen: {
      researchValid: true,
      researchExact: true,
      evaluationAssessmentValid: true,
      evaluationAssessmentExact: true,
      readServiceValid: true,
    } as const,
    counts: {
      researchRuns: 1,
      observations: 0,
      evaluations: 1,
      assessments: 1,
      questionHintResults: 2,
    } as const,
    identities: {
      researchRunId: P3_RESEARCH_RUN_ID,
      evaluationId: P3_EVALUATION_ID,
      assessmentId: P3_ASSESSMENT_ID,
      questionHintIds: P3_QUESTION_HINT_IDS,
    } as const,
    secondExecution: {
      result: secondExecutionResult,
      writesPerformed: 0,
    },
    productionBundleApplyExposed: false,
    modelExecuted: false,
    uiImplemented: false,
    p1Imported: false,
    p2Imported: false,
    result,
  } as const);
  return {
    status: "complete",
    result,
    proof,
    summary: createApplySummary(proof),
  };
}

export async function publishP3FirstDatasetApplyProof(
  root: P3ApplyDirectoryHandle,
  proof: P3FirstDatasetApplyProof,
  summary: string,
): Promise<void> {
  const directory = await getLocalOutputDirectory(root, ["research-import", "p3"]);
  const existingProof = await readOptionalOutput(directory, P3_FIRST_DATASET_APPLY_FILES.proof);
  const existingSummary = await readOptionalOutput(directory, P3_FIRST_DATASET_APPLY_FILES.summary);
  if (existingProof !== null || existingSummary !== null) {
    if (existingProof !== null && existingSummary !== null) return;
    throw new Error("P3 Apply proof outputs are incomplete; existing files were preserved.");
  }

  const files: Readonly<Record<string, Uint8Array>> = {
    [P3_FIRST_DATASET_APPLY_FILES.proof]: encodeJson(proof),
    [P3_FIRST_DATASET_APPLY_FILES.summary]: new TextEncoder().encode(summary),
  };
  for (const name of Object.values(P3_FIRST_DATASET_APPLY_FILES)) {
    const handle = await directory.getFileHandle(name, { create: true });
    requireFile(handle, name);
    const writer = await handle.createWritable();
    try {
      await writer.write(files[name]!);
      await writer.close();
    } catch (error) {
      throw new Error(`Could not publish ${name}: ${errorMessage(error)}`);
    }
  }
}

export function validateP3FirstDatasetApplyInputs(
  inputs: P3FirstDatasetApplyInputs,
): ValidatedInputs {
  const research = validateResearchState(inputs.researchStateInitial);
  if (!research.valid) throw new Error(`Initial ResearchState is invalid: ${research.error}`);
  if (
    research.value.runs.length !== 1 ||
    research.value.runs[0]?.id !== P3_RESEARCH_RUN_ID ||
    research.value.observations.length !== 0
  ) {
    throw new Error("Initial ResearchState must contain exactly the P3 ResearchRun and zero observations.");
  }

  const initialDecoded = decodeEvaluationAssessmentDataset(inputs.evaluationAssessmentInitial);
  if (!initialDecoded.valid || initialDecoded.value.version !== EVALUATION_ASSESSMENT_VERSION) {
    throw new Error("Initial Evaluation/Assessment dataset must be a valid version-2 dataset.");
  }
  const initial = validateEvaluationAssessmentDataset(initialDecoded.value, research.value);
  if (
    !initial.valid ||
    initial.value.evaluations.length !== 0 ||
    initial.value.assessments.length !== 0
  ) {
    throw new Error(
      initial.valid
        ? "Initial Evaluation/Assessment dataset must be empty."
        : `Initial Evaluation/Assessment dataset is invalid: ${initial.error}`,
    );
  }

  assertBootstrapProof(inputs.bootstrapProof);
  assertImportProof(inputs.importProof);
  assertSliceCAcceptance(inputs.sliceCAcceptance);
  const expectedSummaryLines = [
    "- Result: P3_QUESTION_HINT_IMPORT_DRY_RUN_READY",
    `- Source validated-result SHA-256: ${P3_VALIDATED_RESULT_SHA256}`,
    "- Existing dataset: BibleResearchEvaluationAssessment v2 (0 Evaluations, 0 Assessments)",
    "- Candidate dataset: 1 Evaluations, 1 Assessments",
    "- Added: 1 Evaluation, 1 Assessment, 2 results",
    `- Question–Hint IDs: ${P3_QUESTION_HINT_IDS.join(", ")}`,
    `- Evaluation ID: ${P3_EVALUATION_ID}`,
    `- Assessment ID: ${P3_ASSESSMENT_ID}`,
    "- Formal closure and completed Assessment: validated",
    "- Existing records and order: preserved",
    "- Production persistence / IndexedDB write: none",
    "- Model execution: none",
    "- UI and P1/P2 import: not included",
  ];
  if (expectedSummaryLines.some((line) => !inputs.importSummary.includes(line))) {
    throw new Error("P3 import summary does not report the validated dry-run result.");
  }

  const candidateDecoded = decodeEvaluationAssessmentDataset(inputs.evaluationAssessmentCandidate);
  if (!candidateDecoded.valid || candidateDecoded.value.version !== EVALUATION_ASSESSMENT_VERSION) {
    throw new Error("P3 candidate must be a valid version-2 Evaluation/Assessment dataset.");
  }
  const candidate = validateEvaluationAssessmentDataset(candidateDecoded.value, research.value);
  if (!candidate.valid) throw new Error(`P3 candidate is invalid: ${candidate.error}`);
  const evolution = validateEvaluationAssessmentDatasetEvolution(
    initial.value,
    candidate.value,
    research.value,
  );
  if (!evolution.valid) throw new Error(`P3 candidate evolution is invalid: ${evolution.error}`);
  assertExpectedCandidate(evolution.value, inputs.questionHints);

  return {
    researchState: research.value,
    initialDataset: initial.value,
    candidateDataset: evolution.value,
  };
}

async function classifyCurrentCase(
  createPersistence: P3FirstDatasetApplyPersistenceFactory,
  inputs: ValidatedInputs,
): Promise<CurrentCase> {
  const persistence = createPersistence();
  let research: ResearchLoadResult;
  let dataset: EvaluationAssessmentPersistenceLoadResult;
  try {
    [research, dataset] = await Promise.all([
      persistence.research.loadExistingOnly(),
      persistence.evaluationAssessment.loadExistingOnly(),
    ]);
  } catch (error) {
    return { status: "conflict", error: `Authoritative-state read failed: ${errorMessage(error)}` };
  }

  if (research.status === "no-data") {
    return dataset.status === "no-data"
      ? { status: "classified", value: "CASE_A" }
      : {
          status: "conflict",
          error: "Evaluation/Assessment data exists while Research is no-data.",
        };
  }
  if (!isResearchLoadSuccess(research)) {
    return {
      status: "conflict",
      error: `Research state is not readable: ${research.error}`,
    };
  }
  if (dataset.status !== "no-data" && dataset.status !== "decoded") {
    return { status: "conflict", error: `Evaluation/Assessment state is not readable: ${dataset.error}` };
  }
  const currentResearch = validateResearchState(research.state);
  if (!currentResearch.valid) {
    return { status: "conflict", error: `Current ResearchState is invalid: ${currentResearch.error}` };
  }
  if (canonicalJson(currentResearch.value) !== canonicalJson(inputs.researchState)) {
    return { status: "conflict", error: "Current ResearchState differs from the exact initial P3 state." };
  }
  if (dataset.status === "no-data") {
    return { status: "classified", value: "CASE_B" };
  }
  if (
    dataset.dataset.version !== EVALUATION_ASSESSMENT_VERSION
  ) {
    return { status: "conflict", error: "Current Evaluation/Assessment dataset is not version 2." };
  }
  const currentDataset = validateEvaluationAssessmentDataset(
    dataset.dataset,
    currentResearch.value,
  );
  if (!currentDataset.valid) {
    return { status: "conflict", error: `Current Evaluation/Assessment dataset is invalid: ${currentDataset.error}` };
  }
  if (canonicalJson(currentDataset.value) !== canonicalJson(inputs.candidateDataset)) {
    return { status: "conflict", error: "Current Evaluation/Assessment dataset differs from the exact P3 candidate." };
  }
  return { status: "classified", value: "CASE_C" };
}

function isResearchLoadSuccess(
  result: ResearchLoadResult,
): result is Extract<ResearchLoadResult, { status: "loaded-empty" | "loaded-non-empty" }> {
  return result.status === "loaded-empty" || result.status === "loaded-non-empty";
}

async function saveResearch(
  persistence: P3FirstDatasetApplyPersistence["research"],
  state: ResearchState,
  createPersistence: P3FirstDatasetApplyPersistenceFactory,
): Promise<P3FirstDatasetApplyProof["researchWrite"] | Extract<P3FirstDatasetApplyResult, { status: "blocked" }>> {
  let result: ResearchSaveResult | undefined;
  let thrown: unknown;
  try {
    result = await persistence.save(state);
  } catch (error) {
    thrown = error;
  }
  if (result?.status === "saved") {
    return { attempted: true, acknowledged: true, uncertainResolvedByReload: false };
  }
  if (result?.status === "failed" && result.certainty === "not-committed") {
    return blocked("P3_RESEARCH_WRITE_NOT_COMMITTED", result.error);
  }
  const resolution = await reopenResearch(createPersistence, {
    researchState: state,
  });
  if (!resolution.valid) {
    return blocked(
      "P3_RESEARCH_WRITE_UNCERTAIN",
      `Research write outcome was uncertain${thrown === undefined ? "" : ` (${errorMessage(thrown)})`}; exact reload failed: ${resolution.error}`,
    );
  }
  return { attempted: true, acknowledged: false, uncertainResolvedByReload: true };
}

async function reopenResearch(
  createPersistence: P3FirstDatasetApplyPersistenceFactory,
  inputs: Pick<ValidatedInputs, "researchState">,
): Promise<{ readonly valid: true } | { readonly valid: false; readonly error: string }> {
  let result: ResearchLoadResult;
  try {
    result = await createPersistence().research.loadExistingOnly();
  } catch (error) {
    return { valid: false, error: errorMessage(error) };
  }
  if (!isResearchLoadSuccess(result)) {
    return {
      valid: false,
      error: result.status === "no-data"
        ? "Research reload returned no-data."
        : result.error,
    };
  }
  const state = validateResearchState(result.state);
  if (!state.valid) return { valid: false, error: `Research reload is invalid: ${state.error}` };
  if (
    canonicalJson(state.value) !== canonicalJson(inputs.researchState) ||
    state.value.runs.length !== 1 ||
    state.value.observations.length !== 0 ||
    state.value.runs[0]?.id !== P3_RESEARCH_RUN_ID
  ) {
    return { valid: false, error: "Research reload is not deeply equal to the exact P3 initial state." };
  }
  return { valid: true };
}

async function loadExistingDataset(
  createPersistence: P3FirstDatasetApplyPersistenceFactory,
  inputs: ValidatedInputs,
): Promise<
  | { readonly status: "no-data" }
  | { readonly status: "candidate" }
  | { readonly status: "conflict"; readonly error: string }
> {
  let result: EvaluationAssessmentPersistenceLoadResult;
  try {
    result = await createPersistence().evaluationAssessment.loadExistingOnly();
  } catch (error) {
    return { status: "conflict", error: `Evaluation/Assessment read failed: ${errorMessage(error)}` };
  }
  if (result.status === "no-data") return { status: "no-data" };
  if (result.status !== "decoded") {
    return { status: "conflict", error: `Evaluation/Assessment state is not readable: ${result.error}` };
  }
  const validated = validateEvaluationAssessmentDataset(result.dataset, inputs.researchState);
  if (
    validated.valid &&
    validated.value.version === EVALUATION_ASSESSMENT_VERSION &&
    canonicalJson(validated.value) === canonicalJson(inputs.candidateDataset)
  ) {
    return { status: "candidate" };
  }
  return {
    status: "conflict",
    error: validated.valid
      ? "Evaluation/Assessment state changed to a dataset other than the exact P3 candidate."
      : `Evaluation/Assessment state is invalid: ${validated.error}`,
  };
}

async function saveEvaluationAssessment(
  persistence: P3FirstDatasetApplyPersistence["evaluationAssessment"],
  dataset: EvaluationAssessmentDataset,
  researchState: ResearchState,
  createPersistence: P3FirstDatasetApplyPersistenceFactory,
): Promise<P3FirstDatasetApplyProof["evaluationAssessmentWrite"] | Extract<P3FirstDatasetApplyResult, { status: "blocked" }>> {
  let result: EvaluationAssessmentPersistenceSaveResult | undefined;
  let thrown: unknown;
  try {
    result = await persistence.save(dataset, researchState);
  } catch (error) {
    thrown = error;
  }
  if (result?.status === "acknowledged") {
    return { attempted: true, acknowledged: true, uncertainResolvedByReload: false };
  }
  if (result?.status === "known-non-commit") {
    return blocked("P3_EVALUATION_ASSESSMENT_WRITE_NOT_COMMITTED", result.error);
  }
  let reloaded: EvaluationAssessmentPersistenceLoadResult;
  try {
    reloaded = await createPersistence().evaluationAssessment.loadExistingOnly();
  } catch (error) {
    return blocked(
      "P3_EVALUATION_ASSESSMENT_WRITE_UNCERTAIN",
      `Evaluation/Assessment write outcome was uncertain${thrown === undefined ? "" : ` (${errorMessage(thrown)})`}; reload failed: ${errorMessage(error)}`,
    );
  }
  if (
    reloaded.status !== "decoded" ||
    reloaded.dataset.version !== EVALUATION_ASSESSMENT_VERSION
  ) {
    return blocked(
      "P3_EVALUATION_ASSESSMENT_WRITE_UNCERTAIN",
      `Evaluation/Assessment write outcome was uncertain${thrown === undefined ? "" : ` (${errorMessage(thrown)})`}; reload was ${reloaded.status}.`,
    );
  }
  const validated = validateEvaluationAssessmentDataset(reloaded.dataset, researchState);
  if (!validated.valid || canonicalJson(validated.value) !== canonicalJson(dataset)) {
    return blocked(
      "P3_EVALUATION_ASSESSMENT_WRITE_UNCERTAIN",
      "Evaluation/Assessment write outcome was uncertain and fresh reload did not prove exact candidate equality.",
    );
  }
  return { attempted: true, acknowledged: false, uncertainResolvedByReload: true };
}

async function proveFullReopen(
  createPersistence: P3FirstDatasetApplyPersistenceFactory,
  inputs: ValidatedInputs,
): Promise<{ readonly status: "valid" } | { readonly status: "failed"; readonly error: string }> {
  const persistence = createPersistence();
  let researchLoad: ResearchLoadResult;
  let datasetLoad: EvaluationAssessmentPersistenceLoadResult;
  try {
    [researchLoad, datasetLoad] = await Promise.all([
      persistence.research.loadExistingOnly(),
      persistence.evaluationAssessment.loadExistingOnly(),
    ]);
  } catch (error) {
    return { status: "failed", error: `Fresh-instance store reload failed: ${errorMessage(error)}` };
  }
  if (!isResearchLoadSuccess(researchLoad)) {
    return {
      status: "failed",
      error: researchLoad.status === "no-data"
        ? "Fresh Research instance returned no-data."
        : researchLoad.error,
    };
  }
  const research = validateResearchState(researchLoad.state);
  if (!research.valid || canonicalJson(research.value) !== canonicalJson(inputs.researchState)) {
    return {
      status: "failed",
      error: research.valid ? "Fresh Research instance did not reload the exact P3 ResearchState." : research.error,
    };
  }
  if (
    datasetLoad.status !== "decoded" ||
    datasetLoad.dataset.version !== EVALUATION_ASSESSMENT_VERSION
  ) {
    return {
      status: "failed",
      error: datasetLoad.status === "decoded"
        ? "Fresh Evaluation/Assessment instance did not reload version 2."
        : `Fresh Evaluation/Assessment instance returned ${datasetLoad.status}.`,
    };
  }
  const dataset = validateEvaluationAssessmentDataset(datasetLoad.dataset, research.value);
  if (
    !dataset.valid ||
    canonicalJson(dataset.value) !== canonicalJson(inputs.candidateDataset)
  ) {
    return {
      status: "failed",
      error: dataset.valid
        ? "Fresh Evaluation/Assessment instance did not reload the exact candidate."
        : dataset.error,
    };
  }
  if (!validateExpectedRetainedContent(dataset.value)) {
    return { status: "failed", error: "Fresh reopen did not retain the required P3 result and Assessment content." };
  }

  const readService = new ResearchHistoryReadService(
    createPersistence().evaluationAssessment,
  );
  const read = await readService.reload(research.value);
  const view = readService.getSnapshot();
  const evaluation = view.evaluations.find((item) => item.id === P3_EVALUATION_ID);
  const assessment = view.assessments.find((item) => item.id === P3_ASSESSMENT_ID);
  if (
    read.status !== "loaded" ||
    view.status !== "ready" ||
    evaluation?.formalClosure === undefined ||
    evaluation.outcomePackage === null ||
    assessment?.completion?.status !== "completed" ||
    canonicalJson(assessment.evaluationBasis.evaluations[0]?.resultLocalIds) !==
      canonicalJson(P3_QUESTION_HINT_IDS) ||
    evaluation.executionHistory.results.length !== 2 ||
    canonicalJson(evaluation.executionHistory.results.map((item) => item.localId)) !==
      canonicalJson(P3_QUESTION_HINT_IDS)
  ) {
    return {
      status: "failed",
      error: read.status === "loaded"
        ? "ResearchHistoryReadService did not expose the complete P3 Evaluation and Assessment."
        : `ResearchHistoryReadService reload failed: ${read.error}`,
    };
  }
  return { status: "valid" };
}

function validateExpectedRetainedContent(dataset: EvaluationAssessmentDataset): boolean {
  const evaluation = dataset.evaluations.find((item) => item.id === P3_EVALUATION_ID);
  const assessment = dataset.assessments.find((item) => item.id === P3_ASSESSMENT_ID);
  return evaluation?.formalClosure !== undefined &&
    evaluation.outcomePackage !== null &&
    evaluation.executionHistory.results.length === 2 &&
    evaluation.executionHistory.results.every((item) => item.kind === "researcher-judgment") &&
    canonicalJson(evaluation.executionHistory.results.map((item) => item.localId)) ===
      canonicalJson(P3_QUESTION_HINT_IDS) &&
    assessment?.completion?.status === "completed" &&
    canonicalJson(assessment.evaluationBasis.evaluations[0]?.resultLocalIds) ===
      canonicalJson(P3_QUESTION_HINT_IDS) &&
    assessment.epistemicStatement.statement.includes("ACCEPT_AS_WRITTEN") &&
    assessment.epistemicStatement.statement.includes("LOW") &&
    assessment.epistemicStatement.statement.includes("RESEARCH_ONLY") &&
    assessment.boundarySet.items.length > 0 &&
    assessment.materialUnresolvedSet.items.length > 0;
}

function assertExpectedCandidate(
  candidate: EvaluationAssessmentDataset,
  rawHints: unknown,
): void {
  if (
    candidate.format !== EVALUATION_ASSESSMENT_FORMAT ||
    candidate.version !== EVALUATION_ASSESSMENT_VERSION ||
    candidate.evaluations.length !== 1 ||
    candidate.assessments.length !== 1
  ) {
    throw new Error("P3 candidate must contain exactly one version-2 Evaluation and one Assessment.");
  }
  const evaluation = candidate.evaluations[0]!;
  const assessment = candidate.assessments[0]!;
  if (
    evaluation.id !== P3_EVALUATION_ID ||
    evaluation.researchRunId !== P3_RESEARCH_RUN_ID ||
    evaluation.formalClosure === undefined ||
    evaluation.outcomePackage === null ||
    canonicalJson(evaluation.executionHistory.results.map((item) => item.localId)) !==
      canonicalJson(P3_QUESTION_HINT_IDS)
  ) {
    throw new Error("P3 Evaluation identity, ownership, closure, or result identities are incorrect.");
  }
  if (
    assessment.id !== P3_ASSESSMENT_ID ||
    assessment.researchRunId !== P3_RESEARCH_RUN_ID ||
    assessment.completion?.status !== "completed" ||
    assessment.evaluationBasis.evaluations.length !== 1 ||
    assessment.evaluationBasis.evaluations[0]?.evaluationId !== P3_EVALUATION_ID ||
    canonicalJson(assessment.evaluationBasis.evaluations[0]?.resultLocalIds) !==
      canonicalJson(P3_QUESTION_HINT_IDS) ||
    !validateExpectedRetainedContent(candidate)
  ) {
    throw new Error("P3 Assessment identity, completion, result basis, or review content is incorrect.");
  }
  if (!Array.isArray(rawHints) || rawHints.length !== P3_QUESTION_HINT_IDS.length) {
    throw new Error("P3 question-hints file must contain exactly the two expected Question–Hint records.");
  }
  const results = evaluation.executionHistory.results;
  for (const [index, rawHint] of rawHints.entries()) {
    const hint = validateBRMScriptureQuestionHint(rawHint);
    const result = results[index];
    if (
      !hint.valid ||
      result?.kind !== "researcher-judgment" ||
      result.localId !== P3_QUESTION_HINT_IDS[index] ||
      result.content !== canonicalJson(rawHint) ||
      hint.value.id !== P3_QUESTION_HINT_IDS[index] ||
      hint.value.review.decision !== "ACCEPT_AS_WRITTEN" ||
      hint.value.review.readerUsefulness !== "LOW" ||
      hint.value.review.publicationDisposition !== "RESEARCH_ONLY" ||
      hint.value.provenance.sourceValidatedResultSha256 !== P3_VALIDATED_RESULT_SHA256
    ) {
      throw new Error(`Question–Hint ${index + 1} does not match the validated P3 result.`);
    }
  }
}

function assertBootstrapProof(value: unknown): void {
  if (
    !isRecord(value) ||
    value.format !== "BRMP3ResearchBootstrapProof" ||
    value.version !== 1 ||
    value.result !== "P3_FIRST_DATASET_BOOTSTRAP_CANDIDATE_READY" ||
    value.productionPersistenceWritten !== false ||
    value.indexedDbSaveCalled !== false ||
    !isRecord(value.readonlyDiagnostics) ||
    value.readonlyDiagnostics.researchLoadOutcome !== "no-data" ||
    value.readonlyDiagnostics.evaluationAssessmentLoadOutcome !== "no-data" ||
    !isRecord(value.initialResearchState) ||
    value.initialResearchState.runCount !== 1 ||
    value.initialResearchState.observationCount !== 0 ||
    canonicalJson(value.initialResearchState.runIds) !== canonicalJson([P3_RESEARCH_RUN_ID]) ||
    value.initialResearchState.validationStatus !== "PASS" ||
    !isRecord(value.initialEvaluationAssessmentDataset) ||
    value.initialEvaluationAssessmentDataset.format !== EVALUATION_ASSESSMENT_FORMAT ||
    value.initialEvaluationAssessmentDataset.version !== EVALUATION_ASSESSMENT_VERSION ||
    value.initialEvaluationAssessmentDataset.evaluationCount !== 0 ||
    value.initialEvaluationAssessmentDataset.assessmentCount !== 0 ||
    value.initialEvaluationAssessmentDataset.validationStatus !== "PASS"
  ) {
    throw new Error("P3 bootstrap proof does not report the validated first-dataset candidate.");
  }
}

function assertImportProof(value: unknown): void {
  if (
    !isRecord(value) ||
    value.format !== "BRMP3QuestionHintImportProof" ||
    value.version !== 1 ||
    value.result !== "P3_QUESTION_HINT_IMPORT_DRY_RUN_READY" ||
    value.sourceValidatedResultSha256 !== P3_VALIDATED_RESULT_SHA256 ||
    value.sourceRawResultSha256 !== "b3b47ed7fa73ea7c08a8b7995a1266cf56956ab3da4a8765dd6ee561ef7ee1e1" ||
    value.sourceHashesVerified !== true ||
    value.sourceEvidenceVerified !== true ||
    value.existingDatasetFormat !== EVALUATION_ASSESSMENT_FORMAT ||
    value.existingDatasetVersion !== EVALUATION_ASSESSMENT_VERSION ||
    value.existingEvaluationCount !== 0 ||
    value.existingAssessmentCount !== 0 ||
    value.candidateEvaluationCount !== 1 ||
    value.candidateAssessmentCount !== 1 ||
    value.newEvaluationCount !== 1 ||
    value.newAssessmentCount !== 1 ||
    value.newResultCount !== 2 ||
    value.questionHintSchemaValid !== true ||
    value.resultLocalIdsComplete !== true ||
    value.existingDatasetPreserved !== true ||
    value.existingEvaluationsPreserved !== true ||
    value.existingAssessmentsPreserved !== true ||
    value.existingArrayOrderPreserved !== true ||
    value.formalClosureInventoryComplete !== true ||
    value.evaluationBasisResolves !== true ||
    value.assessmentCompleted !== true ||
    value.idempotencyStatus !== "candidate" ||
    value.idempotencyCheck !== "PASS" ||
    value.deterministicSecondRun !== true ||
    value.productionPersistenceWritten !== false
  ) {
    throw new Error("P3 import proof does not report a validated, read-only dry-run candidate.");
  }
}

function assertSliceCAcceptance(value: unknown): void {
  if (
    !isRecord(value) ||
    value.format !== "BRMP3SliceCAcceptance" ||
    value.version !== 1 ||
    value.status !== "P3_DB_PILOT_SLICE_C_COMPLETE_WITH_CONTRACT_PATCH" ||
    value.rawResultSha256 !== "b3b47ed7fa73ea7c08a8b7995a1266cf56956ab3da4a8765dd6ee561ef7ee1e1" ||
    value.patchedResultSha256 !== P3_VALIDATED_RESULT_SHA256 ||
    value.validatedResultSha256 !== P3_VALIDATED_RESULT_SHA256 ||
    value.patchedResultValidated !== true ||
    value.resultValidated !== true ||
    value.sourceDatabasesUnchanged !== true
  ) {
    throw new Error("P3 Slice C acceptance evidence does not match the frozen validated result.");
  }
}

function emptyWriteProof(): P3FirstDatasetApplyProof["researchWrite"] {
  return { attempted: false, acknowledged: false, uncertainResolvedByReload: false };
}

function isBlockedApplyResult(
  result:
    | P3FirstDatasetApplyProof["researchWrite"]
    | Extract<P3FirstDatasetApplyResult, { status: "blocked" }>,
): result is Extract<P3FirstDatasetApplyResult, { status: "blocked" }> {
  return "status" in result && result.status === "blocked";
}

function createApplySummary(proof: P3FirstDatasetApplyProof): string {
  return [
    "# P3 first dataset apply",
    "",
    `- Result: ${proof.result}`,
    `- Starting state: ${proof.startingState}`,
    `- Research write: attempted=${proof.researchWrite.attempted}; acknowledged=${proof.researchWrite.acknowledged}; uncertain resolved by reload=${proof.researchWrite.uncertainResolvedByReload}`,
    `- Evaluation/Assessment write: attempted=${proof.evaluationAssessmentWrite.attempted}; acknowledged=${proof.evaluationAssessmentWrite.acknowledged}; uncertain resolved by reload=${proof.evaluationAssessmentWrite.uncertainResolvedByReload}`,
    `- Fresh reopen: Research=${proof.reopen.researchExact}; Evaluation/Assessment=${proof.reopen.evaluationAssessmentExact}; ResearchHistoryReadService=${proof.reopen.readServiceValid}`,
    `- Counts: runs=${proof.counts.researchRuns}; observations=${proof.counts.observations}; evaluations=${proof.counts.evaluations}; assessments=${proof.counts.assessments}; Question–Hint results=${proof.counts.questionHintResults}`,
    `- Question–Hint IDs: ${proof.identities.questionHintIds.join(", ")}`,
    `- Second execution: ${proof.secondExecution.result}; writes=${proof.secondExecution.writesPerformed}`,
    "- Model execution: false; UI implementation: false; P1 import: false; P2 import: false",
    "",
  ].join("\n");
}

function blocked(code: string, error: string): Extract<P3FirstDatasetApplyResult, { status: "blocked" }> {
  return { status: "blocked", code, error };
}

async function readJsonFromRoot(
  root: P3ApplyDirectoryHandle,
  path: readonly string[],
): Promise<unknown> {
  return parseJsonBytes(await readBytes(root, path), path.at(-1) ?? "JSON input");
}

async function readJsonFromLocalOutput(
  root: P3ApplyDirectoryHandle,
  path: readonly string[],
): Promise<unknown> {
  return parseJsonBytes(await readBytes(root, ["local-output", ...path]), path.at(-1) ?? "JSON input");
}

async function readTextFromLocalOutput(
  root: P3ApplyDirectoryHandle,
  path: readonly string[],
): Promise<string> {
  return new TextDecoder("utf-8", { fatal: true }).decode(
    await readBytes(root, ["local-output", ...path]),
  );
}

async function readBytes(
  root: P3ApplyDirectoryHandle,
  path: readonly string[],
): Promise<Uint8Array> {
  const name = path.at(-1);
  if (name === undefined) throw new Error("A fixed P3 input path is required.");
  let directory = root;
  for (const component of path.slice(0, -1)) {
    directory = await directory.getDirectoryHandle(component);
    requireDirectory(directory, component);
  }
  const handle = await directory.getFileHandle(name);
  requireFile(handle, name);
  return new Uint8Array(await (await handle.getFile()).arrayBuffer());
}

async function getLocalOutputDirectory(
  root: P3ApplyDirectoryHandle,
  relativePath: readonly string[],
): Promise<P3ApplyDirectoryHandle> {
  requireDirectory(root, "Selected repository root");
  let directory = await root.getDirectoryHandle("local-output");
  requireDirectory(directory, "local-output");
  for (const component of relativePath) {
    directory = await directory.getDirectoryHandle(component);
    requireDirectory(directory, component);
  }
  return directory;
}

async function readOptionalOutput(
  directory: P3ApplyDirectoryHandle,
  name: string,
): Promise<Uint8Array | null> {
  try {
    const handle = await directory.getFileHandle(name);
    requireFile(handle, name);
    return new Uint8Array(await (await handle.getFile()).arrayBuffer());
  } catch (error) {
    if (error instanceof DOMException && error.name === "NotFoundError") return null;
    throw error;
  }
}

function requireDirectory(handle: P3ApplyDirectoryHandle, name: string): void {
  if (handle.kind !== undefined && handle.kind !== "directory") {
    throw new Error(`${name} is not a directory.`);
  }
}

function requireFile(handle: P3ApplyFileHandle, name: string): void {
  if (handle.kind !== undefined && handle.kind !== "file") {
    throw new Error(`${name} is not a regular file.`);
  }
}

function parseJsonBytes(bytes: Uint8Array, name: string): unknown {
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) as unknown;
  } catch (error) {
    throw new Error(`${name} is not valid UTF-8 JSON: ${errorMessage(error)}`);
  }
}

function encodeJson(value: unknown): Uint8Array {
  return new TextEncoder().encode(`${JSON.stringify(value, null, 2)}\n`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
