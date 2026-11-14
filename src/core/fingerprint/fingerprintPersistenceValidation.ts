import { CANONICAL_BOOKS } from "../scripture/standardBookStructure.js";
import {
  FingerprintPersistenceError, GENERATOR_TYPES, PROPOSAL_STATUSES,
  RESOLUTION_FIELDS, RESOLUTION_OUTCOMES, REVIEW_DECISIONS, REVIEW_TYPES,
  SECOND_PASSAGE_STATUSES,
} from "./FingerprintPersistence.js";
import type {
  ConceptProposal, ConceptResolution, FingerprintJson, FingerprintRevisionDraft,
  FingerprintPassageQuery, FingerprintPassageRange, FingerprintPersistenceDraft, FingerprintPersistenceResolution,
  HistoricalAmbiguityCompatibilityCommand, HistoricalAmbiguityCompatibilityResolution,
  PassageInput, PersistedFingerprintStep, PersistedHistoricalAmbiguityCompatibilityResolution, ReviewDecisionInput,
  PreparedHistoricalAmbiguityCompatibilityWrite,
  TextualWitnessInput, VocabularySnapshotInput,
} from "./FingerprintPersistence.js";

function invalid(message: string): never {
  throw new FingerprintPersistenceError("validation", message);
}

function object(value: unknown, keys: readonly string[]): Record<string, unknown> {
  if (
    typeof value !== "object" || value === null || Array.isArray(value) ||
    Object.getPrototypeOf(value) !== Object.prototype ||
    Reflect.ownKeys(value).length !== keys.length ||
    !keys.every((key) => Object.hasOwn(value, key))
  ) invalid(`Expected exactly these fields: ${keys.join(", ")}.`);
  const result: Record<string, unknown> = {};
  for (const key of keys) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !Object.hasOwn(descriptor, "value")) invalid("Accessor fields are not supported.");
    result[key] = descriptor.value;
  }
  return result;
}

export function fingerprintText(value: unknown, field: string): string {
  if (typeof value !== "string" || !/\S/u.test(value)) invalid(`${field} must be non-empty text.`);
  return value;
}

function text(value: unknown, field: string): string {
  if (typeof value !== "string") invalid(`${field} must be text.`);
  return value;
}

function nullableText(value: unknown, field: string): string | null {
  return value === null ? null : text(value, field);
}

function positive(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0) {
    invalid(`${field} must be a positive safe integer.`);
  }
  return value;
}

function flag(value: unknown, field: string): boolean {
  if (typeof value !== "boolean") invalid(`${field} must be boolean.`);
  return value;
}

function choice<T extends string>(value: unknown, values: readonly T[], field: string): T {
  const found = values.find((candidate) => candidate === value);
  if (found === undefined) invalid(`${field} has an unsupported value.`);
  return found;
}

function strings(value: unknown, field: string): readonly string[] {
  const result = array(value, field).map((entry) => fingerprintText(entry, field));
  if (new Set(result).size !== result.length) invalid(`${field} contains duplicates.`);
  return Object.freeze(result);
}

function array(value: unknown, field: string): readonly unknown[] {
  if (!Array.isArray(value) || Reflect.ownKeys(value).length !== value.length + 1) {
    invalid(`${field} must be a dense array without extra fields.`);
  }
  return Array.from({ length: value.length }, (_, index) => {
    const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
    if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
      invalid(`${field} cannot contain holes or accessor fields.`);
    }
    return descriptor.value;
  });
}

function durableId(value: unknown, kind: string): string {
  const id = fingerprintText(value, `${kind}Id`);
  if (!id.startsWith(`${kind}:`) || id.length === kind.length + 1) {
    invalid(`${kind}Id requires a durable ${kind}: namespace, not a local label.`);
  }
  return id;
}

export function fingerprintJson(value: unknown, ancestors = new Set<object>()): FingerprintJson {
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "object" || value === null) invalid("Only finite, lossless JSON values are supported.");
  if (ancestors.has(value)) invalid("Cyclic JSON is not supported.");
  ancestors.add(value);
  try {
    if (Array.isArray(value)) {
      if (Reflect.ownKeys(value).length !== value.length + 1) invalid("Sparse or extended JSON arrays are not supported.");
      return Object.freeze(Array.from({ length: value.length }, (_, index) => {
        const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
        if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
          invalid("JSON array accessors are not supported.");
        }
        return fingerprintJson(descriptor.value, ancestors);
      }));
    }
    if (Object.getPrototypeOf(value) !== Object.prototype) invalid("JSON objects must be plain objects.");
    const entries: [string, FingerprintJson][] = [];
    for (const key of Reflect.ownKeys(value)) {
      if (typeof key !== "string") invalid("JSON keys must be strings.");
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
        invalid("JSON accessor or non-enumerable fields are not supported.");
      }
      entries.push([key, fingerprintJson(descriptor.value, ancestors)]);
    }
    return Object.freeze(Object.fromEntries(entries));
  } finally {
    ancestors.delete(value);
  }
}

export function canonicalFingerprintJson(value: unknown): string {
  function encode(json: FingerprintJson): string {
    if (json === null || typeof json !== "object") return JSON.stringify(json);
    if (Array.isArray(json)) return `[${json.map(encode).join(",")}]`;
    return `{${Object.keys(json).sort().map((key) =>
      `${JSON.stringify(key)}:${encode(Object.getOwnPropertyDescriptor(json, key)!.value)}`,
    ).join(",")}}`;
  }
  return encode(fingerprintJson(value));
}

function passageRange(r: Record<string, unknown>): FingerprintPassageRange {
  const bookCode = fingerprintText(r.bookCode, "bookCode");
  const book = CANONICAL_BOOKS.find((candidate) => candidate.osisId === bookCode);
  if (!book) invalid("bookCode must use the existing canonical OSIS catalog.");
  const startChapter = positive(r.startChapter, "startChapter");
  const startVerse = positive(r.startVerse, "startVerse");
  const endChapter = positive(r.endChapter, "endChapter");
  const endVerse = positive(r.endVerse, "endVerse");
  if (
    startChapter > book.chapterCount || endChapter > book.chapterCount ||
    endChapter < startChapter || (endChapter === startChapter && endVerse < startVerse)
  ) invalid("Passage range is reversed or outside the canonical chapter bounds.");
  return Object.freeze({ bookCode, startChapter, startVerse, endChapter, endVerse });
}

export function validateFingerprintPassageQuery(value: unknown): FingerprintPassageQuery {
  const r = object(value, ["workCode", "passage"]);
  return Object.freeze({
    workCode: fingerprintText(r.workCode, "workCode"),
    passage: passageRange(object(r.passage, [
      "bookCode", "startChapter", "startVerse", "endChapter", "endVerse",
    ])),
  });
}

export function validatePassage(value: unknown): PassageInput {
  const r = object(value, [
    "bookCode", "startChapter", "startVerse", "endChapter", "endVerse", "canonicalLabel", "createdAt",
  ]);
  return Object.freeze({
    ...passageRange(r),
    canonicalLabel: fingerprintText(r.canonicalLabel, "canonicalLabel"),
    createdAt: fingerprintText(r.createdAt, "createdAt"),
  });
}

export function validateWitness(value: unknown): TextualWitnessInput {
  const r = object(value, ["workCode", "languageCode", "sourceVersion", "contentHash", "createdAt"]);
  return Object.freeze({
    workCode: fingerprintText(r.workCode, "workCode"),
    languageCode: fingerprintText(r.languageCode, "languageCode"),
    sourceVersion: nullableText(r.sourceVersion, "sourceVersion"),
    contentHash: nullableText(r.contentHash, "contentHash"),
    createdAt: fingerprintText(r.createdAt, "createdAt"),
  });
}

export function validateVocabulary(value: unknown): VocabularySnapshotInput {
  const r = object(value, ["snapshotCode", "snapshotVersion", "status", "definition", "createdAt"]);
  return Object.freeze({
    snapshotCode: fingerprintText(r.snapshotCode, "snapshotCode"),
    snapshotVersion: fingerprintText(r.snapshotVersion, "snapshotVersion"),
    status: choice(r.status, ["FROZEN"], "status"),
    definition: fingerprintJson(r.definition),
    createdAt: fingerprintText(r.createdAt, "createdAt"),
  });
}

function proposal(value: unknown): ConceptProposal {
  const r = object(value, [
    "proposalId", "fieldDomain", "proposedCanonicalCode", "proposedDefinition",
    "textualAnchor", "observedExample", "nearestExistingConcepts", "whyExistingInsufficient",
    "informationLostIfForced", "possibleBoundaryExample", "proposerIdentity", "generationMethod",
    "secondPassageEvidenceStatus", "proposalStatus", "createdAt",
  ]);
  return Object.freeze({
    proposalId: durableId(r.proposalId, "proposal"),
    fieldDomain: fingerprintText(r.fieldDomain, "fieldDomain"),
    proposedCanonicalCode: fingerprintText(r.proposedCanonicalCode, "proposedCanonicalCode"),
    proposedDefinition: fingerprintText(r.proposedDefinition, "proposedDefinition"),
    textualAnchor: nullableText(r.textualAnchor, "textualAnchor"),
    observedExample: nullableText(r.observedExample, "observedExample"),
    nearestExistingConcepts: strings(r.nearestExistingConcepts, "nearestExistingConcepts"),
    whyExistingInsufficient: nullableText(r.whyExistingInsufficient, "whyExistingInsufficient"),
    informationLostIfForced: nullableText(r.informationLostIfForced, "informationLostIfForced"),
    possibleBoundaryExample: nullableText(r.possibleBoundaryExample, "possibleBoundaryExample"),
    proposerIdentity: fingerprintText(r.proposerIdentity, "proposerIdentity"),
    generationMethod: fingerprintText(r.generationMethod, "generationMethod"),
    secondPassageEvidenceStatus: choice(r.secondPassageEvidenceStatus, SECOND_PASSAGE_STATUSES, "secondPassageEvidenceStatus"),
    proposalStatus: choice(r.proposalStatus, PROPOSAL_STATUSES, "proposalStatus"),
    createdAt: fingerprintText(r.createdAt, "createdAt"),
  });
}

function resolution(value: unknown): ConceptResolution {
  const r = object(value, [
    "resolutionId", "fieldCode", "resolutionOutcome", "selectedConceptCode", "alternatives",
    "reason", "textualAnchor", "informationLost", "addedPremise", "forcedFitWarning", "extension", "proposal",
  ]);
  const outcome = choice(r.resolutionOutcome, RESOLUTION_OUTCOMES, "resolutionOutcome");
  const selected = r.selectedConceptCode === null ? null : fingerprintText(r.selectedConceptCode, "selectedConceptCode");
  const alternatives = strings(r.alternatives, "alternatives");
  const proposed = r.proposal === null ? null : proposal(r.proposal);
  if (
    (outcome === "EXISTING_CONCEPT" && selected === null) ||
    (outcome !== "EXISTING_CONCEPT" && selected !== null) ||
    (outcome === "AMBIGUOUS" && alternatives.length < 2) ||
    (outcome === "NEW_CONCEPT_PROPOSAL") !== (proposed !== null)
  ) invalid("Resolution outcome, selected Concept, alternatives or proposal are inconsistent.");
  return Object.freeze({
    resolutionId: durableId(r.resolutionId, "resolution"),
    fieldCode: choice(r.fieldCode, RESOLUTION_FIELDS, "fieldCode"),
    resolutionOutcome: outcome, selectedConceptCode: selected, alternatives,
    reason: nullableText(r.reason, "reason"),
    textualAnchor: nullableText(r.textualAnchor, "textualAnchor"),
    informationLost: nullableText(r.informationLost, "informationLost"),
    addedPremise: nullableText(r.addedPremise, "addedPremise"),
    forcedFitWarning: nullableText(r.forcedFitWarning, "forcedFitWarning"),
    extension: fingerprintJson(r.extension), proposal: proposed,
  });
}

function step<T extends FingerprintPersistenceResolution>(
  value: unknown, validateResolution: (value: unknown) => T,
): Omit<PersistedFingerprintStep, "resolutions"> & { readonly resolutions: readonly T[] } {
  const r = object(value, [
    "stepId", "stepLabel", "stepOrder", "sourceRange", "sourceSummary", "actorObservation",
    "actionObservation", "targetObservation", "resultingStateObservation", "relationOrderObservation",
    "uncertainty", "multiActionPressure", "multiParticipantPressure", "granularityPressure", "extension", "resolutions",
  ]);
  const resolutions = Object.freeze(array(r.resolutions, "resolutions").map(validateResolution));
  if (new Set(resolutions.map((entry) => entry.fieldCode)).size !== resolutions.length) {
    invalid("Duplicate fieldCode within a Step.");
  }
  return Object.freeze({
    stepId: durableId(r.stepId, "step"),
    stepLabel: fingerprintText(r.stepLabel, "stepLabel"),
    stepOrder: positive(r.stepOrder, "stepOrder"),
    sourceRange: fingerprintText(r.sourceRange, "sourceRange"),
    sourceSummary: text(r.sourceSummary, "sourceSummary"),
    actorObservation: text(r.actorObservation, "actorObservation"),
    actionObservation: text(r.actionObservation, "actionObservation"),
    targetObservation: text(r.targetObservation, "targetObservation"),
    resultingStateObservation: text(r.resultingStateObservation, "resultingStateObservation"),
    relationOrderObservation: text(r.relationOrderObservation, "relationOrderObservation"),
    uncertainty: nullableText(r.uncertainty, "uncertainty"),
    multiActionPressure: flag(r.multiActionPressure, "multiActionPressure"),
    multiParticipantPressure: flag(r.multiParticipantPressure, "multiParticipantPressure"),
    granularityPressure: flag(r.granularityPressure, "granularityPressure"),
    extension: fingerprintJson(r.extension), resolutions,
  });
}

export function validateFingerprintRevisionDraft(value: unknown): FingerprintRevisionDraft {
  return revisionDraft(value, resolution);
}

function revisionDraft<T extends FingerprintPersistenceResolution>(
  value: unknown, validateResolution: (value: unknown) => T,
): Omit<FingerprintRevisionDraft, "steps"> & {
  readonly steps: readonly (Omit<PersistedFingerprintStep, "resolutions"> & { readonly resolutions: readonly T[] })[];
} {
  const r = object(value, [
    "artifactKey", "passage", "witness", "vocabulary", "parentRevisionId", "supersedesRevisionId",
    "methodCode", "contractVersion", "generatorType", "generatorIdentity",
    "generationStatus", "usabilityJudgment", "createdAt", "steps",
  ]);
  const suppliedSteps = array(r.steps, "steps");
  if (suppliedSteps.length === 0) invalid("A revision requires ordered Steps.");
  const steps = suppliedSteps.map((value) => step(value, validateResolution)).sort((a, b) => a.stepOrder - b.stepOrder);
  if (
    steps.some((entry, index) => entry.stepOrder !== index + 1) ||
    new Set(steps.map((entry) => entry.stepLabel)).size !== steps.length
  ) invalid("Step orders must be unique and contiguous from 1; labels must be unique.");
  const identities = new Set<string>();
  for (const entry of steps) {
    for (const id of [
      entry.stepId, ...entry.resolutions.flatMap((resolved) =>
        [resolved.resolutionId, ...(resolved.proposal ? [resolved.proposal.proposalId] : [])]),
    ]) {
      if (identities.has(id)) invalid("Duplicate Step, resolution or proposal identity.");
      identities.add(id);
    }
  }
  return Object.freeze({
    artifactKey: fingerprintText(r.artifactKey, "artifactKey"),
    passage: validatePassage(r.passage), witness: validateWitness(r.witness),
    vocabulary: validateVocabulary(r.vocabulary),
    parentRevisionId: r.parentRevisionId === null ? null : fingerprintText(r.parentRevisionId, "parentRevisionId"),
    supersedesRevisionId: r.supersedesRevisionId === null ? null : fingerprintText(r.supersedesRevisionId, "supersedesRevisionId"),
    methodCode: fingerprintText(r.methodCode, "methodCode"),
    contractVersion: fingerprintText(r.contractVersion, "contractVersion"),
    generatorType: choice(r.generatorType, GENERATOR_TYPES, "generatorType"),
    generatorIdentity: fingerprintText(r.generatorIdentity, "generatorIdentity"),
    generationStatus: fingerprintText(r.generationStatus, "generationStatus"),
    usabilityJudgment: nullableText(r.usabilityJudgment, "usabilityJudgment"),
    createdAt: fingerprintText(r.createdAt, "createdAt"), steps: Object.freeze(steps),
  });
}

const APPROVED_HISTORICAL_AMBIGUITIES = Object.freeze([Object.freeze({
  experimentId: "FP-MVP-02A",
  historicalContractId: "FP-MVP-02A:MY:S06:TARGET_ROLE:HISTORICAL_PROTOCOL_CONTEXT",
  sourceEvidenceId: "FP-MVP-02A-PASSAGE-A-METHOD-B-MY-RECOVERED-SOURCE",
  analyst: "MY",
  methodCode: "METHOD_B",
  passage: Object.freeze({
    bookCode: "Luke", startChapter: 15, startVerse: 11, endChapter: 15, endVerse: 32,
  }),
  stepLabel: "S06",
  stepOrder: 6,
  sourceRange: "Luke 15:28",
  fieldCode: "TARGET_ROLE",
  compatibilityClassification: "HISTORICAL_AMBIGUOUS_CARDINALITY_COMPATIBILITY",
  legacyCommand: true,
  authorityReference: "docs/contracts/fp-mvp-02a/passage-a-import-preparation/my.source-preservation.json",
  generatorIdentity: "MY",
  draftEvidence: Object.freeze({
    sourceSummary: "The older son becomes angry and refuses to enter; the father comes out and urges him.",
    actorObservation: "The older son refuses participation while the father comes toward him and urges him.",
    actionObservation: "The older son refuses to go in; the father responds by coming out and appealing to him.",
    targetObservation: "The refusal concerns participation in the household celebration; the father's appeal is directed toward the older son.",
    resultingStateObservation: "Explicit disagreement exists between the older son's refusal and his father's attempt to bring him in.",
    relationOrderObservation: "THEN; the refusal responds to what the older son has learned.",
    uncertainty: "The father's appeal is explicit, but the supplied Action vocabulary has no precise Concept for urging or entreating.",
    multiActionPressure: true, multiParticipantPressure: true, granularityPressure: false,
  }),
  alternative: "ROLE_CHILD",
  reason: "The father's urging targets the older son, while the older son's refusal principally concerns entering/participating rather than acting upon a participant.",
  // No Resolution-level textualAnchor is recorded; the Step's sourceRange is retained separately.
  textualAnchor: null,
  informationLost: "The difference between refusing participation and being the recipient of the father's appeal.",
  addedPremise: "NONE",
  forcedFitWarning: "NO",
} as const), Object.freeze({
  experimentId: "FP-MVP-02A",
  historicalContractId: "FP-MVP-02A:MY:B1:ACTION:HISTORICAL_PROTOCOL_CONTEXT",
  sourceEvidenceId: "FP-MVP-02A-PASSAGE-B-METHOD-B-MY-RECOVERED-SOURCE",
  analyst: "MY",
  methodCode: "METHOD_B",
  passage: Object.freeze({
    bookCode: "1Sam", startChapter: 24, startVerse: 1, endChapter: 24, endVerse: 22,
  }),
  stepLabel: "B1",
  stepOrder: 1,
  sourceRange: "1 Samuel 24:1–3",
  fieldCode: "ACTION",
  compatibilityClassification: "HISTORICAL_AMBIGUOUS_CARDINALITY_COMPATIBILITY",
  legacyCommand: false,
  authorityReference: "docs/contracts/fp-mvp-02b/FP-MVP-02A-PASSAGE-B-METHOD-B-MY-RECOVERED-SOURCE.md:18-47",
  generatorIdentity: "MY / M365 Copilot",
  draftEvidence: Object.freeze({
    sourceSummary: "扫罗获知大卫所在，带领三千人寻找大卫；大卫及跟随者藏在洞中，而扫罗进入该洞。",
    actorObservation: "扫罗及其所带领的人。",
    actionObservation: "扫罗主动追寻大卫；这一追寻使双方进入直接空间接近。",
    targetObservation: "大卫和跟随他的人。",
    resultingStateObservation: "原有敌对关系持续，同时双方进入一个扫罗并不知情的近距离情境。",
    relationOrderObservation: "Passage opening condition。",
    uncertainty: "单看“寻索”并不需要抽象成实际攻击行为，但后文大卫明确说扫罗“猎取我的命”，因此敌对追寻是文本内部支持的。此 Step 不宣称攻击已经实际发生。",
    multiActionPressure: true, multiParticipantPressure: true, granularityPressure: false,
  }),
  alternative: "ACT_ATTACK",
  reason: "敌对追寻非常明确，但把寻找/追猎直接归为实际 ACT_ATTACK 会压平追捕与具体攻击行为之间的差别。",
  textualAnchor: "vv.1–2；v.11。",
  informationLost: "pursuit/search-for-harm 与 completed/attempted attack 的区别。",
  addedPremise: "YES if resolved as ACT_ATTACK",
  forcedFitWarning: "YES, if ACT_ATTACK were forced",
} as const)]);

function approvedHistoricalAmbiguity(id: unknown) {
  const approved = APPROVED_HISTORICAL_AMBIGUITIES.find((entry) => entry.historicalContractId === id);
  if (!approved) invalid("Unknown historical compatibility approval identifier.");
  return approved;
}

export function validateHistoricalSingleAlternativeAmbiguityCompatibilityResolution(
  value: unknown,
): HistoricalAmbiguityCompatibilityResolution {
  const r = object(value, [
    "kind", "compatibilityClassification", "resolutionId", "fieldCode",
    "historicalOutcome", "historicalSelectedConcept", "historicalAlternatives",
    "reason", "textualAnchor", "informationLost", "addedPremise", "forcedFitWarning", "proposal",
  ]);
  const alternatives = strings(r.historicalAlternatives, "historicalAlternatives");
  if (alternatives.length !== 1) invalid("Historical compatibility requires exactly one alternative.");
  if (r.proposal !== null) invalid("Historical ambiguity compatibility cannot carry a proposal.");
  const historicalAlternatives: readonly [string] = Object.freeze([alternatives[0]]);
  return Object.freeze({
    kind: choice(r.kind, ["HISTORICAL_AMBIGUITY_COMPATIBILITY_RESOLUTION"], "kind"),
    compatibilityClassification: choice(
      r.compatibilityClassification, ["HISTORICAL_AMBIGUOUS_CARDINALITY_COMPATIBILITY"],
      "compatibilityClassification",
    ),
    resolutionId: durableId(r.resolutionId, "resolution"),
    fieldCode: choice(r.fieldCode, RESOLUTION_FIELDS, "fieldCode"),
    historicalOutcome: choice(r.historicalOutcome, ["AMBIGUOUS"], "historicalOutcome"),
    historicalSelectedConcept: choice(r.historicalSelectedConcept, ["NONE"], "historicalSelectedConcept"),
    historicalAlternatives,
    reason: fingerprintText(r.reason, "reason"),
    textualAnchor: nullableText(r.textualAnchor, "textualAnchor"),
    informationLost: fingerprintText(r.informationLost, "informationLost"),
    addedPremise: fingerprintText(r.addedPremise, "addedPremise"),
    forcedFitWarning: fingerprintText(r.forcedFitWarning, "forcedFitWarning"),
    proposal: null,
  });
}

export const validateHistoricalAmbiguityCompatibilityResolution =
  validateHistoricalSingleAlternativeAmbiguityCompatibilityResolution;

function sourceEquivalent<T extends string | number | boolean | null>(
  value: unknown, expected: T, field: string,
): T {
  if (value !== expected) invalid(`Historical source mismatch: ${field}.`);
  return expected;
}

function validateHistoricalAmbiguitySource(
  value: unknown, resolved: HistoricalAmbiguityCompatibilityResolution,
): HistoricalAmbiguityCompatibilityCommand["source"] {
  const r = object(value, [
    "experimentId", "historicalContractId", "sourceEvidenceId", "analyst", "methodCode", "passage",
  ]);
  const p = object(r.passage, ["bookCode", "startChapter", "startVerse", "endChapter", "endVerse"]);
  const expected = approvedHistoricalAmbiguity(r.historicalContractId);
  sourceEquivalent(resolved.fieldCode, expected.fieldCode, "fieldCode");
  sourceEquivalent(resolved.compatibilityClassification, expected.compatibilityClassification, "compatibilityClassification");
  sourceEquivalent(resolved.historicalAlternatives[0], expected.alternative, "historicalAlternatives");
  for (const field of [
    "reason", "textualAnchor", "informationLost", "addedPremise", "forcedFitWarning",
  ] as const) {
    sourceEquivalent(resolved[field], expected[field], field);
  }
  return Object.freeze({
    experimentId: sourceEquivalent(r.experimentId, expected.experimentId, "experimentId"),
    historicalContractId: sourceEquivalent(r.historicalContractId, expected.historicalContractId, "historicalContractId"),
    sourceEvidenceId: sourceEquivalent(r.sourceEvidenceId, expected.sourceEvidenceId, "sourceEvidenceId"),
    analyst: sourceEquivalent(r.analyst, expected.analyst, "analyst"),
    methodCode: sourceEquivalent(r.methodCode, expected.methodCode, "methodCode"),
    passage: Object.freeze({
      bookCode: sourceEquivalent(p.bookCode, expected.passage.bookCode, "passage.bookCode"),
      startChapter: sourceEquivalent(p.startChapter, expected.passage.startChapter, "passage.startChapter"),
      startVerse: sourceEquivalent(p.startVerse, expected.passage.startVerse, "passage.startVerse"),
      endChapter: sourceEquivalent(p.endChapter, expected.passage.endChapter, "passage.endChapter"),
      endVerse: sourceEquivalent(p.endVerse, expected.passage.endVerse, "passage.endVerse"),
    }),
  });
}

export function validateHistoricalAmbiguityCompatibilityCommand(
  value: unknown,
): HistoricalAmbiguityCompatibilityCommand {
  const r = object(value, ["source", "binding", "resolution"]);
  const resolved = validateHistoricalAmbiguityCompatibilityResolution(r.resolution);
  const source = validateHistoricalAmbiguitySource(r.source, resolved);
  const b = object(r.binding, [
    "artifactKey", "revisionNumber", "parentRevisionId", "supersedesRevisionId",
    "stepId", "stepLabel", "stepOrder", "sourceRange",
  ]);
  const expected = approvedHistoricalAmbiguity(source.historicalContractId);
  return Object.freeze({
    source,
    binding: Object.freeze({
      artifactKey: fingerprintText(b.artifactKey, "artifactKey"),
      revisionNumber: sourceEquivalent(b.revisionNumber, 1, "initial revisionNumber"),
      parentRevisionId: sourceEquivalent(b.parentRevisionId, null, "initial parentRevisionId"),
      supersedesRevisionId: sourceEquivalent(b.supersedesRevisionId, null, "initial supersedesRevisionId"),
      stepId: durableId(b.stepId, "step"),
      stepLabel: sourceEquivalent(b.stepLabel, expected.stepLabel, "stepLabel"),
      stepOrder: sourceEquivalent(b.stepOrder, expected.stepOrder, "stepOrder"),
      sourceRange: sourceEquivalent(b.sourceRange, expected.sourceRange, "sourceRange"),
    }),
    resolution: resolved,
  });
}

const preparedHistoricalAmbiguityWrites = new WeakMap<object, string | null>();

function isPreparedHistoricalAmbiguityWrite(
  value: unknown,
): value is PreparedHistoricalAmbiguityCompatibilityWrite {
  return typeof value === "object" && value !== null && preparedHistoricalAmbiguityWrites.has(value);
}

export function verifyPreparedHistoricalAmbiguityCompatibilityWrite(
  value: unknown,
): PreparedHistoricalAmbiguityCompatibilityWrite {
  if (!isPreparedHistoricalAmbiguityWrite(value)) invalid("Unauthorized prepared historical compatibility write object.");
  return value;
}

export function prepareHistoricalAmbiguityCompatibilityWrite(
  value: unknown,
): PreparedHistoricalAmbiguityCompatibilityWrite {
  const command = validateHistoricalAmbiguityCompatibilityCommand(value);
  if (!approvedHistoricalAmbiguity(command.source.historicalContractId).legacyCommand) {
    invalid("This record requires draft-bound historical single-alternative ambiguity preparation.");
  }
  const prepared = Object.freeze({ scope: "MY_S06_TARGET_ROLE_ONLY", command });
  preparedHistoricalAmbiguityWrites.set(prepared, null);
  return verifyPreparedHistoricalAmbiguityCompatibilityWrite(prepared);
}

export function prepareHistoricalSingleAlternativeAmbiguityCompatibilityWrite(
  value: unknown, input: unknown,
): PreparedHistoricalAmbiguityCompatibilityWrite {
  const command = validateHistoricalAmbiguityCompatibilityCommand(value);
  const draft = validateFingerprintPersistenceDraft(input);
  matchHistoricalCommand(command, draft);
  const prepared = Object.freeze({ scope: "HISTORICAL_SINGLE_ALTERNATIVE_AMBIGUITY_ONLY", command });
  preparedHistoricalAmbiguityWrites.set(prepared, canonicalFingerprintJson(draft));
  return verifyPreparedHistoricalAmbiguityCompatibilityWrite(prepared);
}

export function isHistoricalAmbiguityCompatibilityResolution(
  value: FingerprintPersistenceResolution,
): value is PersistedHistoricalAmbiguityCompatibilityResolution {
  return "kind" in value && value.kind === "HISTORICAL_AMBIGUITY_COMPATIBILITY_RESOLUTION";
}

function persistedResolution(value: unknown): FingerprintPersistenceResolution {
  if (typeof value !== "object" || value === null || !Object.hasOwn(value, "kind")) {
    return resolution(value);
  }
  const r = object(value, [
    "kind", "compatibilityClassification", "resolutionId", "fieldCode",
    "historicalOutcome", "historicalSelectedConcept", "historicalAlternatives",
    "reason", "textualAnchor", "informationLost", "addedPremise", "forcedFitWarning", "proposal",
    "source", "extension",
  ]);
  const { source, extension, ...payload } = r;
  const resolved = validateHistoricalAmbiguityCompatibilityResolution(payload);
  return Object.freeze({
    ...resolved, source: validateHistoricalAmbiguitySource(source, resolved),
    extension: fingerprintJson(extension),
  });
}

function historicalCommandForDraft(
  draft: FingerprintPersistenceDraft,
): HistoricalAmbiguityCompatibilityCommand | null {
  let command: HistoricalAmbiguityCompatibilityCommand | null = null;
  for (const step of draft.steps) {
    for (const resolved of step.resolutions) {
      if (!isHistoricalAmbiguityCompatibilityResolution(resolved)) continue;
      if (command) invalid("Only one authorized historical compatibility Resolution per initial Revision is supported.");
      const { source, extension: unusedExtension, ...payload } = resolved;
      command = validateHistoricalAmbiguityCompatibilityCommand({
        source,
        binding: {
          artifactKey: draft.artifactKey, revisionNumber: 1,
          parentRevisionId: draft.parentRevisionId, supersedesRevisionId: draft.supersedesRevisionId,
          stepId: step.stepId, stepLabel: step.stepLabel, stepOrder: step.stepOrder, sourceRange: step.sourceRange,
        },
        resolution: payload,
      });
      sourceEquivalent(draft.methodCode, source.methodCode, "draft.methodCode");
      const approved = approvedHistoricalAmbiguity(source.historicalContractId);
      sourceEquivalent(draft.generatorType, "AI", "draft.generatorType");
      sourceEquivalent(draft.generatorIdentity, approved.generatorIdentity, "draft.generatorIdentity");
      validateHistoricalSingleAlternativeAmbiguityCompatibilityClass(
        payload, step[HISTORICAL_OBSERVATION_FIELDS[payload.fieldCode]],
      );
      for (const field of [
        "sourceSummary", "actorObservation", "actionObservation", "targetObservation",
        "resultingStateObservation", "relationOrderObservation", "uncertainty",
        "multiActionPressure", "multiParticipantPressure", "granularityPressure",
      ] as const) {
        sourceEquivalent(step[field], approved.draftEvidence[field], `Step.${field}`);
      }
      for (const field of ["bookCode", "startChapter", "startVerse", "endChapter", "endVerse"] as const) {
        sourceEquivalent(draft.passage[field], source.passage[field], `draft.passage.${field}`);
      }
    }
  }
  return command;
}

const HISTORICAL_OBSERVATION_FIELDS = Object.freeze({
  ACTOR_ROLE: "actorObservation", ACTION: "actionObservation", TARGET_ROLE: "targetObservation",
  RESULTING_STATE: "resultingStateObservation", ORDERING: "relationOrderObservation",
  SEMANTIC_RELATION: "relationOrderObservation",
} as const);

// Shape eligibility is not record authorization.
export function validateHistoricalSingleAlternativeAmbiguityCompatibilityClass(
  value: unknown, rawObservation: unknown,
): HistoricalAmbiguityCompatibilityResolution {
  const resolved = validateHistoricalSingleAlternativeAmbiguityCompatibilityResolution(value);
  fingerprintText(rawObservation, "historical raw observation");
  return resolved;
}

function matchHistoricalCommand(
  expected: HistoricalAmbiguityCompatibilityCommand, draft: FingerprintPersistenceDraft,
): void {
  const command = historicalCommandForDraft(draft);
  if (!command || canonicalFingerprintJson(command) !== canonicalFingerprintJson(expected)) {
    invalid("Prepared historical compatibility receipt does not match the actual draft.");
  }
}

// Disk validation establishes representation validity, never prepared-receipt authority.
export function validateFingerprintPersistenceDraft(value: unknown): FingerprintPersistenceDraft {
  const draft = revisionDraft(value, persistedResolution);
  historicalCommandForDraft(draft);
  return draft;
}

export function validateHistoricalAmbiguityCompatibilityWriteDraft(
  prepared: PreparedHistoricalAmbiguityCompatibilityWrite, value: unknown,
): FingerprintPersistenceDraft {
  const receipt = verifyPreparedHistoricalAmbiguityCompatibilityWrite(prepared);
  const draft = validateFingerprintPersistenceDraft(value);
  matchHistoricalCommand(receipt.command, draft);
  const signature = canonicalFingerprintJson(draft);
  const bound = preparedHistoricalAmbiguityWrites.get(receipt);
  if (bound !== null && bound !== signature) {
    invalid("Prepared historical compatibility receipt does not match the complete bound draft.");
  }
  // Legacy one-argument preparation binds the complete draft on its first validated use.
  preparedHistoricalAmbiguityWrites.set(receipt, signature);
  return draft;
}

export function validateReviewDecision(value: unknown): ReviewDecisionInput {
  const r = object(value, ["reviewerIdentity", "reviewType", "decision", "findings", "rationale", "createdAt"]);
  return Object.freeze({
    reviewerIdentity: fingerprintText(r.reviewerIdentity, "reviewerIdentity"),
    reviewType: choice(r.reviewType, REVIEW_TYPES, "reviewType"),
    decision: choice(r.decision, REVIEW_DECISIONS, "decision"),
    findings: fingerprintJson(r.findings),
    rationale: nullableText(r.rationale, "rationale"),
    createdAt: fingerprintText(r.createdAt, "createdAt"),
  });
}
