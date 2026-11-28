export const RUTH_PILOT_ID = "BRM-L2-L3-RUTH-1-4-PILOT-01";
export const RUTH_PILOT_L2_RECORD_ID =
  "sha256:5064252ffe2a1db64f0d029fce58b8a46efff54b8327bd1b0881e7b9f632335f";
export const RUTH_PILOT_L2_CHAPTER_RECORD_ID =
  "sha256:7b6adf1c79bb0058bf78395bd000f98c8dd780447017be9b3bdbacb1400ff8cf";
export const RUTH_PILOT_L2_MANIFEST_SHA256 =
  "18c40d528a9bba22ee7ddb488eba18548255fe06438b2421fd3a6aab6038eec5";

export interface L2StepAddress {
  readonly workCode: string;
  readonly bookCode: string;
  readonly chapter: number;
  readonly stepOrder: number;
}

export interface PilotStepAddress extends L2StepAddress {
  readonly startVerse: number;
  readonly endVerse: number;
}

export interface ApprovedRuthStepIdentity {
  readonly workCode: "CUVS";
  readonly osisBookCode: "Ruth";
  readonly chapter: 1 | 2 | 3 | 4;
  readonly stepOrder: 1 | 2 | 3 | 4;
  readonly startVerse: number;
  readonly endVerse: number;
  readonly l2RecordId: string;
}

export interface ApprovedRuthStepCatalog {
  readonly entries: readonly ApprovedRuthStepIdentity[];
  findExact(address: PilotStepAddress): ApprovedRuthStepIdentity | null;
  hasExact(address: PilotStepAddress): boolean;
  findByL2RecordId(recordId: string): ApprovedRuthStepIdentity | null;
}

/** Backward-compatible exact applicability export. */
export function isRuthL2L3PilotAddress(address: PilotStepAddress): boolean {
  if (address.workCode !== "CUVS" || address.bookCode !== "Ruth") return false;
  const ranges: Readonly<Record<number, readonly (readonly [number, number])[]>> = {
    1: [[1,5],[6,14],[15,18],[19,22]],
    2: [[1,7],[8,16],[17,18],[19,23]],
    3: [[1,5],[6,9],[10,15],[16,18]],
    4: [[1,8],[9,12],[13,17],[18,22]],
  };
  const range = ranges[address.chapter]?.[address.stepOrder - 1];
  return Boolean(range && range[0] === address.startVerse && range[1] === address.endVerse);
}

export interface L2StepObservationReadModel {
  readonly workCode: string;
  readonly bookCode: string;
  readonly chapter: number;
  readonly stepOrder: number;
  readonly stepLabel: string;
  readonly sourceRange: string;
  readonly startVerse: number;
  readonly endVerse: number;
  readonly recordId: string;
  readonly summary: string;
  readonly actor: string;
  readonly action: string;
  readonly target: string;
  readonly resultingState: string;
  readonly relationOrder: string;
  readonly hasReviewIssues: boolean;
}

export interface CodedLabel {
  readonly code: string;
  readonly label: string;
}

export interface L3RelationshipReadModel {
  readonly traitId: string;
  readonly actorId: string;
  readonly actorLabel: string;
  readonly dimension: CodedLabel;
  readonly value: CodedLabel;
  readonly polarity: CodedLabel;
  readonly evidenceLevel: CodedLabel;
  readonly assertionBasis: CodedLabel;
  readonly confidence: CodedLabel;
  readonly provenanceClass: string;
  readonly decisionLane: string;
  readonly explanation: string;
  readonly supportingRanges: readonly string[];
}

export interface L3HotspotReadModel {
  readonly hotspotId: string;
  readonly resolutionStatus: string;
}

export interface L3StepRelationshipReadModel {
  readonly supportingL2RecordId: string;
  readonly hasApprovedPackage: boolean;
  readonly relationships: readonly L3RelationshipReadModel[];
  readonly hotspots: readonly L3HotspotReadModel[];
}

export interface L2ObservationReadRepository {
  readStep(input: L2StepAddress): Promise<L2StepObservationReadModel | null>;
}

export interface L3RelationshipReadRepository {
  readForL2Record(input: {
    readonly workCode: string;
    readonly bookCode: string;
    readonly chapter: number;
    readonly l2RecordId: string;
  }): Promise<L3StepRelationshipReadModel>;
}

export interface RuthL2L3PilotCapability {
  appliesTo(address: PilotStepAddress): boolean;
  readonly approvedStepCatalog: ApprovedRuthStepCatalog;
  readonly l2: L2ObservationReadRepository;
  readonly l3: L3RelationshipReadRepository;
}

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function str(value: unknown, what: string): string {
  if (typeof value !== "string") throw new Error(`Approved pilot data: ${what} is not a string.`);
  return value;
}

function obj(value: unknown, what: string): Json {
  if (!isObject(value)) throw new Error(`Approved pilot data: ${what} is not an object.`);
  return value;
}

function arr(value: unknown, what: string): readonly unknown[] {
  if (!Array.isArray(value)) throw new Error(`Approved pilot data: ${what} is not an array.`);
  return value;
}

const DIMENSION_LABELS: Readonly<Record<string, string>> = {
  RELATIONAL_OUTCOME: "关系结果", RESPONSE_STATE: "回应状态", SOURCE_STANCE: "对来源的立场",
};
const VALUE_LABELS: Readonly<Record<string, string>> = {
  RELATION_SEPARATED: "关系分离", RELATION_CONNECTED: "关系连接", RELATION_REMAINING: "关系持续",
  RELATION_RESTORED: "关系恢复", ACKNOWLEDGING: "承认", DEPARTING_FROM_SOURCE: "离开来源",
  OBEYING: "顺从", REFUSING: "拒绝", REMAINING_WITH_SOURCE: "留在来源", REQUESTING: "请求",
};
const POLARITY_LABELS: Readonly<Record<string, string>> = {
  POSITIVE: "正向", NEGATIVE: "负向", NEUTRAL: "中性", MIXED: "混合",
};
const EVIDENCE_LABELS: Readonly<Record<string, string>> = { E3_EXPLICIT: "经文明确陈述" };
const BASIS_LABELS: Readonly<Record<string, string>> = { NARRATOR_STATEMENT: "叙述者陈述" };
const CONFIDENCE_LABELS: Readonly<Record<string, string>> = { HIGH: "高", MEDIUM: "中", LOW: "低" };

function coded(code: string, labels: Readonly<Record<string, string>>): CodedLabel {
  return { code, label: Object.hasOwn(labels, code) ? labels[code]! : code };
}

export interface RuthL2L3PilotSources {
  readonly l2Manifest: unknown;
  readonly l2Artifact?: unknown;
  readonly l2Artifacts?: readonly unknown[];
  readonly l3Manifest: unknown;
  readonly l3Package: unknown;
}

function buildCatalog(l2Artifacts: readonly unknown[], l2Manifest: Json): {
  readonly catalog: ApprovedRuthStepCatalog;
  readonly models: ReadonlyMap<string, L2StepObservationReadModel>;
} {
  const manifestArtifacts = arr(l2Manifest.artifacts, "L2 manifest artifacts");
  if (str(l2Manifest.pilot_id, "pilot_id") !== RUTH_PILOT_ID) {
    throw new Error("Approved pilot data: L2 manifest pilot identity mismatch.");
  }
  if (str(l2Manifest.status, "L2 manifest status") !== "APPROVED") {
    throw new Error("Approved pilot data: L2 manifest is not approved.");
  }
  if (l2Artifacts.length !== 4) throw new Error("Approved pilot data: expected four Ruth L2 chapter artifacts.");

  const manifestByChapter = new Map<number, Json>();
  for (const item of manifestArtifacts) {
    const manifest = obj(item, "L2 manifest artifact");
    const chapter = Number(manifest.chapter);
    if (!Number.isSafeInteger(chapter) || chapter < 1 || chapter > 4) {
      throw new Error("Approved pilot data: invalid L2 manifest chapter.");
    }
    if (manifestByChapter.has(chapter)) throw new Error("Approved pilot data: duplicate L2 manifest chapter.");
    manifestByChapter.set(chapter, manifest);
  }

  const entries: ApprovedRuthStepIdentity[] = [];
  const models = new Map<string, L2StepObservationReadModel>();
  const addressKeys = new Set<string>();
  const recordIds = new Set<string>();
  const expectedRanges: Readonly<Record<number, readonly (readonly [number, number])[]>> = {
    1: [[1,5],[6,14],[15,18],[19,22]],
    2: [[1,7],[8,16],[17,18],[19,23]],
    3: [[1,5],[6,9],[10,15],[16,18]],
    4: [[1,8],[9,12],[13,17],[18,22]],
  };
  for (const rawArtifact of l2Artifacts) {
    const artifact = obj(rawArtifact, "L2 artifact");
    const identity = obj(artifact.identity, "L2 identity");
    const rawIdentity = obj(identity.raw_instance_identity, "L2 raw instance identity");
    const chapter = Number(rawIdentity.chapter);
    if (str(rawIdentity.work_code, "raw identity work_code") !== "CUVS" ||
        str(rawIdentity.book_code, "raw identity book_code") !== "Ruth") {
      throw new Error("Approved pilot data: unexpected L2 Work or Book identity.");
    }
    const manifest = manifestByChapter.get(chapter);
    if (!manifest) throw new Error(`Approved pilot data: missing L2 manifest chapter ${chapter}.`);
    const chapterRecordId = str(identity.chapter_record_id, "chapter_record_id");
    if (chapterRecordId !== str(manifest.chapter_record_id, "manifest chapter_record_id")) {
      throw new Error(`Approved pilot data: chapter ${chapter} record identity mismatch.`);
    }
    const steps = arr(artifact.steps, "L2 steps");
    if (steps.length !== 4) throw new Error(`Approved pilot data: chapter ${chapter} must contain four Steps.`);
    for (const rawStep of steps) {
      const step = obj(rawStep, "L2 step");
      const stepIdentity = obj(step.identity, "L2 step identity");
      const recordId = str(stepIdentity.record_id, "record_id");
      if (recordIds.has(recordId)) throw new Error("Approved pilot data: duplicate canonical L2 record ID.");
      const address = obj(step.address, "address");
      const addressChapter = obj(address.chapter, "address.chapter");
      const parsed = obj(address.source_range_parsed, "source_range_parsed");
      const observation = obj(step.observation, "observation");
      const transform = obj(step.transform, "transform");
      if (str(transform.status, "transform.status") !== "complete") {
        throw new Error(`Approved pilot data: chapter ${chapter} transform is not complete.`);
      }
      const workCode = str(addressChapter.work_code, "work_code");
      const bookCode = str(addressChapter.book_code, "book_code");
      const stepChapter = Number(addressChapter.chapter);
      const stepOrder = Number(observation.step_order);
      const startVerse = Number(parsed.start_verse);
      const endVerse = Number(parsed.end_verse);
      if (workCode !== "CUVS" || bookCode !== "Ruth" || stepChapter !== chapter ||
          !Number.isSafeInteger(stepOrder) || stepOrder < 1 || stepOrder > 4 ||
          !Number.isSafeInteger(startVerse) || !Number.isSafeInteger(endVerse) ||
          endVerse < startVerse || Number(parsed.start_chapter) !== chapter ||
          Number(parsed.end_chapter) !== chapter) {
        throw new Error("Approved pilot data: mismatched Ruth L2 address.");
      }
      const expected = expectedRanges[chapter]?.[stepOrder - 1];
      if (!expected || expected[0] !== startVerse || expected[1] !== endVerse) {
        throw new Error(`Approved pilot data: conflicting range at Ruth ${chapter} Step ${stepOrder}.`);
      }
      const addressKey = `${workCode}|${bookCode}|${chapter}|${stepOrder}|${startVerse}|${endVerse}`;
      if (addressKeys.has(addressKey)) throw new Error("Approved pilot data: duplicate canonical Step address.");
      addressKeys.add(addressKey);
      recordIds.add(recordId);
      const entry: ApprovedRuthStepIdentity = Object.freeze({
        workCode: "CUVS", osisBookCode: "Ruth",
        chapter: chapter as 1 | 2 | 3 | 4,
        stepOrder: stepOrder as 1 | 2 | 3 | 4,
        startVerse, endVerse, l2RecordId: recordId,
      });
      entries.push(entry);
      models.set(addressKey, Object.freeze({
        workCode, bookCode, chapter: stepChapter, stepOrder, stepLabel: str(observation.step_label, "step_label"),
        sourceRange: str(address.source_range_raw, "source_range_raw"), startVerse, endVerse,
        recordId, summary: str(observation.source_summary_raw, "summary"),
        actor: str(observation.actor_observation_raw, "actor"),
        action: str(observation.action_observation_raw, "action"),
        target: str(observation.target_observation_raw, "target"),
        resultingState: str(observation.resulting_state_observation_raw, "resulting state"),
        relationOrder: str(observation.relation_order_observation_raw, "relation order"),
        hasReviewIssues: arr(transform.issues, "transform.issues").length > 0,
      }));
    }
  }

  if (entries.length !== 16 || manifestByChapter.size !== 4) {
    throw new Error("Approved pilot data: expected exactly 16 Ruth L2 Steps.");
  }
  for (let chapter = 1; chapter <= 4; chapter++) {
    for (let stepOrder = 1; stepOrder <= 4; stepOrder++) {
      if (!entries.some((entry) => entry.chapter === chapter && entry.stepOrder === stepOrder)) {
        throw new Error(`Approved pilot data: missing chapter ${chapter} Step ${stepOrder}.`);
      }
    }
  }
  const sorted = Object.freeze([...entries].sort((a, b) =>
    a.chapter - b.chapter || a.stepOrder - b.stepOrder));
  const catalog: ApprovedRuthStepCatalog = Object.freeze({
    entries: sorted,
    findExact(address: PilotStepAddress) {
      if (address.workCode !== "CUVS" || address.bookCode !== "Ruth") return null;
      return sorted.find((entry) =>
        entry.chapter === address.chapter && entry.stepOrder === address.stepOrder &&
        entry.startVerse === address.startVerse && entry.endVerse === address.endVerse) ?? null;
    },
    hasExact(address: PilotStepAddress) { return catalog.findExact(address) !== null; },
    findByL2RecordId(recordId: string) {
      return sorted.find((entry) => entry.l2RecordId === recordId) ?? null;
    },
  });
  return { catalog, models };
}

export function createRuthL2L3PilotCapability(
  sources: RuthL2L3PilotSources,
): RuthL2L3PilotCapability {
  const l2Manifest = obj(sources.l2Manifest, "L2 manifest");
  const l3Manifest = obj(sources.l3Manifest, "L3 manifest");
  const l3Package = obj(sources.l3Package, "L3 package");
  const l2Artifacts = sources.l2Artifacts ??
    (sources.l2Artifact ? [sources.l2Artifact] : []);
  const { catalog, models } = buildCatalog(l2Artifacts, l2Manifest);

  const approvedInput = obj(l3Manifest.approved_l2_input, "L3 approved_l2_input");
  if (str(approvedInput.approval_manifest_sha256, "approval_manifest_sha256") !== RUTH_PILOT_L2_MANIFEST_SHA256) {
    throw new Error("Approved pilot data: L3 package is not bound to the approved L2 manifest.");
  }
  if (str(l3Manifest.status, "L3 manifest status") !== "APPROVED") {
    throw new Error("Approved pilot data: L3 manifest is not approved.");
  }
  if (str(l3Package.input_l2_admission_status, "admission status") !== "ADMITTED_EXACT") {
    throw new Error("Approved pilot data: L3 package did not admit the approved L2 exactly.");
  }
  const passage = obj(l3Package.passage_address, "passage_address");
  if (str(passage.work_code, "passage work_code") !== "CUVS" ||
      str(passage.book_code, "passage book_code") !== "Ruth") {
    throw new Error("Approved pilot data: L3 passage address mismatch.");
  }

  const actorLabels = new Map<string, string>();
  for (const actor of arr(l3Package.actor_registry, "actor_registry")) {
    const record = obj(actor, "actor");
    actorLabels.set(str(record.actor_id, "actor_id"), str(record.label, "actor label"));
  }

  const relationshipMap = new Map<string, L3RelationshipReadModel[]>();
  const hotspotMap = new Map<string, L3HotspotReadModel[]>();
  for (const item of arr(l3Package.relational_traits, "relational_traits")) {
    const trait = obj(item, "trait");
    const traitId = str(trait.trait_id, "trait_id");
    for (const rawRecordId of arr(trait.l2_record_ids, "trait.l2_record_ids")) {
      const recordId = str(rawRecordId, "trait l2 record id");
      if (!catalog.findByL2RecordId(recordId)) {
        throw new Error("Approved pilot data: L3 relationship is bound to an unexpected L2 record.");
      }
      const actorId = str(trait.actor_id, "actor_id");
      const relationship: L3RelationshipReadModel = Object.freeze({
        traitId,
        actorId,
        actorLabel: actorLabels.get(actorId) ?? actorId,
        dimension: coded(str(trait.dimension, "dimension"), DIMENSION_LABELS),
        value: coded(str(trait.value, "value"), VALUE_LABELS),
        polarity: coded(str(trait.polarity, "polarity"), POLARITY_LABELS),
        evidenceLevel: coded(str(trait.evidence_level, "evidence_level"), EVIDENCE_LABELS),
        assertionBasis: coded(str(trait.assertion_basis, "assertion_basis"), BASIS_LABELS),
        confidence: coded(str(trait.confidence, "confidence"), CONFIDENCE_LABELS),
        provenanceClass: str(trait.provenance_class, "provenance_class"),
        decisionLane: str(trait.decision_lane, "decision_lane"),
        explanation: str(trait.reasoning_note, "reasoning_note"),
        supportingRanges: Object.freeze([str(trait.source_range, "source_range")]),
      });
      relationshipMap.set(recordId, [...(relationshipMap.get(recordId) ?? []), relationship]);
    }
  }
  for (const item of arr(l3Package.interpretive_hotspots, "interpretive_hotspots")) {
    const hotspot = obj(item, "hotspot");
    const hotspotId = str(hotspot.hotspot_id, "hotspot_id");
    for (const rawRecordId of arr(hotspot.l2_record_ids, "hotspot.l2_record_ids")) {
      const recordId = str(rawRecordId, "hotspot l2 record id");
      if (!catalog.findByL2RecordId(recordId)) {
        throw new Error("Approved pilot data: L3 hotspot is bound to an unexpected L2 record.");
      }
      const value: L3HotspotReadModel = Object.freeze({
        hotspotId,
        resolutionStatus: str(hotspot.resolution_status, "resolution_status"),
      });
      hotspotMap.set(recordId, [...(hotspotMap.get(recordId) ?? []), value]);
    }
  }

  const l2: L2ObservationReadRepository = {
    async readStep(input) {
      if (input.workCode !== "CUVS" || input.bookCode !== "Ruth") return null;
      const entry = catalog.entries.find((candidate) =>
        candidate.chapter === input.chapter && candidate.stepOrder === input.stepOrder);
      if (!entry) return null;
      return models.get(`CUVS|Ruth|${entry.chapter}|${entry.stepOrder}|${entry.startVerse}|${entry.endVerse}`) ?? null;
    },
  };
  const l3: L3RelationshipReadRepository = {
    async readForL2Record(input) {
      if (input.workCode !== "CUVS" || input.bookCode !== "Ruth" ||
          !catalog.findByL2RecordId(input.l2RecordId) ||
          catalog.findByL2RecordId(input.l2RecordId)?.chapter !== input.chapter) {
        return { supportingL2RecordId: input.l2RecordId, hasApprovedPackage: false, relationships: [], hotspots: [] };
      }
      return Object.freeze({
        supportingL2RecordId: input.l2RecordId,
        hasApprovedPackage: true,
        relationships: Object.freeze(relationshipMap.get(input.l2RecordId) ?? []),
        hotspots: Object.freeze(hotspotMap.get(input.l2RecordId) ?? []),
      });
    },
  };
  return Object.freeze({
    approvedStepCatalog: catalog,
    appliesTo(address: PilotStepAddress) { return catalog.hasExact(address); },
    l2,
    l3,
  });
}
