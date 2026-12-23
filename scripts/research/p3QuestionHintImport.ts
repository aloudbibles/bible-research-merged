import {
  completeAssessment,
  closeEvaluation,
} from "../../src/core/research/index.js";
import type {
  Assessment,
  Evaluation,
  EvaluationFormalClosure,
  EvaluationOutcome,
  ResearchState,
  ResearchValidationResult,
} from "../../src/core/research/index.js";
import {
  EVALUATION_ASSESSMENT_FORMAT,
  EVALUATION_ASSESSMENT_VERSION,
  validateEvaluationAssessmentDataset,
  validateEvaluationAssessmentDatasetEvolution,
} from "../../src/application/research/evaluationAssessmentPersistence.js";
import type {
  EvaluationAssessmentDataset,
} from "../../src/application/research/evaluationAssessmentPersistence.js";
import type {
  P3CanonicalCandidate,
  P3DirectionalCandidate,
  P3DirectedMatrixRow,
  P3ModelResult,
  P3SemanticCluster,
  P3TextReviewDecision,
} from "../fingerprint-analysis/p3DbPilotResultTypes.js";

export const P3_RESEARCH_RUN_ID = "research-run:p3-gca-db-v1";
export const P3_EVALUATION_ID = "evaluation:p3-gca-db-v1:question-hints-v1";
export const P3_ASSESSMENT_ID = "assessment:p3-gca-db-v1:human-review-v1";
export const P3_OPERATION_ID = "operation:p3-question-hint-import-v1";
export const P3_VALIDATED_RESULT_SHA256 =
  "d6daa0d373dffd786c48a4769dd2bb4f9c499c17100fd34d418dca5e004aa824";

const REVIEW_NOTE =
  "字面相关性成立，但目前看不出能够帮助经文读者解决实际阅读或解释困难的明显用途。";

export const P3_QUESTION_HINT_IDS = Object.freeze([
  "question-hint:sign-wonders",
  "question-hint:timing-claims",
] as const);

export type P3QuestionHintId = (typeof P3_QUESTION_HINT_IDS)[number];
export type P3QuestionHintClusterId =
  | "SC-SIGN-WONDERS"
  | "SC-TIMING-CLAIMS";
export type P3QuestionHintCanonicalId =
  | "CC-SIGN-WONDERS"
  | "CC-TIMING-CLAIMS";

export interface QuestionHintPassage {
  readonly workCode: string;
  readonly bookCode: string;
  readonly chapterNumber: number;
  readonly ranges: readonly string[];
  readonly stepIds: readonly string[];
}

export interface BRMScriptureQuestionHint {
  readonly format: "BRMScriptureQuestionHint";
  readonly version: 1;
  readonly id: P3QuestionHintId;
  readonly assessmentId: typeof P3_ASSESSMENT_ID;
  readonly source: QuestionHintPassage;
  readonly question: string;
  readonly correspondence: QuestionHintPassage;
  readonly hint: string;
  readonly interpretationLimit: string;
  readonly review: {
    readonly decision: "ACCEPT_AS_WRITTEN";
    readonly readerUsefulness: "LOW" | "MEDIUM" | "HIGH";
    readonly publicationDisposition: "RESEARCH_ONLY" | "PRODUCT_READY";
  };
  readonly provenance: {
    readonly evaluationId: typeof P3_EVALUATION_ID;
    readonly sourceValidatedResultSha256: string;
    readonly clusterId: string;
    readonly canonicalCandidateIds: readonly string[];
  };
}

export interface P3QuestionHintReviewInput {
  readonly format: "BRMP3QuestionHintImportReview";
  readonly version: 1;
  readonly sourceValidatedResultSha256: string;
  readonly researchRunId: typeof P3_RESEARCH_RUN_ID;
  readonly evaluationId: typeof P3_EVALUATION_ID;
  readonly assessmentId: typeof P3_ASSESSMENT_ID;
  readonly review: {
    readonly decision: "ACCEPT_AS_WRITTEN";
    readonly readerUsefulness: "LOW";
    readonly publicationDisposition: "RESEARCH_ONLY";
    readonly note: string;
  };
  readonly expectedResultLocalIds: readonly P3QuestionHintId[];
  readonly authoritativeContentSource: "model-result.validated.json";
  readonly productionPersistenceAuthorized: false;
}

export interface P3ChapterStep {
  readonly stepId: string;
  readonly sourceRange: string;
}

export type P3QuestionHintModel = {
  readonly extraction: Pick<
    P3ModelResult["extraction"],
    "chapterAStepIds" | "chapterBStepIds"
  >;
  readonly directedMatrix: readonly Pick<
    P3DirectedMatrixRow,
    | "matrixId"
    | "direction"
    | "sourceStepId"
    | "targetStepId"
    | "sourceRange"
    | "targetRange"
    | "interfaceRetention"
  >[];
  readonly directionalCandidates: readonly Pick<
    P3DirectionalCandidate,
    | "directionalCandidateId"
    | "matrixId"
    | "sourceSpecificElement"
    | "targetSpecificElement"
    | "question"
  >[];
  readonly canonicalCandidatesFrozen: {
    readonly candidates: readonly Pick<
      P3CanonicalCandidate,
      | "canonicalCandidateId"
      | "memberDirectionalCandidateIds"
      | "canonicalQuestion"
      | "canonicalAnswerFunction"
      | "whatItDoesNotShow"
    >[];
  };
  readonly textReviewDecisions: {
    readonly decisions: readonly Pick<
      P3TextReviewDecision,
      | "canonicalCandidateId"
      | "postTextClaim"
      | "textualFinding"
      | "limitingText"
      | "missingExpectedText"
    >[];
  };
  readonly semanticClusters: readonly Pick<
    P3SemanticCluster,
    | "clusterId"
    | "primaryCanonicalCandidateIds"
    | "secondaryCanonicalCandidateIds"
    | "coreQuestion"
    | "answerFunction"
    | "independentFinding"
    | "whatItShows"
    | "whatItDoesNotShow"
  >[];
  readonly counts: Pick<P3ModelResult["counts"], "independentProductFindingCount">;
};

type P3MatrixEvidence = P3QuestionHintModel["directedMatrix"][number];
type P3DirectionalEvidence = P3QuestionHintModel["directionalCandidates"][number];
type P3CanonicalEvidence = P3QuestionHintModel["canonicalCandidatesFrozen"]["candidates"][number];
type P3ClusterEvidence = P3QuestionHintModel["semanticClusters"][number];
type P3TextReviewEvidence = P3QuestionHintModel["textReviewDecisions"]["decisions"][number];

export interface P3QuestionHintSource {
  readonly model: P3QuestionHintModel;
  readonly chapterASteps: readonly P3ChapterStep[];
  readonly chapterBSteps: readonly P3ChapterStep[];
  readonly sourceValidatedResultSha256: string;
}

export interface P3QuestionHintImportInput {
  readonly source: P3QuestionHintSource;
  readonly review: P3QuestionHintReviewInput;
  readonly existingDataset: unknown;
  readonly researchState: ResearchState;
}

export type P3QuestionHintImportResult =
  | {
      readonly status: "ready" | "already-imported";
      readonly dataset: EvaluationAssessmentDataset;
      readonly questionHints: readonly BRMScriptureQuestionHint[];
      readonly evaluation: Evaluation;
      readonly assessment: Assessment;
      readonly existingDataset: EvaluationAssessmentDataset;
      readonly newEvaluationCount: number;
      readonly newAssessmentCount: number;
      readonly newResultCount: number;
      readonly existingEvaluationsPreserved: true;
      readonly existingAssessmentsPreserved: true;
      readonly existingArrayOrderPreserved: true;
    }
  | {
      readonly status: "identity-collision";
      readonly error: string;
    };

export class P3QuestionHintImportError extends Error {
  constructor(
    readonly code:
      | "SOURCE_EVIDENCE_INVALID"
      | "QUESTION_HINT_INVALID"
      | "DATASET_INVALID"
      | "IDENTITY_COLLISION"
      | "NONDETERMINISTIC",
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "P3QuestionHintImportError";
  }
}

const EXPECTED_FINDINGS = Object.freeze([
  {
    clusterId: "SC-SIGN-WONDERS",
    canonicalCandidateId: "CC-SIGN-WONDERS",
    resultId: "question-hint:sign-wonders",
  },
  {
    clusterId: "SC-TIMING-CLAIMS",
    canonicalCandidateId: "CC-TIMING-CLAIMS",
    resultId: "question-hint:timing-claims",
  },
] as const);

const OUTCOME_STATEMENTS = Object.freeze([
  "Retained two reviewed Scripture Question–Hint pairs.",
  "Reviewer decision is ACCEPT_AS_WRITTEN; reader usefulness is LOW; publication disposition is RESEARCH_ONLY.",
  "No answer authority, event identity, shared chronology, typology, fulfilment, universal theological principle, or accepted theology is established.",
] as const);

const ASSESSMENT_BOUNDARIES = Object.freeze([
  "The correspondence is a prompt, not an answer.",
  "No event identity is established.",
  "No shared chronology is established.",
  "No typology or fulfilment is established.",
  "No universal theological principle is established.",
  "No primary reader-facing product approval is established.",
] as const);

const ASSESSMENT_UNRESOLVED = Object.freeze([
  "Practical reader benefit was not demonstrated.",
  "A stronger formulation may require extended future study.",
] as const);

const QUESTION_HINT_KEYS = [
  "format",
  "version",
  "id",
  "assessmentId",
  "source",
  "question",
  "correspondence",
  "hint",
  "interpretationLimit",
  "review",
  "provenance",
] as const;
const PASSAGE_KEYS = [
  "workCode",
  "bookCode",
  "chapterNumber",
  "ranges",
  "stepIds",
] as const;
const REVIEW_KEYS = [
  "decision",
  "readerUsefulness",
  "publicationDisposition",
] as const;
const PROVENANCE_KEYS = [
  "evaluationId",
  "sourceValidatedResultSha256",
  "clusterId",
  "canonicalCandidateIds",
] as const;

function isRecord(value: unknown): value is Record<PropertyKey, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasExactKeys(
  value: Record<PropertyKey, unknown>,
  keys: readonly string[],
): boolean {
  const ownKeys = Reflect.ownKeys(value);
  return ownKeys.length === keys.length &&
    keys.every((key) => Object.hasOwn(value, key)) &&
    ownKeys.every((key) => typeof key === "string" && keys.includes(key));
}

function nonEmptyString(value: unknown): value is string {
  return typeof value === "string" && /\S/u.test(value);
}

function invalid<T>(error: string): ResearchValidationResult<T> {
  return { valid: false, error };
}

function uniqueNonEmptyStrings(
  value: unknown,
  label: string,
): ResearchValidationResult<readonly string[]> {
  if (!Array.isArray(value) || value.length === 0) {
    return invalid(`${label} must be a non-empty array.`);
  }
  const values: string[] = [];
  const seen = new Set<string>();
  for (const entry of value) {
    if (!nonEmptyString(entry)) return invalid(`${label} must contain non-empty strings.`);
    if (seen.has(entry)) return invalid(`${label} must not contain duplicates.`);
    seen.add(entry);
    values.push(entry);
  }
  return { valid: true, value: Object.freeze(values) };
}

function validatePassage(value: unknown, label: string): ResearchValidationResult<QuestionHintPassage> {
  if (!isRecord(value) || !hasExactKeys(value, PASSAGE_KEYS)) {
    return invalid(`${label} must contain exactly workCode, bookCode, chapterNumber, ranges, and stepIds.`);
  }
  if (
    !nonEmptyString(value.workCode) ||
    !nonEmptyString(value.bookCode) ||
    typeof value.chapterNumber !== "number" ||
    !Number.isSafeInteger(value.chapterNumber) ||
    value.chapterNumber < 1
  ) {
    return invalid(`${label} has an invalid Work, Book, or Chapter identity.`);
  }
  const ranges = uniqueNonEmptyStrings(value.ranges, `${label}.ranges`);
  if (!ranges.valid) return ranges;
  const stepIds = uniqueNonEmptyStrings(value.stepIds, `${label}.stepIds`);
  if (!stepIds.valid) return stepIds;
  return {
    valid: true,
    value: Object.freeze({
      workCode: value.workCode,
      bookCode: value.bookCode,
      chapterNumber: value.chapterNumber,
      ranges: ranges.value,
      stepIds: stepIds.value,
    }),
  };
}

export function validateBRMScriptureQuestionHint(
  value: unknown,
): ResearchValidationResult<BRMScriptureQuestionHint> {
  if (!isRecord(value) || !hasExactKeys(value, QUESTION_HINT_KEYS)) {
    return invalid("BRMScriptureQuestionHint must contain exactly its version-1 fields.");
  }
  if (
    value.format !== "BRMScriptureQuestionHint" ||
    value.version !== 1 ||
    !P3_QUESTION_HINT_IDS.includes(value.id as P3QuestionHintId) ||
    value.assessmentId !== P3_ASSESSMENT_ID ||
    !nonEmptyString(value.question) ||
    !nonEmptyString(value.hint) ||
    !nonEmptyString(value.interpretationLimit)
  ) {
    return invalid("BRMScriptureQuestionHint contains an unsupported identity, format, version, or empty string.");
  }
  const source = validatePassage(value.source, "source");
  if (!source.valid) return source;
  const correspondence = validatePassage(value.correspondence, "correspondence");
  if (!correspondence.valid) return correspondence;

  if (!isRecord(value.review) || !hasExactKeys(value.review, REVIEW_KEYS)) {
    return invalid("review must contain exactly decision, readerUsefulness, and publicationDisposition.");
  }
  if (
    value.review.decision !== "ACCEPT_AS_WRITTEN" ||
    !["LOW", "MEDIUM", "HIGH"].includes(String(value.review.readerUsefulness)) ||
    !["RESEARCH_ONLY", "PRODUCT_READY"].includes(String(value.review.publicationDisposition))
  ) {
    return invalid("review contains an unsupported decision, readerUsefulness, or publicationDisposition.");
  }

  if (!isRecord(value.provenance) || !hasExactKeys(value.provenance, PROVENANCE_KEYS)) {
    return invalid("provenance must contain exactly its version-1 fields.");
  }
  const canonicalCandidateIds = uniqueNonEmptyStrings(
    value.provenance.canonicalCandidateIds,
    "provenance.canonicalCandidateIds",
  );
  if (!canonicalCandidateIds.valid) return canonicalCandidateIds;
  if (
    value.provenance.evaluationId !== P3_EVALUATION_ID ||
    !/^[0-9a-f]{64}$/u.test(String(value.provenance.sourceValidatedResultSha256)) ||
    !nonEmptyString(value.provenance.clusterId)
  ) {
    return invalid("provenance contains an invalid Evaluation, cluster, or SHA-256 identity.");
  }

  return {
    valid: true,
    value: Object.freeze({
      format: "BRMScriptureQuestionHint",
      version: 1,
      id: value.id as P3QuestionHintId,
      assessmentId: P3_ASSESSMENT_ID,
      source: source.value,
      question: value.question,
      correspondence: correspondence.value,
      hint: value.hint,
      interpretationLimit: value.interpretationLimit,
      review: Object.freeze({
        decision: "ACCEPT_AS_WRITTEN",
        readerUsefulness: value.review.readerUsefulness as "LOW" | "MEDIUM" | "HIGH",
        publicationDisposition: value.review.publicationDisposition as "RESEARCH_ONLY" | "PRODUCT_READY",
      }),
      provenance: Object.freeze({
        evaluationId: P3_EVALUATION_ID,
        sourceValidatedResultSha256: value.provenance.sourceValidatedResultSha256 as string,
        clusterId: value.provenance.clusterId,
        canonicalCandidateIds: canonicalCandidateIds.value,
      }),
    }),
  };
}

export function canonicalJson(value: unknown): string {
  const normalize = (entry: unknown): unknown => {
    if (Array.isArray(entry)) return entry.map(normalize);
    if (entry !== null && typeof entry === "object") {
      const sorted: Record<string, unknown> = {};
      for (const key of Object.keys(entry).sort()) {
        sorted[key] = normalize((entry as Record<string, unknown>)[key]);
      }
      return sorted;
    }
    if (
      entry === null ||
      typeof entry === "string" ||
      typeof entry === "boolean" ||
      (typeof entry === "number" && Number.isFinite(entry))
    ) {
      return entry;
    }
    throw new P3QuestionHintImportError(
      "DATASET_INVALID",
      "Candidate contains a non-JSON value.",
    );
  };
  return JSON.stringify(normalize(value));
}

function uniqueById<T extends object>(
  values: readonly T[],
  getId: (value: T) => string,
  label: string,
): Map<string, T> {
  const byId = new Map<string, T>();
  for (const value of values) {
    const id = getId(value);
    if (!nonEmptyString(id) || byId.has(id)) {
      throw new P3QuestionHintImportError(
        "SOURCE_EVIDENCE_INVALID",
        `${label} contains a missing or duplicate identity.`,
      );
    }
    byId.set(id, value);
  }
  return byId;
}

function cleanDirectionalAliases(
  text: string,
  directions: readonly P3DirectionalEvidence[],
): string {
  let cleaned = text;
  for (const direction of directions) {
    for (const specificElement of [
      direction.sourceSpecificElement,
      direction.targetSpecificElement,
    ]) {
      const displayElement = specificElement.replace(/^[AB]\d+\s+/u, "");
      cleaned = cleaned.replaceAll(specificElement, displayElement);
    }
  }
  return cleaned;
}

function buildQuestion(
  textReview: P3TextReviewEvidence,
  canonical: P3CanonicalEvidence,
  cluster: P3ClusterEvidence,
  directions: readonly P3DirectionalEvidence[],
): string {
  const postTextClaim = cleanDirectionalAliases(textReview.postTextClaim, directions);
  const comparisonClaim = /^Compare how (.+) are (.+)\.$/u.exec(postTextClaim);
  if (comparisonClaim !== null) {
    return `How are ${comparisonClaim[1]} ${comparisonClaim[2]}?`;
  }
  if (postTextClaim.endsWith("?")) return postTextClaim;
  const canonicalQuestion = cleanDirectionalAliases(canonical.canonicalQuestion, directions);
  if (canonicalQuestion.endsWith("?")) return canonicalQuestion;
  const clusterQuestion = cleanDirectionalAliases(cluster.coreQuestion, directions);
  if (clusterQuestion.endsWith("?")) return clusterQuestion;
  throw new P3QuestionHintImportError(
    "SOURCE_EVIDENCE_INVALID",
    `No validated question text is available for ${cluster.clusterId}.`,
  );
}

function buildHint(
  cluster: P3ClusterEvidence,
  canonical: P3CanonicalEvidence,
  textReview: P3TextReviewEvidence,
): string {
  return [
    "When returning to Ezekiel 12, 2 Thessalonians 2 may invite a reader to notice a possible comparison.",
    cluster.answerFunction,
    canonical.canonicalAnswerFunction,
    `The text review reports: ${textReview.textualFinding}`,
    `The reviewed scope is: ${cluster.whatItShows}`,
  ].join(" ");
}

function buildInterpretationLimit(
  cluster: P3ClusterEvidence,
  canonical: P3CanonicalEvidence,
  textReview: P3TextReviewEvidence,
): string {
  const limitingText = textReview.limitingText.map((item) => {
    const passage = item.chapter === "A" ? "Ezekiel 12" : "2 Thessalonians 2";
    return `${passage}:${item.verse} “${item.quote}”`;
  });
  return [
    `The semantic cluster does not show: ${cluster.whatItDoesNotShow}`,
    `The canonical comparison does not show: ${canonical.whatItDoesNotShow}`,
    limitingText.length === 0 ? "" : `Limiting text noted by review: ${limitingText.join("; ")}.`,
    textReview.missingExpectedText.length === 0
      ? ""
      : `Missing expected evidence noted by review: ${textReview.missingExpectedText.join("; ")}`,
    "No event identity, shared chronology, typology, fulfilment, or universal theological principle is established. No accepted theological conclusion is established.",
  ].filter(Boolean).join(" ");
}

function passageFromRows(
  rows: readonly P3MatrixEvidence[],
  source: boolean,
): QuestionHintPassage {
  const ranges = [...new Set(rows.map((row) => source ? row.sourceRange : row.targetRange))];
  const stepIds = [...new Set(rows.map((row) => source ? row.sourceStepId : row.targetStepId))];
  return Object.freeze({
    workCode: "KJV",
    bookCode: source ? "Ezek" : "2Thess",
    chapterNumber: source ? 12 : 2,
    ranges: Object.freeze(ranges),
    stepIds: Object.freeze(stepIds),
  });
}

function resolveQuestionHintSource(
  input: P3QuestionHintSource,
): readonly BRMScriptureQuestionHint[] {
  const { model } = input;
  const independentClusters = model.semanticClusters.filter((cluster) => cluster.independentFinding);
  if (
    independentClusters.length !== model.counts.independentProductFindingCount ||
    independentClusters.length !== EXPECTED_FINDINGS.length
  ) {
    throw new P3QuestionHintImportError(
      "SOURCE_EVIDENCE_INVALID",
      "Independent semantic-cluster count does not equal the validated P3 count or expected two findings.",
    );
  }

  const expectedClusterIds = new Set<string>(EXPECTED_FINDINGS.map((finding) => finding.clusterId));
  if (
    new Set(independentClusters.map((cluster) => cluster.clusterId)).size !== independentClusters.length ||
    independentClusters.some((cluster) => !expectedClusterIds.has(cluster.clusterId))
  ) {
    throw new P3QuestionHintImportError(
      "SOURCE_EVIDENCE_INVALID",
      "Independent semantic clusters do not match the two expected P3 identities.",
    );
  }

  const clustersById = uniqueById(model.semanticClusters, (cluster) => cluster.clusterId, "semanticClusters");
  const canonicalCandidates = model.canonicalCandidatesFrozen.candidates;
  const canonicalById = uniqueById(
    canonicalCandidates,
    (candidate) => candidate.canonicalCandidateId,
    "canonical candidates",
  );
  const directionsById = uniqueById(
    model.directionalCandidates,
    (direction) => direction.directionalCandidateId,
    "directional candidates",
  );
  const matricesById = uniqueById(model.directedMatrix, (row) => row.matrixId, "directed matrix");
  const reviewsById = uniqueById(
    model.textReviewDecisions.decisions,
    (decision) => decision.canonicalCandidateId,
    "text review decisions",
  );
  const chapterASteps = uniqueById(input.chapterASteps, (step) => step.stepId, "Chapter A extraction");
  const chapterBSteps = uniqueById(input.chapterBSteps, (step) => step.stepId, "Chapter B extraction");

  if (
    canonicalJson([...chapterASteps.keys()]) !== canonicalJson(model.extraction.chapterAStepIds) ||
    canonicalJson([...chapterBSteps.keys()]) !== canonicalJson(model.extraction.chapterBStepIds)
  ) {
    throw new P3QuestionHintImportError(
      "SOURCE_EVIDENCE_INVALID",
      "P3 extracted Step IDs do not match the hash-verified input package.",
    );
  }

  return EXPECTED_FINDINGS.map((expected) => {
    const cluster = clustersById.get(expected.clusterId);
    const canonical = canonicalById.get(expected.canonicalCandidateId);
    if (cluster === undefined || canonical === undefined) {
      throw new P3QuestionHintImportError(
        "SOURCE_EVIDENCE_INVALID",
        `Expected cluster or canonical candidate is missing for ${expected.clusterId}.`,
      );
    }
    if (
      !cluster.independentFinding ||
      cluster.primaryCanonicalCandidateIds.length !== 1 ||
      cluster.primaryCanonicalCandidateIds[0] !== expected.canonicalCandidateId ||
      cluster.secondaryCanonicalCandidateIds.length !== 0 ||
      canonical.memberDirectionalCandidateIds.length === 0 ||
      new Set(canonical.memberDirectionalCandidateIds).size !== canonical.memberDirectionalCandidateIds.length
    ) {
      throw new P3QuestionHintImportError(
        "SOURCE_EVIDENCE_INVALID",
        `Cluster-to-canonical-candidate relation is incomplete or contradictory for ${expected.clusterId}.`,
      );
    }

    const directions = canonical.memberDirectionalCandidateIds.map((id) => {
      const direction = directionsById.get(id);
      if (direction === undefined) {
        throw new P3QuestionHintImportError(
          "SOURCE_EVIDENCE_INVALID",
          `Directional candidate "${id}" is missing from ${expected.canonicalCandidateId}.`,
        );
      }
      const row = matricesById.get(direction.matrixId);
      if (row === undefined) {
        throw new P3QuestionHintImportError(
          "SOURCE_EVIDENCE_INVALID",
          `Matrix row "${direction.matrixId}" is missing for ${id}.`,
        );
      }
      if (row.interfaceRetention === "REJECT") {
        throw new P3QuestionHintImportError(
          "SOURCE_EVIDENCE_INVALID",
          `Rejected matrix row "${row.matrixId}" cannot support an imported result.`,
        );
      }
      const sourceSteps = row.direction === "A_TO_B" ? chapterASteps : chapterBSteps;
      const targetSteps = row.direction === "A_TO_B" ? chapterBSteps : chapterASteps;
      if (
        sourceSteps.get(row.sourceStepId)?.sourceRange !== row.sourceRange ||
        targetSteps.get(row.targetStepId)?.sourceRange !== row.targetRange
      ) {
        throw new P3QuestionHintImportError(
          "SOURCE_EVIDENCE_INVALID",
          `Matrix row "${row.matrixId}" Step identities or ranges disagree with the source package.`,
        );
      }
      return Object.freeze({ direction, row });
    });

    const forwardRows = directions
      .filter(({ row }) => row.direction === "A_TO_B")
      .map(({ row }) => row);
    const reverseRows = directions
      .filter(({ row }) => row.direction === "B_TO_A")
      .map(({ row }) => row);
    if (forwardRows.length === 0 || reverseRows.length === 0) {
      throw new P3QuestionHintImportError(
        "SOURCE_EVIDENCE_INVALID",
        `Canonical candidate "${expected.canonicalCandidateId}" lacks forward or reciprocal evidence.`,
      );
    }
    const reversePairs = new Set(reverseRows.map((row) => `${row.targetStepId}|${row.sourceStepId}`));
    if (forwardRows.some((row) => !reversePairs.has(`${row.sourceStepId}|${row.targetStepId}`))) {
      throw new P3QuestionHintImportError(
        "SOURCE_EVIDENCE_INVALID",
        `Canonical candidate "${expected.canonicalCandidateId}" has unverified reciprocal matrix evidence.`,
      );
    }

    const textReview = reviewsById.get(expected.canonicalCandidateId);
    if (textReview === undefined) {
      throw new P3QuestionHintImportError(
        "SOURCE_EVIDENCE_INVALID",
        `Text-review decision is missing for ${expected.canonicalCandidateId}.`,
      );
    }
    const question = buildQuestion(
      textReview,
      canonical,
      cluster,
      directions.map(({ direction }) => direction),
    );
    const hint = buildHint(cluster, canonical, textReview);
    const interpretationLimit = buildInterpretationLimit(cluster, canonical, textReview);
    const hintValue: BRMScriptureQuestionHint = {
      format: "BRMScriptureQuestionHint",
      version: 1,
      id: expected.resultId,
      assessmentId: P3_ASSESSMENT_ID,
      source: passageFromRows(forwardRows, true),
      question,
      correspondence: passageFromRows(forwardRows, false),
      hint,
      interpretationLimit,
      review: {
        decision: "ACCEPT_AS_WRITTEN",
        readerUsefulness: "LOW",
        publicationDisposition: "RESEARCH_ONLY",
      },
      provenance: {
        evaluationId: P3_EVALUATION_ID,
        sourceValidatedResultSha256: input.sourceValidatedResultSha256,
        clusterId: expected.clusterId,
        canonicalCandidateIds: [expected.canonicalCandidateId],
      },
    };
    const validatedHint = validateBRMScriptureQuestionHint(hintValue);
    if (!validatedHint.valid) {
      throw new P3QuestionHintImportError(
        "QUESTION_HINT_INVALID",
        validatedHint.error,
      );
    }
    return validatedHint.value;
  });
}

function validateReviewInput(
  review: unknown,
  sourceSha256: string,
): void {
  const reviewKeys = [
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
  if (
    !isRecord(review) ||
    !hasExactKeys(review, reviewKeys) ||
    !isRecord(review.review) ||
    !hasExactKeys(review.review, [
      "decision",
      "readerUsefulness",
      "publicationDisposition",
      "note",
    ]) ||
    !Array.isArray(review.expectedResultLocalIds)
  ) {
    throw new P3QuestionHintImportError(
      "SOURCE_EVIDENCE_INVALID",
      "Human review input has an unsupported shape.",
    );
  }
  if (
    review.format !== "BRMP3QuestionHintImportReview" ||
    review.version !== 1 ||
    review.sourceValidatedResultSha256 !== sourceSha256 ||
    review.researchRunId !== P3_RESEARCH_RUN_ID ||
    review.evaluationId !== P3_EVALUATION_ID ||
    review.assessmentId !== P3_ASSESSMENT_ID ||
    review.review.decision !== "ACCEPT_AS_WRITTEN" ||
    review.review.readerUsefulness !== "LOW" ||
    review.review.publicationDisposition !== "RESEARCH_ONLY" ||
    review.review.note !== REVIEW_NOTE ||
    canonicalJson(review.expectedResultLocalIds) !== canonicalJson(P3_QUESTION_HINT_IDS) ||
    review.authoritativeContentSource !== "model-result.validated.json" ||
    review.productionPersistenceAuthorized !== false
  ) {
    throw new P3QuestionHintImportError(
      "SOURCE_EVIDENCE_INVALID",
      "Human review input is unsupported, mismatched, or does not preserve the reviewed boundary.",
    );
  }
}

function outcomePackage(): { readonly outcomes: readonly EvaluationOutcome[] } {
  return Object.freeze({
    outcomes: Object.freeze(OUTCOME_STATEMENTS.map((statement) => Object.freeze({ statement }))),
  });
}

function closeP3Evaluation(
  hints: readonly BRMScriptureQuestionHint[],
  researchState: ResearchState,
): Evaluation {
  const outcomes = outcomePackage();
  const openEvaluation: Evaluation = {
    id: P3_EVALUATION_ID,
    researchRunId: P3_RESEARCH_RUN_ID,
    purpose: {
      statement: "Preserve two reviewed P3 Scripture Question–Hint pairs as bounded research results for later read-only UI presentation.",
    },
    targetSet: {
      targets: [
        { kind: "scripture-location", id: "KJV:Ezek:12" },
        { kind: "scripture-location", id: "KJV:2Thess:2" },
      ],
    },
    scope: {
      statement: "Ezekiel 12 and 2 Thessalonians 2 only; Question–Hint correspondence, not answer authority, event identity, chronology identity, typology, fulfilment, or accepted theology.",
    },
    inputSet: {
      inputs: [{
        reference: { kind: "p3-validated-result", id: "p3-gca-db-v1" },
        use: "validated source for compact Question–Hint projection",
      }],
    },
    plan: {
      status: "executed",
      content: "Deterministic P3 Question–Hint import V1.",
    },
    planAmendments: [],
    executionRecord: {
      status: "finished",
      details: "One bounded deterministic import; no model execution and no database schema change.",
    },
    executionHistory: {
      operations: [{
        kind: "researcher-operation",
        localId: P3_OPERATION_ID,
        description: "Convert validated P3 independent findings into compact Scripture Question–Hint results.",
        planning: { status: "planned" },
        execution: {
          status: "finished",
          details: "Deterministically projected the two validated independent P3 findings without model execution.",
        },
      }],
      results: hints.map((hint) => ({
        kind: "researcher-judgment" as const,
        localId: hint.id,
        producedBy: P3_OPERATION_ID,
        outcome: "retained-research-only",
        content: canonicalJson(hint),
      })),
      ambiguities: [],
      stops: [],
    },
    completion: { status: "completed" },
    outcomePackage: outcomes,
  };
  const declaration: EvaluationFormalClosure = {
    executionDisposition: "finished",
    noFurtherExecution: true,
    materialHistory: {
      complete: true,
      localIds: [
        P3_OPERATION_ID,
        ...hints.map((hint) => hint.id),
      ],
      outcomeStatements: OUTCOME_STATEMENTS,
    },
  };
  const closed = closeEvaluation(openEvaluation, declaration, researchState);
  if (!closed.valid) {
    throw new P3QuestionHintImportError(
      "DATASET_INVALID",
      `Constructed Evaluation did not pass formal closure: ${closed.error}`,
    );
  }
  return closed.value;
}

function completeP3Assessment(
  evaluation: Evaluation,
  review: P3QuestionHintReviewInput,
  researchState: ResearchState,
): Assessment {
  const candidate: Assessment = {
    id: P3_ASSESSMENT_ID,
    researchRunId: P3_RESEARCH_RUN_ID,
    subject: {
      references: [
        { kind: "evaluation", id: P3_EVALUATION_ID },
        { kind: "p3-validated-result", id: "p3-gca-db-v1" },
      ],
    },
    evaluationBasis: {
      evaluations: [{
        evaluationId: P3_EVALUATION_ID,
        resultLocalIds: [...P3_QUESTION_HINT_IDS],
      }],
    },
    epistemicStatement: {
      statement: `ACCEPT_AS_WRITTEN. The literal correspondence is retained as bounded research material. Reader usefulness is LOW and publication disposition is RESEARCH_ONLY because practical help to a Scripture reader was not demonstrated. ${review.review.note}`,
    },
    boundarySet: {
      kind: "boundary-set",
      items: ASSESSMENT_BOUNDARIES,
    },
    materialUnresolvedSet: {
      kind: "material-unresolved-set",
      items: ASSESSMENT_UNRESOLVED,
    },
  };
  const completed = completeAssessment(candidate, [evaluation], researchState);
  if (!completed.valid) {
    throw new P3QuestionHintImportError(
      "DATASET_INVALID",
      `Constructed Assessment did not validate as completed: ${completed.error}`,
    );
  }
  return completed.value;
}

export function buildP3QuestionHintImport(
  input: P3QuestionHintImportInput,
): P3QuestionHintImportResult {
  if (
    !/^[0-9a-f]{64}$/u.test(input.source.sourceValidatedResultSha256) ||
    input.source.sourceValidatedResultSha256 !== P3_VALIDATED_RESULT_SHA256
  ) {
    throw new P3QuestionHintImportError(
      "SOURCE_EVIDENCE_INVALID",
      "Validated P3 result SHA-256 does not match the frozen source identity.",
    );
  }
  validateReviewInput(input.review, input.source.sourceValidatedResultSha256);

  const existing = validateEvaluationAssessmentDataset(
    input.existingDataset,
    input.researchState,
  );
  if (!existing.valid) {
    throw new P3QuestionHintImportError(
      "DATASET_INVALID",
      `Existing Evaluation/Assessment dataset is invalid: ${existing.error}`,
    );
  }
  if (existing.value.version !== EVALUATION_ASSESSMENT_VERSION) {
    throw new P3QuestionHintImportError(
      "DATASET_INVALID",
      "A version-2 dataset is required; dry-run does not upgrade or rewrite version 1.",
    );
  }
  const runExists = input.researchState.runs.some((run) => run.id === P3_RESEARCH_RUN_ID);
  if (!runExists) {
    throw new P3QuestionHintImportError(
      "DATASET_INVALID",
      `ResearchState does not contain the required owner "${P3_RESEARCH_RUN_ID}".`,
    );
  }

  const hints = resolveQuestionHintSource(input.source);
  const evaluation = closeP3Evaluation(hints, input.researchState);
  const assessment = completeP3Assessment(evaluation, input.review, input.researchState);

  const existingEvaluation = existing.value.evaluations.find((record) => record.id === P3_EVALUATION_ID);
  const existingAssessment = existing.value.assessments.find((record) => record.id === P3_ASSESSMENT_ID);
  if (existingEvaluation !== undefined || existingAssessment !== undefined) {
    if (
      existingEvaluation !== undefined &&
      existingAssessment !== undefined &&
      canonicalJson(existingEvaluation) === canonicalJson(evaluation) &&
      canonicalJson(existingAssessment) === canonicalJson(assessment)
    ) {
      return {
        status: "already-imported",
        dataset: existing.value,
        questionHints: hints,
        evaluation: existingEvaluation,
        assessment: existingAssessment,
        existingDataset: existing.value,
        newEvaluationCount: 0,
        newAssessmentCount: 0,
        newResultCount: 0,
        existingEvaluationsPreserved: true,
        existingAssessmentsPreserved: true,
        existingArrayOrderPreserved: true,
      };
    }
    return {
      status: "identity-collision",
      error: "One or both stable P3 identities already exist with different or incomplete content.",
    };
  }

  const candidate = {
    format: existing.value.format,
    version: existing.value.version,
    evaluations: [...existing.value.evaluations, evaluation],
    assessments: [...existing.value.assessments, assessment],
  };
  const validatedCandidate = validateEvaluationAssessmentDataset(
    candidate,
    input.researchState,
  );
  if (!validatedCandidate.valid) {
    throw new P3QuestionHintImportError(
      "DATASET_INVALID",
      `Complete candidate dataset did not validate: ${validatedCandidate.error}`,
    );
  }
  const evolution = validateEvaluationAssessmentDatasetEvolution(
    existing.value,
    validatedCandidate.value,
    input.researchState,
  );
  if (!evolution.valid) {
    throw new P3QuestionHintImportError(
      "DATASET_INVALID",
      `Candidate does not preserve the existing dataset: ${evolution.error}`,
    );
  }
  const evaluationPrefix = evolution.value.evaluations.slice(0, existing.value.evaluations.length);
  const assessmentPrefix = evolution.value.assessments.slice(0, existing.value.assessments.length);
  if (
    canonicalJson(evaluationPrefix) !== canonicalJson(existing.value.evaluations) ||
    canonicalJson(assessmentPrefix) !== canonicalJson(existing.value.assessments)
  ) {
    throw new P3QuestionHintImportError(
      "DATASET_INVALID",
      "Existing dataset records or array order changed during candidate construction.",
    );
  }

  return {
    status: "ready",
    dataset: evolution.value,
    questionHints: hints,
    evaluation: evolution.value.evaluations.at(-1)!,
    assessment: evolution.value.assessments.at(-1)!,
    existingDataset: existing.value,
    newEvaluationCount: 1,
    newAssessmentCount: 1,
    newResultCount: 2,
    existingEvaluationsPreserved: true,
    existingAssessmentsPreserved: true,
    existingArrayOrderPreserved: true,
  };
}

export function emptyP3QuestionHintDataset(): EvaluationAssessmentDataset {
  return Object.freeze({
    format: EVALUATION_ASSESSMENT_FORMAT,
    version: EVALUATION_ASSESSMENT_VERSION,
    evaluations: Object.freeze([]),
    assessments: Object.freeze([]),
  });
}

export function expectedP3QuestionHintReviewIds(): readonly P3QuestionHintId[] {
  return P3_QUESTION_HINT_IDS;
}

export function p3QuestionHintOutcomeStatements(): readonly string[] {
  return OUTCOME_STATEMENTS;
}

export function p3QuestionHintAssessmentBoundaries(): readonly string[] {
  return ASSESSMENT_BOUNDARIES;
}

export function p3QuestionHintAssessmentUnresolved(): readonly string[] {
  return ASSESSMENT_UNRESOLVED;
}
