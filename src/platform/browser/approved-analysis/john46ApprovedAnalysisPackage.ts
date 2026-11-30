import {
  createApprovedAnalysisPackage,
  createApprovedAnalysisPackageRegistry,
  createApprovedAnalysisStepCatalog,
  type ApprovedAnalysisPackage,
  type ApprovedAnalysisPackageIdentity,
  type ApprovedAnalysisPackageRegistry,
  type ApprovedAnalysisStepIdentity,
} from "../../../application/l2l3/approvedAnalysisPackage.js";
import type {
  CodedLabel,
  L2ObservationReadRepository,
  L2StepAddress,
  L2StepObservationReadModel,
  L3HotspotReadModel,
  L3RelationshipReadModel,
  L3RelationshipReadRepository,
  PilotStepAddress,
  RuthL2L3PilotCapability,
} from "../../../application/l2l3/ruthL2L3ReadModel.js";
import type { ApprovedAnalysisPackageLoader } from "../approvedAnalysisRuntime.js";
import { WebCryptoSha256Provider } from "../../crypto/WebCryptoSha256Provider.js";
import john4L2Raw from "../../../../assets/l2-l3-pilot/john-4-6/john-4.l2.json?raw";
import john5L2Raw from "../../../../assets/l2-l3-pilot/john-4-6/john-5.l2.json?raw";
import john6L2Raw from "../../../../assets/l2-l3-pilot/john-4-6/john-6.l2.json?raw";
import john46L2ManifestRaw from "../../../../assets/l2-l3-pilot/john-4-6/l2-approval-manifest.json?raw";
import john46L3ApprovedRaw from "../../../../assets/l2-l3-pilot/john-4-6-l3-approved/john-4-6.l3.approved.json?raw";
import john46L3ApprovalManifestRaw from "../../../../assets/l2-l3-pilot/john-4-6-l3-approved/l3-approval-manifest.json?raw";
import john46ApprovedPackageManifestRaw from "../../../../assets/l2-l3-pilot/john-4-6-l3-approved/approved-package-manifest.json?raw";

export const JOHN46_APPROVED_PACKAGE_IDENTITY: ApprovedAnalysisPackageIdentity =
  Object.freeze({
    packageId: "brm-john-4-6-l3-approved-v1",
    sourceWorkCode: "CUVS",
    osisBookCode: "John",
    bookNumber: 43,
    contractVersion: "V1",
  });

export const JOHN46_APPROVED_ASSET_HASHES = Object.freeze({
  l2Artifact4: "57278df1d4e95c8518073b3dc7f34832681b30b402412e6b9d494954465dddcd",
  l2Artifact5: "813bc89bc07db0397344b330e3c48ccd49316b4e64d5d7caa0f8069776dc977a",
  l2Artifact6: "8f2c3bdb065f1cd71f33d7cbab2091e16dab9e6f1c40bfce579ad7f44a964f76",
  l2Manifest: "80fb0c1fbe17e7e3c15a6970a98e0890a2ff7e9c840cad2512828ccdddba9d5e",
  l3Approved: "83338c27708074316501ca9299071fd237e410502fd20456677e4a122c69c20f",
  l3ApprovalManifest: "05604114ee51cf5d3cbb329a052794dbf2a8a41e83c8f1d59794c7ecaa2b28a0",
  packageManifest: "26444e442294a1138b6075c5c6e4b47a5ef2d2c130a983c0b73299bfeec0ef1e",
});

export const JOHN46_FROZEN_INPUT_HASHES = Object.freeze({
  l3Candidate: "7c92883fa5b83263ba179fd3d9ed523ec4ba8b5a2b1201ec8a8658b9e3d5728a",
  l3CandidateManifest: "f4f70ae86902c9c0baf10aa35bf5a14724c2a3693352b956582db6491b4f28cc",
});

export interface John46ApprovedRawAssets {
  readonly l2Artifact4: string;
  readonly l2Artifact5: string;
  readonly l2Artifact6: string;
  readonly l2Manifest: string;
  readonly l3Approved: string;
  readonly l3ApprovalManifest: string;
  readonly packageManifest: string;
}

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function obj(value: unknown, what: string): Json {
  if (!isObject(value)) throw new Error(`Approved John 4-6 data: ${what} is not an object.`);
  return value;
}

function arr(value: unknown, what: string): readonly unknown[] {
  if (!Array.isArray(value)) throw new Error(`Approved John 4-6 data: ${what} is not an array.`);
  return value;
}

function str(value: unknown, what: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`Approved John 4-6 data: ${what} is not a non-empty string.`);
  }
  return value;
}

function integer(value: unknown, what: string): number {
  if (!Number.isSafeInteger(value) || Number(value) < 1) {
    throw new Error(`Approved John 4-6 data: ${what} is not a positive integer.`);
  }
  return Number(value);
}

function nonNegativeInteger(value: unknown, what: string): number {
  if (!Number.isSafeInteger(value) || Number(value) < 0) {
    throw new Error(`Approved John 4-6 data: ${what} is not a non-negative integer.`);
  }
  return Number(value);
}

function parseJson(raw: string, what: string): Json {
  try {
    return obj(JSON.parse(raw), what);
  } catch {
    throw new Error(`Approved John 4-6 data: malformed JSON in ${what}.`);
  }
}

const BUNDLED_ASSETS: John46ApprovedRawAssets = Object.freeze({
  l2Artifact4: john4L2Raw,
  l2Artifact5: john5L2Raw,
  l2Artifact6: john6L2Raw,
  l2Manifest: john46L2ManifestRaw,
  l3Approved: john46L3ApprovedRaw,
  l3ApprovalManifest: john46L3ApprovalManifestRaw,
  packageManifest: john46ApprovedPackageManifestRaw,
});

async function verifyAssetHashes(raw: John46ApprovedRawAssets): Promise<void> {
  const sha = new WebCryptoSha256Provider();
  const encoder = new TextEncoder();
  const assets: readonly (readonly [string, string])[] = [
    ["l2Artifact4", raw.l2Artifact4],
    ["l2Artifact5", raw.l2Artifact5],
    ["l2Artifact6", raw.l2Artifact6],
    ["l2Manifest", raw.l2Manifest],
    ["l3Approved", raw.l3Approved],
    ["l3ApprovalManifest", raw.l3ApprovalManifest],
    ["packageManifest", raw.packageManifest],
  ];
  for (const [key, text] of assets) {
    const actual = await sha.digest(encoder.encode(text));
    if (actual !== JOHN46_APPROVED_ASSET_HASHES[key as keyof typeof JOHN46_APPROVED_ASSET_HASHES]) {
      throw new Error(`Approved John 4-6 asset integrity verification failed: ${key}.`);
    }
  }
}

function validatePackageManifest(raw: Json): void {
  if (str(raw.manifestType, "manifestType") !== "APPROVED_L3_PACKAGE" ||
      str(raw.packageId, "packageId") !== JOHN46_APPROVED_PACKAGE_IDENTITY.packageId ||
      str(raw.workCode, "workCode") !== "JOHN" ||
      raw.productionRegistration !== false) {
    throw new Error("Approved John 4-6 data: invalid approved package manifest.");
  }
  const scope = obj(raw.scope, "scope");
  if (JSON.stringify(scope.chapters) !== JSON.stringify([4, 5, 6])) {
    throw new Error("Approved John 4-6 data: wrong package chapter scope.");
  }
  const artifacts = arr(raw.artifacts, "artifacts");
  if (artifacts.length !== 2) throw new Error("Approved John 4-6 data: wrong package artifact count.");
  const expected = new Map([
    ["l3-approval-manifest.json", ["05604114ee51cf5d3cbb329a052794dbf2a8a41e83c8f1d59794c7ecaa2b28a0", 1777]],
    ["john-4-6.l3.approved.json", ["83338c27708074316501ca9299071fd237e410502fd20456677e4a122c69c20f", 6071]],
  ]);
  const roles = new Set<string>();
  for (const item of artifacts) {
    const entry = obj(item, "package artifact");
    const fileName = str(entry.fileName, "artifact fileName");
    const identity = expected.get(fileName);
    if (!identity || roles.has(fileName)) throw new Error("Approved John 4-6 data: unexpected package artifact.");
    roles.add(fileName);
    if (str(entry.sha256, "artifact sha256") !== identity[0] ||
        integer(entry.byteLength, "artifact byteLength") !== identity[1]) {
      throw new Error("Approved John 4-6 data: package artifact identity mismatch.");
    }
  }
  if (roles.size !== 2) throw new Error("Approved John 4-6 data: incomplete package artifacts.");
}

function validateApprovalManifest(raw: Json): void {
  if (str(raw.manifestType, "manifestType") !== "L3_APPROVAL_MANIFEST" ||
      str(raw.workCode, "workCode") !== "JOHN" ||
      str(raw.approvalStatus, "approvalStatus") !== "APPROVED" ||
      str(raw.ownerDecision, "ownerDecision") !== "APPROVE_ALL_L3_CANDIDATES" ||
      raw.packagePublicationAuthorized !== true ||
      raw.productionRegistrationAuthorized !== false) {
    throw new Error("Approved John 4-6 data: invalid L3 approval manifest.");
  }
  const scope = obj(raw.scope, "scope");
  if (JSON.stringify(scope.chapters) !== JSON.stringify([4, 5, 6])) {
    throw new Error("Approved John 4-6 data: wrong approval chapter scope.");
  }
  const approvedArtifact = obj(raw.approvedArtifact, "approvedArtifact");
  if (str(approvedArtifact.fileName, "approvedArtifact fileName") !== "john-4-6.l3.approved.json" ||
      str(approvedArtifact.sha256, "approvedArtifact sha256") !== JOHN46_APPROVED_ASSET_HASHES.l3Approved ||
      integer(approvedArtifact.byteLength, "approvedArtifact byteLength") !== 6071) {
    throw new Error("Approved John 4-6 data: approved artifact identity mismatch.");
  }
  const frozen = obj(raw.frozenInputs, "frozenInputs");
  const candidate = obj(frozen.candidate, "frozen candidate");
  const candidateManifest = obj(frozen.candidateManifest, "frozen candidate manifest");
  if (str(candidate.fileName, "candidate fileName") !== "john-4-6.l3.candidate.json" ||
      str(candidate.sha256, "candidate sha256") !== JOHN46_FROZEN_INPUT_HASHES.l3Candidate ||
      integer(candidate.byteLength, "candidate byteLength") !== 26694 ||
      str(candidateManifest.fileName, "candidate manifest fileName") !== "l3-candidate-manifest.json" ||
      str(candidateManifest.sha256, "candidate manifest sha256") !== JOHN46_FROZEN_INPUT_HASHES.l3CandidateManifest ||
      integer(candidateManifest.byteLength, "candidate manifest byteLength") !== 4088) {
    throw new Error("Approved John 4-6 data: frozen candidate identity mismatch.");
  }
  const l2 = arr(frozen.l2, "frozen L2 inputs");
  if (l2.length !== 4) throw new Error("Approved John 4-6 data: frozen L2 identity count mismatch.");
  const expectedL2 = new Map([
    ["john-4.l2.json", [21692, JOHN46_APPROVED_ASSET_HASHES.l2Artifact4]],
    ["john-5.l2.json", [18672, JOHN46_APPROVED_ASSET_HASHES.l2Artifact5]],
    ["john-6.l2.json", [28199, JOHN46_APPROVED_ASSET_HASHES.l2Artifact6]],
    ["l2-approval-manifest.json", [3645, JOHN46_APPROVED_ASSET_HASHES.l2Manifest]],
  ]);
  const l2Names = new Set<string>();
  for (const item of l2) {
    const entry = obj(item, "frozen L2");
    const fileName = str(entry.fileName, "frozen L2 fileName");
    const identity = expectedL2.get(fileName);
    if (!identity || l2Names.has(fileName)) throw new Error("Approved John 4-6 data: unexpected frozen L2 identity.");
    l2Names.add(fileName);
    if (str(entry.sha256, "frozen L2 sha256") !== identity[1] ||
        integer(entry.byteLength, "frozen L2 byteLength") !== identity[0]) {
      throw new Error("Approved John 4-6 data: frozen L2 identity mismatch.");
    }
  }
  if (l2Names.size !== 4) throw new Error("Approved John 4-6 data: incomplete frozen L2 identities.");
  const counts = obj(raw.counts, "approval counts");
  if (integer(counts.relationships, "relationship count") !== 14 ||
      integer(counts.hotspots, "hotspot count") !== 3 ||
      nonNegativeInteger(counts.approvedEmpty, "approved-empty count") !== 0 ||
      nonNegativeInteger(counts.unresolved, "unresolved count") !== 0) {
    throw new Error("Approved John 4-6 data: wrong approval counts.");
  }
}

function buildCapability(raw: John46ApprovedRawAssets): RuthL2L3PilotCapability {
  const l2Manifest = parseJson(raw.l2Manifest, "John 4-6 L2 approval manifest");
  if (str(l2Manifest.manifestType, "L2 manifestType") !== "BRM_L2_APPROVAL_MANIFEST" ||
      str(l2Manifest.status, "L2 status") !== "APPROVED_AS_L2" ||
      str(l2Manifest.workCode, "L2 workCode") !== "CUVS" ||
      str(l2Manifest.book, "L2 book") !== "John" ||
      JSON.stringify(l2Manifest.chapterRange) !== JSON.stringify([4, 5, 6]) ||
      integer(l2Manifest.totalStepCount, "L2 totalStepCount") !== 19) {
    throw new Error("Approved John 4-6 data: invalid L2 approval manifest.");
  }
  const l2Artifacts = [
    parseJson(raw.l2Artifact4, "John 4 L2"),
    parseJson(raw.l2Artifact5, "John 5 L2"),
    parseJson(raw.l2Artifact6, "John 6 L2"),
  ];
  const approved = parseJson(raw.l3Approved, "John 4-6 approved L3");
  if (str(approved.status, "approved status") !== "APPROVED" ||
      str(approved.ownerDecision, "approved ownerDecision") !== "APPROVE_ALL_L3_CANDIDATES" ||
      str(approved.workCode, "approved workCode") !== "JOHN" ||
      JSON.stringify(obj(approved.scope, "approved scope").chapters) !== JSON.stringify([4, 5, 6]) ||
      approved.productionRegistration !== false) {
    throw new Error("Approved John 4-6 data: invalid approved L3 package.");
  }

  const entries: ApprovedAnalysisStepIdentity[] = [];
  const models = new Map<string, L2StepObservationReadModel>();
  const recordIds = new Set<string>();
  const addressKeys = new Set<string>();
  const chapterCounts = new Map<number, number>([[4, 0], [5, 0], [6, 0]]);
  for (const artifact of l2Artifacts) {
    const identity = obj(artifact.identity, "L2 identity");
    const rawIdentity = obj(identity.raw_instance_identity, "L2 raw identity");
    if (str(rawIdentity.work_code, "L2 work_code") !== "CUVS" ||
        str(rawIdentity.book_code, "L2 book_code") !== "John") {
      throw new Error("Approved John 4-6 data: unexpected L2 identity.");
    }
    const chapter = integer(rawIdentity.chapter, "L2 chapter");
    if (chapter < 4 || chapter > 6) throw new Error("Approved John 4-6 data: unsupported L2 chapter.");
    const steps = arr(artifact.steps, `John ${chapter} L2 Steps`);
    chapterCounts.set(chapter, steps.length);
    for (const rawStep of steps) {
      const step = obj(rawStep, "L2 Step");
      const stepIdentity = obj(step.identity, "L2 Step identity");
      const recordId = str(stepIdentity.record_id, "L2 Record ID");
      if (recordIds.has(recordId)) throw new Error("Approved John 4-6 data: duplicate L2 Record ID.");
      recordIds.add(recordId);
      const address = obj(step.address, "L2 address");
      const addressChapter = obj(address.chapter, "L2 address chapter");
      const parsed = obj(address.source_range_parsed, "L2 source_range_parsed");
      if (str(addressChapter.work_code, "L2 address work") !== "CUVS" ||
          str(addressChapter.book_code, "L2 address book") !== "John" ||
          integer(addressChapter.chapter, "L2 address chapter") !== chapter ||
          str(parsed.book_code, "L2 range book") !== "John" ||
          integer(parsed.start_chapter, "L2 start chapter") !== chapter ||
          integer(parsed.end_chapter, "L2 end chapter") !== chapter) {
        throw new Error("Approved John 4-6 data: mismatched L2 address.");
      }
      const startVerse = integer(parsed.start_verse, "L2 start verse");
      const endVerse = integer(parsed.end_verse, "L2 end verse");
      if (endVerse < startVerse) throw new Error("Approved John 4-6 data: invalid L2 range.");
      const observation = obj(step.observation, "L2 observation");
      const stepOrder = integer(observation.step_order, "L2 step_order");
      const transform = obj(step.transform, "L2 transform");
      if (str(transform.status, "L2 transform status") !== "complete" ||
          arr(transform.issues, "L2 transform issues").length !== 0) {
        throw new Error("Approved John 4-6 data: unresolved L2 transform issue.");
      }
      const addressKey = `CUVS|John|${chapter}|${stepOrder}|${startVerse}|${endVerse}`;
      if (addressKeys.has(addressKey)) throw new Error("Approved John 4-6 data: duplicate canonical Step address.");
      addressKeys.add(addressKey);
      entries.push(Object.freeze({
        sourceWorkCode: "CUVS",
        osisBookCode: "John",
        chapter,
        stepOrder,
        startVerse,
        endVerse,
        l2RecordId: recordId,
      }));
      models.set(addressKey, Object.freeze({
        workCode: "CUVS",
        bookCode: "John",
        chapter,
        stepOrder,
        stepLabel: str(observation.step_label, "L2 step_label"),
        sourceRange: str(address.source_range_raw, "L2 source_range_raw"),
        startVerse,
        endVerse,
        recordId,
        summary: str(observation.source_summary_raw, "L2 summary"),
        actor: str(observation.actor_observation_raw, "L2 actor"),
        action: str(observation.action_observation_raw, "L2 action"),
        target: str(observation.target_observation_raw, "L2 target"),
        resultingState: str(observation.resulting_state_observation_raw, "L2 resulting state"),
        relationOrder: str(observation.relation_order_observation_raw, "L2 relation order"),
        hasReviewIssues: false,
      }));
    }
  }
  if (entries.length !== 19 ||
      chapterCounts.get(4) !== 6 ||
      chapterCounts.get(5) !== 5 ||
      chapterCounts.get(6) !== 8) {
    throw new Error("Approved John 4-6 data: wrong L2 chapter Step counts.");
  }

  const catalog = createApprovedAnalysisStepCatalog({
    identity: JOHN46_APPROVED_PACKAGE_IDENTITY,
    entries,
  });
  const relationshipMap = new Map<string, L3RelationshipReadModel[]>();
  const relationships = arr(approved.relationships, "approved relationships");
  if (relationships.length !== 14) throw new Error("Approved John 4-6 data: wrong approved relationship count.");
  const relationshipIds = new Set<string>();
  for (const raw of relationships) {
    const relationship = obj(raw, "approved relationship");
    if (str(relationship.decision, "relationship decision") !== "ACCEPT") {
      throw new Error("Approved John 4-6 data: relationship is not approved.");
    }
    const candidateId = str(relationship.candidateId, "relationship candidateId");
    if (relationshipIds.has(candidateId)) throw new Error("Approved John 4-6 data: duplicate relationship candidate.");
    relationshipIds.add(candidateId);
    const sourceRange = str(relationship.sourceRange, "relationship sourceRange");
    const targetRange = str(relationship.targetRange, "relationship targetRange");
    const sourceEntry = catalog.entries.find((entry) => entry.startVerse &&
      models.get(`CUVS|John|${entry.chapter}|${entry.stepOrder}|${entry.startVerse}|${entry.endVerse}`)?.sourceRange === sourceRange);
    if (!sourceEntry) throw new Error("Approved John 4-6 data: relationship source range unknown.");
    const relationshipType = str(relationship.relationshipType, "relationshipType");
    const ownerNote = str(relationship.ownerNote, "relationship ownerNote");
    const codedNeutral: CodedLabel = Object.freeze({ code: "NEUTRAL", label: "中性" });
    const model: L3RelationshipReadModel = Object.freeze({
      traitId: candidateId,
      actorId: "APPROVED_OWNER",
      actorLabel: "已批准",
      dimension: Object.freeze({ code: "APPROVED_RELATIONSHIP", label: "关系" }),
      value: Object.freeze({ code: relationshipType, label: relationshipType }),
      polarity: codedNeutral,
      evidenceLevel: Object.freeze({ code: "APPROVED", label: "已批准" }),
      assertionBasis: Object.freeze({ code: "APPROVED_OWNER", label: "Owner 批准" }),
      confidence: Object.freeze({ code: "APPROVED", label: "已批准" }),
      provenanceClass: "OWNER_APPROVED_L3",
      decisionLane: "APPROVED",
      explanation: ownerNote,
      supportingRanges: Object.freeze([sourceRange, targetRange]),
    });
    relationshipMap.set(sourceEntry.l2RecordId, [
      ...(relationshipMap.get(sourceEntry.l2RecordId) ?? []),
      model,
    ]);
  }

  const hotspotMap = new Map<string, L3HotspotReadModel[]>();
  const hotspots = arr(approved.hotspots, "approved hotspots");
  if (hotspots.length !== 3) throw new Error("Approved John 4-6 data: wrong approved hotspot count.");
  const hotspotIds = new Set<string>();
  for (const raw of hotspots) {
    const hotspot = obj(raw, "approved hotspot");
    if (str(hotspot.decision, "hotspot decision") !== "ACCEPT") {
      throw new Error("Approved John 4-6 data: hotspot is not approved.");
    }
    const candidateId = str(hotspot.candidateId, "hotspot candidateId");
    if (hotspotIds.has(candidateId) || relationshipIds.has(candidateId)) {
      throw new Error("Approved John 4-6 data: duplicate approved candidate.");
    }
    hotspotIds.add(candidateId);
    const range = str(hotspot.range, "hotspot range");
    const entry = catalog.entries.find((item) =>
      models.get(`CUVS|John|${item.chapter}|${item.stepOrder}|${item.startVerse}|${item.endVerse}`)?.sourceRange === range);
    if (!entry) throw new Error("Approved John 4-6 data: hotspot range unknown.");
    hotspotMap.set(entry.l2RecordId, [
      ...(hotspotMap.get(entry.l2RecordId) ?? []),
      Object.freeze({
        hotspotId: candidateId,
        resolutionStatus: str(hotspot.hotspotType, "hotspotType"),
      }),
    ]);
  }
  if (relationshipIds.size !== 14 || hotspotIds.size !== 3) {
    throw new Error("Approved John 4-6 data: wrong approved candidate counts.");
  }
  const counts = obj(approved.counts, "approved counts");
  if (integer(counts.relationships, "relationship count") !== 14 ||
      integer(counts.hotspots, "hotspot count") !== 3 ||
      nonNegativeInteger(counts.approvedEmpty, "approved-empty count") !== 0 ||
      nonNegativeInteger(counts.unresolved, "unresolved count") !== 0 ||
      arr(approved.approvedEmpty, "approvedEmpty").length !== 0) {
    throw new Error("Approved John 4-6 data: wrong approved data counts.");
  }

  const l2: L2ObservationReadRepository = {
    async readStep(input: { readonly workCode: string; readonly bookCode: string; readonly chapter: number; readonly stepOrder: number }) {
      if (input.workCode !== "CUVS" || input.bookCode !== "John") return null;
      const entry = catalog.entries.find((candidate) =>
        candidate.chapter === input.chapter && candidate.stepOrder === input.stepOrder);
      if (!entry) return null;
      return models.get(`CUVS|John|${entry.chapter}|${entry.stepOrder}|${entry.startVerse}|${entry.endVerse}`) ?? null;
    },
  };
  const l3: L3RelationshipReadRepository = {
    async readForL2Record(input: { readonly workCode: string; readonly bookCode: string; readonly chapter: number; readonly l2RecordId: string }) {
      const entry = catalog.findByL2RecordId(input.l2RecordId);
      if (input.workCode !== "CUVS" || input.bookCode !== "John" ||
          !entry || entry.chapter !== input.chapter) {
        return Object.freeze({
          supportingL2RecordId: input.l2RecordId,
          hasApprovedPackage: false,
          relationships: Object.freeze([]),
          hotspots: Object.freeze([]),
        });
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
    appliesTo(address: PilotStepAddress) {
      return address.workCode === "CUVS" && catalog.hasExact(address);
    },
    l2,
    l3,
  });
}

export interface BrowserJohn46ApprovedAnalysisPackage {
  readonly capability: RuthL2L3PilotCapability;
  readonly registry: ApprovedAnalysisPackageRegistry;
  readonly packageValue: ApprovedAnalysisPackage | null;
  readonly getState: () => "LOADING" | "READY" | "FAILED";
}

export function createBrowserJohn46ApprovedAnalysisPackage(
  assets: John46ApprovedRawAssets = BUNDLED_ASSETS,
): BrowserJohn46ApprovedAnalysisPackage {
  let capability: RuthL2L3PilotCapability | null = null;
  let packageValue: ApprovedAnalysisPackage | null = null;
  let runtimeState: "LOADING" | "READY" | "FAILED" = "LOADING";
  let loading: Promise<RuthL2L3PilotCapability | null> | null = null;
  let registry = createApprovedAnalysisPackageRegistry([], {
    getStatus: () => runtimeState,
    applicabilityScope: Object.freeze({
      native: Object.freeze([Object.freeze({
        sourceWorkCode: "CUVS",
        osisBookCode: "John",
        chapterRange: Object.freeze({ startChapter: 4, endChapter: 6 }),
      })]),
      projected: Object.freeze([]),
    }),
  });

  const load = () => (loading ??= (async () => {
    try {
      await verifyAssetHashes(assets);
      validatePackageManifest(parseJson(assets.packageManifest, "John 4-6 approved package manifest"));
      validateApprovalManifest(parseJson(assets.l3ApprovalManifest, "John 4-6 L3 approval manifest"));
      const nextCapability = buildCapability(assets);
      const nextPackage = await createApprovedAnalysisPackage({
        identity: JOHN46_APPROVED_PACKAGE_IDENTITY,
        chapterRange: Object.freeze({ startChapter: 4, endChapter: 6 }),
        stepCatalog: nextCapability.approvedStepCatalog,
        l2: nextCapability.l2,
        l3: nextCapability.l3,
        approvedEmptyRecordIds: Object.freeze([]),
        runtimeStatus: "READY",
      });
      capability = nextCapability;
      packageValue = nextPackage;
      registry.replacePackages([nextPackage]);
      runtimeState = "READY";
      return nextCapability;
    } catch (error) {
      console.error(error instanceof Error ? error.message : "Approved John 4-6 data: load failure.");
      capability = null;
      packageValue = null;
      registry.replacePackages([]);
      runtimeState = "FAILED";
      return null;
    }
  })());

  const emptyCatalog = Object.freeze({
    entries: Object.freeze([]),
    findExact() { return null; },
    hasExact() { return false; },
    findByL2RecordId() { return null; },
  });
  const publicCapability: RuthL2L3PilotCapability = Object.freeze({
    get approvedStepCatalog() {
      return capability?.approvedStepCatalog ?? emptyCatalog;
    },
    appliesTo(address: PilotStepAddress) {
      return capability?.appliesTo(address) ?? false;
    },
    l2: {
      async readStep(input: L2StepAddress) {
        const loaded = await load();
        return loaded ? loaded.l2.readStep(input) : null;
      },
    },
    l3: {
      async readForL2Record(input: { readonly workCode: string; readonly bookCode: string; readonly chapter: number; readonly l2RecordId: string }) {
        const loaded = await load();
        return loaded
          ? loaded.l3.readForL2Record(input)
          : Object.freeze({
              supportingL2RecordId: input.l2RecordId,
              hasApprovedPackage: false,
              relationships: Object.freeze([]),
              hotspots: Object.freeze([]),
            });
      },
    },
  });
  return Object.freeze({
    capability: publicCapability,
    get registry() { return registry; },
    get packageValue() { return packageValue; },
    getState: () => runtimeState,
  });
}

export function createBrowserJohn46ApprovedAnalysisPackageLoader(
  assets: John46ApprovedRawAssets = BUNDLED_ASSETS,
): ApprovedAnalysisPackageLoader {
  return Object.freeze({
    applicabilityScope: Object.freeze({
      native: Object.freeze([Object.freeze({
        sourceWorkCode: "CUVS",
        osisBookCode: "John",
        chapterRange: Object.freeze({ startChapter: 4, endChapter: 6 }),
      })]),
      projected: Object.freeze([]),
    }),
    async load() {
      const runtime = createBrowserJohn46ApprovedAnalysisPackage(assets);
      await runtime.capability.l2.readStep({
        workCode: "CUVS",
        bookCode: "John",
        chapter: 4,
        stepOrder: 1,
      });
      return runtime.packageValue;
    },
  });
}
