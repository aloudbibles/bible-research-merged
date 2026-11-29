import type {
  ApprovedAnalysisPackage,
  ApprovedAnalysisPackageIdentity,
  ApprovedAnalysisPackageRegistry,
  ApprovedAnalysisStepIdentity,
} from "../../../application/l2l3/approvedAnalysisPackage.js";
import {
  createApprovedAnalysisPackage,
  createApprovedAnalysisPackageRegistry,
  createApprovedAnalysisStepCatalog,
} from "../../../application/l2l3/approvedAnalysisPackage.js";
import type {
  CodedLabel,
  L2ObservationReadRepository,
  L2StepObservationReadModel,
  L3HotspotReadModel,
  L3RelationshipReadModel,
  L3RelationshipReadRepository,
  L3StepRelationshipReadModel,
  PilotStepAddress,
  RuthL2L3PilotCapability,
} from "../../../application/l2l3/ruthL2L3ReadModel.js";
import type { ApprovedAnalysisPackageLoader } from "../approvedAnalysisRuntime.js";
import { WebCryptoSha256Provider } from "../../crypto/WebCryptoSha256Provider.js";
import john1L2Raw from "../../../../assets/l2-l3-pilot/john-1-3/john-1.l2.json?raw";
import john2L2Raw from "../../../../assets/l2-l3-pilot/john-1-3/john-2.l2.json?raw";
import john3L2Raw from "../../../../assets/l2-l3-pilot/john-1-3/john-3.l2.json?raw";
import johnL2ManifestRaw from "../../../../assets/l2-l3-pilot/john-1-3/l2-approval-manifest.json?raw";
import johnL3Raw from "../../../../assets/l2-l3-pilot/john-1-3/john-1-3.l3.json?raw";
import johnL3ManifestRaw from "../../../../assets/l2-l3-pilot/john-1-3/l3-approval-manifest.json?raw";
import johnPackageManifestRaw from "../../../../assets/l2-l3-pilot/john-1-3/approved-analysis-package.manifest.json?raw";

export const JOHN_APPROVED_ANALYSIS_PACKAGE_IDENTITY: ApprovedAnalysisPackageIdentity =
  Object.freeze({
    packageId: "brm.analysis.cuvs.john.1-3",
    sourceWorkCode: "CUVS",
    osisBookCode: "John",
    bookNumber: 43,
    contractVersion: "V1",
  });

export const JOHN_APPROVED_ANALYSIS_PACKAGE_ASSET_HASHES = Object.freeze({
  l2Artifact1: "8e1bf6b66b1a77e8a539699eafd960f8e64ea1d02e5f03c013e366bd91fbc1ae",
  l2Artifact2: "f503fc93ce4080acf4088565b13ae8f81dc803d76f725d12429cbcbdaf78a9ae",
  l2Artifact3: "9d823e02a931ba8442a31e3bf0489ced591fbd75cd4cae83988786fd9f0b55c3",
  l2Manifest: "224593e195a19e8123f5cf258b09f71639e342711a87990ac4f10db53fc817d6",
  l3Package: "2c75fb366ed2d9d193d0c61a7ab13371685fc184d12bc980a1e3326eeb57bc5d",
  l3Manifest: "5b570a7b1314eeb0d9542aff3834b746f0e086ecba9d7dc2c39be27abe650bc6",
  packageManifest: "72ae84fd5c422b325b0054bad38045bdc463dd267b043cc87dc8dbed2be0951e",
});

export const JOHN_APPROVED_EMPTY_RECORD_IDS = Object.freeze([
  "sha256:2bca25a8fe2445010700a5e7d5f5503869f3a014ebf32c432d283f009f847739",
  "sha256:665453b79946e9500b6c6d4b91f1a3ac917334e87ca0cffc0dc261e7a4656ff8",
  "sha256:00468aff553b6c272863fdbcdf189945b4971180953dcb5a2578772ccde83ed9",
  "sha256:100491b92124cb2b8e9615af576d34b48cf37bf214674a874a6a58cc7feda9f4",
  "sha256:c9eaf436ff582e1bc8300c0fdbc2a96ef2ed5d30fb640219970ee4d8f0860845",
  "sha256:2985cf85356e9b7cb577939e62a1f1204f5d1e6cd90f8fe910d6cecc5b3915a5",
]);

export interface JohnL2L3RawAssets {
  readonly l2Artifact1: string;
  readonly l2Artifact2: string;
  readonly l2Artifact3: string;
  readonly l2Manifest: string;
  readonly l3Package: string;
  readonly l3Manifest: string;
  readonly packageManifest: string;
}

export type ApprovedJohnStepIdentity = ApprovedAnalysisStepIdentity & {
  readonly sourceWorkCode: "CUVS";
  readonly osisBookCode: "John";
};

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function obj(value: unknown, what: string): Json {
  if (!isObject(value)) throw new Error(`Approved John data: ${what} is not an object.`);
  return value;
}

function arr(value: unknown, what: string): readonly unknown[] {
  if (!Array.isArray(value)) throw new Error(`Approved John data: ${what} is not an array.`);
  return value;
}

function str(value: unknown, what: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`Approved John data: ${what} is not a non-empty string.`);
  }
  return value;
}

function integer(value: unknown, what: string): number {
  if (!Number.isSafeInteger(value) || Number(value) < 0) {
    throw new Error(`Approved John data: ${what} is not a non-negative integer.`);
  }
  return Number(value);
}

function coded(code: string, labels: Readonly<Record<string, string>>): CodedLabel {
  return Object.freeze({ code, label: Object.hasOwn(labels, code) ? labels[code]! : code });
}

const DIMENSION_LABELS: Readonly<Record<string, string>> = Object.freeze({
  RELATIONAL_OUTCOME: "关系结果",
  RESPONSE_STATE: "回应状态",
  SOURCE_STANCE: "对来源的立场",
  SELF_STANCE: "自我立场",
  KNOWLEDGE_STANCE: "认知立场",
});
const VALUE_LABELS: Readonly<Record<string, string>> = Object.freeze({
  RELATION_SEPARATED: "关系分离",
  RELATION_CONNECTED: "关系连接",
  RELATION_DISTANCING: "关系疏远",
  ACKNOWLEDGING: "承认",
  OBEYING: "顺从",
  REPRESENTING_SOURCE: "代表来源",
  SELF_LOWERING: "自我降卑",
  DOES_NOT_UNDERSTAND: "不理解",
});
const POLARITY_LABELS: Readonly<Record<string, string>> = Object.freeze({
  POSITIVE: "正向",
  NEGATIVE: "负向",
  NEUTRAL: "中性",
  MIXED: "混合",
  CONTEXT_DEPENDENT: "情境依赖",
});
const EVIDENCE_LABELS: Readonly<Record<string, string>> = Object.freeze({
  E2_BEHAVIOR_SUPPORTED: "行为支持",
  E3_EXPLICIT: "经文明确陈述",
});
const BASIS_LABELS: Readonly<Record<string, string>> = Object.freeze({
  NARRATOR_STATEMENT: "叙述者陈述",
  ACTOR_ACTION: "行动者行动",
  ACTOR_SPEECH: "行动者言语",
});
const CONFIDENCE_LABELS: Readonly<Record<string, string>> = Object.freeze({
  HIGH: "高",
  MEDIUM: "中",
  LOW: "低",
});

export interface JohnL2L3PilotCapability {
  readonly approvedStepCatalog: ReturnType<typeof createApprovedAnalysisStepCatalog>;
  appliesTo(address: PilotStepAddress): boolean;
  readonly l2: L2ObservationReadRepository;
  readonly l3: L3RelationshipReadRepository;
}

export interface BrowserJohnApprovedAnalysisPackage {
  readonly capability: JohnL2L3PilotCapability;
  readonly registry: ApprovedAnalysisPackageRegistry;
  readonly getState: () => "LOADING" | "READY" | "FAILED";
}

const BUNDLED_ASSETS: JohnL2L3RawAssets = Object.freeze({
  l2Artifact1: john1L2Raw,
  l2Artifact2: john2L2Raw,
  l2Artifact3: john3L2Raw,
  l2Manifest: johnL2ManifestRaw,
  l3Package: johnL3Raw,
  l3Manifest: johnL3ManifestRaw,
  packageManifest: johnPackageManifestRaw,
});

function parseManifest(raw: string): Json {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error("Approved John data: malformed package manifest.");
  }
  return obj(value, "package manifest");
}

function validatePackageManifest(raw: string): Json {
  const manifest = parseManifest(raw);
  if (str(manifest.manifest_schema, "manifest_schema") !== "BRM_L2_L3_JOHN_SLICE_B_MANIFEST" ||
      str(manifest.schema_version, "schema_version") !== "1" ||
      str(manifest.status, "status") !== "SLICE_B_PREPARED" ||
      manifest.not_production_registered !== true) {
    throw new Error("Approved John data: invalid package manifest status.");
  }
  const identity = obj(manifest.package_identity, "package_identity");
  if (str(identity.packageId, "packageId") !== JOHN_APPROVED_ANALYSIS_PACKAGE_IDENTITY.packageId ||
      str(identity.contractVersion, "contractVersion") !== JOHN_APPROVED_ANALYSIS_PACKAGE_IDENTITY.contractVersion ||
      str(identity.sourceWorkCode, "sourceWorkCode") !== JOHN_APPROVED_ANALYSIS_PACKAGE_IDENTITY.sourceWorkCode ||
      str(identity.osisBookCode, "osisBookCode") !== JOHN_APPROVED_ANALYSIS_PACKAGE_IDENTITY.osisBookCode ||
      integer(identity.bookNumber, "bookNumber") !== JOHN_APPROVED_ANALYSIS_PACKAGE_IDENTITY.bookNumber ||
      JSON.stringify(identity.includedChapters) !== JSON.stringify([1, 2, 3])) {
    throw new Error("Approved John data: package manifest identity mismatch.");
  }
  if (!Array.isArray(manifest.source_authority) || manifest.source_authority.length !== 6 ||
      !Array.isArray(manifest.browser_assets) || manifest.browser_assets.length !== 6) {
    throw new Error("Approved John data: wrong manifest source or browser asset count.");
  }

  const authorization = obj(manifest.authorization, "authorization");
  if (authorization.productionRegistrationAuthorized !== false ||
      authorization.nativeKjvPackageAuthorized !== false ||
      authorization.approvedSourceMutationAuthorized !== false ||
      authorization.sliceCAuthorized !== undefined && authorization.sliceCAuthorized !== false) {
    throw new Error("Approved John data: manifest has unauthorized registration or mutation state.");
  }
  const l2Catalog = obj(manifest.l2_catalog_evidence, "l2_catalog_evidence");
  const counts = obj(l2Catalog.chapterStepCounts, "chapterStepCounts");
  if (integer(counts["1"], "chapter 1 count") !== 7 ||
      integer(counts["2"], "chapter 2 count") !== 4 ||
      integer(counts["3"], "chapter 3 count") !== 5 ||
      integer(l2Catalog.totalSteps, "totalSteps") !== 16 ||
      integer(l2Catalog.uniqueRecordIdCount, "uniqueRecordIdCount") !== 16 ||
      integer(l2Catalog.duplicateRecordIdCount, "duplicateRecordIdCount") !== 0 ||
      integer(l2Catalog.duplicateCanonicalAddressCount, "duplicateCanonicalAddressCount") !== 0 ||
      integer(l2Catalog.unresolvedTransformIssueCount, "unresolvedTransformIssueCount") !== 0) {
    throw new Error("Approved John data: wrong L2 catalog evidence counts.");
  }
  const l3Evidence = obj(manifest.l3_evidence, "l3_evidence");
  if (integer(l3Evidence.relationalTraitCount, "relationalTraitCount") !== 14 ||
      integer(l3Evidence.interpretiveHotspotCount, "interpretiveHotspotCount") !== 1 ||
      integer(l3Evidence.uniqueReferencedL2RecordIdCount, "uniqueReferencedL2RecordIdCount") !== 10 ||
      integer(l3Evidence.approvedEmptyRecordIdCount, "approvedEmptyRecordIdCount") !== 6 ||
      integer(l3Evidence.unknownL2ReferenceCount, "unknownL2ReferenceCount") !== 0 ||
      integer(l3Evidence.invalidL3BindingCount, "invalidL3BindingCount") !== 0) {
    throw new Error("Approved John data: wrong L3 evidence counts.");
  }
  const approvedEmpty = arr(l3Evidence.approvedEmptyRecordIds, "approvedEmptyRecordIds")
    .map((value) => str(value, "approved empty Record ID"));
  if (new Set(approvedEmpty).size !== 6 ||
      approvedEmpty.some((id) => !JOHN_APPROVED_EMPTY_RECORD_IDS.includes(id)) ||
      JOHN_APPROVED_EMPTY_RECORD_IDS.some((id) => !approvedEmpty.includes(id))) {
    throw new Error("Approved John data: approved-empty set mismatch.");
  }

  const inventory = arr(l2Catalog.orderedInventory, "orderedInventory");
  if (inventory.length !== 16) throw new Error("Approved John data: wrong ordered inventory length.");
  for (let index = 0; index < inventory.length; index++) {
    const item = obj(inventory[index], `orderedInventory[${index}]`);
    str(item.l2RecordId, "ordered inventory Record ID");
  }
  const cuvsBoundary = obj(manifest.cuvs_kjv_boundary, "cuvs_kjv_boundary");
  if (str(cuvsBoundary.nativeSourceWorkCode, "nativeSourceWorkCode") !== "CUVS" ||
      str(cuvsBoundary.nativeBook, "nativeBook") !== "John" ||
      cuvsBoundary.kjvPackageCreated !== false ||
      cuvsBoundary.kjvProjectionImplemented !== false ||
      cuvsBoundary.nativeKjvEvidenceApproved !== false) {
    throw new Error("Approved John data: invalid CUVS/KJV boundary.");
  }
  validateSourceAuthorityEntries(manifest);
  return manifest;
}

function validateBrowserAssetEntries(manifest: Json): void {
  const assets = arr(manifest.browser_assets, "browser_assets");
  const expectedPaths: Readonly<Record<string, string>> = Object.freeze({
    JOHN_1_L2: "assets/l2-l3-pilot/john-1-3/john-1.l2.json",
    JOHN_2_L2: "assets/l2-l3-pilot/john-1-3/john-2.l2.json",
    JOHN_3_L2: "assets/l2-l3-pilot/john-1-3/john-3.l2.json",
    L2_APPROVAL_MANIFEST: "assets/l2-l3-pilot/john-1-3/l2-approval-manifest.json",
    JOHN_1_3_L3: "assets/l2-l3-pilot/john-1-3/john-1-3.l3.json",
    L3_APPROVAL_MANIFEST: "assets/l2-l3-pilot/john-1-3/l3-approval-manifest.json",
  });
  const expectedHashes: Readonly<Record<string, string>> = Object.freeze({
    JOHN_1_L2: JOHN_APPROVED_ANALYSIS_PACKAGE_ASSET_HASHES.l2Artifact1,
    JOHN_2_L2: JOHN_APPROVED_ANALYSIS_PACKAGE_ASSET_HASHES.l2Artifact2,
    JOHN_3_L2: JOHN_APPROVED_ANALYSIS_PACKAGE_ASSET_HASHES.l2Artifact3,
    L2_APPROVAL_MANIFEST: JOHN_APPROVED_ANALYSIS_PACKAGE_ASSET_HASHES.l2Manifest,
    JOHN_1_3_L3: JOHN_APPROVED_ANALYSIS_PACKAGE_ASSET_HASHES.l3Package,
    L3_APPROVAL_MANIFEST: JOHN_APPROVED_ANALYSIS_PACKAGE_ASSET_HASHES.l3Manifest,
  });
  const expectedSizes: Readonly<Record<string, number>> = Object.freeze({
    JOHN_1_L2: 30986,
    JOHN_2_L2: 20503,
    JOHN_3_L2: 24325,
    L2_APPROVAL_MANIFEST: 3691,
    JOHN_1_3_L3: 18958,
    L3_APPROVAL_MANIFEST: 4579,
  });
  const roles = new Set<string>();
  for (const raw of assets) {
    const asset = obj(raw, "browser asset");
    const role = str(asset.role, "browser asset role");
    if (roles.has(role) || !Object.hasOwn(expectedPaths, role)) {
      throw new Error("Approved John data: duplicate or unexpected browser asset role.");
    }
    roles.add(role);
    if (str(asset.repositoryRelativePath, "browser asset path") !== expectedPaths[role] ||
        str(asset.copyMode, "copyMode") !== "EXACT_BYTE_COPY" ||
        str(asset.sha256, "browser asset sha256") !== expectedHashes[role] ||
        integer(asset.byteLength, "browser asset byteLength") !== expectedSizes[role]) {
      throw new Error("Approved John data: browser asset path mismatch.");
    }
  }
  if (roles.size !== 6) throw new Error("Approved John data: incomplete browser asset inventory.");
}

function validateSourceAuthorityEntries(manifest: Json): void {
  const expected: Readonly<Record<string, readonly [string, number, string]>> = Object.freeze({
    JOHN_1_L2: [
      "docs/pilots/active/l2-l3-john-1-3/l2-output/john-1.l2.json",
      30986,
      JOHN_APPROVED_ANALYSIS_PACKAGE_ASSET_HASHES.l2Artifact1,
    ] as const,
    JOHN_2_L2: [
      "docs/pilots/active/l2-l3-john-1-3/l2-output/john-2.l2.json",
      20503,
      JOHN_APPROVED_ANALYSIS_PACKAGE_ASSET_HASHES.l2Artifact2,
    ] as const,
    JOHN_3_L2: [
      "docs/pilots/active/l2-l3-john-1-3/l2-output/john-3.l2.json",
      24325,
      JOHN_APPROVED_ANALYSIS_PACKAGE_ASSET_HASHES.l2Artifact3,
    ] as const,
    L2_APPROVAL_MANIFEST: [
      "docs/pilots/active/l2-l3-john-1-3/l2-approval-manifest.json",
      3691,
      JOHN_APPROVED_ANALYSIS_PACKAGE_ASSET_HASHES.l2Manifest,
    ] as const,
    JOHN_1_3_L3: [
      "docs/pilots/active/l2-l3-john-1-3/l3-output/john-1-3.l3.json",
      18958,
      JOHN_APPROVED_ANALYSIS_PACKAGE_ASSET_HASHES.l3Package,
    ] as const,
    L3_APPROVAL_MANIFEST: [
      "docs/pilots/active/l2-l3-john-1-3/l3-approval-manifest.json",
      4579,
      JOHN_APPROVED_ANALYSIS_PACKAGE_ASSET_HASHES.l3Manifest,
    ] as const,
  });
  const sources = arr(manifest.source_authority, "source_authority");
  const roles = new Set<string>();
  for (const raw of sources) {
    const source = obj(raw, "source authority");
    const role = str(source.role, "source authority role");
    if (!Object.hasOwn(expected, role) || roles.has(role)) {
      throw new Error("Approved John data: duplicate or unexpected source authority role.");
    }
    roles.add(role);
    const [path, byteLength, sha256] = expected[role]!;
    if (str(source.repositoryRelativePath, "source authority path") !== path ||
        integer(source.byteLength, "source authority byteLength") !== byteLength ||
        str(source.sha256, "source authority sha256") !== sha256) {
      throw new Error("Approved John data: source authority identity mismatch.");
    }
  }
  if (roles.size !== 6) throw new Error("Approved John data: incomplete source authority inventory.");
}

function validateCatalogAgainstManifest(
  manifest: Json,
  capability: JohnL2L3PilotCapability,
): void {
  const l2Catalog = obj(manifest.l2_catalog_evidence, "l2_catalog_evidence");
  const inventory = arr(l2Catalog.orderedInventory, "orderedInventory");
  if (inventory.length !== capability.approvedStepCatalog.entries.length) {
    throw new Error("Approved John data: manifest/catalog Step count mismatch.");
  }
  for (let index = 0; index < inventory.length; index++) {
    const item = obj(inventory[index], `orderedInventory[${index}]`);
    const entry = capability.approvedStepCatalog.entries[index]!;
    if (str(item.l2RecordId, "manifest Record ID") !== entry.l2RecordId ||
        integer(item.chapter, "manifest chapter") !== entry.chapter ||
        integer(item.stepOrder, "manifest stepOrder") !== entry.stepOrder ||
        integer(item.startVerse, "manifest startVerse") !== entry.startVerse ||
        integer(item.endVerse, "manifest endVerse") !== entry.endVerse ||
        str(item.canonicalRange, "manifest canonicalRange") !==
          `John ${entry.chapter}:${entry.startVerse}-${entry.endVerse}`) {
      throw new Error("Approved John data: manifest/catalog ordered inventory mismatch.");
    }
  }
}

async function verifyAssets(raw: JohnL2L3RawAssets): Promise<void> {
  const sha = new WebCryptoSha256Provider();
  const encoder = new TextEncoder();
  const assets: ReadonlyArray<readonly [keyof typeof JOHN_APPROVED_ANALYSIS_PACKAGE_ASSET_HASHES, string]> =
    Object.freeze([
      ["l2Artifact1", raw.l2Artifact1],
      ["l2Artifact2", raw.l2Artifact2],
      ["l2Artifact3", raw.l2Artifact3],
      ["l2Manifest", raw.l2Manifest],
      ["l3Package", raw.l3Package],
      ["l3Manifest", raw.l3Manifest],
      ["packageManifest", raw.packageManifest],
    ]);
  for (const [key, text] of assets) {
    const actual = await sha.digest(encoder.encode(text));
    if (actual !== JOHN_APPROVED_ANALYSIS_PACKAGE_ASSET_HASHES[key]) {
      throw new Error(`Approved John asset integrity verification failed: ${key}.`);
    }
  }
}

function parseJson(raw: string, what: string): Json {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error(`Approved John data: malformed JSON in ${what}.`);
  }
  return obj(value, what);
}

function buildCapability(raw: JohnL2L3RawAssets): JohnL2L3PilotCapability {
  const l2Manifest = parseJson(raw.l2Manifest, "L2 approval manifest");
  if (str(l2Manifest.manifest_type, "L2 manifest_type") !== "BRM_L2_APPROVAL_MANIFEST" ||
      str(l2Manifest.status, "L2 status") !== "APPROVED_FOR_L3_INPUT" ||
      str(l2Manifest.pilot_id, "L2 pilot_id") !== "BRM-L2-L3-JOHN-1-3-PILOT-01" ||
      str(l2Manifest.work_code, "L2 work_code") !== "CUVS" ||
      str(l2Manifest.book, "L2 book") !== "John" ||
      JSON.stringify(l2Manifest.chapters) !== JSON.stringify([1, 2, 3])) {
    throw new Error("Approved John data: invalid L2 approval manifest.");
  }
  const l2Artifacts = [
    parseJson(raw.l2Artifact1, "John 1 L2"),
    parseJson(raw.l2Artifact2, "John 2 L2"),
    parseJson(raw.l2Artifact3, "John 3 L2"),
  ];
  const l3Manifest = parseJson(raw.l3Manifest, "L3 approval manifest");
  if (str(l3Manifest.manifest_type, "L3 manifest_type") !== "BRM_L3_APPROVAL_MANIFEST" ||
      str(l3Manifest.status, "L3 status") !== "APPROVED" ||
      str(l3Manifest.pilot_id, "L3 pilot_id") !== "BRM-L2-L3-JOHN-1-3-PILOT-01") {
    throw new Error("Approved John data: invalid L3 approval manifest.");
  }
  const l3Provenance = obj(l3Manifest.provenance, "L3 provenance");
  const approvedL2Input = obj(l3Provenance.l2_approval_manifest, "L3 l2_approval_manifest");
  if (str(approvedL2Input.sha256, "L3 l2 approval manifest sha256") !==
      JOHN_APPROVED_ANALYSIS_PACKAGE_ASSET_HASHES.l2Manifest) {
    throw new Error("Approved John data: L3 package is not bound to the approved L2 manifest.");
  }
  const l3Package = parseJson(raw.l3Package, "John 1-3 L3 package");
  if (str(l3Package.input_l2_admission_status, "L3 admission status") !== "ADMITTED_EXACT") {
    throw new Error("Approved John data: L3 package did not admit the approved L2 exactly.");
  }
  const passage = obj(l3Package.passage_address, "L3 passage_address");
  if (str(passage.work_code, "L3 work_code") !== "CUVS" ||
      str(passage.book_code, "L3 book_code") !== "John" ||
      JSON.stringify(passage.chapters) !== JSON.stringify([1, 2, 3])) {
    throw new Error("Approved John data: L3 passage address mismatch.");
  }

  const entries: ApprovedAnalysisStepIdentity[] = [];
  const models = new Map<string, L2StepObservationReadModel>();
  const addressKeys = new Set<string>();
  const recordIds = new Set<string>();
  const chapterCounts = new Map<number, number>([[1, 0], [2, 0], [3, 0]]);
  for (const artifact of l2Artifacts) {
    const identity = obj(artifact.identity, "L2 identity");
    const rawIdentity = obj(identity.raw_instance_identity, "L2 raw identity");
    if (str(rawIdentity.work_code, "L2 work_code") !== "CUVS" ||
        str(rawIdentity.book_code, "L2 book_code") !== "John") {
      throw new Error("Approved John data: unexpected L2 Work or Book identity.");
    }
    const chapter = integer(rawIdentity.chapter, "L2 chapter");
    if (chapter < 1 || chapter > 3) throw new Error("Approved John data: unsupported L2 chapter.");
    const steps = arr(artifact.steps, `John ${chapter} L2 Steps`);
    chapterCounts.set(chapter, steps.length);
    for (const rawStep of steps) {
      const step = obj(rawStep, "L2 Step");
      const stepIdentity = obj(step.identity, "L2 Step identity");
      const recordId = str(stepIdentity.record_id, "L2 Record ID");
      if (recordIds.has(recordId)) throw new Error("Approved John data: duplicate L2 Record ID.");
      recordIds.add(recordId);
      const address = obj(step.address, "L2 address");
      const addressChapter = obj(address.chapter, "L2 address chapter");
      if (str(addressChapter.work_code, "L2 address work") !== "CUVS" ||
          str(addressChapter.book_code, "L2 address book") !== "John" ||
          integer(addressChapter.chapter, "L2 address chapter") !== chapter) {
        throw new Error("Approved John data: mismatched L2 address.");
      }
      const parsed = obj(address.source_range_parsed, "L2 source_range_parsed");
      if (str(parsed.book_code, "L2 range book") !== "John" ||
          integer(parsed.start_chapter, "L2 start chapter") !== chapter ||
          integer(parsed.end_chapter, "L2 end chapter") !== chapter) {
        throw new Error("Approved John data: mismatched L2 range.");
      }
      const startVerse = integer(parsed.start_verse, "L2 start verse");
      const endVerse = integer(parsed.end_verse, "L2 end verse");
      if (endVerse < startVerse) throw new Error("Approved John data: invalid L2 verse range.");
      const observation = obj(step.observation, "L2 observation");
      const stepOrder = integer(observation.step_order, "L2 step_order");
      const transform = obj(step.transform, "L2 transform");
      if (str(transform.status, "L2 transform status") !== "complete" ||
          arr(transform.issues, "L2 transform issues").length !== 0) {
        throw new Error("Approved John data: unresolved L2 transform issue.");
      }
      const addressKey = `CUVS|John|${chapter}|${stepOrder}|${startVerse}|${endVerse}`;
      if (addressKeys.has(addressKey)) throw new Error("Approved John data: duplicate canonical Step address.");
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
  if (entries.length !== 16 ||
      chapterCounts.get(1) !== 7 ||
      chapterCounts.get(2) !== 4 ||
      chapterCounts.get(3) !== 5) {
    throw new Error("Approved John data: wrong chapter Step counts.");
  }

  const catalog = createApprovedAnalysisStepCatalog({
    identity: JOHN_APPROVED_ANALYSIS_PACKAGE_IDENTITY,
    entries,
  });
  const actorLabels = new Map<string, string>();
  for (const rawActor of arr(l3Package.actor_registry, "L3 actor_registry")) {
    const actor = obj(rawActor, "L3 actor");
    actorLabels.set(str(actor.actor_id, "L3 actor_id"), str(actor.label, "L3 actor label"));
  }
  const relationshipMap = new Map<string, L3RelationshipReadModel[]>();
  const hotspotMap = new Map<string, L3HotspotReadModel[]>();
  for (const rawTrait of arr(l3Package.relational_traits, "L3 relational_traits")) {
    const trait = obj(rawTrait, "L3 trait");
    const traitId = str(trait.trait_id, "L3 trait_id");
    for (const rawRecordId of arr(trait.l2_record_ids, "L3 trait l2_record_ids")) {
      const recordId = str(rawRecordId, "L3 trait Record ID");
      if (!catalog.findByL2RecordId(recordId)) {
        throw new Error("Approved John data: L3 relationship is bound to an unknown L2 record.");
      }
      const actorId = str(trait.actor_id, "L3 actor_id");
      const relationship: L3RelationshipReadModel = Object.freeze({
        traitId,
        actorId,
        actorLabel: actorLabels.get(actorId) ?? actorId,
        dimension: coded(str(trait.dimension, "L3 dimension"), DIMENSION_LABELS),
        value: coded(str(trait.value, "L3 value"), VALUE_LABELS),
        polarity: coded(str(trait.polarity, "L3 polarity"), POLARITY_LABELS),
        evidenceLevel: coded(str(trait.evidence_level, "L3 evidence_level"), EVIDENCE_LABELS),
        assertionBasis: coded(str(trait.assertion_basis, "L3 assertion_basis"), BASIS_LABELS),
        confidence: coded(str(trait.confidence, "L3 confidence"), CONFIDENCE_LABELS),
        provenanceClass: str(trait.provenance_class, "L3 provenance_class"),
        decisionLane: str(trait.decision_lane, "L3 decision_lane"),
        explanation: str(trait.reasoning_note, "L3 reasoning_note"),
        supportingRanges: Object.freeze([str(trait.source_range, "L3 source_range")]),
      });
      relationshipMap.set(recordId, [...(relationshipMap.get(recordId) ?? []), relationship]);
    }
  }
  for (const rawHotspot of arr(l3Package.interpretive_hotspots, "L3 interpretive_hotspots")) {
    const hotspot = obj(rawHotspot, "L3 hotspot");
    const hotspotId = str(hotspot.hotspot_id, "L3 hotspot_id");
    for (const rawRecordId of arr(hotspot.l2_record_ids, "L3 hotspot l2_record_ids")) {
      const recordId = str(rawRecordId, "L3 hotspot Record ID");
      if (!catalog.findByL2RecordId(recordId)) {
        throw new Error("Approved John data: L3 hotspot is bound to an unknown L2 record.");
      }
      hotspotMap.set(recordId, [
        ...(hotspotMap.get(recordId) ?? []),
        Object.freeze({
          hotspotId,
          resolutionStatus: str(hotspot.resolution_status, "L3 hotspot resolution_status"),
        }),
      ]);
    }
  }

  const l2: L2ObservationReadRepository = {
    async readStep(input) {
      if (input.workCode !== "CUVS" || input.bookCode !== "John") return null;
      const entry = catalog.entries.find((candidate) =>
        candidate.chapter === input.chapter && candidate.stepOrder === input.stepOrder);
      if (!entry) return null;
      return models.get(`CUVS|John|${entry.chapter}|${entry.stepOrder}|${entry.startVerse}|${entry.endVerse}`) ?? null;
    },
  };
  const l3: L3RelationshipReadRepository = {
    async readForL2Record(input) {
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

export function createBrowserJohnApprovedAnalysisPackage(
  assets: JohnL2L3RawAssets = BUNDLED_ASSETS,
) {
  let capability: JohnL2L3PilotCapability | null = null;
  let packageValue: ApprovedAnalysisPackage | null = null;
  let registry: ApprovedAnalysisPackageRegistry = createApprovedAnalysisPackageRegistry([], {
    getStatus: () => runtimeState,
    applicabilityScope: Object.freeze({
      native: Object.freeze([Object.freeze({
        sourceWorkCode: "CUVS",
        osisBookCode: "John",
        chapterRange: Object.freeze({ startChapter: 1, endChapter: 3 }),
      })]),
      projected: Object.freeze([]),
    }),
    getStatusForScope: (input) => {
      if (input.targetWorkCode) return null;
      return input.sourceWorkCode === "CUVS" && input.osisBookCode === "John"
        ? runtimeState
        : null;
    },
  });
  let runtimeState: "LOADING" | "READY" | "FAILED" = "LOADING";
  let loading: Promise<JohnL2L3PilotCapability | null> | null = null;

  const load = () => (loading ??= (async () => {
    try {
      await verifyAssets(assets);
      const manifest = validatePackageManifest(assets.packageManifest);
      validateBrowserAssetEntries(manifest);
      const nextCapability = buildCapability(assets);
      validateCatalogAgainstManifest(manifest, nextCapability);
      const nextPackage = await createApprovedAnalysisPackage({
        identity: JOHN_APPROVED_ANALYSIS_PACKAGE_IDENTITY,
        chapterRange: Object.freeze({ startChapter: 1, endChapter: 3 }),
        stepCatalog: nextCapability.approvedStepCatalog,
        l2: nextCapability.l2,
        l3: nextCapability.l3,
        approvedEmptyRecordIds: JOHN_APPROVED_EMPTY_RECORD_IDS,
        runtimeStatus: "READY",
      });
      capability = nextCapability;
      packageValue = nextPackage;
      registry.replacePackages([nextPackage]);
      runtimeState = "READY";
      return nextCapability;
    } catch {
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
  const l2: L2ObservationReadRepository = {
    async readStep(input) {
      const loaded = await load();
      return loaded ? loaded.l2.readStep(input) : null;
    },
  };
  const l3: L3RelationshipReadRepository = {
    async readForL2Record(input) {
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
  };
  const publicCapability: JohnL2L3PilotCapability = Object.freeze({
    get approvedStepCatalog() {
      return capability?.approvedStepCatalog ?? emptyCatalog;
    },
    appliesTo(address: PilotStepAddress) {
      return capability?.appliesTo(address) ?? false;
    },
    l2,
    l3,
  });
  return Object.freeze({
    capability: publicCapability,
    get registry() { return registry; },
    get packageValue() { return packageValue; },
    getState: () => runtimeState,
  });
}

export function createBrowserJohnApprovedAnalysisPackageLoader(
  assets: JohnL2L3RawAssets = BUNDLED_ASSETS,
): ApprovedAnalysisPackageLoader {
  return Object.freeze({
    applicabilityScope: Object.freeze({
      native: Object.freeze([Object.freeze({
        sourceWorkCode: "CUVS",
        osisBookCode: "John",
        chapterRange: Object.freeze({ startChapter: 1, endChapter: 3 }),
      })]),
      projected: Object.freeze([]),
    }),
    async load() {
      const runtime = createBrowserJohnApprovedAnalysisPackage(assets);
      await runtime.capability.l2.readStep({
        workCode: "CUVS",
        bookCode: "John",
        chapter: 1,
        stepOrder: 1,
      });
      return runtime.packageValue;
    },
  });
}
