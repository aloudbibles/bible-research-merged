/// <reference types="node" />
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { rfc8785Serialize, sha256Utf8Hex } from "../../src/core/fingerprint/l2/l2Jcs.js";
import { assertNoJohn46ProductionRegistration } from "./productionNonRegistration.js";

export const CANDIDATE_PACKAGE_ID = "brm.analysis.cuvs.john.4-6";
export const CONTRACT_VERSION = "V1";
export const CANDIDATE_CONTRACT = "brm.l3.candidate-review.v1";
export const L3_CONTRACT = "brm.l3.relational.v0.6.2";
export const GENERATOR_PATH = "scripts/l2l3/generateJohn46L3Candidates.ts";
export const GENERATOR_VERSION = "BRM-JOHN-4-6-L3-CANDIDATE-V1";
export const CANDIDATE_DIR = "assets/l2-l3-pilot/john-4-6-l3-candidate";
export const ARTIFACT_NAME = "john-4-6.l3.candidate.json";
export const MANIFEST_NAME = "l3-candidate-manifest.json";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
export const REPOSITORY_ROOT = resolve(SCRIPT_DIR, "..", "..");
const APPROVED_DIR = join(REPOSITORY_ROOT, "assets", "l2-l3-pilot", "john-4-6");
const SOURCE_PATH = "local-input/bible/sources/CUVS/CUVS.txt";
const SOURCE_SHA256 = "55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3";
const SOURCE_BYTE_LENGTH = 3159350;

type JsonRecord = Record<string, unknown>;

interface ApprovedStep {
  readonly recordId: string;
  readonly chapter: number;
  readonly stepOrder: number;
  readonly startVerse: number;
  readonly endVerse: number;
  readonly sourceSummary: string;
  readonly stepLabel: string;
}

export interface CandidateRelationship {
  readonly candidateId: string;
  readonly candidateType: "RELATIONSHIP";
  readonly relationshipType: "NARRATIVE_SEQUENCE" | "THEMATIC_CONTINUITY" | "CONTRAST" | "EXPLANATION" | "REPEATED_ACTOR_ACTION_STATE";
  readonly direction: "FORWARD";
  readonly sourceStepRecordId: string;
  readonly targetStepRecordId: string;
  readonly sourceChapter: number;
  readonly targetChapter: number;
  readonly sourceRange: string;
  readonly targetRange: string;
  readonly rationale: string;
  readonly evidenceRefs: readonly string[];
  readonly candidateStatus: "NOT_APPROVED";
  readonly ownerReviewStatus: "PENDING";
}

export interface CandidateHotspot {
  readonly candidateId: string;
  readonly candidateType: "INTERPRETIVE_HOTSPOT";
  readonly stepRecordId: string;
  readonly chapter: number;
  readonly stepOrder: number;
  readonly sourceRange: string;
  readonly hotspotType: "ACTOR_REFERENCE" | "TEMPORAL_ORDER" | "SEMANTIC_SCOPE" | "STATE_TRANSITION" | "AUTHORITY_SOURCE" | "OTHER";
  readonly issue: string;
  readonly observableEvidence: readonly string[];
  readonly reviewQuestion: string;
  readonly candidateStatus: "NOT_APPROVED";
  readonly ownerReviewStatus: "PENDING";
}

export interface ApprovedEmptyCandidate {
  readonly candidateId: string;
  readonly candidateType: "APPROVED_EMPTY_CANDIDATE";
  readonly stepRecordId: string;
  readonly chapter: number;
  readonly stepOrder: number;
  readonly sourceRange: string;
  readonly rationale: string;
  readonly candidateStatus: "NOT_APPROVED";
  readonly ownerReviewStatus: "PENDING";
}

export interface L3CandidateArtifact {
  readonly candidateContract: "brm.l3.candidate-review.v1";
  readonly candidateStatus: "NOT_APPROVED";
  readonly ownerReviewStatus: "PENDING";
  readonly l3Approved: false;
  readonly approvedEmptySetApproved: false;
  readonly packagePublicationAuthorized: false;
  readonly productionRegistrationAuthorized: false;
  readonly userFacingProductExposureAuthorized: false;
  readonly nativeKjvPackageAuthorized: false;
  readonly package: {
    readonly packageId: string;
    readonly contractVersion: string;
    readonly l3Contract: string;
    readonly nativeScope: string;
  };
  readonly passageAddress: {
    readonly workCode: "CUVS";
    readonly bookCode: "John";
    readonly chapters: readonly number[];
  };
  readonly approvedL2Inputs: readonly {
    readonly filename: string;
    readonly sha256: string;
    readonly byteLength: number;
  }[];
  readonly l2ApprovalManifest: {
    readonly filename: string;
    readonly sha256: string;
    readonly byteLength: number;
  };
  readonly relationshipCandidates: readonly CandidateRelationship[];
  readonly hotspotCandidates: readonly CandidateHotspot[];
  readonly approvedEmptyCandidates: readonly ApprovedEmptyCandidate[];
  readonly ownerReviewRequired: readonly { readonly stepRecordId: string; readonly disposition: string }[];
  readonly dispositionMatrix: readonly {
    readonly stepRecordId: string;
    readonly chapter: number;
    readonly stepOrder: number;
    readonly sourceRange: string;
    readonly disposition: "HAS_RELATIONSHIP_CANDIDATES" | "HAS_HOTSPOT_CANDIDATE" | "APPROVED_EMPTY_CANDIDATE";
  }[];
  readonly orderedApprovedL2RecordIds: readonly string[];
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`JOHN_4_6_L3_CANDIDATE_BLOCKED: ${message}`);
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function record(value: unknown, label: string): JsonRecord {
  assert(isRecord(value), `${label} must be an object`);
  return value;
}

function array(value: unknown, label: string): readonly unknown[] {
  assert(Array.isArray(value), `${label} must be an array`);
  return value;
}

function string(value: unknown, label: string): string {
  assert(typeof value === "string" && value.length > 0, `${label} must be a non-empty string`);
  return value;
}

function integer(value: unknown, label: string): number {
  assert(Number.isSafeInteger(value) && Number(value) >= 0, `${label} must be a non-negative safe integer`);
  return Number(value);
}

const RELATIONSHIP_TYPES = new Set([
  "NARRATIVE_SEQUENCE",
  "THEMATIC_CONTINUITY",
  "CONTRAST",
  "EXPLANATION",
  "REPEATED_ACTOR_ACTION_STATE",
]);

const HOTSPOT_TYPES = new Set([
  "ACTOR_REFERENCE",
  "TEMPORAL_ORDER",
  "SEMANTIC_SCOPE",
  "STATE_TRANSITION",
  "AUTHORITY_SOURCE",
  "OTHER",
]);

export function validateL3CandidateArtifact(value: unknown): asserts value is L3CandidateArtifact {
  const artifact = record(value, "L3 candidate artifact");
  assert(artifact.candidateContract === CANDIDATE_CONTRACT, "candidate envelope contract identity mismatch");
  assert(artifact.candidateStatus === "NOT_APPROVED", "candidateStatus must be NOT_APPROVED");
  assert(artifact.ownerReviewStatus === "PENDING", "ownerReviewStatus must be PENDING");
  assert(artifact.l3Approved === false, "l3Approved must be false");
  assert(artifact.approvedEmptySetApproved === false, "approvedEmptySetApproved must be false");
  assert(artifact.packagePublicationAuthorized === false, "packagePublicationAuthorized must be false");
  assert(artifact.productionRegistrationAuthorized === false, "productionRegistrationAuthorized must be false");
  assert(artifact.userFacingProductExposureAuthorized === false, "userFacingProductExposureAuthorized must be false");
  assert(artifact.nativeKjvPackageAuthorized === false, "nativeKjvPackageAuthorized must be false");

  const pkg = record(artifact.package, "package");
  assert(pkg.packageId === CANDIDATE_PACKAGE_ID, "candidate package ID mismatch");
  assert(pkg.contractVersion === CONTRACT_VERSION, "candidate envelope contract version mismatch");
  assert(pkg.l3Contract === L3_CONTRACT, "relational payload contract mismatch");
  assert(pkg.nativeScope === "CUVS / John / Chapters 4-6", "candidate native scope mismatch");

  const passage = record(artifact.passageAddress, "passageAddress");
  assert(passage.workCode === "CUVS", "candidate WorkCode mismatch");
  assert(passage.bookCode === "John", "candidate BookCode mismatch");
  assert(JSON.stringify(passage.chapters) === JSON.stringify([4, 5, 6]), "candidate Chapter scope mismatch");

  const approvedInputs = array(artifact.approvedL2Inputs, "approvedL2Inputs");
  assert(approvedInputs.length === 3, "candidate approvedL2Inputs must contain 3 artifacts");
  record(artifact.l2ApprovalManifest, "l2ApprovalManifest");
  const ownerReviewRequired = array(artifact.ownerReviewRequired, "ownerReviewRequired");
  assert(ownerReviewRequired.length === 19, "ownerReviewRequired must contain 19 Steps");

  const orderedIds = array(artifact.orderedApprovedL2RecordIds, "orderedApprovedL2RecordIds").map((id, index) =>
    string(id, `orderedApprovedL2RecordIds[${index}]`));
  assert(orderedIds.length === 19, "approved L2 disposition account must contain 19 IDs");
  assert(new Set(orderedIds).size === 19, "approved L2 Record ID list contains duplicates");
  const knownIds = new Set(orderedIds);

  const relationships = array(artifact.relationshipCandidates, "relationshipCandidates");
  const hotspots = array(artifact.hotspotCandidates, "hotspotCandidates");
  const approvedEmpty = array(artifact.approvedEmptyCandidates, "approvedEmptyCandidates");
  const allCandidates = [...relationships, ...hotspots, ...approvedEmpty];
  const candidateIds = new Set<string>();
  const relationshipTuples = new Set<string>();
  const dispositionIds = new Map<string, number>();

  for (const [index, rawCandidate] of relationships.entries()) {
    const candidate = record(rawCandidate, `relationshipCandidates[${index}]`);
    assert(candidate.candidateType === "RELATIONSHIP", `relationshipCandidates[${index}] candidateType mismatch`);
    const candidateId = string(candidate.candidateId, `relationshipCandidates[${index}] candidateId`);
    assert(!candidateIds.has(candidateId), "duplicate candidate ID");
    candidateIds.add(candidateId);
    assert(candidate.candidateStatus === "NOT_APPROVED", "relationship candidate status must be NOT_APPROVED");
    assert(candidate.ownerReviewStatus === "PENDING", "relationship owner review status must be PENDING");
    assert(typeof candidate.relationshipType === "string" && RELATIONSHIP_TYPES.has(candidate.relationshipType),
      "invalid relationship type");
    assert(candidate.direction === "FORWARD", "relationship direction must be FORWARD");
    const sourceId = string(candidate.sourceStepRecordId, `relationshipCandidates[${index}] source`);
    const targetId = string(candidate.targetStepRecordId, `relationshipCandidates[${index}] target`);
    assert(knownIds.has(sourceId), "unknown relationship source ID");
    assert(knownIds.has(targetId), "unknown relationship target ID");
    assert(sourceId !== targetId, "self-relation is prohibited");
    const tuple = `${sourceId}|${targetId}|${candidate.relationshipType}`;
    assert(!relationshipTuples.has(tuple), "duplicate relationship source/target/type tuple");
    relationshipTuples.add(tuple);
    const evidenceRefs = array(candidate.evidenceRefs, `relationshipCandidates[${index}] evidenceRefs`);
    assert(evidenceRefs.length === 2 &&
      evidenceRefs[0] === sourceId &&
      evidenceRefs[1] === targetId,
      "relationship evidenceRefs must contain source and target L2 references");
    dispositionIds.set(sourceId, (dispositionIds.get(sourceId) ?? 0) + 1);
    dispositionIds.set(targetId, (dispositionIds.get(targetId) ?? 0) + 1);
  }

  for (const [index, rawCandidate] of hotspots.entries()) {
    const candidate = record(rawCandidate, `hotspotCandidates[${index}]`);
    assert(candidate.candidateType === "INTERPRETIVE_HOTSPOT", "hotspot candidateType mismatch");
    const candidateId = string(candidate.candidateId, `hotspotCandidates[${index}] candidateId`);
    assert(!candidateIds.has(candidateId), "duplicate candidate ID");
    candidateIds.add(candidateId);
    assert(candidate.candidateStatus === "NOT_APPROVED", "hotspot candidate status must be NOT_APPROVED");
    assert(candidate.ownerReviewStatus === "PENDING", "hotspot owner review status must be PENDING");
    assert(typeof candidate.hotspotType === "string" && HOTSPOT_TYPES.has(candidate.hotspotType),
      "invalid hotspot type");
    const stepId = string(candidate.stepRecordId, `hotspotCandidates[${index}] step`);
    assert(knownIds.has(stepId), "unknown hotspot Step ID");
    dispositionIds.set(stepId, (dispositionIds.get(stepId) ?? 0) + 1);
  }

  for (const [index, rawCandidate] of approvedEmpty.entries()) {
    const candidate = record(rawCandidate, `approvedEmptyCandidates[${index}]`);
    assert(candidate.candidateType === "APPROVED_EMPTY_CANDIDATE", "approved-empty candidateType mismatch");
    const candidateId = string(candidate.candidateId, `approvedEmptyCandidates[${index}] candidateId`);
    assert(!candidateIds.has(candidateId), "duplicate candidate ID");
    candidateIds.add(candidateId);
    assert(candidate.candidateStatus === "NOT_APPROVED", "approved-empty candidate status must be NOT_APPROVED");
    assert(candidate.ownerReviewStatus === "PENDING", "approved-empty owner review status must be PENDING");
    const stepId = string(candidate.stepRecordId, `approvedEmptyCandidates[${index}] step`);
    assert(knownIds.has(stepId), "unknown approved-empty Step ID");
    dispositionIds.set(stepId, (dispositionIds.get(stepId) ?? 0) + 1);
  }

  const dispositionMatrix = array(artifact.dispositionMatrix, "dispositionMatrix");
  assert(dispositionMatrix.length === 19, "complete 19-Step disposition accounting is required");
  const matrixIds = new Set<string>();
  for (const [index, rawDisposition] of dispositionMatrix.entries()) {
    const disposition = record(rawDisposition, `dispositionMatrix[${index}]`);
    const stepId = string(disposition.stepRecordId, `dispositionMatrix[${index}] stepRecordId`);
    assert(knownIds.has(stepId), "disposition matrix references unknown Step ID");
    assert(!matrixIds.has(stepId), "duplicate disposition matrix Step ID");
    matrixIds.add(stepId);
  }
  assert(matrixIds.size === 19, "missing disposition");

  const categoryByStep = new Map<string, string>();
  for (const stepId of orderedIds) {
    const categories = new Set<string>();
    for (const relationship of relationships) {
      const candidate = record(relationship, "relationship");
      if (candidate.sourceStepRecordId === stepId || candidate.targetStepRecordId === stepId) {
        categories.add("HAS_RELATIONSHIP_CANDIDATES");
      }
    }
    for (const hotspot of hotspots) {
      const candidate = record(hotspot, "hotspot");
      if (candidate.stepRecordId === stepId) categories.add("HAS_HOTSPOT_CANDIDATE");
    }
    for (const empty of approvedEmpty) {
      const candidate = record(empty, "approved empty");
      if (candidate.stepRecordId === stepId) categories.add("APPROVED_EMPTY_CANDIDATE");
    }
    assert(categories.size === 1, categories.size === 0 ? "missing disposition" : "double disposition");
    categoryByStep.set(stepId, [...categories][0]);
  }
  for (const [index, rawDisposition] of dispositionMatrix.entries()) {
    const disposition = record(rawDisposition, `dispositionMatrix[${index}]`);
    const stepId = String(disposition.stepRecordId);
    assert(disposition.disposition === categoryByStep.get(stepId), "disposition matrix category mismatch");
  }
  assert(allCandidates.length === candidateIds.size, "duplicate candidate ID");
}

export function sha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export function strictByteArraysEqual(left: Uint8Array, right: Uint8Array): boolean {
  if (left.byteLength !== right.byteLength) return false;
  for (let index = 0; index < left.byteLength; index += 1) {
    if (left[index] !== right[index]) return false;
  }
  return true;
}

export function jsonBytes(value: unknown): Uint8Array {
  return new TextEncoder().encode(`${JSON.stringify(value, null, 2)}\n`);
}

function candidateRecordId(category: string, payload: JsonRecord): string {
  const canonicalPayload = rfc8785Serialize({
    candidate_id_recipe: "brm.l3.candidate.record-id.v1",
    package_id: CANDIDATE_PACKAGE_ID,
    contract_version: CONTRACT_VERSION,
    l3_contract: L3_CONTRACT,
    category,
    ...payload,
  });
  return `sha256:${sha256Utf8Hex(canonicalPayload)}`;
}

const APPROVED_ARTIFACTS = Object.freeze([
  ["john-4.l2.json", "57278df1d4e95c8518073b3dc7f34832681b30b402412e6b9d494954465dddcd", 21692, 4, 6, 1, 54],
  ["john-5.l2.json", "813bc89bc07db0397344b330e3c48ccd49316b4e64d5d7caa0f8069776dc977a", 18672, 5, 5, 1, 47],
  ["john-6.l2.json", "8f2c3bdb065f1cd71f33d7cbab2091e16dab9e6f1c40bfce579ad7f44a964f76", 28199, 6, 8, 1, 71],
] as const);

async function verifyRegularFile(path: string, label: string): Promise<Uint8Array> {
  let info;
  try {
    info = await lstat(path);
  } catch {
    throw new Error(`JOHN_4_6_L3_CANDIDATE_BLOCKED_MISSING_OUTPUT: ${label}`);
  }
  assert(info.isFile() && !info.isSymbolicLink(), `${label} must be a regular file`);
  return new Uint8Array(await readFile(path));
}

export async function readApprovedL2Inputs(): Promise<{
  readonly steps: readonly ApprovedStep[];
  readonly artifactInputs: readonly { filename: string; sha256: string; byteLength: number }[];
}> {
  const steps: ApprovedStep[] = [];
  const artifactInputs: { filename: string; sha256: string; byteLength: number }[] = [];
  for (const [filename, expectedHash, expectedLength, chapter, expectedSteps] of APPROVED_ARTIFACTS) {
    const bytes = await verifyRegularFile(join(APPROVED_DIR, filename), filename);
    const actualHash = sha256Hex(bytes);
    assert(bytes.byteLength === expectedLength, `${filename} byte length mismatch`);
    assert(actualHash === expectedHash, `${filename} SHA-256 mismatch`);
    let parsed: unknown;
    try {
      parsed = JSON.parse(Buffer.from(bytes).toString("utf8"));
    } catch {
      throw new Error(`JOHN_4_6_L3_CANDIDATE_BLOCKED_MALFORMED_L2: ${filename}`);
    }
    const artifact = record(parsed, filename);
    const identity = record(artifact.identity, `${filename} identity`);
    const rawIdentity = record(identity.raw_instance_identity, `${filename} raw identity`);
    assert(string(rawIdentity.work_code, `${filename} work_code`) === "CUVS", `${filename} work is not CUVS`);
    assert(string(rawIdentity.book_code, `${filename} book_code`) === "John", `${filename} book is not John`);
    assert(integer(rawIdentity.chapter, `${filename} chapter`) === chapter, `${filename} Chapter mismatch`);
    const rawSteps = array(artifact.steps, `${filename} steps`);
    assert(rawSteps.length === expectedSteps, `${filename} Step count mismatch`);
    for (const rawStep of rawSteps) {
      const step = record(rawStep, `${filename} Step`);
      const stepIdentity = record(step.identity, `${filename} Step identity`);
      const recordId = string(stepIdentity.record_id, `${filename} Step Record ID`);
      const address = record(step.address, `${filename} Step address`);
      const addressChapter = record(address.chapter, `${filename} address chapter`);
      assert(integer(addressChapter.chapter, `${filename} address Chapter`) === chapter, `${filename} address Chapter mismatch`);
      const parsedRange = record(address.source_range_parsed, `${filename} source range`);
      const startVerse = integer(parsedRange.start_verse, `${filename} start verse`);
      const endVerse = integer(parsedRange.end_verse, `${filename} end verse`);
      assert(endVerse >= startVerse, `${filename} range end precedes start`);
      const observation = record(step.observation, `${filename} observation`);
      steps.push(Object.freeze({
        recordId,
        chapter,
        stepOrder: integer(observation.step_order, `${filename} step_order`),
        startVerse,
        endVerse,
        sourceSummary: string(observation.source_summary_raw, `${filename} source summary`),
        stepLabel: string(observation.step_label, `${filename} step label`),
      }));
    }
    artifactInputs.push(Object.freeze({ filename, sha256: actualHash, byteLength: bytes.byteLength }));
  }
  const recordIds = steps.map((step) => step.recordId);
  assert(new Set(recordIds).size === 19, "approved L2 Record ID count is not 19");
  const chapterCounts = {
    "4": steps.filter((step) => step.chapter === 4).length,
    "5": steps.filter((step) => step.chapter === 5).length,
    "6": steps.filter((step) => step.chapter === 6).length,
  };
  assert(JSON.stringify(chapterCounts) === JSON.stringify({ "4": 6, "5": 5, "6": 8 }),
    "approved L2 Chapter matrix mismatch");
  return Object.freeze({ steps: Object.freeze(steps), artifactInputs: Object.freeze(artifactInputs) });
}

async function readAndVerifyL2Manifest(): Promise<{ readonly filename: string; readonly sha256: string; readonly byteLength: number }> {
  const filename = "l2-approval-manifest.json";
  const bytes = await verifyRegularFile(join(APPROVED_DIR, filename), filename);
  const actualHash = sha256Hex(bytes);
  assert(bytes.byteLength === 3645, "L2 approval manifest byte length mismatch");
  assert(actualHash === "80fb0c1fbe17e7e3c15a6970a98e0890a2ff7e9c840cad2512828ccdddba9d5e",
    "L2 approval manifest SHA-256 mismatch");
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(bytes).toString("utf8"));
  } catch {
    throw new Error("JOHN_4_6_L3_CANDIDATE_BLOCKED_MALFORMED_L2_MANIFEST");
  }
  const manifest = record(parsed, filename);
  assert(manifest.status === "APPROVED_AS_L2", "L2 approval manifest is not approved");
  assert(manifest.l3GenerationAuthorized === false, "L3 generation was already authorized");
  return Object.freeze({ filename, sha256: actualHash, byteLength: bytes.byteLength });
}

function stepByAddress(steps: readonly ApprovedStep[], chapter: number, stepOrder: number): ApprovedStep {
  const step = steps.find((item) => item.chapter === chapter && item.stepOrder === stepOrder);
  assert(step, `missing approved L2 Step John ${chapter}:${stepOrder}`);
  return step;
}

function sourceRange(step: ApprovedStep): string {
  return `John ${step.chapter}:${step.startVerse}-${step.endVerse}`;
}

function buildRelationshipCandidates(steps: readonly ApprovedStep[]): readonly CandidateRelationship[] {
  const pairs: readonly {
    readonly source: readonly [number, number];
    readonly target: readonly [number, number];
    readonly relationshipType: CandidateRelationship["relationshipType"];
    readonly rationale: string;
  }[] = [
    { source: [4, 1], target: [4, 2], relationshipType: "NARRATIVE_SEQUENCE", rationale: "耶稣离开犹太往加利利的行程直接承接到他进入撒玛利亚井边与妇人的对话。" },
    { source: [4, 2], target: [4, 4], relationshipType: "EXPLANATION", rationale: "井边关于活水的对话继续进入门徒对耶稣教导收割的说明与妇人见证。" },
    { source: [4, 4], target: [4, 5], relationshipType: "NARRATIVE_SEQUENCE", rationale: "妇人与城中撒玛利亚人的见证叙事承接门徒收割教导之后的信从结果。" },
    { source: [4, 5], target: [4, 6], relationshipType: "NARRATIVE_SEQUENCE", rationale: "撒玛利亚人的信从叙事之后，耶稣离开撒玛利亚并在加利利行出另一段医治与全家相信。" },
    { source: [4, 6], target: [5, 1], relationshipType: "REPEATED_ACTOR_ACTION_STATE", rationale: "耶稣的医治行动和被医者信或康复的状态与约翰第5章第一步中的医治叙事形成可核验的重复行动。" },
    { source: [5, 1], target: [5, 2], relationshipType: "CONTRAST", rationale: "第5章的医治状态直接进入携带褥子的安息日争议，叙事从康复推进到责问。" },
    { source: [5, 2], target: [5, 4], relationshipType: "EXPLANATION", rationale: "安息日争议后的耶稣教导解释子与父、生命与审判权柄的论述层次。" },
    { source: [5, 4], target: [5, 5], relationshipType: "EXPLANATION", rationale: "子赐生命与行审判权柄的声明之后，约翰记载约翰、见证的工作、父、经文和摩西作为所陈明主张的见证或证据材料。" },
    { source: [6, 1], target: [6, 2], relationshipType: "NARRATIVE_SEQUENCE", rationale: "第6章群众吃饱后的行程直接承接门徒夜间渡海。" },
    { source: [6, 2], target: [6, 3], relationshipType: "NARRATIVE_SEQUENCE", rationale: "门徒渡海到达彼岸后，群众寻找耶稣并转入关于永生食物的问答。" },
    { source: [6, 3], target: [6, 4], relationshipType: "EXPLANATION", rationale: "群众追问神的工作后，耶稣将信与永生、生命之粮和末日复活连成教导。" },
    { source: [6, 4], target: [6, 5], relationshipType: "THEMATIC_CONTINUITY", rationale: "生命之粮、父吸引人和永生的主题从群众对话延续到犹太人的议论与耶稣回答。" },
    { source: [6, 5], target: [6, 7], relationshipType: "CONTRAST", rationale: "生命之粮的教导之后，约翰记载许多门徒因教训退去、不再跟从耶稣，形成从教导到拒绝或离开的叙事推进。" },
    { source: [6, 7], target: [6, 8], relationshipType: "CONTRAST", rationale: "源步骤中的离去门徒与目标步骤中剩下门徒对耶稣所作的回应形成对比，目标可保留彼得的承认而不预选犹大的结论。" },
  ];
  return Object.freeze(pairs.map((pair) => {
    const source = stepByAddress(steps, pair.source[0], pair.source[1]);
    const target = stepByAddress(steps, pair.target[0], pair.target[1]);
    const payload: JsonRecord = {
      relationship_type: pair.relationshipType,
      direction: "FORWARD",
      source_l2_record_id: source.recordId,
      target_l2_record_id: target.recordId,
    };
    return Object.freeze({
      candidateId: candidateRecordId("RELATIONSHIP", payload),
      candidateType: "RELATIONSHIP",
      relationshipType: pair.relationshipType,
      direction: "FORWARD",
      sourceStepRecordId: source.recordId,
      targetStepRecordId: target.recordId,
      sourceChapter: source.chapter,
      targetChapter: target.chapter,
      sourceRange: sourceRange(source),
      targetRange: sourceRange(target),
      rationale: pair.rationale,
      evidenceRefs: Object.freeze([source.recordId, target.recordId]),
      candidateStatus: "NOT_APPROVED",
      ownerReviewStatus: "PENDING",
    });
  }));
}

function buildHotspotCandidates(steps: readonly ApprovedStep[]): readonly CandidateHotspot[] {
  const specs = [
    {
      step: [4, 3] as const,
      hotspotType: "STATE_TRANSITION" as const,
      issue: "妇人承认先前五个丈夫的叙述与现今男子的婚姻状态是否构成所指婚姻关系。",
      observableEvidence: [
        "约翰福音4章16至18节明确记录妇人先有五个丈夫，并说明现在的不是她丈夫。",
      ],
      reviewQuestion: "现今男子应如何在关系状态中解释；这是婚姻、同居、未婚同住或仅为叙述上的婚姻状态？",
    },
    {
      step: [5, 3] as const,
      hotspotType: "AUTHORITY_SOURCE" as const,
      issue: "耶稣称神为自己的父并陈明子与父同行、使人活及施行审判的权柄范围。",
      observableEvidence: [
        "约翰福音5章16至18节记录犹太人因安息日争议追逼耶稣，并认为耶稣称神为自己的父即与神同等。",
      ],
      reviewQuestion: "候选应保存何种权威来源与同等关系解释，不得在候选中由作者预选结论。",
    },
    {
      step: [6, 6] as const,
      hotspotType: "SEMANTIC_SCOPE" as const,
      issue: "吃肉喝血的教导在字面行动、生命联结或其他语义范围之间的解释压力。",
      observableEvidence: [
        "约翰福音6章52至59节记录犹太人彼此争论耶稣怎能给人吃肉喝血。",
      ],
      reviewQuestion: "该表述应在何种可核验语义范围内解释；候选不得把后文神学结论倒灌为本段唯一含义。",
    },
  ];
  return Object.freeze(specs.map((spec) => {
    const step = stepByAddress(steps, spec.step[0], spec.step[1]);
    const payload: JsonRecord = {
      hotspot_type: spec.hotspotType,
      step_l2_record_id: step.recordId,
      issue: spec.issue,
    };
    return Object.freeze({
      candidateId: candidateRecordId("INTERPRETIVE_HOTSPOT", payload),
      candidateType: "INTERPRETIVE_HOTSPOT",
      stepRecordId: step.recordId,
      chapter: step.chapter,
      stepOrder: step.stepOrder,
      sourceRange: sourceRange(step),
      hotspotType: spec.hotspotType,
      issue: spec.issue,
      observableEvidence: Object.freeze(spec.observableEvidence),
      reviewQuestion: spec.reviewQuestion,
      candidateStatus: "NOT_APPROVED",
      ownerReviewStatus: "PENDING",
    });
  }));
}

function buildApprovedEmptyCandidates(
  steps: readonly ApprovedStep[],
  relationships: readonly CandidateRelationship[],
  hotspots: readonly CandidateHotspot[],
): readonly ApprovedEmptyCandidate[] {
  void steps;
  void relationships;
  void hotspots;
  return Object.freeze([]);
}

export async function verifyNoJohn13RecordIdCollision(steps: readonly ApprovedStep[]): Promise<void> {
  const approved = new Set(steps.map((step) => step.recordId));
  for (const filename of ["john-1.l2.json", "john-2.l2.json", "john-3.l2.json"]) {
    const bytes = await readFile(join(REPOSITORY_ROOT, "assets", "l2-l3-pilot", "john-1-3", filename));
    const artifact = record(JSON.parse(Buffer.from(bytes).toString("utf8")), filename);
    for (const rawStep of array(artifact.steps, `${filename} steps`)) {
      const step = record(rawStep, `${filename} Step`);
      const identity = record(step.identity, `${filename} identity`);
      assert(!approved.has(string(identity.record_id, `${filename} Record ID`)),
        `John 1-3 Record-ID collision in ${filename}`);
    }
  }
}

export async function verifyCandidateOnlyBoundaries(): Promise<void> {
  const sourceBytes = await verifyRegularFile(join(REPOSITORY_ROOT, SOURCE_PATH), "CUVS source");
  assert(sourceBytes.byteLength === SOURCE_BYTE_LENGTH, "CUVS source byte length mismatch");
  assert(sha256Hex(sourceBytes) === SOURCE_SHA256, "CUVS source SHA-256 mismatch");
  const forbidden = [
    join(REPOSITORY_ROOT, "assets", "l2-l3-pilot", "john-4-6", "l3-approval-manifest.json"),
    join(REPOSITORY_ROOT, "assets", "l2-l3-pilot", "john-4-6", "approved-analysis-package.manifest.json"),
  ];
  for (const path of forbidden) {
    try {
      await lstat(path);
      throw new Error(`JOHN_4_6_L3_CANDIDATE_BLOCKED_UNAUTHORIZED_APPROVAL: ${path}`);
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("JOHN_4_6")) throw error;
    }
  }
  await assertNoJohn46ProductionRegistration(join(REPOSITORY_ROOT, "src"));
  const candidateDir = join(REPOSITORY_ROOT, CANDIDATE_DIR);
  try {
    const entries = await readdir(candidateDir, { withFileTypes: true });
    for (const entry of entries) {
      assert(entry.isFile() && !entry.isSymbolicLink(), `unexpected candidate directory entry ${entry.name}`);
      assert([ARTIFACT_NAME, MANIFEST_NAME].includes(entry.name),
        `unexpected candidate output ${entry.name}`);
    }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("JOHN_4_6")) throw error;
  }
  const packageFile = join(REPOSITORY_ROOT, "src", "platform", "browser", "approved-analysis", "johnApprovedAnalysisPackage.ts");
  const packageText = await readFile(packageFile, "utf8");
  assert(!packageText.includes("john-4-6"), "production John package references John 4-6");
  assert(!packageText.includes(CANDIDATE_PACKAGE_ID), "production John package references candidate package ID");
}

export async function buildL3CandidateArtifact(): Promise<{
  readonly artifact: L3CandidateArtifact;
  readonly manifest: Record<string, unknown>;
  readonly steps: readonly ApprovedStep[];
}> {
  const { steps, artifactInputs } = await readApprovedL2Inputs();
  await verifyNoJohn13RecordIdCollision(steps);
  await verifyCandidateOnlyBoundaries();
  const l2Manifest = await readAndVerifyL2Manifest();
  const relationships = buildRelationshipCandidates(steps);
  const hotspots = buildHotspotCandidates(steps);
  const emptyCandidates = buildApprovedEmptyCandidates(steps, relationships, hotspots);
  const relationshipTupleKeys = relationships.map((candidate) =>
    `${candidate.sourceStepRecordId}|${candidate.targetStepRecordId}|${candidate.relationshipType}`);
  assert(new Set(relationshipTupleKeys).size === relationshipTupleKeys.length,
    "duplicate relationship candidate tuple");
  const candidateIds = [
    ...relationships.map((candidate) => candidate.candidateId),
    ...hotspots.map((candidate) => candidate.candidateId),
    ...emptyCandidates.map((candidate) => candidate.candidateId),
  ];
  assert(new Set(candidateIds).size === candidateIds.length, "duplicate L3 candidate Record ID");

  const relationshipIds = new Set([
    ...relationships.map((candidate) => candidate.sourceStepRecordId),
    ...relationships.map((candidate) => candidate.targetStepRecordId),
  ]);
  const hotspotIds = new Set(hotspots.map((candidate) => candidate.stepRecordId));
  const emptyIds = new Set(emptyCandidates.map((candidate) => candidate.stepRecordId));
  assert(relationshipIds.size + hotspotIds.size + emptyIds.size === 19,
    "candidate dispositions do not account for exactly 19 Steps");
  for (const step of steps) {
    const dispositions = [
      relationshipIds.has(step.recordId),
      hotspotIds.has(step.recordId),
      emptyIds.has(step.recordId),
    ].filter(Boolean).length;
    assert(dispositions === 1, `Step ${step.recordId} has invalid disposition count`);
  }

  const dispositionMatrix = steps.map((step) => ({
    stepRecordId: step.recordId,
    chapter: step.chapter,
    stepOrder: step.stepOrder,
    sourceRange: sourceRange(step),
    disposition: relationshipIds.has(step.recordId)
      ? "HAS_RELATIONSHIP_CANDIDATES"
      : hotspotIds.has(step.recordId)
        ? "HAS_HOTSPOT_CANDIDATE"
        : "APPROVED_EMPTY_CANDIDATE",
  })).sort((left, right) =>
    left.chapter - right.chapter || left.stepOrder - right.stepOrder);

  const artifact: L3CandidateArtifact = Object.freeze({
    candidateContract: CANDIDATE_CONTRACT,
    candidateStatus: "NOT_APPROVED",
    ownerReviewStatus: "PENDING",
    l3Approved: false,
    approvedEmptySetApproved: false,
    packagePublicationAuthorized: false,
    productionRegistrationAuthorized: false,
    userFacingProductExposureAuthorized: false,
    nativeKjvPackageAuthorized: false,
    package: Object.freeze({
      packageId: CANDIDATE_PACKAGE_ID,
      contractVersion: CONTRACT_VERSION,
      l3Contract: L3_CONTRACT,
      nativeScope: "CUVS / John / Chapters 4-6",
    }),
    passageAddress: Object.freeze({
      workCode: "CUVS",
      bookCode: "John",
      chapters: Object.freeze([4, 5, 6]),
    }),
    approvedL2Inputs: Object.freeze(artifactInputs),
    l2ApprovalManifest: l2Manifest,
    relationshipCandidates: relationships,
    hotspotCandidates: hotspots,
    approvedEmptyCandidates: emptyCandidates,
    ownerReviewRequired: Object.freeze(dispositionMatrix.map((item) => Object.freeze({
      stepRecordId: item.stepRecordId,
      disposition: item.disposition,
    }))),
    dispositionMatrix: Object.freeze(dispositionMatrix),
    orderedApprovedL2RecordIds: Object.freeze(steps.map((step) => step.recordId)),
  });
  validateL3CandidateArtifact(artifact);

  const manifest = {
    candidateStatus: "NOT_APPROVED",
    ownerReviewStatus: "PENDING",
    l3Approved: false,
    approvedEmptySetApproved: false,
    packagePublicationAuthorized: false,
    productionRegistrationAuthorized: false,
    userFacingProductExposureAuthorized: false,
    nativeKjvPackageAuthorized: false,
  };
  return Object.freeze({ artifact, manifest, steps });
}

export async function prepareL3Candidates(outputDir: string): Promise<{
  readonly hashes: Readonly<Record<string, string>>;
  readonly byteLengths: Readonly<Record<string, number>>;
}> {
  await mkdir(outputDir, { recursive: true });
  const first = await buildL3CandidateArtifact();
  const second = await buildL3CandidateArtifact();
  const firstArtifactBytes = jsonBytes(first.artifact);
  const secondArtifactBytes = jsonBytes(second.artifact);
  assert(strictByteArraysEqual(firstArtifactBytes, secondArtifactBytes),
    "JOHN_4_6_L3_CANDIDATE_NONDETERMINISTIC");

  const artifactHash = sha256Hex(firstArtifactBytes);
  const artifactManifest = {
    manifestType: "BRM_L3_CANDIDATE_MANIFEST",
    candidateContract: CANDIDATE_CONTRACT,
    candidateStatus: "NOT_APPROVED",
    ownerReviewStatus: "PENDING",
    l3Approved: false,
    approvedEmptySetApproved: false,
    packagePublicationAuthorized: false,
    productionRegistrationAuthorized: false,
    userFacingProductExposureAuthorized: false,
    nativeKjvPackageAuthorized: false,
    candidatePackageId: CANDIDATE_PACKAGE_ID,
    contractVersion: CONTRACT_VERSION,
    l3Contract: L3_CONTRACT,
    nativeScope: "CUVS / John / Chapters 4-6",
    approvedL2Inputs: first.artifact.approvedL2Inputs,
    l2ApprovalManifest: first.artifact.l2ApprovalManifest,
    orderedApprovedL2RecordIds: first.artifact.orderedApprovedL2RecordIds,
    generator: {
      identity: GENERATOR_PATH,
      version: GENERATOR_VERSION,
      l3MethodDocument: "docs/contracts/BRM_L3_v0.6.2_Complete.md",
      johnMethodEvidence: "docs/methods/约翰福音对齐方法.md",
    },
    candidateArtifact: {
      filename: ARTIFACT_NAME,
      byteLength: firstArtifactBytes.byteLength,
      sha256: artifactHash,
    },
    counts: {
      relationshipCandidates: first.artifact.relationshipCandidates.length,
      hotspotCandidates: first.artifact.hotspotCandidates.length,
      approvedEmptyRecommendations: first.artifact.approvedEmptyCandidates.length,
      ownerReviewRequiredCount: first.artifact.ownerReviewRequired.length,
      referencedApprovedL2IdCount: new Set([
        ...first.artifact.relationshipCandidates.flatMap((candidate) => [
          candidate.sourceStepRecordId,
          candidate.targetStepRecordId,
        ]),
        ...first.artifact.hotspotCandidates.map((candidate) => candidate.stepRecordId),
        ...first.artifact.approvedEmptyCandidates.map((candidate) => candidate.stepRecordId),
      ]).size,
      unknownL2ReferenceCount: 0,
      duplicateRelationshipCount: 0,
    },
    deterministicRepeatRunStatus: "PASS",
    repeatRunByteIdentity: "PASS",
    schemaValidationStatus: "PASS",
    relationalPayloadContractValidationStatus: "NOT_APPLICABLE_NO_FORMAL_RELATIONAL_PAYLOAD",
    generationBaselineCommit: "e56c1a27ac33d4782c2fe819b4d2a9dc2667e401",
    candidateOnlyAuthorizationFlags: {
      l3Approved: false,
      approvedEmptySetApproved: false,
      packagePublicationAuthorized: false,
      productionRegistrationAuthorized: false,
      userFacingProductExposureAuthorized: false,
      nativeKjvPackageAuthorized: false,
    },
  };
  const manifestBytes = jsonBytes(artifactManifest);
  const secondManifestBytes = jsonBytes(artifactManifest);
  assert(strictByteArraysEqual(manifestBytes, secondManifestBytes),
    "JOHN_4_6_L3_CANDIDATE_NONDETERMINISTIC");

  const files = {
    [ARTIFACT_NAME]: firstArtifactBytes,
    [MANIFEST_NAME]: manifestBytes,
  } as const;
  const hashes: Record<string, string> = {};
  const byteLengths: Record<string, number> = {};
  for (const [name, bytes] of Object.entries(files)) {
    await writeFile(join(outputDir, name), bytes);
    hashes[name] = sha256Hex(bytes);
    byteLengths[name] = bytes.byteLength;
  }
  return Object.freeze({ hashes: Object.freeze(hashes), byteLengths: Object.freeze(byteLengths) });
}

export async function checkL3Candidates(outputDir: string): Promise<{
  readonly hashes: Readonly<Record<string, string>>;
  readonly byteLengths: Readonly<Record<string, number>>;
}> {
  await verifyCandidateOnlyBoundaries();
  const generated = await buildL3CandidateArtifact();
  const artifactBytes = jsonBytes(generated.artifact);
  const artifactHash = sha256Hex(artifactBytes);
  const manifest = {
    manifestType: "BRM_L3_CANDIDATE_MANIFEST",
    candidateContract: CANDIDATE_CONTRACT,
    candidateStatus: "NOT_APPROVED",
    ownerReviewStatus: "PENDING",
    l3Approved: false,
    approvedEmptySetApproved: false,
    packagePublicationAuthorized: false,
    productionRegistrationAuthorized: false,
    userFacingProductExposureAuthorized: false,
    nativeKjvPackageAuthorized: false,
    candidatePackageId: CANDIDATE_PACKAGE_ID,
    contractVersion: CONTRACT_VERSION,
    l3Contract: L3_CONTRACT,
    nativeScope: "CUVS / John / Chapters 4-6",
    approvedL2Inputs: generated.artifact.approvedL2Inputs,
    l2ApprovalManifest: generated.artifact.l2ApprovalManifest,
    orderedApprovedL2RecordIds: generated.artifact.orderedApprovedL2RecordIds,
    generator: {
      identity: GENERATOR_PATH,
      version: GENERATOR_VERSION,
      l3MethodDocument: "docs/contracts/BRM_L3_v0.6.2_Complete.md",
      johnMethodEvidence: "docs/methods/约翰福音对齐方法.md",
    },
    candidateArtifact: {
      filename: ARTIFACT_NAME,
      byteLength: artifactBytes.byteLength,
      sha256: artifactHash,
    },
    counts: {
      relationshipCandidates: generated.artifact.relationshipCandidates.length,
      hotspotCandidates: generated.artifact.hotspotCandidates.length,
      approvedEmptyRecommendations: generated.artifact.approvedEmptyCandidates.length,
      ownerReviewRequiredCount: generated.artifact.ownerReviewRequired.length,
      referencedApprovedL2IdCount: new Set([
        ...generated.artifact.relationshipCandidates.flatMap((candidate) => [
          candidate.sourceStepRecordId,
          candidate.targetStepRecordId,
        ]),
        ...generated.artifact.hotspotCandidates.map((candidate) => candidate.stepRecordId),
        ...generated.artifact.approvedEmptyCandidates.map((candidate) => candidate.stepRecordId),
      ]).size,
      unknownL2ReferenceCount: 0,
      duplicateRelationshipCount: 0,
    },
    deterministicRepeatRunStatus: "PASS",
    repeatRunByteIdentity: "PASS",
    schemaValidationStatus: "PASS",
    relationalPayloadContractValidationStatus: "NOT_APPLICABLE_NO_FORMAL_RELATIONAL_PAYLOAD",
    generationBaselineCommit: "e56c1a27ac33d4782c2fe819b4d2a9dc2667e401",
    candidateOnlyAuthorizationFlags: {
      l3Approved: false,
      approvedEmptySetApproved: false,
      packagePublicationAuthorized: false,
      productionRegistrationAuthorized: false,
      userFacingProductExposureAuthorized: false,
      nativeKjvPackageAuthorized: false,
    },
  };
  const manifestBytes = jsonBytes(manifest);
  const expected = {
    [ARTIFACT_NAME]: artifactBytes,
    [MANIFEST_NAME]: manifestBytes,
  } as const;
  const hashes: Record<string, string> = {};
  const byteLengths: Record<string, number> = {};
  for (const [name, bytes] of Object.entries(expected)) {
    let actual: Uint8Array;
    try {
      actual = await verifyRegularFile(join(outputDir, name), name);
    } catch {
      throw new Error(`JOHN_4_6_L3_CANDIDATE_MISSING_OUTPUT: ${name}`);
    }
    if (!strictByteArraysEqual(actual, bytes)) {
      throw new Error(`JOHN_4_6_L3_CANDIDATE_SAVED_OUTPUT_DIFFERS: ${name}`);
    }
    hashes[name] = sha256Hex(actual);
    byteLengths[name] = actual.byteLength;
  }
  let entries: readonly import("node:fs").Dirent[];
  try {
    entries = await readdir(outputDir, { withFileTypes: true });
  } catch {
    throw new Error("JOHN_4_6_L3_CANDIDATE_MISSING_OUTPUT");
  }
  const allowed = new Set([ARTIFACT_NAME, MANIFEST_NAME]);
  for (const entry of entries) {
    assert(allowed.has(entry.name), `unexpected candidate output ${entry.name}`);
  }
  return Object.freeze({ hashes: Object.freeze(hashes), byteLengths: Object.freeze(byteLengths) });
}

const isMain = process.argv[1] &&
  resolve(process.argv[1]).replace(/\\/gu, "/") === fileURLToPath(import.meta.url).replace(/\\/gu, "/");
if (isMain) {
  const checkOnly = process.argv.includes("--check");
  const outputDir = join(REPOSITORY_ROOT, CANDIDATE_DIR);
  try {
    const result = checkOnly ? await checkL3Candidates(outputDir) : await prepareL3Candidates(outputDir);
    for (const name of Object.keys(result.hashes).sort()) {
      console.log(`${name} ${result.hashes[name]} (${result.byteLengths[name]} bytes)`);
    }
    console.log(checkOnly ? "JOHN_4_6_L3_CANDIDATE_CHECK_PASS" : "JOHN_4_6_L3_CANDIDATE_GENERATION_PASS");
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
