import type {
  P3CanonicalCandidate,
  P3ConclusionStrength,
  P3DirectedMatrixRow,
  P3FutureMetrics,
  P3ModelResult,
  P3ModelResultCounts,
  P3ModelResultValidationContext,
  P3ResponsibilityRow,
  P3SemanticCluster,
  P3TextReviewDecision,
} from "./p3DbPilotResultTypes.js";
import type { P3ChapterResultIdentity } from "./p3DbPilotResultTypes.js";

const INPUT_HASH_PATTERN = /^[0-9a-f]{64}$/u;
const PLACEHOLDER_PATTERN = /\b(?:varies|see above|same as above|depends|depends on context|see source|see target|tbd|generic|as applicable)\b/iu;
const PRINCIPLE_SUBTYPES = new Set([
  "DIVINE_PRINCIPLE",
  "DIVINE_COMMAND",
  "DIVINE_JUDGMENT",
  "DIVINE_PROCEDURE",
]);
const STOP_STATUSES = new Set([
  "INPUT_IDENTITY_MISMATCH",
  "INPUT_BOUNDARY_CONTAMINATION",
  "DATABASE_INTEGRITY_FAILURE",
  "REVISION_SELECTION_REQUIRED",
  "SCRIPTURE_TEXT_UNAVAILABLE",
  "MATRIX_COUNT_MISMATCH",
  "GENERIC_TEMPLATE_EXCESS",
  "PLACEHOLDER_FIELD_FOUND",
  "CLUSTER_OVERLAP_NOT_AUDITED",
  "MODEL_ACTUAL_NOT_RECORDED",
  "COST_DATA_UNAVAILABLE",
  "P3_DB_PILOT_INCOMPLETE",
]);

const TOP_LEVEL_KEYS = [
  "format", "version", "runIdentity", "identityCheck", "extraction", "directedMatrix",
  "directionalCandidates", "canonicalCandidatesFrozen", "textReviewDecisions",
  "responsibilityAudit", "lossAudit", "semanticClusters", "strongestFindings", "counts",
  "completion",
] as const;

const COUNT_KEYS = [
  "chapterAStepCount", "chapterBStepCount", "matrixRowCount",
  "retainedDirectionalRecordCount", "weakRetainedDirectionalRecordCount",
  "rejectedMatrixRowCount", "preTextCanonicalCandidateCount", "confirmedUnchangedCount",
  "confirmedNarrowedCount", "confirmedReframedCount", "downgradedByTextCount",
  "mergedAfterTextCount", "rejectedAfterTextCount", "semanticClusterCount",
  "independentProductFindingCount", "finalVerdictCount", "divinePrincipleCount",
  "textualReminderCount", "structuralObservationCount", "openQuestionCount",
  "unresolvedCount", "tier1FindingCount", "tier2FindingCount", "tier3FindingCount",
] as const satisfies readonly (keyof P3ModelResultCounts)[];

const MATRIX_KEYS = [
  "matrixId", "direction", "sourceStepId", "targetStepId", "sourceRange", "targetRange",
  "sourceActor", "targetActor", "sourceAction", "targetAction", "sourceObject", "targetObject",
  "sourceCondition", "targetCondition", "sourceResult", "targetResult", "normalizedActorRelation",
  "normalizedActionRelation", "normalizedConditionResultRelation", "concreteInterfaces",
  "interfaceRetention",
] as const;

const DIRECTIONAL_CANDIDATE_KEYS = [
  "directionalCandidateId", "matrixId", "sourceSpecificElement", "targetSpecificElement",
  "question", "questionContainsSourceSpecificElement", "questionContainsTargetSpecificElement",
  "questionWouldStillFitUnrelatedPair", "substituteUnrelatedSourceStepId",
  "substituteUnrelatedTargetStepId", "substitutedQuestion", "questionStillWorks",
  "counterfactualReason", "interfaceRetention",
] as const;

const CANONICAL_CANDIDATE_KEYS = [
  "canonicalCandidateId", "title", "memberDirectionalCandidateIds", "canonicalQuestion",
  "canonicalAnswerFunction", "distinctEvidenceUnits", "directionalDifference",
  "normalizationDecision", "interfaceRetention", "preTextConclusionStrength", "whatItShows",
  "whatItDoesNotShow",
] as const;

const TEXT_EVIDENCE_KEYS = ["chapter", "verse", "quote"] as const;
const TEXT_REVIEW_KEYS = [
  "canonicalCandidateId", "preTextClaim", "supportingText", "limitingText",
  "contradictingText", "missingExpectedText", "textualFinding", "postTextClaim",
  "changedFields", "changeReason", "doesTextSupportInterface", "doesTextSupportQuestion",
  "doesTextSupportAnswerFunction", "doesTextSupportConclusionStrength",
  "doesTextRequireDowngrade", "textualDecision",
] as const;
const RESPONSIBILITY_KEYS = [
  "canonicalCandidateId", "dutyBearer", "dutyBeneficiary", "resourceSource",
  "resourceRecipient", "burdenBearer", "finalController",
] as const;
const LOSS_AUDIT_KEYS = [
  "directionalCandidateId", "disposition", "canonicalCandidateId", "reason",
] as const;
const CLUSTER_KEYS = [
  "clusterId", "title", "primaryCanonicalCandidateIds", "secondaryCanonicalCandidateIds",
  "coreQuestion", "answerFunction", "conclusionStrength", "tier", "overlapsWithClusters",
  "overlapType", "independentFinding", "whatItShows", "whatItDoesNotShow",
] as const;
const FINDING_KEYS = ["findingId", "semanticClusterId", "title", "finding"] as const;

export class P3ModelResultValidationError extends Error {
  constructor(
    readonly code: string,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "P3ModelResultValidationError";
  }
}

function fail(code: string, message: string): never {
  throw new P3ModelResultValidationError(code, message);
}

function object(value: unknown, field: string, allowedKeys?: readonly string[]): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      Object.getPrototypeOf(value) !== Object.prototype) {
    return fail("RESULT_INVALID", `${field} must be a plain JSON object.`);
  }
  const result = value as Record<string, unknown>;
  if (allowedKeys && (Object.keys(result).length !== allowedKeys.length ||
      allowedKeys.some((key) => !Object.hasOwn(result, key)))) {
    return fail("RESULT_INVALID", `${field} must contain exactly: ${allowedKeys.join(", ")}.`);
  }
  return result;
}

function array(value: unknown, field: string): readonly unknown[] {
  if (!Array.isArray(value)) return fail("RESULT_INVALID", `${field} must be an array.`);
  return value;
}

function nonEmptyString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    return fail("RESULT_INVALID", `${field} must be a non-empty string.`);
  }
  return value;
}

function positiveInteger(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1) {
    return fail("RESULT_INVALID", `${field} must be a positive safe integer.`);
  }
  return value;
}

function nonNegativeInteger(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    return fail("RESULT_INVALID", `${field} must be a non-negative safe integer.`);
  }
  return value;
}

function boolean(value: unknown, field: string): boolean {
  if (typeof value !== "boolean") return fail("RESULT_INVALID", `${field} must be a boolean.`);
  return value;
}

function stringList(value: unknown, field: string, allowEmpty = false): readonly string[] {
  const values = array(value, field).map((entry, index) => nonEmptyString(entry, `${field}[${index}]`));
  if (!allowEmpty && values.length === 0) return fail("RESULT_INVALID", `${field} must not be empty.`);
  if (new Set(values).size !== values.length) return fail("RESULT_INVALID", `${field} must not contain duplicates.`);
  return values;
}

function enumValue<const T extends readonly string[]>(
  value: unknown,
  allowed: T,
  field: string,
): T[number] {
  if (typeof value !== "string" || !allowed.includes(value)) {
    return fail("RESULT_INVALID", `${field} must be one of ${allowed.join(", ")}.`);
  }
  return value as T[number];
}

function validateConclusionScope(
  value: Record<string, unknown>,
  strength: P3ConclusionStrength,
  field: string,
  optionalKeys: readonly string[],
): void {
  const principleKeys = ["principleSubtype", "scope", "generalizationAllowed"];
  const allowed = new Set([...Object.keys(value), ...optionalKeys, ...principleKeys]);
  const unknown = Object.keys(value).filter((key) => !allowed.has(key));
  if (unknown.length > 0) return fail("RESULT_INVALID", `${field} contains unsupported fields: ${unknown.join(", ")}.`);
  if (strength !== "DIVINE_PRINCIPLE") {
    if (principleKeys.some((key) => Object.hasOwn(value, key))) {
      fail("RESULT_INVALID", `${field} may only include divine-principle scope fields for DIVINE_PRINCIPLE.`);
    }
    return;
  }
  const subtype = nonEmptyString(value.principleSubtype, `${field}.principleSubtype`);
  if (!PRINCIPLE_SUBTYPES.has(subtype)) {
    fail("RESULT_INVALID", `${field}.principleSubtype must identify a divine principle.`);
  }
  const scope = nonEmptyString(value.scope, `${field}.scope`);
  if (scope.length < 12 || /^(?:general|all contexts|universal|everywhere)$/iu.test(scope.trim())) {
    fail("RESULT_INVALID", `${field}.scope must be specific and non-generic.`);
  }
  enumValue(value.generalizationAllowed, ["NONE", "ANALOGICAL_ONLY", "DIRECT"], `${field}.generalizationAllowed`);
}

function validateNoDatabaseMutationClaim(value: unknown, field = "result"): void {
  if (Array.isArray(value)) {
    value.forEach((entry, index) => validateNoDatabaseMutationClaim(entry, `${field}[${index}]`));
    return;
  }
  if (!value || typeof value !== "object") return;
  for (const [key, entry] of Object.entries(value)) {
    if (/database.*(?:modified|changed|written)|(?:modified|changed|written).*database/iu.test(key) &&
        entry !== false && entry !== "NO" && entry !== "UNCHANGED") {
      fail("RESULT_INVALID", `${field}.${key} must not claim that an input database was modified.`);
    }
    validateNoDatabaseMutationClaim(entry, `${field}.${key}`);
  }
}

function validateHashes(value: unknown, context: P3ModelResultValidationContext): Readonly<Record<string, string>> {
  const hashes = object(value, "runIdentity.inputHashes");
  const expectedEntries = Object.entries(context.inputHashes).sort(([left], [right]) => left.localeCompare(right));
  const actualNames = Object.keys(hashes).sort();
  if (actualNames.length !== expectedEntries.length ||
      actualNames.some((name, index) => name !== expectedEntries[index]?.[0])) {
    fail("INPUT_HASH_MISMATCH", "runIdentity.inputHashes must contain exactly the supplied Slice A input files.");
  }
  const result: Record<string, string> = {};
  for (const [name, expectedHash] of expectedEntries) {
    const actualHash = hashes[name];
    if (typeof actualHash !== "string" || !INPUT_HASH_PATTERN.test(actualHash) ||
        actualHash !== expectedHash) {
      fail("INPUT_HASH_MISMATCH", `Input hash for ${name} does not match the Slice A package.`);
    }
    result[name] = actualHash;
  }
  return Object.freeze(result);
}

function validateChapterIdentity(
  value: unknown,
  expected: P3ChapterResultIdentity,
  field: string,
): P3ChapterResultIdentity {
  const identity = object(value, field, ["workCode", "bookCode", "chapter", "absoluteChapter"]);
  if (identity.workCode !== "KJV" || identity.bookCode !== expected.bookCode ||
      identity.chapter !== expected.chapter || identity.absoluteChapter !== expected.absoluteChapter) {
    fail("RESULT_INVALID", `${field} does not match the fixed P3 chapter identity.`);
  }
  return Object.freeze({
    workCode: "KJV",
    bookCode: expected.bookCode,
    chapter: expected.chapter,
    absoluteChapter: expected.absoluteChapter,
  });
}

function validateMatrixRow(
  value: unknown,
  index: number,
  context: P3ModelResultValidationContext,
): P3DirectedMatrixRow {
  const field = `directedMatrix[${index}]`;
  const row = object(value, field, MATRIX_KEYS);
  nonEmptyString(row.matrixId, `${field}.matrixId`);
  const direction = enumValue(row.direction, ["A_TO_B", "B_TO_A"], `${field}.direction`);
  const sourceStepId = nonEmptyString(row.sourceStepId, `${field}.sourceStepId`);
  const targetStepId = nonEmptyString(row.targetStepId, `${field}.targetStepId`);
  const source = direction === "A_TO_B" ? context.chapterASteps : context.chapterBSteps;
  const target = direction === "A_TO_B" ? context.chapterBSteps : context.chapterASteps;
  const sourceStep = source.find((step) => step.stepId === sourceStepId);
  const targetStep = target.find((step) => step.stepId === targetStepId);
  if (!sourceStep || !targetStep) {
    fail("UNKNOWN_STEP_ID", `${field} references a Step outside its declared source/target direction.`);
  }
  const sourceRange = nonEmptyString(row.sourceRange, `${field}.sourceRange`);
  const targetRange = nonEmptyString(row.targetRange, `${field}.targetRange`);
  if (sourceRange !== sourceStep.sourceRange || targetRange !== targetStep.sourceRange) {
    fail("RESULT_INVALID", `${field} sourceRange/targetRange must match the referenced exported Steps.`);
  }
  const retention = enumValue(row.interfaceRetention, ["RETAIN", "WEAK_RETAIN", "REJECT"], `${field}.interfaceRetention`);
  const concreteInterfaces = stringList(row.concreteInterfaces, `${field}.concreteInterfaces`, true);
  if (retention !== "REJECT") {
    if (concreteInterfaces.length === 0 ||
        concreteInterfaces.some((entry) => PLACEHOLDER_PATTERN.test(entry))) {
      fail("RESULT_INVALID", `${field} retained rows need concrete, non-placeholder interfaces.`);
    }
  }
  const textFields = [
    "sourceActor", "targetActor", "sourceAction", "targetAction", "sourceObject",
    "targetObject", "sourceCondition", "targetCondition", "sourceResult", "targetResult",
    "normalizedActorRelation", "normalizedActionRelation", "normalizedConditionResultRelation",
  ] as const;
  for (const key of textFields) nonEmptyString(row[key], `${field}.${key}`);
  return Object.freeze({
    matrixId: row.matrixId as string,
    direction,
    sourceStepId,
    targetStepId,
    sourceRange,
    targetRange,
    sourceActor: row.sourceActor as string,
    targetActor: row.targetActor as string,
    sourceAction: row.sourceAction as string,
    targetAction: row.targetAction as string,
    sourceObject: row.sourceObject as string,
    targetObject: row.targetObject as string,
    sourceCondition: row.sourceCondition as string,
    targetCondition: row.targetCondition as string,
    sourceResult: row.sourceResult as string,
    targetResult: row.targetResult as string,
    normalizedActorRelation: row.normalizedActorRelation as string,
    normalizedActionRelation: row.normalizedActionRelation as string,
    normalizedConditionResultRelation: row.normalizedConditionResultRelation as string,
    concreteInterfaces: Object.freeze([...concreteInterfaces]),
    interfaceRetention: retention,
  });
}

function validateDirectionalCandidate(
  value: unknown,
  index: number,
  matricesById: ReadonlyMap<string, P3DirectedMatrixRow>,
  context: P3ModelResultValidationContext,
) {
  const field = `directionalCandidates[${index}]`;
  const candidate = object(value, field, DIRECTIONAL_CANDIDATE_KEYS);
  const directionalCandidateId = nonEmptyString(candidate.directionalCandidateId, `${field}.directionalCandidateId`);
  const matrixId = nonEmptyString(candidate.matrixId, `${field}.matrixId`);
  const matrix = matricesById.get(matrixId);
  if (!matrix || matrix.interfaceRetention === "REJECT") {
    fail("RESULT_INVALID", `${field}.matrixId must reference a retained matrix row.`);
  }
  const sourceSpecificElement = nonEmptyString(candidate.sourceSpecificElement, `${field}.sourceSpecificElement`);
  const targetSpecificElement = nonEmptyString(candidate.targetSpecificElement, `${field}.targetSpecificElement`);
  const question = nonEmptyString(candidate.question, `${field}.question`);
  const containsSource = boolean(candidate.questionContainsSourceSpecificElement, `${field}.questionContainsSourceSpecificElement`);
  const containsTarget = boolean(candidate.questionContainsTargetSpecificElement, `${field}.questionContainsTargetSpecificElement`);
  if (!containsSource || !containsTarget ||
      !question.toLocaleLowerCase().includes(sourceSpecificElement.toLocaleLowerCase()) ||
      !question.toLocaleLowerCase().includes(targetSpecificElement.toLocaleLowerCase())) {
    fail("RESULT_INVALID", `${field}.question must explicitly contain both source- and target-specific elements.`);
  }
  const sourceStepIds = new Set([...context.chapterASteps, ...context.chapterBSteps].map((step) => step.stepId));
  const substituteSource = nonEmptyString(candidate.substituteUnrelatedSourceStepId, `${field}.substituteUnrelatedSourceStepId`);
  const substituteTarget = nonEmptyString(candidate.substituteUnrelatedTargetStepId, `${field}.substituteUnrelatedTargetStepId`);
  if (!sourceStepIds.has(substituteSource) || !sourceStepIds.has(substituteTarget)) {
    fail("UNKNOWN_STEP_ID", `${field} counterfactual substitutes must be actual exported Step IDs.`);
  }
  if (substituteSource === matrix.sourceStepId && substituteTarget === matrix.targetStepId) {
    fail("RESULT_INVALID", `${field} must substitute at least one different Step.`);
  }
  if (boolean(candidate.questionWouldStillFitUnrelatedPair, `${field}.questionWouldStillFitUnrelatedPair`)) {
    fail("RESULT_INVALID", `${field} fails the candidate-specificity test.`);
  }
  if (boolean(candidate.questionStillWorks, `${field}.questionStillWorks`)) {
    fail("RESULT_INVALID", `${field}.questionStillWorks must be false for a passing counterfactual.`);
  }
  const retention = enumValue(candidate.interfaceRetention, ["RETAIN", "WEAK_RETAIN"], `${field}.interfaceRetention`);
  if (retention !== matrix.interfaceRetention) {
    fail("RESULT_INVALID", `${field}.interfaceRetention must match its matrix row.`);
  }
  return Object.freeze({
    directionalCandidateId,
    matrixId,
    sourceSpecificElement,
    targetSpecificElement,
    question,
    questionContainsSourceSpecificElement: true,
    questionContainsTargetSpecificElement: true,
    questionWouldStillFitUnrelatedPair: false,
    substituteUnrelatedSourceStepId: substituteSource,
    substituteUnrelatedTargetStepId: substituteTarget,
    substitutedQuestion: nonEmptyString(candidate.substitutedQuestion, `${field}.substitutedQuestion`),
    questionStillWorks: false,
    counterfactualReason: nonEmptyString(candidate.counterfactualReason, `${field}.counterfactualReason`),
    interfaceRetention: retention,
  });
}

function validateCanonicalCandidate(value: unknown, index: number): P3CanonicalCandidate {
  const field = `canonicalCandidatesFrozen.candidates[${index}]`;
  const candidate = object(value, field);
  const expectedKeys: string[] = [...CANONICAL_CANDIDATE_KEYS];
  if (candidate.preTextConclusionStrength === "DIVINE_PRINCIPLE") {
    expectedKeys.push("principleSubtype", "scope", "generalizationAllowed");
  }
  object(value, field, expectedKeys);
  const strength = enumValue(candidate.preTextConclusionStrength, [
    "FINAL_VERDICT", "DIVINE_PRINCIPLE", "TEXTUAL_REMINDER", "STRUCTURAL_OBSERVATION",
    "OPEN_QUESTION", "UNRESOLVED",
  ], `${field}.preTextConclusionStrength`);
  validateConclusionScope(candidate, strength, field, []);
  const decision = enumValue(candidate.normalizationDecision, [
    "KEEP_SEPARATE", "MERGE_DIRECTIONAL_DUPLICATES", "MERGE_TEMPLATE_DUPLICATES",
    "MERGE_OVERLAPPING_EVIDENCE",
  ], `${field}.normalizationDecision`);
  const retention = enumValue(candidate.interfaceRetention, ["RETAIN", "WEAK_RETAIN", "REJECT"], `${field}.interfaceRetention`);
  const result: P3CanonicalCandidate = {
    canonicalCandidateId: nonEmptyString(candidate.canonicalCandidateId, `${field}.canonicalCandidateId`),
    title: nonEmptyString(candidate.title, `${field}.title`),
    memberDirectionalCandidateIds: stringList(candidate.memberDirectionalCandidateIds, `${field}.memberDirectionalCandidateIds`),
    canonicalQuestion: nonEmptyString(candidate.canonicalQuestion, `${field}.canonicalQuestion`),
    canonicalAnswerFunction: nonEmptyString(candidate.canonicalAnswerFunction, `${field}.canonicalAnswerFunction`),
    distinctEvidenceUnits: stringList(candidate.distinctEvidenceUnits, `${field}.distinctEvidenceUnits`),
    directionalDifference: enumValue(candidate.directionalDifference, ["SUBSTANTIVE", "RHETORICAL_ONLY", "NONE"], `${field}.directionalDifference`),
    normalizationDecision: decision,
    interfaceRetention: retention,
    preTextConclusionStrength: strength,
    ...(strength === "DIVINE_PRINCIPLE" ? {
      principleSubtype: nonEmptyString(candidate.principleSubtype, `${field}.principleSubtype`),
      scope: nonEmptyString(candidate.scope, `${field}.scope`),
      generalizationAllowed: enumValue(candidate.generalizationAllowed, ["NONE", "ANALOGICAL_ONLY", "DIRECT"], `${field}.generalizationAllowed`),
    } : {}),
    whatItShows: nonEmptyString(candidate.whatItShows, `${field}.whatItShows`),
    whatItDoesNotShow: nonEmptyString(candidate.whatItDoesNotShow, `${field}.whatItDoesNotShow`),
  };
  return Object.freeze(result);
}

function validateTextEvidence(
  value: unknown,
  field: string,
  chapterAVerses: P3ModelResultValidationContext["chapterAVerses"],
  chapterBVerses: P3ModelResultValidationContext["chapterBVerses"],
) {
  return array(value, field).map((entry, index) => {
    const itemField = `${field}[${index}]`;
    const evidence = object(entry, itemField, TEXT_EVIDENCE_KEYS);
    const chapter = enumValue(evidence.chapter, ["A", "B"], `${itemField}.chapter`);
    const verse = positiveInteger(evidence.verse, `${itemField}.verse`);
    const quote = nonEmptyString(evidence.quote, `${itemField}.quote`);
    const verses = chapter === "A" ? chapterAVerses : chapterBVerses;
    const sourceVerse = verses.find((item) => item.verse === verse);
    if (!sourceVerse || !sourceVerse.text.includes(quote)) {
      fail("RESULT_INVALID", `${itemField} quote must be present in the cited exported KJV verse.`);
    }
    return Object.freeze({ chapter, verse, quote });
  });
}

function validateTextReview(
  value: unknown,
  index: number,
  context: P3ModelResultValidationContext,
): P3TextReviewDecision {
  const field = `textReviewDecisions.decisions[${index}]`;
  const review = object(value, field, TEXT_REVIEW_KEYS);
  const supportingText = validateTextEvidence(review.supportingText, `${field}.supportingText`, context.chapterAVerses, context.chapterBVerses);
  const limitingText = validateTextEvidence(review.limitingText, `${field}.limitingText`, context.chapterAVerses, context.chapterBVerses);
  const contradictingText = validateTextEvidence(review.contradictingText, `${field}.contradictingText`, context.chapterAVerses, context.chapterBVerses);
  const missingExpectedText = stringList(review.missingExpectedText, `${field}.missingExpectedText`, true);
  if (supportingText.length + limitingText.length + contradictingText.length + missingExpectedText.length === 0) {
    fail("RESULT_INVALID", `${field} must cite text evidence or explicitly identify missing expected text.`);
  }
  const textualDecision = enumValue(review.textualDecision, [
    "CONFIRMED_UNCHANGED", "CONFIRMED_NARROWED", "CONFIRMED_REFRAMED",
    "DOWNGRADED_BY_TEXT", "MERGED_AFTER_TEXT", "REJECTED_AFTER_TEXT",
  ], `${field}.textualDecision`);
  const preTextClaim = nonEmptyString(review.preTextClaim, `${field}.preTextClaim`);
  const postTextClaim = nonEmptyString(review.postTextClaim, `${field}.postTextClaim`);
  const changedFields = stringList(review.changedFields, `${field}.changedFields`, true);
  const changeReason = nonEmptyString(review.changeReason, `${field}.changeReason`);
  if (textualDecision === "CONFIRMED_UNCHANGED" &&
      (preTextClaim !== postTextClaim || changedFields.length !== 0)) {
    fail("RESULT_INVALID", `${field} unchanged decision must preserve its claim and have no changed fields.`);
  }
  if (textualDecision !== "CONFIRMED_UNCHANGED" &&
      (preTextClaim === postTextClaim || changedFields.length === 0)) {
    fail("RESULT_INVALID", `${field} changed decision must identify a changed claim and fields.`);
  }
  return Object.freeze({
    canonicalCandidateId: nonEmptyString(review.canonicalCandidateId, `${field}.canonicalCandidateId`),
    preTextClaim,
    supportingText: Object.freeze(supportingText),
    limitingText: Object.freeze(limitingText),
    contradictingText: Object.freeze(contradictingText),
    missingExpectedText,
    textualFinding: nonEmptyString(review.textualFinding, `${field}.textualFinding`),
    postTextClaim,
    changedFields,
    changeReason,
    doesTextSupportInterface: boolean(review.doesTextSupportInterface, `${field}.doesTextSupportInterface`),
    doesTextSupportQuestion: boolean(review.doesTextSupportQuestion, `${field}.doesTextSupportQuestion`),
    doesTextSupportAnswerFunction: boolean(review.doesTextSupportAnswerFunction, `${field}.doesTextSupportAnswerFunction`),
    doesTextSupportConclusionStrength: boolean(review.doesTextSupportConclusionStrength, `${field}.doesTextSupportConclusionStrength`),
    doesTextRequireDowngrade: boolean(review.doesTextRequireDowngrade, `${field}.doesTextRequireDowngrade`),
    textualDecision,
  });
}

function validateResponsibilityRow(value: unknown, index: number): P3ResponsibilityRow {
  const field = `responsibilityAudit.rows[${index}]`;
  const row = object(value, field, RESPONSIBILITY_KEYS);
  const sentinels = new Set(["NONE_EXPLICIT", "UNCERTAIN_FROM_TEXT", "NOT_APPLICABLE"]);
  const responsibilityValue = (key: typeof RESPONSIBILITY_KEYS[number]): string => {
    const entry = nonEmptyString(row[key], `${field}.${key}`);
    if (!sentinels.has(entry) && PLACEHOLDER_PATTERN.test(entry)) {
      fail("RESULT_INVALID", `${field}.${key} contains a responsibility placeholder.`);
    }
    return entry;
  };
  return Object.freeze({
    canonicalCandidateId: nonEmptyString(row.canonicalCandidateId, `${field}.canonicalCandidateId`),
    dutyBearer: responsibilityValue("dutyBearer"),
    dutyBeneficiary: responsibilityValue("dutyBeneficiary"),
    resourceSource: responsibilityValue("resourceSource"),
    resourceRecipient: responsibilityValue("resourceRecipient"),
    burdenBearer: responsibilityValue("burdenBearer"),
    finalController: responsibilityValue("finalController"),
  });
}

function validateLossAuditEntry(value: unknown, index: number) {
  const field = `lossAudit.entries[${index}]`;
  const entry = object(value, field, LOSS_AUDIT_KEYS);
  const disposition = enumValue(entry.disposition, ["CANONICALIZED", "DROPPED"], `${field}.disposition`);
  const canonicalCandidateId = entry.canonicalCandidateId === null
    ? null
    : nonEmptyString(entry.canonicalCandidateId, `${field}.canonicalCandidateId`);
  if ((disposition === "CANONICALIZED") !== (canonicalCandidateId !== null)) {
    fail("RESULT_INVALID", `${field} disposition and canonicalCandidateId disagree.`);
  }
  return Object.freeze({
    directionalCandidateId: nonEmptyString(entry.directionalCandidateId, `${field}.directionalCandidateId`),
    disposition,
    canonicalCandidateId,
    reason: nonEmptyString(entry.reason, `${field}.reason`),
  });
}

function validateCluster(value: unknown, index: number): P3SemanticCluster {
  const field = `semanticClusters[${index}]`;
  const cluster = object(value, field);
  const expectedKeys: string[] = [...CLUSTER_KEYS];
  if (cluster.conclusionStrength === "DIVINE_PRINCIPLE") {
    expectedKeys.push("principleSubtype", "scope", "generalizationAllowed");
  }
  object(value, field, expectedKeys);
  const strength = enumValue(cluster.conclusionStrength, [
    "FINAL_VERDICT", "DIVINE_PRINCIPLE", "TEXTUAL_REMINDER", "STRUCTURAL_OBSERVATION",
    "OPEN_QUESTION", "UNRESOLVED",
  ], `${field}.conclusionStrength`);
  validateConclusionScope(cluster, strength, field, []);
  const overlaps = stringList(cluster.overlapsWithClusters, `${field}.overlapsWithClusters`, true);
  const overlapType = enumValue(cluster.overlapType, [
    "NONE", "SHARED_EVIDENCE", "PARENT_CHILD", "SAME_RELATION_DIFFERENT_VIEW",
    "PARTIAL_QUESTION_OVERLAP",
  ], `${field}.overlapType`);
  if ((overlapType === "NONE") !== (overlaps.length === 0)) {
    fail("RESULT_INVALID", `${field}.overlapType and overlapsWithClusters disagree.`);
  }
  return Object.freeze({
    clusterId: nonEmptyString(cluster.clusterId, `${field}.clusterId`),
    title: nonEmptyString(cluster.title, `${field}.title`),
    primaryCanonicalCandidateIds: stringList(cluster.primaryCanonicalCandidateIds, `${field}.primaryCanonicalCandidateIds`),
    secondaryCanonicalCandidateIds: stringList(cluster.secondaryCanonicalCandidateIds, `${field}.secondaryCanonicalCandidateIds`, true),
    coreQuestion: nonEmptyString(cluster.coreQuestion, `${field}.coreQuestion`),
    answerFunction: nonEmptyString(cluster.answerFunction, `${field}.answerFunction`),
    conclusionStrength: strength,
    ...(strength === "DIVINE_PRINCIPLE" ? {
      principleSubtype: nonEmptyString(cluster.principleSubtype, `${field}.principleSubtype`),
      scope: nonEmptyString(cluster.scope, `${field}.scope`),
      generalizationAllowed: enumValue(cluster.generalizationAllowed, ["NONE", "ANALOGICAL_ONLY", "DIRECT"], `${field}.generalizationAllowed`),
    } : {}),
    tier: enumValue(cluster.tier, [
      "TIER_1_TEXTUALLY_STRONG", "TIER_2_STRUCTURALLY_USEFUL", "TIER_3_EXPLORATORY",
    ], `${field}.tier`),
    overlapsWithClusters: overlaps,
    overlapType,
    independentFinding: boolean(cluster.independentFinding, `${field}.independentFinding`),
    whatItShows: nonEmptyString(cluster.whatItShows, `${field}.whatItShows`),
    whatItDoesNotShow: nonEmptyString(cluster.whatItDoesNotShow, `${field}.whatItDoesNotShow`),
  });
}

function duplicateGuard(values: readonly string[], field: string): void {
  if (new Set(values).size !== values.length) fail("RESULT_INVALID", `${field} contains duplicate IDs.`);
}

function validateCountValues(value: unknown, calculated: P3ModelResultCounts): P3ModelResultCounts {
  const counts = object(value, "counts", COUNT_KEYS);
  for (const key of COUNT_KEYS) {
    const actual = nonNegativeInteger(counts[key], `counts.${key}`);
    if (actual !== calculated[key]) {
      const code = key === "matrixRowCount" || key === "retainedDirectionalRecordCount" ||
        key === "weakRetainedDirectionalRecordCount" || key === "rejectedMatrixRowCount"
        ? "MATRIX_COUNT_MISMATCH"
        : key.includes("Canonical") || key.startsWith("confirmed") ||
          key === "downgradedByTextCount" || key === "mergedAfterTextCount" ||
          key === "rejectedAfterTextCount"
          ? "CANONICAL_DECISION_COUNT_MISMATCH"
          : key === "semanticClusterCount" || key === "independentProductFindingCount"
            ? "SEMANTIC_CLUSTER_COUNT_MISMATCH"
            : "CONCLUSION_COUNT_MISMATCH";
      fail(code, `counts.${key} is ${actual}; calculated value is ${calculated[key]}.`);
    }
  }
  const matrixSum = calculated.retainedDirectionalRecordCount +
    calculated.weakRetainedDirectionalRecordCount + calculated.rejectedMatrixRowCount;
  if (calculated.matrixRowCount !== matrixSum ||
      calculated.matrixRowCount !== 2 * calculated.chapterAStepCount * calculated.chapterBStepCount) {
    fail("MATRIX_COUNT_MISMATCH", "Directed matrix counts do not satisfy the required count equations.");
  }
  const decisionSum = calculated.confirmedUnchangedCount + calculated.confirmedNarrowedCount +
    calculated.confirmedReframedCount + calculated.downgradedByTextCount +
    calculated.mergedAfterTextCount + calculated.rejectedAfterTextCount;
  if (calculated.preTextCanonicalCandidateCount !== decisionSum) {
    fail("CANONICAL_DECISION_COUNT_MISMATCH", "Text-review decisions do not account for every frozen canonical candidate.");
  }
  return Object.freeze({ ...calculated });
}

export function validateP3ModelResult(
  value: unknown,
  context: P3ModelResultValidationContext,
): P3ModelResult {
  validateNoDatabaseMutationClaim(value);
  const result = object(value, "result", TOP_LEVEL_KEYS);
  if (result.format !== "BRMP3ModelResult" || result.version !== 1) {
    fail("RESULT_INVALID", "format/version must be BRMP3ModelResult version 1.");
  }

  const runIdentity = object(result.runIdentity, "runIdentity", [
    "runId", "protocolVersion", "modelRequested", "modelActual", "inputHashes",
  ]);
  if (runIdentity.runId !== "p3-gca-db-v1" ||
      runIdentity.protocolVersion !== "V3.1+P2-C01-C06-PATCH-01" ||
      runIdentity.modelRequested !== "GPT 6 Luna") {
    fail("RESULT_INVALID", "runIdentity does not match the fixed P3 execution identity.");
  }
  const modelActual = nonEmptyString(runIdentity.modelActual, "runIdentity.modelActual");
  if (modelActual === "MUST_BE_RECORDED_BY_RUNNER") {
    fail("RESULT_INVALID", "runIdentity.modelActual must be the actual runtime model identity.");
  }
  const inputHashes = validateHashes(runIdentity.inputHashes, context);

  const identityCheck = object(result.identityCheck, "identityCheck", [
    "status", "chapterA", "chapterB", "mapping",
  ]);
  if (identityCheck.status !== "PASS") fail("RESULT_INVALID", "identityCheck.status must be PASS.");
  const chapterA = validateChapterIdentity(identityCheck.chapterA, {
    workCode: "KJV", bookCode: "Ezek", chapter: 12, absoluteChapter: 814,
  }, "identityCheck.chapterA");
  const chapterB = validateChapterIdentity(identityCheck.chapterB, {
    workCode: "KJV", bookCode: "2Thess", chapter: 2, absoluteChapter: 1118,
  }, "identityCheck.chapterB");
  const mapping = object(identityCheck.mapping, "identityCheck.mapping", [
    "formula", "inputAbsoluteChapter", "expectedMappedChapter", "resultZeroPolicy",
  ]);
  if (mapping.formula !== "(1932-n)%1189" || mapping.inputAbsoluteChapter !== chapterA.absoluteChapter ||
      mapping.expectedMappedChapter !== chapterB.absoluteChapter ||
      (mapping.resultZeroPolicy !== "MAP_ZERO_TO_1189" && mapping.resultZeroPolicy !== "REJECT_ZERO")) {
    fail("RESULT_INVALID", "identityCheck.mapping does not match the fixed P3 mapping.");
  }

  const extraction = object(result.extraction, "extraction", [
    "selectedRevisionIds", "chapterAStepIds", "chapterBStepIds",
  ]);
  const selectedRevisionIds = object(extraction.selectedRevisionIds, "extraction.selectedRevisionIds", [
    "chapterA", "chapterB",
  ]);
  if (selectedRevisionIds.chapterA !== context.selectedRevisionIds.chapterA ||
      selectedRevisionIds.chapterB !== context.selectedRevisionIds.chapterB) {
    fail("RESULT_INVALID", "extraction.selectedRevisionIds do not match the Slice A package.");
  }
  const chapterAStepIds = stringList(extraction.chapterAStepIds, "extraction.chapterAStepIds");
  const chapterBStepIds = stringList(extraction.chapterBStepIds, "extraction.chapterBStepIds");
  const expectedAStepIds = context.chapterASteps.map((step) => step.stepId);
  const expectedBStepIds = context.chapterBSteps.map((step) => step.stepId);
  if (JSON.stringify(chapterAStepIds) !== JSON.stringify(expectedAStepIds) ||
      JSON.stringify(chapterBStepIds) !== JSON.stringify(expectedBStepIds)) {
    fail("UNKNOWN_STEP_ID", "extraction Step ID lists must exactly match the selected exported Revisions.");
  }

  const matrix = array(result.directedMatrix, "directedMatrix").map((row, index) =>
    validateMatrixRow(row, index, context));
  duplicateGuard(matrix.map((row) => row.matrixId), "directedMatrix.matrixId");
  const expectedPairs = new Set<string>();
  for (const source of context.chapterASteps) {
    for (const target of context.chapterBSteps) expectedPairs.add(`A_TO_B|${source.stepId}|${target.stepId}`);
  }
  for (const source of context.chapterBSteps) {
    for (const target of context.chapterASteps) expectedPairs.add(`B_TO_A|${source.stepId}|${target.stepId}`);
  }
  const actualPairs = matrix.map((row) => `${row.direction}|${row.sourceStepId}|${row.targetStepId}`);
  duplicateGuard(actualPairs, "directedMatrix directed Step pairs");
  if (expectedPairs.size !== matrix.length || actualPairs.some((pair) => !expectedPairs.has(pair))) {
    fail("MATRIX_COUNT_MISMATCH", "directedMatrix must contain every cross-chapter Step pair in both directions exactly once.");
  }
  const matricesById = new Map(matrix.map((row) => [row.matrixId, row]));
  const directionalCandidates = array(result.directionalCandidates, "directionalCandidates")
    .map((candidate, index) => validateDirectionalCandidate(candidate, index, matricesById, context));
  duplicateGuard(directionalCandidates.map((candidate) => candidate.directionalCandidateId), "directionalCandidates IDs");
  const candidateIdsByMatrix = new Map<string, number>();
  for (const candidate of directionalCandidates) {
    candidateIdsByMatrix.set(candidate.matrixId, (candidateIdsByMatrix.get(candidate.matrixId) ?? 0) + 1);
  }
  for (const row of matrix) {
    if (row.interfaceRetention !== "REJECT" && !candidateIdsByMatrix.has(row.matrixId)) {
      fail("RESULT_INVALID", `Retained matrix row ${row.matrixId} has no directional candidate.`);
    }
    if (row.interfaceRetention === "REJECT" && candidateIdsByMatrix.has(row.matrixId)) {
      fail("RESULT_INVALID", `Rejected matrix row ${row.matrixId} cannot have a directional candidate.`);
    }
  }

  const frozen = object(result.canonicalCandidatesFrozen, "canonicalCandidatesFrozen", ["status", "candidates"]);
  if (frozen.status !== "FINGERPRINT_EXTRACTION_FROZEN") {
    fail("RESULT_INVALID", "canonicalCandidatesFrozen.status must be FINGERPRINT_EXTRACTION_FROZEN.");
  }
  const canonicalCandidates = array(frozen.candidates, "canonicalCandidatesFrozen.candidates")
    .map(validateCanonicalCandidate);
  duplicateGuard(canonicalCandidates.map((candidate) => candidate.canonicalCandidateId), "canonicalCandidate IDs");
  const directionalById = new Map(directionalCandidates.map((candidate) => [candidate.directionalCandidateId, candidate]));
  const canonicalById = new Map(canonicalCandidates.map((candidate) => [candidate.canonicalCandidateId, candidate]));
  const canonicalMembership = new Map<string, string>();
  for (const candidate of canonicalCandidates) {
    for (const memberId of candidate.memberDirectionalCandidateIds) {
      const directional = directionalById.get(memberId);
      if (!directional) fail("RESULT_INVALID", `${candidate.canonicalCandidateId} references an unknown directional candidate.`);
      if (canonicalMembership.has(memberId)) fail("RESULT_INVALID", `${memberId} belongs to more than one canonical candidate.`);
      canonicalMembership.set(memberId, candidate.canonicalCandidateId);
      if (!candidate.canonicalQuestion.toLocaleLowerCase().includes(directional.sourceSpecificElement.toLocaleLowerCase()) ||
          !candidate.canonicalQuestion.toLocaleLowerCase().includes(directional.targetSpecificElement.toLocaleLowerCase())) {
        fail("RESULT_INVALID", `${candidate.canonicalCandidateId} question is not supported by all directional members.`);
      }
      const row = matricesById.get(directional.matrixId);
      if (!row || row.interfaceRetention !== candidate.interfaceRetention) {
        fail("RESULT_INVALID", `${candidate.canonicalCandidateId} combines incompatible interface-retention candidates.`);
      }
    }
  }

  const reviews = object(result.textReviewDecisions, "textReviewDecisions", [
    "decisions", "allPassReviewWarningTriggered", "allPassReviewExplanation",
  ]);
  const reviewDecisions = array(reviews.decisions, "textReviewDecisions.decisions")
    .map((review, index) => validateTextReview(review, index, context));
  duplicateGuard(reviewDecisions.map((review) => review.canonicalCandidateId), "textReviewDecisions canonicalCandidateId");
  if (reviewDecisions.length !== canonicalCandidates.length ||
      canonicalCandidates.some((candidate) =>
        reviewDecisions.filter((review) => review.canonicalCandidateId === candidate.canonicalCandidateId).length !== 1)) {
    fail("CANONICAL_DECISION_COUNT_MISMATCH", "Every frozen canonical candidate must have exactly one text-review decision.");
  }
  const allUnchanged = reviewDecisions.length > 0 &&
    reviewDecisions.every((review) => review.textualDecision === "CONFIRMED_UNCHANGED");
  const warningTriggered = boolean(reviews.allPassReviewWarningTriggered, "textReviewDecisions.allPassReviewWarningTriggered");
  if (allUnchanged) {
    if (!warningTriggered) fail("RESULT_INVALID", "All-unchanged review requires allPassReviewWarningTriggered.");
    nonEmptyString(reviews.allPassReviewExplanation, "textReviewDecisions.allPassReviewExplanation");
  } else if (warningTriggered || reviews.allPassReviewExplanation !== null) {
    fail("RESULT_INVALID", "All-pass review warning must be absent when the review is not all unchanged.");
  }
  const reviewsByCandidate = new Map(reviewDecisions.map((review) => [review.canonicalCandidateId, review]));
  const responsibility = object(result.responsibilityAudit, "responsibilityAudit", ["rows"]);
  const responsibilityRows = array(responsibility.rows, "responsibilityAudit.rows")
    .map(validateResponsibilityRow);
  duplicateGuard(responsibilityRows.map((row) => row.canonicalCandidateId), "responsibilityAudit canonicalCandidateId");
  const survivingCandidateIds = canonicalCandidates
    .filter((candidate) => reviewsByCandidate.get(candidate.canonicalCandidateId)?.textualDecision !== "REJECTED_AFTER_TEXT")
    .map((candidate) => candidate.canonicalCandidateId);
  if (responsibilityRows.length !== survivingCandidateIds.length ||
      survivingCandidateIds.some((id) => !responsibilityRows.some((row) => row.canonicalCandidateId === id))) {
    fail("RESULT_INVALID", "Every canonical candidate surviving text review needs exactly one responsibility row.");
  }

  const lossAudit = object(result.lossAudit, "lossAudit", ["entries", "candidateLossesReconciled"]);
  if (!boolean(lossAudit.candidateLossesReconciled, "lossAudit.candidateLossesReconciled")) {
    fail("RESULT_INVALID", "lossAudit must record complete candidate-loss reconciliation.");
  }
  const lossEntries = array(lossAudit.entries, "lossAudit.entries").map(validateLossAuditEntry);
  duplicateGuard(lossEntries.map((entry) => entry.directionalCandidateId), "lossAudit directionalCandidateId");
  if (lossEntries.length !== directionalCandidates.length) {
    fail("RESULT_INVALID", "lossAudit must account for every directional candidate exactly once.");
  }
  for (const entry of lossEntries) {
    if (!directionalById.has(entry.directionalCandidateId)) {
      fail("RESULT_INVALID", `lossAudit references unknown directional candidate ${entry.directionalCandidateId}.`);
    }
    const membership = canonicalMembership.get(entry.directionalCandidateId);
    if (entry.disposition === "CANONICALIZED" &&
        (membership !== entry.canonicalCandidateId || !canonicalById.has(entry.canonicalCandidateId!))) {
      fail("RESULT_INVALID", `lossAudit canonical mapping for ${entry.directionalCandidateId} is inconsistent.`);
    }
    if (entry.disposition === "DROPPED" && membership) {
      fail("RESULT_INVALID", `Dropped candidate ${entry.directionalCandidateId} is included in a canonical candidate.`);
    }
  }
  for (const candidate of directionalCandidates) {
    if (!lossEntries.some((entry) => entry.directionalCandidateId === candidate.directionalCandidateId)) {
      fail("RESULT_INVALID", `Directional candidate ${candidate.directionalCandidateId} is absent from lossAudit.`);
    }
  }

  const clusters = array(result.semanticClusters, "semanticClusters").map(validateCluster);
  duplicateGuard(clusters.map((cluster) => cluster.clusterId), "semanticClusters.clusterId");
  const clustersById = new Map(clusters.map((cluster) => [cluster.clusterId, cluster]));
  const canonicalIds = new Set(canonicalCandidates.map((candidate) => candidate.canonicalCandidateId));
  const independentCandidateOwners = new Map<string, string>();
  for (const cluster of clusters) {
    const clusterCandidateIds = [
      ...cluster.primaryCanonicalCandidateIds, ...cluster.secondaryCanonicalCandidateIds,
    ];
    for (const candidateId of clusterCandidateIds) {
      if (!canonicalIds.has(candidateId)) fail("RESULT_INVALID", `${cluster.clusterId} references an unknown canonical candidate.`);
    }
    if (cluster.independentFinding) {
      for (const candidateId of clusterCandidateIds) {
        const owner = independentCandidateOwners.get(candidateId);
        if (owner) fail("RESULT_INVALID", `${candidateId} is double-counted as an independent finding in ${owner} and ${cluster.clusterId}.`);
        independentCandidateOwners.set(candidateId, cluster.clusterId);
      }
    }
    for (const otherId of cluster.overlapsWithClusters) {
      const other = clustersById.get(otherId);
      if (!other || !other.overlapsWithClusters.includes(cluster.clusterId) ||
          other.overlapType !== cluster.overlapType) {
        fail("RESULT_INVALID", `${cluster.clusterId} overlap references must be reciprocal and consistent.`);
      }
      if (cluster.overlapType === "PARENT_CHILD" && cluster.independentFinding && other.independentFinding) {
        fail("RESULT_INVALID", "Parent/child cluster views cannot both count as independent findings.");
      }
    }
  }

  const strongestFindings = array(result.strongestFindings, "strongestFindings").map((entry, index) => {
    const field = `strongestFindings[${index}]`;
    const finding = object(entry, field, FINDING_KEYS);
    const semanticClusterId = nonEmptyString(finding.semanticClusterId, `${field}.semanticClusterId`);
    if (!clustersById.has(semanticClusterId)) fail("RESULT_INVALID", `${field} references an unknown semantic cluster.`);
    return Object.freeze({
      findingId: nonEmptyString(finding.findingId, `${field}.findingId`),
      semanticClusterId,
      title: nonEmptyString(finding.title, `${field}.title`),
      finding: nonEmptyString(finding.finding, `${field}.finding`),
    });
  });
  duplicateGuard(strongestFindings.map((finding) => finding.findingId), "strongestFindings.findingId");

  const calculated: P3ModelResultCounts = {
    chapterAStepCount: context.chapterASteps.length,
    chapterBStepCount: context.chapterBSteps.length,
    matrixRowCount: matrix.length,
    retainedDirectionalRecordCount: matrix.filter((row) => row.interfaceRetention === "RETAIN").length,
    weakRetainedDirectionalRecordCount: matrix.filter((row) => row.interfaceRetention === "WEAK_RETAIN").length,
    rejectedMatrixRowCount: matrix.filter((row) => row.interfaceRetention === "REJECT").length,
    preTextCanonicalCandidateCount: canonicalCandidates.length,
    confirmedUnchangedCount: reviewDecisions.filter((review) => review.textualDecision === "CONFIRMED_UNCHANGED").length,
    confirmedNarrowedCount: reviewDecisions.filter((review) => review.textualDecision === "CONFIRMED_NARROWED").length,
    confirmedReframedCount: reviewDecisions.filter((review) => review.textualDecision === "CONFIRMED_REFRAMED").length,
    downgradedByTextCount: reviewDecisions.filter((review) => review.textualDecision === "DOWNGRADED_BY_TEXT").length,
    mergedAfterTextCount: reviewDecisions.filter((review) => review.textualDecision === "MERGED_AFTER_TEXT").length,
    rejectedAfterTextCount: reviewDecisions.filter((review) => review.textualDecision === "REJECTED_AFTER_TEXT").length,
    semanticClusterCount: clusters.length,
    independentProductFindingCount: clusters.filter((cluster) => cluster.independentFinding).length,
    finalVerdictCount: clusters.filter((cluster) => cluster.conclusionStrength === "FINAL_VERDICT").length,
    divinePrincipleCount: clusters.filter((cluster) => cluster.conclusionStrength === "DIVINE_PRINCIPLE").length,
    textualReminderCount: clusters.filter((cluster) => cluster.conclusionStrength === "TEXTUAL_REMINDER").length,
    structuralObservationCount: clusters.filter((cluster) => cluster.conclusionStrength === "STRUCTURAL_OBSERVATION").length,
    openQuestionCount: clusters.filter((cluster) => cluster.conclusionStrength === "OPEN_QUESTION").length,
    unresolvedCount: clusters.filter((cluster) => cluster.conclusionStrength === "UNRESOLVED").length,
    tier1FindingCount: clusters.filter((cluster) => cluster.tier === "TIER_1_TEXTUALLY_STRONG").length,
    tier2FindingCount: clusters.filter((cluster) => cluster.tier === "TIER_2_STRUCTURALLY_USEFUL").length,
    tier3FindingCount: clusters.filter((cluster) => cluster.tier === "TIER_3_EXPLORATORY").length,
  };
  validateCountValues(result.counts, calculated);

  const completion = object(result.completion, "completion", [
    "status", "databaseModified", "stopStatuses",
  ]);
  const status = enumValue(completion.status, [
    "P3_DB_PILOT_COMPLETE", "P3_DB_PILOT_INCOMPLETE",
  ], "completion.status");
  if (completion.databaseModified !== false) {
    fail("RESULT_INVALID", "completion.databaseModified must be false.");
  }
  const stopStatuses = stringList(completion.stopStatuses, "completion.stopStatuses", true);
  if (stopStatuses.some((entry) => !STOP_STATUSES.has(entry))) {
    fail("RESULT_INVALID", "completion.stopStatuses contains an unsupported stop status.");
  }
  if ((status === "P3_DB_PILOT_COMPLETE") !== (stopStatuses.length === 0)) {
    fail("RESULT_INVALID", "completion status must agree with stopStatuses.");
  }

  return Object.freeze({
    format: "BRMP3ModelResult",
    version: 1,
    runIdentity: Object.freeze({
      runId: "p3-gca-db-v1",
      protocolVersion: "V3.1+P2-C01-C06-PATCH-01",
      modelRequested: "GPT 6 Luna",
      modelActual,
      inputHashes,
    }),
    identityCheck: Object.freeze({
      status: "PASS",
      chapterA,
      chapterB,
      mapping: Object.freeze({
        formula: "(1932-n)%1189",
        inputAbsoluteChapter: chapterA.absoluteChapter,
        expectedMappedChapter: chapterB.absoluteChapter,
        resultZeroPolicy: mapping.resultZeroPolicy as "MAP_ZERO_TO_1189" | "REJECT_ZERO",
      }),
    }),
    extraction: Object.freeze({
      selectedRevisionIds: Object.freeze({
        chapterA: context.selectedRevisionIds.chapterA,
        chapterB: context.selectedRevisionIds.chapterB,
      }),
      chapterAStepIds: Object.freeze([...chapterAStepIds]),
      chapterBStepIds: Object.freeze([...chapterBStepIds]),
    }),
    directedMatrix: Object.freeze(matrix),
    directionalCandidates: Object.freeze(directionalCandidates),
    canonicalCandidatesFrozen: Object.freeze({
      status: "FINGERPRINT_EXTRACTION_FROZEN",
      candidates: Object.freeze(canonicalCandidates),
    }),
    textReviewDecisions: Object.freeze({
      decisions: Object.freeze(reviewDecisions),
      allPassReviewWarningTriggered: warningTriggered,
      allPassReviewExplanation: reviews.allPassReviewExplanation as string | null,
    }),
    responsibilityAudit: Object.freeze({ rows: Object.freeze(responsibilityRows) }),
    lossAudit: Object.freeze({
      entries: Object.freeze(lossEntries),
      candidateLossesReconciled: true,
    }),
    semanticClusters: Object.freeze(clusters),
    strongestFindings: Object.freeze(strongestFindings),
    counts: calculated,
    completion: Object.freeze({
      status,
      databaseModified: false,
      stopStatuses: Object.freeze([...stopStatuses]),
    }),
  });
}

export function parseP3ModelResult(
  raw: string,
  context: P3ModelResultValidationContext,
): P3ModelResult {
  if (typeof raw !== "string" || !raw.trim().startsWith("{") || !raw.trim().endsWith("}")) {
    fail("RESULT_INVALID", "Model output must contain exactly one JSON object with no surrounding prose or Markdown.");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch (error) {
    fail("RESULT_INVALID", `Model output is not exactly one valid JSON object: ${error instanceof Error ? error.message : "invalid JSON"}`);
  }
  return validateP3ModelResult(parsed, context);
}

function nullableMetric(value: unknown, field: string, integer: boolean): number | null {
  if (value === null) return null;
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 ||
      (integer && !Number.isSafeInteger(value))) {
    fail("RESULT_INVALID", `${field} must be null or a non-negative ${integer ? "safe integer" : "finite number"}.`);
  }
  return value;
}

export function validateP3FutureMetrics(value: unknown): P3FutureMetrics {
  const keys = [
    "runStartedAt", "runFinishedAt", "elapsedWallMs", "inputPreparationMs",
    "agentExecutionMs", "validationMs", "humanReviewMs", "phaseTimings",
    "modelRequested", "modelActual", "inputBytes", "outputBytes", "inputCharacters",
    "outputCharacters", "promptFileCount", "toolCallCount", "modelInvocationCount",
    "reportedInputTokens", "reportedOutputTokens", "reportedCachedTokens", "reportedCost",
    "reportedCostCurrency", "costEvidenceSource", "reportedBillingUnitName",
    "reportedBillingUnitValue",
  ] as const;
  const metrics = object(value, "metrics", keys);
  const timestamp = (entry: unknown, field: string): string | null => {
    if (entry === null) return null;
    const text = nonEmptyString(entry, field);
    if (!Number.isFinite(Date.parse(text)) || !/^\d{4}-\d\d-\d\dT/u.test(text)) {
      fail("RESULT_INVALID", `${field} must be null or an ISO-8601 timestamp.`);
    }
    return text;
  };
  const textOrNull = (entry: unknown, field: string): string | null =>
    entry === null ? null : nonEmptyString(entry, field);
  const phaseNames = [
    "identity", "matrix", "candidateGeneration", "normalization",
    "textReview", "clusterAudit", "rendering",
  ] as const;
  const phaseTimings = object(metrics.phaseTimings, "metrics.phaseTimings", phaseNames);
  const billingValue = metrics.reportedBillingUnitValue;
  if (billingValue !== null &&
      !(typeof billingValue === "string" && billingValue.trim().length > 0) &&
      !(typeof billingValue === "number" && Number.isFinite(billingValue) && billingValue >= 0)) {
    fail("RESULT_INVALID", "metrics.reportedBillingUnitValue must be null, a non-empty string, or a non-negative finite number.");
  }
  const runStartedAt = timestamp(metrics.runStartedAt, "metrics.runStartedAt");
  const runFinishedAt = timestamp(metrics.runFinishedAt, "metrics.runFinishedAt");
  if (runStartedAt && runFinishedAt && Date.parse(runFinishedAt) < Date.parse(runStartedAt)) {
    fail("RESULT_INVALID", "metrics.runFinishedAt cannot precede runStartedAt.");
  }
  const modelRequested = nonEmptyString(metrics.modelRequested, "metrics.modelRequested");
  if (modelRequested !== "GPT 6 Luna") fail("RESULT_INVALID", "metrics.modelRequested must remain the fixed requested model.");
  const modelActual = textOrNull(metrics.modelActual, "metrics.modelActual");
  if (modelActual === "MUST_BE_RECORDED_BY_RUNNER") {
    fail("RESULT_INVALID", "metrics.modelActual cannot retain the runner sentinel.");
  }
  const reportedCost = nullableMetric(metrics.reportedCost, "metrics.reportedCost", false);
  if (reportedCost !== null && (!metrics.reportedCostCurrency || !metrics.costEvidenceSource)) {
    fail("RESULT_INVALID", "Reported cost requires its actual currency and evidence source.");
  }
  const reportedTokens = [
    metrics.reportedInputTokens,
    metrics.reportedOutputTokens,
    metrics.reportedCachedTokens,
  ];
  if (reportedTokens.some((entry) => entry !== null) && !metrics.costEvidenceSource) {
    fail("RESULT_INVALID", "Reported token values require an actual provider or execution-environment evidence source.");
  }
  const phaseResult = Object.fromEntries(phaseNames.map((name) => [
    name, nullableMetric(phaseTimings[name], `metrics.phaseTimings.${name}`, false),
  ])) as P3FutureMetrics["phaseTimings"];
  return Object.freeze({
    runStartedAt,
    runFinishedAt,
    elapsedWallMs: nullableMetric(metrics.elapsedWallMs, "metrics.elapsedWallMs", false),
    inputPreparationMs: nullableMetric(metrics.inputPreparationMs, "metrics.inputPreparationMs", false),
    agentExecutionMs: nullableMetric(metrics.agentExecutionMs, "metrics.agentExecutionMs", false),
    validationMs: nullableMetric(metrics.validationMs, "metrics.validationMs", false),
    humanReviewMs: nullableMetric(metrics.humanReviewMs, "metrics.humanReviewMs", false),
    phaseTimings: Object.freeze(phaseResult),
    modelRequested,
    modelActual,
    inputBytes: nullableMetric(metrics.inputBytes, "metrics.inputBytes", true),
    outputBytes: nullableMetric(metrics.outputBytes, "metrics.outputBytes", true),
    inputCharacters: nullableMetric(metrics.inputCharacters, "metrics.inputCharacters", true),
    outputCharacters: nullableMetric(metrics.outputCharacters, "metrics.outputCharacters", true),
    promptFileCount: nullableMetric(metrics.promptFileCount, "metrics.promptFileCount", true),
    toolCallCount: nullableMetric(metrics.toolCallCount, "metrics.toolCallCount", true),
    modelInvocationCount: nullableMetric(metrics.modelInvocationCount, "metrics.modelInvocationCount", true),
    reportedInputTokens: nullableMetric(metrics.reportedInputTokens, "metrics.reportedInputTokens", true),
    reportedOutputTokens: nullableMetric(metrics.reportedOutputTokens, "metrics.reportedOutputTokens", true),
    reportedCachedTokens: nullableMetric(metrics.reportedCachedTokens, "metrics.reportedCachedTokens", true),
    reportedCost,
    reportedCostCurrency: textOrNull(metrics.reportedCostCurrency, "metrics.reportedCostCurrency"),
    costEvidenceSource: textOrNull(metrics.costEvidenceSource, "metrics.costEvidenceSource"),
    reportedBillingUnitName: textOrNull(metrics.reportedBillingUnitName, "metrics.reportedBillingUnitName"),
    reportedBillingUnitValue: billingValue as string | number | null,
  });
}
