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

/** The single pinned pilot address: CUVS Ruth 1 Step 1, Ruth 1:1-5. */
export function isRuthL2L3PilotAddress(address: PilotStepAddress): boolean {
  return address.workCode === "CUVS" && address.bookCode === "Ruth" && address.chapter === 1 &&
    address.stepOrder === 1 && address.startVerse === 1 && address.endVerse === 5;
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
  RELATIONAL_OUTCOME: "关系结果",
  RESPONSE_STATE: "回应状态",
  SOURCE_STANCE: "对来源的立场",
};
const VALUE_LABELS: Readonly<Record<string, string>> = {
  RELATION_SEPARATED: "关系分离",
  RELATION_CONNECTED: "关系连接",
  RELATION_REMAINING: "关系持续",
  RELATION_RESTORED: "关系恢复",
  ACKNOWLEDGING: "承认",
  DEPARTING_FROM_SOURCE: "离开来源",
  OBEYING: "顺从",
  REFUSING: "拒绝",
  REMAINING_WITH_SOURCE: "留在来源",
  REQUESTING: "请求",
};
const POLARITY_LABELS: Readonly<Record<string, string>> = {
  POSITIVE: "正向", NEGATIVE: "负向", NEUTRAL: "中性", MIXED: "混合",
};
const EVIDENCE_LABELS: Readonly<Record<string, string>> = {
  E3_EXPLICIT: "经文明确陈述",
};
const BASIS_LABELS: Readonly<Record<string, string>> = {
  NARRATOR_STATEMENT: "叙述者陈述",
};
const CONFIDENCE_LABELS: Readonly<Record<string, string>> = {
  HIGH: "高", MEDIUM: "中", LOW: "低",
};

function coded(code: string, labels: Readonly<Record<string, string>>): CodedLabel {
  return { code, label: Object.hasOwn(labels, code) ? labels[code]! : code };
}

export interface RuthL2L3PilotSources {
  readonly l2Manifest: unknown;
  readonly l2Artifact: unknown;
  readonly l3Manifest: unknown;
  readonly l3Package: unknown;
}

/**
 * Builds the capability from already hash-verified, parsed approved artifacts.
 * Identity cross-references are rechecked here; any mismatch throws so the caller
 * can fail closed.
 */
export function createRuthL2L3PilotCapability(sources: RuthL2L3PilotSources): RuthL2L3PilotCapability {
  const l2Manifest = obj(sources.l2Manifest, "L2 manifest");
  const l3Manifest = obj(sources.l3Manifest, "L3 manifest");
  const l2Artifact = obj(sources.l2Artifact, "L2 artifact");
  const l3Package = obj(sources.l3Package, "L3 package");

  if (str(l2Manifest.pilot_id, "pilot_id") !== RUTH_PILOT_ID) {
    throw new Error("Approved pilot data: L2 manifest pilot identity mismatch.");
  }
  const manifestChapter = arr(l2Manifest.artifacts, "L2 manifest artifacts")
    .map((item) => obj(item, "L2 manifest artifact"))
    .find((item) => item.chapter === 1);
  if (!manifestChapter || manifestChapter.chapter_record_id !== RUTH_PILOT_L2_CHAPTER_RECORD_ID) {
    throw new Error("Approved pilot data: L2 manifest chapter 1 identity mismatch.");
  }
  const approvedInput = obj(l3Manifest.approved_l2_input, "L3 approved_l2_input");
  if (str(approvedInput.approval_manifest_sha256, "approval_manifest_sha256") !== RUTH_PILOT_L2_MANIFEST_SHA256) {
    throw new Error("Approved pilot data: L3 package is not bound to the approved L2 manifest.");
  }
  if (str(l3Package.input_l2_admission_status, "admission status") !== "ADMITTED_EXACT") {
    throw new Error("Approved pilot data: L3 package did not admit the approved L2 exactly.");
  }

  const chapterIdentity = obj(l2Artifact.identity, "L2 identity");
  if (str(chapterIdentity.chapter_record_id, "chapter_record_id") !== RUTH_PILOT_L2_CHAPTER_RECORD_ID) {
    throw new Error("Approved pilot data: L2 chapter identity mismatch.");
  }
  const step = obj(arr(l2Artifact.steps, "L2 steps")[0], "L2 step 1");
  const stepIdentity = obj(step.identity, "L2 step identity");
  if (str(stepIdentity.record_id, "record_id") !== RUTH_PILOT_L2_RECORD_ID) {
    throw new Error("Approved pilot data: L2 Step 1 record identity mismatch.");
  }
  const address = obj(step.address, "address");
  const chapterAddress = obj(address.chapter, "address.chapter");
  const parsedRange = obj(address.source_range_parsed, "source_range_parsed");
  const observation = obj(step.observation, "observation");
  const transform = obj(step.transform, "transform");
  if (str(transform.status, "transform.status") !== "complete") {
    throw new Error("Approved pilot data: L2 Step 1 transform is not complete.");
  }

  const stepModel: L2StepObservationReadModel = Object.freeze({
    workCode: str(chapterAddress.work_code, "work_code"),
    bookCode: str(chapterAddress.book_code, "book_code"),
    chapter: Number(chapterAddress.chapter),
    stepOrder: Number(observation.step_order),
    stepLabel: str(observation.step_label, "step_label"),
    sourceRange: str(address.source_range_raw, "source_range_raw"),
    startVerse: Number(parsedRange.start_verse),
    endVerse: Number(parsedRange.end_verse),
    recordId: RUTH_PILOT_L2_RECORD_ID,
    summary: str(observation.source_summary_raw, "summary"),
    actor: str(observation.actor_observation_raw, "actor"),
    action: str(observation.action_observation_raw, "action"),
    target: str(observation.target_observation_raw, "target"),
    resultingState: str(observation.resulting_state_observation_raw, "resulting state"),
    relationOrder: str(observation.relation_order_observation_raw, "relation order"),
    hasReviewIssues: arr(transform.issues, "transform.issues").length > 0,
  });
  if (stepModel.workCode !== "CUVS" || stepModel.bookCode !== "Ruth" ||
      stepModel.chapter !== 1 || stepModel.stepOrder !== 1 ||
      stepModel.startVerse !== 1 || stepModel.endVerse !== 5 ||
      parsedRange.start_chapter !== 1 || parsedRange.end_chapter !== 1) {
    throw new Error("Approved pilot data: L2 Step 1 address mismatch.");
  }

  const passage = obj(l3Package.passage_address, "passage_address");
  if (str(passage.work_code, "passage work_code") !== "CUVS" || str(passage.book_code, "passage book_code") !== "Ruth") {
    throw new Error("Approved pilot data: L3 passage address mismatch.");
  }

  const actorLabels = new Map<string, string>();
  for (const actor of arr(l3Package.actor_registry, "actor_registry")) {
    const record = obj(actor, "actor");
    actorLabels.set(str(record.actor_id, "actor_id"), str(record.label, "actor label"));
  }

  const relationships: L3RelationshipReadModel[] = [];
  const hotspots: L3HotspotReadModel[] = [];
  for (const item of arr(l3Package.relational_traits, "relational_traits")) {
    const trait = obj(item, "trait");
    if (!arr(trait.l2_record_ids, "trait.l2_record_ids").includes(RUTH_PILOT_L2_RECORD_ID)) continue;
    const actorId = str(trait.actor_id, "actor_id");
    relationships.push(Object.freeze({
      traitId: str(trait.trait_id, "trait_id"),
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
    }));
  }
  for (const item of arr(l3Package.interpretive_hotspots, "interpretive_hotspots")) {
    const hotspot = obj(item, "hotspot");
    if (!arr(hotspot.l2_record_ids, "hotspot.l2_record_ids").includes(RUTH_PILOT_L2_RECORD_ID)) continue;
    hotspots.push(Object.freeze({
      hotspotId: str(hotspot.hotspot_id, "hotspot_id"),
      resolutionStatus: str(hotspot.resolution_status, "resolution_status"),
    }));
  }

  const l2: L2ObservationReadRepository = {
    async readStep(input) {
      if (input.workCode !== stepModel.workCode || input.bookCode !== stepModel.bookCode ||
          input.chapter !== stepModel.chapter || input.stepOrder !== stepModel.stepOrder) return null;
      return stepModel;
    },
  };
  const l3: L3RelationshipReadRepository = {
    async readForL2Record(input) {
      if (input.workCode !== stepModel.workCode || input.bookCode !== stepModel.bookCode ||
          input.chapter !== stepModel.chapter || input.l2RecordId !== RUTH_PILOT_L2_RECORD_ID) {
        return { supportingL2RecordId: input.l2RecordId, hasApprovedPackage: false, relationships: [], hotspots: [] };
      }
      return {
        supportingL2RecordId: input.l2RecordId,
        hasApprovedPackage: true,
        relationships: Object.freeze([...relationships]),
        hotspots: Object.freeze([...hotspots]),
      };
    },
  };

  return Object.freeze({
    appliesTo: isRuthL2L3PilotAddress,
    l2,
    l3,
  });
}
