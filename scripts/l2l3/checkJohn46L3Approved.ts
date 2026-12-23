/// <reference types="node" />
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { assertNoJohn46ProductionRegistration } from "./productionNonRegistration.js";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
export const REPOSITORY_ROOT = resolve(SCRIPT_DIR, "..", "..");
export const APPROVED_DIR = "assets/l2-l3-pilot/john-4-6-l3-approved";
export const CANDIDATE_DIR = "assets/l2-l3-pilot/john-4-6-l3-candidate";
export const APPROVED_L2_DIR = "assets/l2-l3-pilot/john-4-6";

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`JOHN_4_6_L3_APPROVAL_BLOCKED: ${message}`);
}

function sha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

async function readJson(relativePath: string): Promise<JsonRecord> {
  const bytes = new Uint8Array(await readFile(join(REPOSITORY_ROOT, relativePath)));
  const value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) as unknown;
  assert(isRecord(value), `${relativePath} must contain a JSON object`);
  return value;
}

async function readIdentity(relativePath: string): Promise<{ byteLength: number; sha256: string }> {
  const bytes = new Uint8Array(await readFile(join(REPOSITORY_ROOT, relativePath)));
  return { byteLength: bytes.byteLength, sha256: sha256Hex(bytes) };
}

function array(value: unknown, label: string): readonly unknown[] {
  assert(Array.isArray(value), `${label} must be an array`);
  return value;
}

export async function checkJohn46L3ApprovedPackage(): Promise<void> {
  const approved = await readJson(`${APPROVED_DIR}/john-4-6.l3.approved.json`);
  const approvalManifest = await readJson(`${APPROVED_DIR}/l3-approval-manifest.json`);
  const packageManifest = await readJson(`${APPROVED_DIR}/approved-package-manifest.json`);
  const candidate = await readJson(`${CANDIDATE_DIR}/john-4-6.l3.candidate.json`);
  const candidateManifest = await readJson(`${CANDIDATE_DIR}/l3-candidate-manifest.json`);
  const l2Manifest = await readJson(`${APPROVED_L2_DIR}/l2-approval-manifest.json`);

  assert(approved.ownerDecision === "APPROVE_ALL_L3_CANDIDATES", "approved owner decision mismatch");
  assert(approved.status === "APPROVED", "approved status mismatch");
  assert(approvalManifest.ownerDecision === "APPROVE_ALL_L3_CANDIDATES", "approval manifest decision mismatch");
  assert(approvalManifest.approvalStatus === "APPROVED", "approval manifest status mismatch");
  assert(approvalManifest.packagePublicationAuthorized === true, "approval package publication authorization mismatch");
  assert(approvalManifest.productionRegistrationAuthorized === true, "approved L3 package is not production-registration authorized");
  assert(approved.productionRegistration === true, "approved artifact is not production registered");
  assert(packageManifest.productionRegistration === true, "approved package manifest is not production registered");
  assert(packageManifest.manifestType === "APPROVED_L3_PACKAGE", "package manifest type mismatch");

  const approvedArtifact = isRecord(approvalManifest.approvedArtifact)
    ? approvalManifest.approvedArtifact
    : null;
  assert(approvedArtifact !== null, "approvedArtifact missing");
  const approvedIdentity = await readIdentity(`${APPROVED_DIR}/${String(approvedArtifact.fileName)}`);
  assert(approvedIdentity.byteLength === approvedArtifact.byteLength, "approved artifact byte length mismatch");
  assert(approvedIdentity.sha256 === approvedArtifact.sha256, "approved artifact SHA-256 mismatch");

  const packageArtifacts = array(packageManifest.artifacts, "package artifacts");
  assert(packageArtifacts.length === 2, "approved package must contain exactly 2 artifacts");
  for (const raw of packageArtifacts) {
    assert(isRecord(raw), "package artifact entry must be an object");
    const fileName = String(raw.fileName);
    assert(fileName === "l3-approval-manifest.json" || fileName === "john-4-6.l3.approved.json",
      `unexpected package artifact ${fileName}`);
    const identity = await readIdentity(`${APPROVED_DIR}/${fileName}`);
    assert(identity.byteLength === raw.byteLength, `${fileName} package byte length mismatch`);
    assert(identity.sha256 === raw.sha256, `${fileName} package SHA-256 mismatch`);
  }

  const sourceCandidate = isRecord(approved.sourceCandidate) ? approved.sourceCandidate : null;
  const sourceCandidateManifest = isRecord(approved.sourceCandidateManifest)
    ? approved.sourceCandidateManifest
    : null;
  assert(sourceCandidate !== null && sourceCandidateManifest !== null, "approved source identity missing");
  const candidateIdentity = await readIdentity(`${CANDIDATE_DIR}/${String(sourceCandidate.fileName)}`);
  const candidateManifestIdentity = await readIdentity(`${CANDIDATE_DIR}/${String(sourceCandidateManifest.fileName)}`);
  assert(candidateIdentity.byteLength === sourceCandidate.byteLength, "candidate artifact byte length mismatch");
  assert(candidateIdentity.sha256 === sourceCandidate.sha256, "candidate artifact SHA-256 mismatch");
  assert(candidateManifestIdentity.byteLength === sourceCandidateManifest.byteLength,
    "candidate manifest byte length mismatch");
  assert(candidateManifestIdentity.sha256 === sourceCandidateManifest.sha256,
    "candidate manifest SHA-256 mismatch");

  const frozenInputs = isRecord(approvalManifest.frozenInputs) ? approvalManifest.frozenInputs : null;
  assert(frozenInputs !== null, "frozenInputs missing");
  const frozenCandidate = isRecord(frozenInputs.candidate) ? frozenInputs.candidate : null;
  const frozenCandidateManifest = isRecord(frozenInputs.candidateManifest)
    ? frozenInputs.candidateManifest
    : null;
  assert(frozenCandidate !== null && frozenCandidateManifest !== null, "frozen candidate identities missing");
  assert(String(frozenCandidate.fileName) === "john-4-6.l3.candidate.json",
    "frozen candidate filename mismatch");
  assert(String(frozenCandidateManifest.fileName) === "l3-candidate-manifest.json",
    "frozen candidate manifest filename mismatch");
  assert(candidateIdentity.byteLength === frozenCandidate.byteLength, "frozen candidate length mismatch");
  assert(candidateIdentity.sha256 === frozenCandidate.sha256, "frozen candidate SHA mismatch");
  assert(candidateManifestIdentity.byteLength === frozenCandidateManifest.byteLength,
    "frozen candidate manifest length mismatch");
  assert(candidateManifestIdentity.sha256 === frozenCandidateManifest.sha256,
    "frozen candidate manifest SHA mismatch");

  const frozenL2 = array(frozenInputs.l2, "frozen L2 inputs");
  assert(frozenL2.length === 4, "approved package must reference 4 frozen L2 artifacts");
  for (const raw of frozenL2) {
    assert(isRecord(raw), "frozen L2 entry must be an object");
    const fileName = String(raw.fileName);
    const identity = await readIdentity(`${APPROVED_L2_DIR}/${fileName}`);
    assert(identity.byteLength === raw.byteLength, `${fileName} frozen L2 length mismatch`);
    assert(identity.sha256 === raw.sha256, `${fileName} frozen L2 SHA mismatch`);
  }

  const candidateApprovedInputs = array(candidate.approvedL2Inputs, "candidate approved L2 inputs");
  assert(candidateApprovedInputs.length === 3, "candidate must reference 3 approved L2 artifacts");
  for (const raw of candidateApprovedInputs) {
    assert(isRecord(raw), "candidate approved L2 entry must be an object");
    const fileName = String(raw.filename);
    const identity = await readIdentity(`${APPROVED_L2_DIR}/${fileName}`);
    assert(identity.byteLength === raw.byteLength, `${fileName} candidate L2 length mismatch`);
    assert(identity.sha256 === raw.sha256, `${fileName} candidate L2 SHA mismatch`);
  }

  const l2Entries = array(l2Manifest.approvedArtifacts, "approved L2 artifacts");
  assert(l2Entries.length === 3, "approved L2 manifest must contain 3 artifacts");
  const knownStepIds = new Set<string>();
  for (const raw of l2Entries) {
    assert(isRecord(raw), "approved L2 artifact entry must be an object");
    const fileName = String(raw.filename);
    const identity = await readIdentity(`${APPROVED_L2_DIR}/${fileName}`);
    assert(identity.byteLength === raw.byteLength, `${fileName} approved L2 length mismatch`);
    assert(identity.sha256 === raw.sha256, `${fileName} approved L2 SHA mismatch`);
    const l2Artifact = await readJson(`${APPROVED_L2_DIR}/${fileName}`);
    const steps = array(l2Artifact.steps, `${fileName} steps`);
    for (const rawStep of steps) {
      assert(isRecord(rawStep) && isRecord(rawStep.identity), `${fileName} Step identity missing`);
      const recordId = rawStep.identity.record_id;
      assert(typeof recordId === "string" && recordId.length > 0, `${fileName} record ID missing`);
      knownStepIds.add(recordId);
    }
  }
  assert(knownStepIds.size === 19, "approved L2 must contain exactly 19 unique Steps");

  const relationships = array(approved.relationships, "approved relationships");
  const hotspots = array(approved.hotspots, "approved hotspots");
  const candidateRelationships = array(candidate.relationshipCandidates, "candidate relationships");
  const candidateHotspots = array(candidate.hotspotCandidates, "candidate hotspots");
  assert(relationships.length === 14, "approved relationships must equal 14");
  assert(hotspots.length === 3, "approved hotspots must equal 3");
  assert(candidateRelationships.length === 14, "frozen candidate relationships must equal 14");
  assert(candidateHotspots.length === 3, "frozen candidate hotspots must equal 3");
  assert(array(approved.approvedEmpty, "approved empty").length === 0, "approved empty must equal 0");

  const candidateRelationshipById = new Map(candidateRelationships
    .filter(isRecord)
    .map((value) => [String(value.candidateId), value]));
  const candidateHotspotById = new Map(candidateHotspots
    .filter(isRecord)
    .map((value) => [String(value.candidateId), value]));
  const allCandidateIds = new Set<string>();
  const relationshipTuples = new Set<string>();

  for (const raw of relationships) {
    assert(isRecord(raw), "approved relationship must be an object");
    assert(raw.decision === "ACCEPT", "approved relationship must be ACCEPT");
    const candidateId = String(raw.candidateId);
    assert(!allCandidateIds.has(candidateId), `duplicate approved candidate ID ${candidateId}`);
    allCandidateIds.add(candidateId);
    const frozen = candidateRelationshipById.get(candidateId);
    assert(frozen !== undefined, `relationship candidate ID missing from frozen candidate ${candidateId}`);
    assert(raw.sourceRange === frozen.sourceRange, `source range drift for ${candidateId}`);
    assert(raw.targetRange === frozen.targetRange, `target range drift for ${candidateId}`);
    assert(raw.relationshipType === frozen.relationshipType, `relationship type drift for ${candidateId}`);
    const sourceId = String(frozen.sourceStepRecordId);
    const targetId = String(frozen.targetStepRecordId);
    assert(knownStepIds.has(sourceId), `unknown relationship source Step ${sourceId}`);
    assert(knownStepIds.has(targetId), `unknown relationship target Step ${targetId}`);
    const tuple = `${sourceId}|${targetId}|${String(frozen.relationshipType)}`;
    assert(!relationshipTuples.has(tuple), `duplicate relationship tuple ${tuple}`);
    relationshipTuples.add(tuple);
  }

  for (const raw of hotspots) {
    assert(isRecord(raw), "approved hotspot must be an object");
    assert(raw.decision === "ACCEPT", "approved hotspot must be ACCEPT");
    const candidateId = String(raw.candidateId);
    assert(!allCandidateIds.has(candidateId), `duplicate approved candidate ID ${candidateId}`);
    allCandidateIds.add(candidateId);
    const frozen = candidateHotspotById.get(candidateId);
    assert(frozen !== undefined, `hotspot candidate ID missing from frozen candidate ${candidateId}`);
    assert(raw.range === frozen.sourceRange, `hotspot range drift for ${candidateId}`);
    assert(raw.hotspotType === frozen.hotspotType, `hotspot type drift for ${candidateId}`);
    const stepId = String(frozen.stepRecordId);
    assert(knownStepIds.has(stepId), `unknown hotspot Step ${stepId}`);
  }

  assert(allCandidateIds.size === 17, "approved package must contain exactly 17 unique candidates");

  const counts = isRecord(approved.counts) ? approved.counts : null;
  assert(counts !== null, "approved counts missing");
  assert(counts.relationships === 14, "approved relationship count mismatch");
  assert(counts.hotspots === 3, "approved hotspot count mismatch");
  assert(counts.approvedEmpty === 0, "approved-empty count must be 0");
  assert(counts.unresolved === 0, "unresolved count must be 0");
  const approvalCounts = isRecord(approvalManifest.counts) ? approvalManifest.counts : null;
  assert(approvalCounts !== null, "approval manifest counts missing");
  assert(approvalCounts.relationships === 14, "approval relationship count mismatch");
  assert(approvalCounts.hotspots === 3, "approval hotspot count mismatch");
  assert(approvalCounts.approvedEmpty === 0, "approval approved-empty count mismatch");
  assert(approvalCounts.unresolved === 0, "approval unresolved count mismatch");

  await assertNoJohn46ProductionRegistration(join(REPOSITORY_ROOT, "src"));

  const ownerReview = await readFile(
    join(REPOSITORY_ROOT, "docs", "architecture", "BRM-JOHN-4-6-L3-OWNER-REVIEW-V1.md"),
    "utf8",
  );
  assert(ownerReview.includes("APPROVE_ALL_L3_CANDIDATES"), "owner review final decision missing");
  assert(ownerReview.includes(candidateIdentity.sha256), "owner review candidate hash missing");
  assert(ownerReview.includes(candidateManifestIdentity.sha256), "owner review candidate manifest hash missing");
}

const isMain = process.argv[1] &&
  resolve(process.argv[1]).replace(/\\/gu, "/") === fileURLToPath(import.meta.url).replace(/\\/gu, "/");

if (isMain) {
  checkJohn46L3ApprovedPackage()
    .then(() => console.log("JOHN_4_6_L3_APPROVED_PACKAGE_CHECK_PASS"))
    .catch((error: unknown) => {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    });
}
