/// <reference types="node" />
import { open, lstat, mkdir, readFile, unlink } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import {
  EVALUATION_ASSESSMENT_VERSION,
  decodeEvaluationAssessmentDataset,
} from "../../src/application/research/evaluationAssessmentPersistence.js";
import { validateEvaluation, validateResearchState } from "../../src/core/research/index.js";
import type { ResearchState } from "../../src/core/research/index.js";
import {
  buildP3QuestionHintImport,
  canonicalJson,
  P3_ASSESSMENT_ID,
  P3_EVALUATION_ID,
  P3_OPERATION_ID,
  P3_QUESTION_HINT_IDS,
  P3QuestionHintImportError,
  p3QuestionHintOutcomeStatements,
  validateBRMScriptureQuestionHint,
} from "./p3QuestionHintImport.js";
import type {
  BRMScriptureQuestionHint,
  P3QuestionHintImportResult,
} from "./p3QuestionHintImport.js";
import { loadVerifiedP3QuestionHintInputs, repositoryRootFromImportMeta } from "./p3QuestionHintSource.js";

const OUTPUT_RELATIVE_DIRECTORY = join("local-output", "research-import", "p3");
const OUTPUT_NAMES = Object.freeze([
  "evaluation-assessment-candidate.json",
  "question-hints.json",
  "import-proof.json",
  "import-summary.md",
] as const);

interface CliOptions {
  readonly dryRun: boolean;
  readonly existingDatasetPath?: string;
  readonly researchStatePath?: string;
}

interface ImportProof {
  readonly format: "BRMP3QuestionHintImportProof";
  readonly version: 1;
  readonly sourceValidatedResultSha256: string;
  readonly sourceRawResultSha256: string;
  readonly sourceHashesVerified: true;
  readonly sourceEvidenceVerified: true;
  readonly existingDatasetFormat: string;
  readonly existingDatasetVersion: number;
  readonly existingEvaluationCount: number;
  readonly existingAssessmentCount: number;
  readonly existingDatasetPreserved: true;
  readonly candidateEvaluationCount: number;
  readonly candidateAssessmentCount: number;
  readonly newEvaluationCount: number;
  readonly newAssessmentCount: number;
  readonly newResultCount: number;
  readonly existingEvaluationsPreserved: true;
  readonly existingAssessmentsPreserved: true;
  readonly existingArrayOrderPreserved: true;
  readonly questionHintSchemaValid: true;
  readonly resultLocalIdsComplete: true;
  readonly evaluationBasisResolves: true;
  readonly outcomePackagePresent: true;
  readonly formalClosureInventoryComplete: true;
  readonly assessmentCompleted: true;
  readonly idempotencyStatus: "candidate";
  readonly idempotencyCheck: "PASS";
  readonly productionPersistenceWritten: false;
  readonly deterministicSecondRun: true;
  readonly result:
    | "P3_QUESTION_HINT_IMPORT_DRY_RUN_READY"
    | "P3_QUESTION_HINT_ALREADY_IMPORTED";
}

function fail(code: ConstructorParameters<typeof P3QuestionHintImportError>[0], message: string): never {
  throw new P3QuestionHintImportError(code, message);
}

function parseArgs(args: readonly string[]): CliOptions {
  let dryRun = false;
  let existingDatasetPath: string | undefined;
  let researchStatePath: string | undefined;
  const commandArgs = args.filter((argument) => argument !== "--");
  for (let index = 0; index < commandArgs.length; index += 1) {
    const argument = commandArgs[index]!;
    if (argument === "--dry-run") {
      if (dryRun) fail("DATASET_INVALID", "--dry-run may be specified only once.");
      dryRun = true;
      continue;
    }
    if (argument === "--existing-dataset" || argument === "--research-state") {
      const value = commandArgs[index + 1];
      if (value === undefined || value.startsWith("--")) {
        fail("DATASET_INVALID", `${argument} requires a file path.`);
      }
      index += 1;
      if (argument === "--existing-dataset") {
        if (existingDatasetPath !== undefined) fail("DATASET_INVALID", "--existing-dataset may be specified only once.");
        existingDatasetPath = value;
      } else {
        if (researchStatePath !== undefined) fail("DATASET_INVALID", "--research-state may be specified only once.");
        researchStatePath = value;
      }
      continue;
    }
    fail("DATASET_INVALID", `Unsupported option "${argument}". Only --dry-run is authorized.`);
  }
  if (!dryRun) {
    fail("DATASET_INVALID", "This command requires --dry-run; no apply mode is implemented.");
  }
  if ((existingDatasetPath === undefined) !== (researchStatePath === undefined)) {
    fail("DATASET_INVALID", "--existing-dataset and --research-state must be supplied together.");
  }
  return {
    dryRun,
    ...(existingDatasetPath === undefined ? {} : { existingDatasetPath }),
    ...(researchStatePath === undefined ? {} : { researchStatePath }),
  };
}

function isWithin(parent: string, child: string): boolean {
  const path = relative(parent, child);
  return path === "" || (path !== ".." && !path.startsWith(`..${sep}`) && !isAbsolute(path));
}

function resolveSnapshotPath(repositoryRoot: string, inputPath: string): string {
  const absolutePath = resolve(repositoryRoot, inputPath);
  const allowedRoots = [
    resolve(repositoryRoot, "local-input"),
    resolve(repositoryRoot, "local-output"),
  ];
  if (!allowedRoots.some((allowedRoot) => isWithin(allowedRoot, absolutePath))) {
    fail("DATASET_INVALID", "Existing dataset snapshots must be read from local-input or local-output.");
  }
  return absolutePath;
}

async function assertSnapshotPathIsRegularAndUnlinked(
  repositoryRoot: string,
  absolutePath: string,
): Promise<void> {
  const allowedRoot = [
    resolve(repositoryRoot, "local-input"),
    resolve(repositoryRoot, "local-output"),
  ].find((candidate) => isWithin(candidate, absolutePath));
  if (allowedRoot === undefined) {
    fail("DATASET_INVALID", "Existing dataset snapshots must be read from local-input or local-output.");
  }
  const rootStat = await lstat(allowedRoot);
  if (!rootStat.isDirectory() || rootStat.isSymbolicLink()) {
    fail("DATASET_INVALID", "Snapshot root must be a real, non-linked directory.");
  }
  const components = relative(allowedRoot, absolutePath).split(sep).filter(Boolean);
  let current = allowedRoot;
  for (const [index, component] of components.entries()) {
    current = resolve(current, component);
    const stat = await lstat(current);
    if (stat.isSymbolicLink()) {
      fail("DATASET_INVALID", "Snapshot paths must not traverse symbolic links.");
    }
    if (index < components.length - 1 && !stat.isDirectory()) {
      fail("DATASET_INVALID", "Every parent of a snapshot file must be a directory.");
    }
    if (index === components.length - 1 && !stat.isFile()) {
      fail("DATASET_INVALID", "Snapshot inputs must be regular files.");
    }
  }
  if (components.length === 0) {
    fail("DATASET_INVALID", "A snapshot path must identify a file beneath its allowed root.");
  }
}

async function readSnapshotJson(repositoryRoot: string, inputPath: string): Promise<unknown> {
  const absolutePath = resolveSnapshotPath(repositoryRoot, inputPath);
  try {
    await assertSnapshotPathIsRegularAndUnlinked(repositoryRoot, absolutePath);
    const bytes = await readFile(absolutePath);
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) as unknown;
  } catch (error) {
    if (error instanceof P3QuestionHintImportError) throw error;
    fail("DATASET_INVALID", `Could not read the supplied JSON snapshot: ${errorMessage(error)}`);
  }
}

async function loadExistingInputs(
  repositoryRoot: string,
  options: CliOptions,
): Promise<{
  readonly dataset: unknown;
  readonly researchState: ResearchState;
}> {
  if (options.existingDatasetPath === undefined || options.researchStatePath === undefined) {
    fail(
      "DATASET_INVALID",
      "A read-only existing dataset and ResearchState snapshot are required; an empty baseline cannot prove history preservation.",
    );
  }
  const [datasetInput, researchState] = await Promise.all([
    readSnapshotJson(repositoryRoot, options.existingDatasetPath),
    readSnapshotJson(repositoryRoot, options.researchStatePath),
  ]);
  const decoded = decodeEvaluationAssessmentDataset(datasetInput);
  if (!decoded.valid) {
    fail("DATASET_INVALID", `Supplied EvaluationAssessmentDataset is malformed: ${decoded.error}`);
  }
  if (decoded.value.version !== EVALUATION_ASSESSMENT_VERSION) {
    fail("DATASET_INVALID", "The supplied dataset must be version 2; dry-run does not upgrade version 1.");
  }
  const validatedResearchState = validateResearchState(researchState);
  if (!validatedResearchState.valid) {
    fail("DATASET_INVALID", `Supplied ResearchState snapshot is invalid: ${validatedResearchState.error}`);
  }
  return { dataset: decoded.value, researchState: validatedResearchState.value };
}

function stableJsonBytes(value: unknown): Uint8Array {
  const normalize = (entry: unknown): unknown => {
    if (Array.isArray(entry)) return entry.map(normalize);
    if (entry !== null && typeof entry === "object") {
      const sorted: Record<string, unknown> = {};
      for (const key of Object.keys(entry).sort()) {
        sorted[key] = normalize((entry as Record<string, unknown>)[key]);
      }
      return sorted;
    }
    return entry;
  };
  return new TextEncoder().encode(`${JSON.stringify(normalize(value), null, 2)}\n`);
}

function deepEqual(left: unknown, right: unknown): boolean {
  return canonicalJson(left) === canonicalJson(right);
}

function questionHintsFromEvaluation(
  result: Extract<P3QuestionHintImportResult, { readonly status: "ready" | "already-imported" }>,
): readonly BRMScriptureQuestionHint[] {
  const judgments = result.evaluation.executionHistory.results;
  if (
    judgments.length !== P3_QUESTION_HINT_IDS.length ||
    judgments.some((judgment, index) =>
      judgment.kind !== "researcher-judgment" ||
      judgment.localId !== P3_QUESTION_HINT_IDS[index] ||
      judgment.producedBy !== P3_OPERATION_ID ||
      judgment.outcome !== "retained-research-only",
    )
  ) {
    fail("DATASET_INVALID", "Evaluation does not retain exactly the two expected Question–Hint judgments.");
  }
  return judgments.map((judgment) => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(judgment.content) as unknown;
    } catch (error) {
      fail("DATASET_INVALID", `ResearcherJudgment "${judgment.localId}" does not contain JSON: ${errorMessage(error)}`);
    }
    const hint = validateBRMScriptureQuestionHint(parsed);
    if (!hint.valid || hint.value.id !== judgment.localId) {
      fail("DATASET_INVALID", `ResearcherJudgment "${judgment.localId}" does not contain a valid matching Question–Hint.`);
    }
    return hint.value;
  });
}

function makeProof(
  result: P3QuestionHintImportResult & { readonly status: "ready" | "already-imported" },
  source: { readonly validatedResultSha256: string; readonly rawResultSha256: string },
): ImportProof {
  const evaluationValidation = validateEvaluation(result.evaluation);
  if (!evaluationValidation.valid || result.evaluation.formalClosure === undefined) {
    fail("DATASET_INVALID", "Candidate Evaluation is not valid and formally closed.");
  }
  const closure = result.evaluation.formalClosure;
  const expectedLocalIds = [
    P3_OPERATION_ID,
    ...P3_QUESTION_HINT_IDS,
  ];
  if (
    closure.materialHistory.complete !== true ||
    !deepEqual(closure.materialHistory.localIds, expectedLocalIds) ||
    !deepEqual(closure.materialHistory.outcomeStatements, p3QuestionHintOutcomeStatements()) ||
    result.evaluation.executionHistory.operations.length !== 1 ||
    result.evaluation.executionHistory.ambiguities.length !== 0 ||
    result.evaluation.executionHistory.stops.length !== 0 ||
    result.evaluation.outcomePackage === null ||
    !deepEqual(
      result.evaluation.outcomePackage.outcomes.map((outcome) => outcome.statement),
      p3QuestionHintOutcomeStatements(),
    )
  ) {
    fail("DATASET_INVALID", "Formal-closure inventory or OutcomePackage is incomplete.");
  }
  const questionHints = questionHintsFromEvaluation(result);
  if (
    questionHints.length !== 2 ||
    questionHints.some((hint) => !validateBRMScriptureQuestionHint(hint).valid)
  ) {
    fail("DATASET_INVALID", "Both retained Question–Hint objects must pass the committed schema contract.");
  }
  const basis = result.assessment.evaluationBasis.evaluations;
  if (
    result.assessment.completion?.status !== "completed" ||
    basis.length !== 1 ||
    basis[0]?.evaluationId !== P3_EVALUATION_ID ||
    !deepEqual(basis[0]?.resultLocalIds, P3_QUESTION_HINT_IDS) ||
    !basis[0]?.resultLocalIds?.every((id) =>
      result.evaluation.executionHistory.results.some((item) => item.localId === id),
    )
  ) {
    fail("DATASET_INVALID", "Completed Assessment basis does not resolve both retained result local IDs.");
  }
  if (
    result.dataset.version !== result.existingDataset.version ||
    result.dataset.format !== result.existingDataset.format ||
    result.dataset.evaluations.length < result.existingDataset.evaluations.length ||
    result.dataset.assessments.length < result.existingDataset.assessments.length ||
    !deepEqual(
      result.dataset.evaluations.slice(0, result.existingDataset.evaluations.length),
      result.existingDataset.evaluations,
    ) ||
    !deepEqual(
      result.dataset.assessments.slice(0, result.existingDataset.assessments.length),
      result.existingDataset.assessments,
    )
  ) {
    fail("DATASET_INVALID", "Candidate dataset does not preserve the existing version, records, and array order.");
  }
  return Object.freeze({
    format: "BRMP3QuestionHintImportProof",
    version: 1,
    sourceValidatedResultSha256: source.validatedResultSha256,
    sourceRawResultSha256: source.rawResultSha256,
    sourceHashesVerified: true,
    sourceEvidenceVerified: true,
    existingDatasetFormat: result.existingDataset.format,
    existingDatasetVersion: result.existingDataset.version,
    existingEvaluationCount: result.existingDataset.evaluations.length,
    existingAssessmentCount: result.existingDataset.assessments.length,
    existingDatasetPreserved: true,
    candidateEvaluationCount: result.dataset.evaluations.length,
    candidateAssessmentCount: result.dataset.assessments.length,
    newEvaluationCount: result.newEvaluationCount,
    newAssessmentCount: result.newAssessmentCount,
    newResultCount: result.newResultCount,
    existingEvaluationsPreserved: result.existingEvaluationsPreserved,
    existingAssessmentsPreserved: result.existingAssessmentsPreserved,
    existingArrayOrderPreserved: result.existingArrayOrderPreserved,
    questionHintSchemaValid: true,
    resultLocalIdsComplete: true,
    evaluationBasisResolves: true,
    outcomePackagePresent: true,
    formalClosureInventoryComplete: true,
    assessmentCompleted: true,
    idempotencyStatus: "candidate",
    idempotencyCheck: "PASS",
    productionPersistenceWritten: false,
    deterministicSecondRun: true,
    result: result.status === "ready"
      ? "P3_QUESTION_HINT_IMPORT_DRY_RUN_READY"
      : "P3_QUESTION_HINT_ALREADY_IMPORTED",
  });
}

function serializeOutputs(
  result: P3QuestionHintImportResult,
  source: { readonly validatedResultSha256: string; readonly rawResultSha256: string },
): Readonly<Record<(typeof OUTPUT_NAMES)[number], Uint8Array>> {
  if (result.status === "identity-collision") {
    fail("IDENTITY_COLLISION", `P3 stable identity collision: ${result.error}`);
  }
  const proof = makeProof(result, source);
  const questionHints = questionHintsFromEvaluation(result);
  const outputs: Record<string, Uint8Array> = {
    "evaluation-assessment-candidate.json": stableJsonBytes(result.dataset),
    "question-hints.json": stableJsonBytes(questionHints),
    "import-proof.json": stableJsonBytes(proof),
  };
  const summary = [
    "# P3 Question–Hint import dry run",
    "",
    `- Result: ${proof.result}`,
    `- Source validated-result SHA-256: ${proof.sourceValidatedResultSha256}`,
    `- Existing dataset: ${proof.existingDatasetFormat} v${proof.existingDatasetVersion} (${proof.existingEvaluationCount} Evaluations, ${proof.existingAssessmentCount} Assessments)`,
    `- Candidate dataset: ${proof.candidateEvaluationCount} Evaluations, ${proof.candidateAssessmentCount} Assessments`,
    `- Added: ${proof.newEvaluationCount} Evaluation, ${proof.newAssessmentCount} Assessment, ${proof.newResultCount} results`,
    `- Question–Hint IDs: ${P3_QUESTION_HINT_IDS.join(", ")}`,
    `- Evaluation ID: ${P3_EVALUATION_ID}`,
    `- Assessment ID: ${P3_ASSESSMENT_ID}`,
    "- Formal closure and completed Assessment: validated",
    "- Existing records and order: preserved",
    "- Production persistence / IndexedDB write: none",
    "- Model execution: none",
    "- UI and P1/P2 import: not included",
    "",
    "A later apply/persistence step requires separate authorization.",
    "",
  ].join("\n");
  outputs["import-summary.md"] = new TextEncoder().encode(summary);
  return outputs as Readonly<Record<(typeof OUTPUT_NAMES)[number], Uint8Array>>;
}

async function ensureDirectory(path: string): Promise<void> {
  try {
    const stat = await lstat(path);
    if (!stat.isDirectory() || stat.isSymbolicLink()) {
      fail("DATASET_INVALID", `Output directory "${path}" must be a real directory.`);
    }
  } catch (error) {
    if (error instanceof P3QuestionHintImportError) throw error;
    if (!isMissingPathError(error)) {
      fail("DATASET_INVALID", `Could not inspect output directory: ${errorMessage(error)}`);
    }
    try {
      await mkdir(path);
    } catch (mkdirError) {
      fail("DATASET_INVALID", `Could not create dry-run output directory: ${errorMessage(mkdirError)}`);
    }
  }
}

function isMissingPathError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT";
}

async function publishOutputs(
  repositoryRoot: string,
  outputs: Readonly<Record<(typeof OUTPUT_NAMES)[number], Uint8Array>>,
): Promise<void> {
  const localOutput = resolve(repositoryRoot, "local-output");
  const outputDirectory = resolve(repositoryRoot, OUTPUT_RELATIVE_DIRECTORY);
  if (!isWithin(localOutput, outputDirectory)) {
    fail("DATASET_INVALID", "Dry-run output path is outside local-output.");
  }
  await ensureDirectory(localOutput);
  await ensureDirectory(dirname(outputDirectory));
  await ensureDirectory(outputDirectory);

  const paths = OUTPUT_NAMES.map((name) => resolve(outputDirectory, name));
  const existing: Array<{ readonly path: string; readonly bytes: Uint8Array }> = [];
  for (const [index, path] of paths.entries()) {
    try {
      const stat = await lstat(path);
      if (!stat.isFile() || stat.isSymbolicLink()) {
        fail("DATASET_INVALID", `Dry-run output "${OUTPUT_NAMES[index]}" must be a regular file.`);
      }
      existing.push({ path, bytes: await readFile(path) });
    } catch (error) {
      if (error instanceof P3QuestionHintImportError) throw error;
      if (!isMissingPathError(error)) {
        fail("DATASET_INVALID", `Could not inspect dry-run output "${OUTPUT_NAMES[index]}": ${errorMessage(error)}`);
      }
    }
  }
  if (existing.length > 0) {
    if (existing.length !== OUTPUT_NAMES.length) {
      fail("DATASET_INVALID", "Partial prior dry-run output set exists; existing files were preserved.");
    }
    const identical = OUTPUT_NAMES.every((name, index) =>
      Buffer.compare(Buffer.from(existing[index]!.bytes), Buffer.from(outputs[name])) === 0,
    );
    if (!identical) {
      fail("DATASET_INVALID", "Existing dry-run outputs differ; no file was overwritten.");
    }
    return;
  }

  const created: Array<{
    readonly path: string;
    readonly device: number;
    readonly inode: number;
  }> = [];
  try {
    for (const [index, name] of OUTPUT_NAMES.entries()) {
      const path = paths[index]!;
      const handle = await open(path, "wx");
      try {
        const stat = await handle.stat();
        created.push({
          path,
          device: stat.dev,
          inode: stat.ino,
        });
        await handle.writeFile(outputs[name]);
        await handle.sync();
      } finally {
        await handle.close();
      }
    }
  } catch (error) {
    const cleanupFailures: string[] = [];
    for (const file of created) {
      try {
        const current = await lstat(file.path);
        if (
          current.isFile() &&
          !current.isSymbolicLink() &&
          current.dev === file.device &&
          current.ino === file.inode
        ) {
          await unlink(file.path);
        } else {
          cleanupFailures.push(`${file.path}: file identity changed after creation; preserved`);
        }
      } catch (cleanupError) {
        cleanupFailures.push(`${file.path}: ${errorMessage(cleanupError)}`);
      }
    }
    const cleanupDetail = cleanupFailures.length === 0
      ? ""
      : ` Cleanup was incomplete: ${cleanupFailures.join("; ")}.`;
    fail("DATASET_INVALID", `Could not publish the complete dry-run output set: ${errorMessage(error)}.${cleanupDetail}`);
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export async function runP3QuestionHintDryRun(
  repositoryRoot: string,
  args: readonly string[],
): Promise<void> {
  const options = parseArgs(args);
  const [sourceInputs, existingInputs] = await Promise.all([
    loadVerifiedP3QuestionHintInputs(repositoryRoot),
    loadExistingInputs(repositoryRoot, options),
  ]);
  const input = {
    source: sourceInputs.source,
    review: sourceInputs.review,
    existingDataset: existingInputs.dataset,
    researchState: existingInputs.researchState,
  };
  const result = buildP3QuestionHintImport(input);
  if (result.status === "identity-collision") {
    fail("IDENTITY_COLLISION", `P3 stable identity collision: ${result.error}`);
  }

  const repeated = buildP3QuestionHintImport(input);
  if (
    repeated.status !== result.status ||
    !deepEqual(repeated.dataset, result.dataset) ||
    !deepEqual(repeated.questionHints, result.questionHints)
  ) {
    fail("NONDETERMINISTIC", "P3_QUESTION_HINT_IMPORT_NONDETERMINISTIC: repeated candidate generation differs.");
  }
  const idempotent = buildP3QuestionHintImport({
    ...input,
    existingDataset: result.dataset,
  });
  if (
    idempotent.status !== "already-imported" ||
    !deepEqual(idempotent.dataset, result.dataset)
  ) {
    fail("DATASET_INVALID", "P3 Question–Hint candidate did not pass the already-imported idempotency check.");
  }

  const firstOutputs = serializeOutputs(result, sourceInputs);
  const secondOutputs = serializeOutputs(repeated, sourceInputs);
  for (const name of OUTPUT_NAMES) {
    if (Buffer.compare(Buffer.from(firstOutputs[name]), Buffer.from(secondOutputs[name])) !== 0) {
      fail("NONDETERMINISTIC", `P3_QUESTION_HINT_IMPORT_NONDETERMINISTIC: ${name} differs on the second generation.`);
    }
  }

  await publishOutputs(repositoryRoot, firstOutputs);
  for (const name of OUTPUT_NAMES) {
    const outputPath = resolve(repositoryRoot, OUTPUT_RELATIVE_DIRECTORY, name);
    const actual = await readFile(outputPath);
    if (Buffer.compare(Buffer.from(actual), Buffer.from(firstOutputs[name])) !== 0) {
      fail("DATASET_INVALID", `Published dry-run output "${name}" differs from its verified bytes.`);
    }
  }
  const sourceRecheck = await loadVerifiedP3QuestionHintInputs(repositoryRoot);
  if (
    sourceRecheck.validatedResultSha256 !== sourceInputs.validatedResultSha256 ||
    sourceRecheck.rawResultSha256 !== sourceInputs.rawResultSha256
  ) {
    fail("SOURCE_EVIDENCE_INVALID", "P3 source identities changed during dry-run generation.");
  }
  process.stdout.write(`${Buffer.from(firstOutputs["import-summary.md"]).toString("utf8")}`);
}

const currentScript = process.argv[1] ? resolve(process.argv[1]) : "";
if (currentScript !== "" && import.meta.url === pathToFileURL(currentScript).href) {
  const repositoryRoot = repositoryRootFromImportMeta(import.meta.url);
  runP3QuestionHintDryRun(repositoryRoot, process.argv.slice(2)).catch((error: unknown) => {
    const code = error instanceof P3QuestionHintImportError
      ? error.code
      : "UNEXPECTED_FAILURE";
    process.stderr.write(`${code}: ${errorMessage(error)}\n`);
    process.exitCode = 1;
  });
}
