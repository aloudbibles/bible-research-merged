/// <reference types="node" />
import { createHash } from "node:crypto";
import { lstat, readFile, readdir } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import {
  extractP3ResultContext,
  P3_BASE_INPUT_FILES,
  P3_HASH_FILE_NAME,
  P3_PROMPT_FILE_NAME,
  validateP3DatabaseProof,
} from "../fingerprint-analysis/p3DbPilotPrompt.js";
import { validateP3ModelResult } from "../fingerprint-analysis/p3DbPilotResultValidation.js";
import type { P3ModelResult } from "../fingerprint-analysis/p3DbPilotResultTypes.js";
import {
  P3_ASSESSMENT_ID,
  P3_EVALUATION_ID,
  P3_QUESTION_HINT_IDS,
  P3_RESEARCH_RUN_ID,
  P3_VALIDATED_RESULT_SHA256,
  P3QuestionHintImportError,
} from "./p3QuestionHintImport.js";
import type {
  P3QuestionHintReviewInput,
  P3QuestionHintSource,
} from "./p3QuestionHintImport.js";
import { canonicalJson } from "./p3QuestionHintImport.js";

const RAW_RESULT_SHA256 =
  "b3b47ed7fa73ea7c08a8b7995a1266cf56956ab3da4a8765dd6ee561ef7ee1e1";
const PATCHED_MATRIX_IDS = Object.freeze([
  "M-A1-B3-AB",
  "M-A2-B3-AB",
  "M-A4-B1-AB",
  "M-A5-B1-AB",
  "M-B1-A4-BA",
  "M-B1-A5-BA",
  "M-B3-A1-BA",
  "M-B3-A2-BA",
] as const);

export interface VerifiedP3QuestionHintInputs {
  readonly source: P3QuestionHintSource;
  readonly review: P3QuestionHintReviewInput;
  readonly validatedResultSha256: string;
  readonly rawResultSha256: string;
  readonly sourceEvidenceVerified: true;
}

interface SourcePaths {
  readonly input: string;
  readonly output: string;
  readonly acceptance: string;
  readonly databaseProof: string;
  readonly review: string;
}

function isWithin(parent: string, child: string): boolean {
  const path = relative(parent, child);
  return path === "" || (path !== ".." && !path.startsWith(`..${sep}`) && !isAbsolute(path));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function exactKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  return Object.keys(value).length === keys.length &&
    keys.every((key) => Object.hasOwn(value, key));
}

function sourceError(message: string, cause?: unknown): never {
  throw new P3QuestionHintImportError(
    "SOURCE_EVIDENCE_INVALID",
    message,
    cause === undefined ? undefined : { cause },
  );
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function parseJson(bytes: Uint8Array, name: string): unknown {
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return JSON.parse(text) as unknown;
  } catch (error) {
    return sourceError(`${name} is not valid UTF-8 JSON.`, error);
  }
}

async function assertNoLinkedAncestors(repositoryRoot: string, path: string): Promise<void> {
  const root = resolve(repositoryRoot);
  const absolutePath = resolve(path);
  if (!isWithin(root, absolutePath)) {
    return sourceError("P3 source paths must remain beneath the repository root.");
  }
  const rootStat = await lstat(root);
  if (!rootStat.isDirectory() || rootStat.isSymbolicLink()) {
    return sourceError("P3 repository root must be a real, non-linked directory.");
  }
  let current = root;
  for (const component of relative(root, absolutePath).split(sep).filter(Boolean)) {
    current = join(current, component);
    const stat = await lstat(current);
    if (stat.isSymbolicLink()) {
      return sourceError("P3 evidence paths must not traverse symbolic links.");
    }
  }
}

async function readRegularFile(
  repositoryRoot: string,
  path: string,
  label: string,
): Promise<Uint8Array> {
  try {
    await assertNoLinkedAncestors(repositoryRoot, path);
    const stat = await lstat(path);
    if (!stat.isFile() || stat.isSymbolicLink()) {
      return sourceError(`${label} must be a regular, non-linked file.`);
    }
    return await readFile(path);
  } catch (error) {
    if (error instanceof P3QuestionHintImportError) throw error;
    return sourceError(`Could not read ${label}.`, error);
  }
}

async function assertExactInputDirectory(repositoryRoot: string, directory: string): Promise<void> {
  try {
    await assertNoLinkedAncestors(repositoryRoot, directory);
    const stat = await lstat(directory);
    if (!stat.isDirectory() || stat.isSymbolicLink()) {
      return sourceError("P3 input directory must be a real directory.");
    }
    const expected = [...P3_BASE_INPUT_FILES, P3_HASH_FILE_NAME, P3_PROMPT_FILE_NAME].sort();
    const actual = (await readdir(directory)).sort();
    if (actual.length !== expected.length || actual.some((name, index) => name !== expected[index])) {
      return sourceError("P3 input directory contains missing or unexpected files.");
    }
  } catch (error) {
    if (error instanceof P3QuestionHintImportError) throw error;
    return sourceError("Could not verify the P3 input directory.", error);
  }
}

function assertP3Review(value: unknown): asserts value is P3QuestionHintReviewInput {
  const keys = [
    "format",
    "version",
    "sourceValidatedResultSha256",
    "researchRunId",
    "evaluationId",
    "assessmentId",
    "review",
    "expectedResultLocalIds",
    "authoritativeContentSource",
    "productionPersistenceAuthorized",
  ];
  if (!isRecord(value) || !exactKeys(value, keys) || !isRecord(value.review)) {
    return sourceError("Human review document has an unsupported shape.");
  }
  if (
    !exactKeys(value.review, [
      "decision",
      "readerUsefulness",
      "publicationDisposition",
      "note",
    ]) ||
    value.format !== "BRMP3QuestionHintImportReview" ||
    value.version !== 1 ||
    value.sourceValidatedResultSha256 !== P3_VALIDATED_RESULT_SHA256 ||
    value.researchRunId !== P3_RESEARCH_RUN_ID ||
    value.evaluationId !== P3_EVALUATION_ID ||
    value.assessmentId !== P3_ASSESSMENT_ID ||
    value.review.decision !== "ACCEPT_AS_WRITTEN" ||
    value.review.readerUsefulness !== "LOW" ||
    value.review.publicationDisposition !== "RESEARCH_ONLY" ||
    value.review.note !== "字面相关性成立，但目前看不出能够帮助经文读者解决实际阅读或解释困难的明显用途。" ||
    JSON.stringify(value.expectedResultLocalIds) !== JSON.stringify(P3_QUESTION_HINT_IDS) ||
    value.authoritativeContentSource !== "model-result.validated.json" ||
    value.productionPersistenceAuthorized !== false
  ) {
    return sourceError("Human review identity, decisions, or authority do not match the reviewed P3 input.");
  }
}

function assertAcceptance(value: unknown): asserts value is Record<string, unknown> {
  if (!isRecord(value)) return sourceError("Slice C acceptance evidence is not an object.");
  const required: Readonly<Record<string, unknown>> = {
    format: "BRMP3SliceCAcceptance",
    version: 1,
    status: "P3_DB_PILOT_SLICE_C_COMPLETE_WITH_CONTRACT_PATCH",
    formalModelInvocationCount: 1,
    manualPatchApplied: true,
    manualPatchCount: 8,
    patchedResultValidated: true,
    resultValidated: true,
    sourceDatabasesUnchanged: true,
    humanReviewPerformed: false,
    sliceDImplemented: false,
    modelRequested: "GPT 6 Luna",
    modelActual: "GPT 6 Luna",
    rawResultCreated: true,
    rawResultValidatedDirectly: false,
    rawResultSha256: RAW_RESULT_SHA256,
    patchedResultSha256: P3_VALIDATED_RESULT_SHA256,
    validatedResultSha256: P3_VALIDATED_RESULT_SHA256,
    validatorExitCode: 0,
  };
  for (const [key, expected] of Object.entries(required)) {
    if (value[key] !== expected) {
      return sourceError(`Slice C acceptance field "${key}" does not match the frozen acceptance.`);
    }
  }
  if (
    !Array.isArray(value.patchedMatrixIds) ||
    JSON.stringify(value.patchedMatrixIds) !== JSON.stringify(PATCHED_MATRIX_IDS)
  ) {
    return sourceError("Slice C patched matrix identities do not match the accepted eight-row patch.");
  }
}

function assertManualPatchAudit(value: unknown): asserts value is Record<string, unknown> {
  if (!isRecord(value)) return sourceError("Manual patch audit is not an object.");
  const unchangedCounts = value.unchangedCounts;
  if (
    value.format !== "BRMP3ManualPatchAudit" ||
    value.version !== 1 ||
    value.sourceRawResultSha256 !== RAW_RESULT_SHA256 ||
    value.patchReason !== "Retained matrix rows had empty concreteInterfaces." ||
    value.patchPolicy !== "Populate concreteInterfaces only from the already linked directional candidate's exact sourceSpecificElement, targetSpecificElement and question." ||
    value.manualPatchCount !== PATCHED_MATRIX_IDS.length ||
    value.modelRerunOccurred !== false ||
    !Array.isArray(value.patchedMatrixIds) ||
    JSON.stringify(value.patchedMatrixIds) !== JSON.stringify(PATCHED_MATRIX_IDS) ||
    !isRecord(unchangedCounts) ||
    unchangedCounts.matrixRowCount !== 40 ||
    unchangedCounts.retainedDirectionalRecordCount !== 8 ||
    unchangedCounts.weakRetainedDirectionalRecordCount !== 0 ||
    unchangedCounts.rejectedMatrixRowCount !== 32 ||
    unchangedCounts.preTextCanonicalCandidateCount !== 2 ||
    unchangedCounts.semanticClusterCount !== 2 ||
    unchangedCounts.independentProductFindingCount !== 2
  ) {
    return sourceError("Manual patch audit does not prove the reviewed eight-row concreteInterfaces-only patch.");
  }
}

function assertResultValidation(value: unknown): asserts value is Record<string, unknown> {
  if (!isRecord(value)) return sourceError("P3 result-validation evidence is not an object.");
  if (
    value.exitCode !== 0 ||
    value.validationStatus !== "PASS" ||
    value.validatedFile !== "model-result.patched.json" ||
    value.rawResultValidatedDirectly !== false ||
    value.manualPatchApplied !== true
  ) {
    return sourceError("P3 result-validation evidence does not report the accepted patched-result validation.");
  }
  if (typeof value.stdout !== "string") {
    return sourceError("P3 result-validation stdout is missing.");
  }
  const start = value.stdout.indexOf("{");
  const end = value.stdout.lastIndexOf("}");
  if (start < 0 || end <= start) return sourceError("P3 result-validation stdout lacks its validation summary.");
  const summary = parseJson(new TextEncoder().encode(value.stdout.slice(start, end + 1)), "result-validation stdout");
  if (
    !isRecord(summary) ||
    summary.status !== "P3_DB_PILOT_COMPLETE" ||
    summary.modelExecuted !== false ||
    summary.resultValidated !== true
  ) {
    return sourceError("P3 result-validation stdout does not confirm validation without model execution.");
  }
}

function assertRunMetrics(value: unknown): asserts value is Record<string, unknown> {
  if (
    !isRecord(value) ||
    value.format !== "BRMP3RunMetrics" ||
    value.version !== 1 ||
    value.modelInvocationCount !== 1 ||
    value.modelRerunOccurred !== false ||
    value.manualPatchCount !== 8 ||
    value.manualPatchScope !== "concreteInterfaces only" ||
    value.modelRequested !== "GPT 6 Luna" ||
    value.modelActual !== "GPT 6 Luna"
  ) {
    return sourceError("P3 run metrics do not match the accepted single-run, bounded-patch evidence.");
  }
}

function assertOnlyApprovedManualPatch(
  raw: unknown,
  patched: unknown,
  audit: Record<string, unknown>,
): void {
  if (!isRecord(raw) || !isRecord(patched) ||
      !Array.isArray(raw.directedMatrix) || !Array.isArray(patched.directedMatrix) ||
      !Array.isArray(raw.directionalCandidates)) {
    return sourceError("Raw or patched P3 result does not contain the expected matrix data.");
  }
  const allowed = new Set<string>(PATCHED_MATRIX_IDS);
  const directionalByMatrix = new Map<string, Record<string, unknown>[]>();
  for (const candidate of raw.directionalCandidates) {
    if (!isRecord(candidate) || typeof candidate.matrixId !== "string") {
      return sourceError("Raw directional candidate has an invalid matrix reference.");
    }
    const matches = directionalByMatrix.get(candidate.matrixId) ?? [];
    matches.push(candidate);
    directionalByMatrix.set(candidate.matrixId, matches);
  }
  const rawRows = new Map<string, Record<string, unknown>>();
  const patchedRows = new Map<string, Record<string, unknown>>();
  for (const [index, rawValue] of raw.directedMatrix.entries()) {
    const patchedValue = patched.directedMatrix[index];
    if (!isRecord(rawValue) || !isRecord(patchedValue) ||
        typeof rawValue.matrixId !== "string" || patchedValue.matrixId !== rawValue.matrixId ||
        rawRows.has(rawValue.matrixId)) {
      return sourceError("Raw and patched matrix rows are missing, duplicated, or reordered.");
    }
    rawRows.set(rawValue.matrixId, rawValue);
    patchedRows.set(rawValue.matrixId, patchedValue);
  }
  if (rawRows.size !== patched.directedMatrix.length) {
    return sourceError("Raw and patched matrix row counts differ.");
  }
  for (const matrixId of allowed) {
    const before = rawRows.get(matrixId);
    const after = patchedRows.get(matrixId);
    const candidates = directionalByMatrix.get(matrixId) ?? [];
    if (
      before === undefined ||
      after === undefined ||
      !Array.isArray(before.concreteInterfaces) ||
      before.concreteInterfaces.length !== 0 ||
      !Array.isArray(after.concreteInterfaces) ||
      after.concreteInterfaces.length === 0 ||
      before.interfaceRetention !== "RETAIN" ||
      candidates.length !== 1
    ) {
      return sourceError(`Manual patch row "${matrixId}" is not one empty retained interface list with one linked candidate.`);
    }
    const candidate = candidates[0]!;
    const expectedInterfaces = [
      `The specific interface is between ${candidate.sourceSpecificElement} and ${candidate.targetSpecificElement}; the retained question is: ${candidate.question}`,
    ];
    if (JSON.stringify(after.concreteInterfaces) !== JSON.stringify(expectedInterfaces)) {
      return sourceError(`Manual patch row "${matrixId}" does not match its linked directional candidate.`);
    }
  }
  const restored = {
    ...patched,
    directedMatrix: patched.directedMatrix.map((row) => {
      if (!isRecord(row) || typeof row.matrixId !== "string" || !allowed.has(row.matrixId)) return row;
      return { ...row, concreteInterfaces: [] };
    }),
  };
  if (canonicalJson(raw) !== canonicalJson(restored)) {
    return sourceError("P3 patched result contains changes beyond the eight approved concreteInterfaces fields.");
  }
  const auditedIds = audit.patchedMatrixIds;
  if (!Array.isArray(auditedIds) || [...auditedIds].sort().join("|") !== [...allowed].sort().join("|")) {
    return sourceError("Manual patch audit identities differ from the actual patched matrix rows.");
  }
}

function assertDatabaseProof(value: unknown): void {
  try {
    validateP3DatabaseProof(value);
  } catch (error) {
    return sourceError("P3 Slice C database proof is invalid.", error);
  }
}

function sourcePaths(repositoryRoot: string): SourcePaths {
  return {
    input: join(repositoryRoot, "local-output", "fingerprint-analysis", "p3-gca-db-v1", "input"),
    output: join(repositoryRoot, "local-output", "fingerprint-analysis", "p3-gca-db-v1", "output"),
    acceptance: join(repositoryRoot, "local-output", "fingerprint-analysis", "p3-gca-db-v1", "slice-c-acceptance.json"),
    databaseProof: join(repositoryRoot, "local-output", "fingerprint-analysis", "p3-gca-db-v1", "database-proof.json"),
    review: join(repositoryRoot, "docs", "pilots", "completed", "p3-question-hint-import", "BRM-P3-IMPORT-REVIEW-V1.json"),
  };
}

export function sha256ValidatedResult(bytes: Uint8Array): string {
  const actual = sha256(bytes);
  if (actual !== P3_VALIDATED_RESULT_SHA256) {
    return sourceError(`Validated P3 result SHA-256 mismatch: expected ${P3_VALIDATED_RESULT_SHA256}, received ${actual}.`);
  }
  return actual;
}

export function validateValidatedResultIdentity(value: unknown): void {
  if (!isRecord(value) || value.format !== "BRMP3ModelResult" || value.version !== 1) {
    return sourceError("Validated P3 result format/version is unsupported.");
  }
}

export async function loadVerifiedP3QuestionHintInputs(
  repositoryRoot: string,
): Promise<VerifiedP3QuestionHintInputs> {
  const root = resolve(repositoryRoot);
  const paths = sourcePaths(root);
  await assertExactInputDirectory(root, paths.input);
  const inputNames = [...P3_BASE_INPUT_FILES, P3_HASH_FILE_NAME, P3_PROMPT_FILE_NAME];
  const inputEntries = await Promise.all(inputNames.map(async (name) => [
    name,
    await readRegularFile(root, join(paths.input, name), `P3 input ${name}`),
  ] as const));
  const inputFiles = Object.fromEntries(inputEntries);

  const [
    validatedBytes,
    rawBytes,
    patchedBytes,
    auditBytes,
    validationBytes,
    metricsBytes,
    acceptanceBytes,
    databaseProofBytes,
    reviewBytes,
  ] = await Promise.all([
    readRegularFile(root, join(paths.output, "model-result.validated.json"), "validated P3 result"),
    readRegularFile(root, join(paths.output, "model-result.raw.json"), "raw P3 result"),
    readRegularFile(root, join(paths.output, "model-result.patched.json"), "patched P3 result"),
    readRegularFile(root, join(paths.output, "manual-patch-audit.json"), "manual patch audit"),
    readRegularFile(root, join(paths.output, "result-validation.json"), "P3 result validation"),
    readRegularFile(root, join(paths.output, "run-metrics.json"), "P3 run metrics"),
    readRegularFile(root, paths.acceptance, "Slice C acceptance"),
    readRegularFile(root, paths.databaseProof, "P3 database read-only proof"),
    readRegularFile(root, paths.review, "P3 human review input"),
  ]);
  const validatedHash = sha256ValidatedResult(validatedBytes);
  const rawHash = sha256(rawBytes);
  if (rawHash !== RAW_RESULT_SHA256 || sha256(patchedBytes) !== validatedHash ||
      Buffer.compare(Buffer.from(validatedBytes), Buffer.from(patchedBytes)) !== 0) {
    return sourceError("Raw, patched, and validated P3 result identities do not match the frozen evidence.");
  }

  const acceptance = parseJson(acceptanceBytes, "slice-c-acceptance.json");
  const manualPatchAudit = parseJson(auditBytes, "manual-patch-audit.json");
  const validation = parseJson(validationBytes, "result-validation.json");
  const metrics = parseJson(metricsBytes, "run-metrics.json");
  const databaseProof = parseJson(databaseProofBytes, "slice-c-database-proof.json");
  const review = parseJson(reviewBytes, "BRM-P3-IMPORT-REVIEW-V1.json");
  assertAcceptance(acceptance);
  assertManualPatchAudit(manualPatchAudit);
  assertResultValidation(validation);
  assertRunMetrics(metrics);
  assertP3Review(review);
  assertDatabaseProof(databaseProof);
  if (acceptance.rawResultSha256 !== rawHash) {
    return sourceError("Slice C acceptance raw-result identity differs from the frozen source bytes.");
  }

  const rawResult = parseJson(rawBytes, "model-result.raw.json");
  const patchedResult = parseJson(patchedBytes, "model-result.patched.json");
  const validatedUnknown = parseJson(validatedBytes, "model-result.validated.json");
  assertOnlyApprovedManualPatch(rawResult, patchedResult, manualPatchAudit);
  validateValidatedResultIdentity(validatedUnknown);

  let model: P3ModelResult;
  let context: ReturnType<typeof extractP3ResultContext>;
  try {
    context = extractP3ResultContext(inputFiles);
    model = validateP3ModelResult(validatedUnknown, context);
  } catch (error) {
    return sourceError("Validated P3 result failed the existing P3 input/context validator.", error);
  }
  if (
    model.completion.status !== "P3_DB_PILOT_COMPLETE" ||
    model.completion.databaseModified !== false ||
    model.counts.independentProductFindingCount !== 2
  ) {
    return sourceError("Validated P3 result is incomplete or does not preserve the accepted source counts.");
  }

  const source: P3QuestionHintSource = {
    model,
    chapterASteps: context.chapterASteps,
    chapterBSteps: context.chapterBSteps,
    sourceValidatedResultSha256: validatedHash,
  };
  return Object.freeze({
    source,
    review,
    validatedResultSha256: validatedHash,
    rawResultSha256: rawHash,
    sourceEvidenceVerified: true as const,
  });
}

export function repositoryRootFromImportMeta(metaUrl: string): string {
  const scriptDirectory = dirname(fileURLToPath(metaUrl));
  const repositoryRoot = resolve(scriptDirectory, "../..");
  const scriptRelative = relative(repositoryRoot, scriptDirectory);
  if (scriptRelative.startsWith(`..${sep}`) || scriptRelative === "..") {
    return sourceError("Could not resolve the repository root for P3 evidence.");
  }
  return repositoryRoot;
}
