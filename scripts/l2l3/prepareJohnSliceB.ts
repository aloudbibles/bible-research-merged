/// <reference types="node" />
import { createHash } from "node:crypto";
import { lstat, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const PACKAGE_ID = "brm.analysis.cuvs.john.1-3";
export const CONTRACT_VERSION = "V1";
export const MANIFEST_SCHEMA = "BRM_L2_L3_JOHN_SLICE_B_MANIFEST";
export const MANIFEST_VERSION = "1";
export const GENERATOR_PATH = "scripts/l2l3/prepareJohnSliceB.ts";
export const GENERATOR_VERSION = "BRM-JOHN-SLICE-B-V1";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
export const REPOSITORY_ROOT = resolve(SCRIPT_DIR, "..", "..");
export const JOHN_SOURCE_DIR = join(REPOSITORY_ROOT, "docs", "pilots", "active", "l2-l3-john-1-3");
export const JOHN_ASSET_DIR = join(REPOSITORY_ROOT, "assets", "l2-l3-pilot", "john-1-3");
export const MANIFEST_NAME = "approved-analysis-package.manifest.json";

const SOURCE_SPECS = Object.freeze([
  ["john1L2", "l2-output/john-1.l2.json", "john-1.l2.json", "JOHN_1_L2", "8e1bf6b66b1a77e8a539699eafd960f8e64ea1d02e5f03c013e366bd91fbc1ae"],
  ["john2L2", "l2-output/john-2.l2.json", "john-2.l2.json", "JOHN_2_L2", "f503fc93ce4080acf4088565b13ae8f81dc803d76f725d12429cbcbdaf78a9ae"],
  ["john3L2", "l2-output/john-3.l2.json", "john-3.l2.json", "JOHN_3_L2", "9d823e02a931ba8442a31e3bf0489ced591fbd75cd4cae83988786fd9f0b55c3"],
  ["l2Manifest", "l2-approval-manifest.json", "l2-approval-manifest.json", "L2_APPROVAL_MANIFEST", "224593e195a19e8123f5cf258b09f71639e342711a87990ac4f10db53fc817d6"],
  ["johnL3", "l3-output/john-1-3.l3.json", "john-1-3.l3.json", "JOHN_1_3_L3", "2c75fb366ed2d9d193d0c61a7ab13371685fc184d12bc980a1e3326eeb57bc5d"],
  ["l3Manifest", "l3-approval-manifest.json", "l3-approval-manifest.json", "L3_APPROVAL_MANIFEST", "5b570a7b1314eeb0d9542aff3834b746f0e086ecba9d7dc2c39be27abe650bc6"],
] as const);

export const APPROVED_EMPTY_IDS = Object.freeze([
  "sha256:2bca25a8fe2445010700a5e7d5f5503869f3a014ebf32c432d283f009f847739",
  "sha256:665453b79946e9500b6c6d4b91f1a3ac917334e87ca0cffc0dc261e7a4656ff8",
  "sha256:00468aff553b6c272863fdbcdf189945b4971180953dcb5a2578772ccde83ed9",
  "sha256:100491b92124cb2b8e9615af576d34b48cf37bf214674a874a6a58cc7feda9f4",
  "sha256:c9eaf436ff582e1bc8300c0fdbc2a96ef2ed5d30fb640219970ee4d8f0860845",
  "sha256:2985cf85356e9b7cb577939e62a1f1204f5d1e6cd90f8fe910d6cecc5b3915a5",
]);

type JsonRecord = Record<string, unknown>;

export interface JohnSource {
  readonly role: string;
  readonly sourceRelativePath: string;
  readonly assetName: string;
  readonly frozenSha256: string;
  readonly byteLength: number;
  readonly sha256: string;
  readonly bytes: Uint8Array;
}

export interface JohnStepInventory {
  readonly l2RecordId: string;
  readonly chapter: number;
  readonly stepOrder: number;
  readonly startVerse: number;
  readonly endVerse: number;
  readonly canonicalRange: string;
}

export interface JohnSummary {
  readonly chapterStepCounts: Readonly<Record<"1" | "2" | "3", number>>;
  readonly totalSteps: number;
  readonly uniqueRecordIds: number;
  readonly duplicateRecordIds: number;
  readonly duplicateCanonicalAddresses: number;
  readonly unresolvedTransformIssues: number;
  readonly relationalTraits: number;
  readonly interpretiveHotspots: number;
  readonly referencedUniqueRecordIds: number;
  readonly approvedEmptyRecordIds: readonly string[];
  readonly unknownL2ReferenceCount: number;
  readonly invalidL3BindingCount: number;
  readonly hotspotId: string;
  readonly hotspotL2RecordId: string;
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`JOHN_SLICE_B_INVALID: ${message}`);
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function record(value: unknown, label: string): JsonRecord {
  assert(isRecord(value), `${label} must be an object.`);
  return value;
}

function array(value: unknown, label: string): readonly unknown[] {
  assert(Array.isArray(value), `${label} must be an array.`);
  return value;
}

function string(value: unknown, label: string): string {
  assert(typeof value === "string" && value.length > 0, `${label} must be a non-empty string.`);
  return value;
}

function integer(value: unknown, label: string, min: number, max: number): number {
  assert(Number.isSafeInteger(value) && Number(value) >= min && Number(value) <= max,
    `${label} must be an integer from ${min} through ${max}.`);
  return Number(value);
}

export function sha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export function parseJson(bytes: Uint8Array, label: string): JsonRecord {
  let value: unknown;
  try {
    value = JSON.parse(Buffer.from(bytes).toString("utf8"));
  } catch (error) {
    throw new Error(`JOHN_SLICE_B_INVALID: malformed JSON in ${label}: ${error instanceof Error ? error.message : "parse failure"}`);
  }
  return record(value, label);
}

export async function readFrozenSources(sourceDir: string = JOHN_SOURCE_DIR): Promise<readonly JohnSource[]> {
  const result: JohnSource[] = [];
  for (const [, sourceRelativePath, assetName, role, frozenSha256] of SOURCE_SPECS) {
    const absolutePath = resolve(sourceDir, sourceRelativePath);
    const repositoryRelativePath = `docs/pilots/active/l2-l3-john-1-3/${sourceRelativePath.replace(/\\/gu, "/")}`;
    const inside = relative(resolve(sourceDir), absolutePath).replace(/\\/gu, "/");
    assert(inside && !inside.startsWith("../") && inside !== "..", `source path escapes John evidence: ${sourceRelativePath}`);
    let info;
    try {
      info = await lstat(absolutePath);
    } catch {
      throw new Error(`JOHN_SLICE_B_INVALID: missing source artifact ${repositoryRelativePath}`);
    }
    assert(info.isFile() && !info.isSymbolicLink(), `source artifact is not a regular file: ${repositoryRelativePath}`);
    const bytes = await readFile(absolutePath);
    const sha256 = sha256Hex(bytes);
    assert(sha256 === frozenSha256,
      `source hash mismatch ${repositoryRelativePath}: expected ${frozenSha256}, actual ${sha256}`);
    parseJson(bytes, repositoryRelativePath);
    result.push(Object.freeze({
      role,
      sourceRelativePath: repositoryRelativePath,
      assetName,
      frozenSha256,
      byteLength: bytes.byteLength,
      sha256,
      bytes,
    }));
  }
  return Object.freeze(result);
}

export function validateAndSummarize(sources: readonly JohnSource[]): {
  readonly summary: JohnSummary;
  readonly inventory: readonly JohnStepInventory[];
  readonly l2Artifacts: readonly JsonRecord[];
  readonly l3Package: JsonRecord;
} {
  assert(sources.length === 6, "expected exactly six authoritative sources.");
  const byRole = new Map(sources.map((source) => [source.role, source]));
  const l2Artifacts: JsonRecord[] = [];
  for (const role of ["JOHN_1_L2", "JOHN_2_L2", "JOHN_3_L2"]) {
    const source = byRole.get(role);
    assert(source, `missing ${role}.`);
    l2Artifacts.push(parseJson(source.bytes, source.sourceRelativePath));
  }
  const l3Source = byRole.get("JOHN_1_3_L3");
  assert(l3Source, "missing JOHN_1_3_L3.");
  const l3Package = parseJson(l3Source.bytes, l3Source.sourceRelativePath);

  const inventory: JohnStepInventory[] = [];
  const recordIds = new Set<string>();
  const duplicateRecordIds = new Set<string>();
  const addresses = new Set<string>();
  const duplicateAddresses = new Set<string>();
  const counts: Record<"1" | "2" | "3", number> = { "1": 0, "2": 0, "3": 0 };
  let unresolvedTransformIssues = 0;

  for (const artifact of l2Artifacts) {
    const identity = record(artifact.identity, "L2 identity");
    const rawIdentity = record(identity.raw_instance_identity, "L2 raw identity");
    assert(string(rawIdentity.work_code, "L2 work_code") === "CUVS", "L2 work is not CUVS.");
    assert(string(rawIdentity.book_code, "L2 book_code") === "John", "L2 book is not John.");
    const chapter = integer(rawIdentity.chapter, "L2 chapter", 1, 3);
    const steps = array(artifact.steps, `John ${chapter} Steps`);
    counts[String(chapter) as "1" | "2" | "3"] = steps.length;
    for (const rawStep of steps) {
      const step = record(rawStep, "L2 Step");
      const stepIdentity = record(step.identity, "L2 Step identity");
      const recordId = string(stepIdentity.record_id, "L2 Record ID");
      if (recordIds.has(recordId)) duplicateRecordIds.add(recordId);
      recordIds.add(recordId);
      const address = record(step.address, "L2 address");
      const addressChapter = record(address.chapter, "L2 address chapter");
      assert(string(addressChapter.work_code, "L2 address work") === "CUVS", "L2 address work mismatch.");
      assert(string(addressChapter.book_code, "L2 address book") === "John", "L2 address book mismatch.");
      assert(integer(addressChapter.chapter, "L2 address chapter", 1, 3) === chapter, "L2 address Chapter mismatch.");
      const parsed = record(address.source_range_parsed, "L2 source_range_parsed");
      assert(string(parsed.book_code, "L2 range book") === "John", "L2 range book mismatch.");
      assert(integer(parsed.start_chapter, "L2 start chapter", 1, 3) === chapter, "L2 start Chapter mismatch.");
      assert(integer(parsed.end_chapter, "L2 end chapter", 1, 3) === chapter, "L2 end Chapter mismatch.");
      const startVerse = integer(parsed.start_verse, "L2 start verse", 1, 999);
      const endVerse = integer(parsed.end_verse, "L2 end verse", 1, 999);
      assert(endVerse >= startVerse, "L2 range end precedes start.");
      const observation = record(step.observation, "L2 observation");
      const stepOrder = integer(observation.step_order, "L2 step_order", 1, 999);
      const transform = record(step.transform, "L2 transform");
      if (string(transform.status, "L2 transform status") !== "complete") unresolvedTransformIssues++;
      if (transform.issues !== undefined) {
        unresolvedTransformIssues += array(transform.issues, "L2 transform issues").length;
      }
      const addressKey = `CUVS|John|${chapter}|${stepOrder}|${startVerse}|${endVerse}`;
      if (addresses.has(addressKey)) duplicateAddresses.add(addressKey);
      addresses.add(addressKey);
      inventory.push(Object.freeze({
        l2RecordId: recordId,
        chapter,
        stepOrder,
        startVerse,
        endVerse,
        canonicalRange: `John ${chapter}:${startVerse}-${endVerse}`,
      }));
    }
  }

  assert(JSON.stringify(counts) === JSON.stringify({ "1": 7, "2": 4, "3": 5 }),
    "John Chapter Step counts differ: expected 7/4/5.");
  assert(duplicateRecordIds.size === 0, "duplicate L2 Record IDs found.");
  assert(recordIds.size === 16, "expected 16 unique L2 Record IDs.");
  assert(duplicateAddresses.size === 0, "duplicate canonical Step addresses found.");
  assert(unresolvedTransformIssues === 0, "unresolved L2 transform issues found.");

  const passage = record(l3Package.passage_address, "L3 passage_address");
  assert(string(passage.work_code, "L3 work_code") === "CUVS", "L3 work is not CUVS.");
  assert(string(passage.book_code, "L3 book_code") === "John", "L3 book is not John.");
  assert(JSON.stringify(passage.chapters) === JSON.stringify([1, 2, 3]),
    "L3 Chapter coverage must be exactly [1,2,3].");
  const traits = array(l3Package.relational_traits, "L3 relational_traits");
  const hotspots = array(l3Package.interpretive_hotspots, "L3 interpretive_hotspots");
  assert(traits.length === 14, "expected 14 relational traits.");
  assert(hotspots.length === 1, "expected exactly one interpretive hotspot.");

  const referenced = new Set<string>();
  let unknownReferences = 0;
  let invalidBindings = 0;
  for (const rawObject of [...traits, ...hotspots]) {
    const object = record(rawObject, "L3 binding object");
    const ids = array(object.l2_record_ids, "L3 l2_record_ids");
    if (ids.length === 0) invalidBindings++;
    for (const rawId of ids) {
      const id = string(rawId, "L3 L2 Record ID");
      if (!recordIds.has(id)) unknownReferences++;
      else referenced.add(id);
    }
  }
  assert(unknownReferences === 0, "L3 references unknown L2 IDs.");
  assert(invalidBindings === 0, "L3 objects have invalid L2 bindings.");
  assert(referenced.size === 10, "expected 10 unique referenced L2 IDs.");
  const approvedEmpty = [...recordIds].filter((id) => !referenced.has(id)).sort();
  assert(JSON.stringify(approvedEmpty) === JSON.stringify([...APPROVED_EMPTY_IDS].sort()),
    "approved-empty L2 inventory mismatch.");

  const hotspot = record(hotspots[0], "L3 hotspot");
  const hotspotId = string(hotspot.hotspot_id, "L3 hotspot_id");
  const hotspotIds = array(hotspot.l2_record_ids, "L3 hotspot L2 IDs");
  assert(hotspotIds.length === 1, "John hotspot must bind exactly one L2 record.");
  const hotspotL2RecordId = string(hotspotIds[0], "L3 hotspot L2 Record ID");
  assert(hotspotId === "hotspot:j3s1-nicodemus-reference", "unexpected hotspot identity.");
  assert(hotspotL2RecordId === "sha256:035eb63f0a226ea0a7fb1dd73bacabba2c4e1c4a3d47d7e53098407442514cac",
    "unexpected hotspot L2 binding.");

  inventory.sort((a, b) => a.chapter - b.chapter || a.stepOrder - b.stepOrder);
  return Object.freeze({
    summary: Object.freeze({
      chapterStepCounts: Object.freeze(counts),
      totalSteps: inventory.length,
      uniqueRecordIds: recordIds.size,
      duplicateRecordIds: duplicateRecordIds.size,
      duplicateCanonicalAddresses: duplicateAddresses.size,
      unresolvedTransformIssues,
      relationalTraits: traits.length,
      interpretiveHotspots: hotspots.length,
      referencedUniqueRecordIds: referenced.size,
      approvedEmptyRecordIds: Object.freeze(approvedEmpty),
      unknownL2ReferenceCount: unknownReferences,
      invalidL3BindingCount: invalidBindings,
      hotspotId,
      hotspotL2RecordId,
    }),
    inventory: Object.freeze(inventory),
    l2Artifacts: Object.freeze(l2Artifacts),
    l3Package,
  });
}

export function buildManifest(sources: readonly JohnSource[]): JsonRecord {
  const verified = validateAndSummarize(sources);
  const manifest: JsonRecord = {
    manifest_schema: MANIFEST_SCHEMA,
    schema_version: MANIFEST_VERSION,
    status: "SLICE_B_PREPARED",
    not_production_registered: true,
    package_identity: {
      packageId: PACKAGE_ID,
      contractVersion: CONTRACT_VERSION,
      sourceWorkCode: "CUVS",
      osisBookCode: "John",
      bookNumber: 43,
      includedChapters: [1, 2, 3],
    },
    source_authority: sources.map((source) => ({
      role: source.role,
      repositoryRelativePath: source.sourceRelativePath,
      byteLength: source.byteLength,
      sha256: source.sha256,
    })),
    browser_assets: sources.map((source) => ({
      repositoryRelativePath: `assets/l2-l3-pilot/john-1-3/${source.assetName}`,
      role: source.role,
      sourcePath: source.sourceRelativePath,
      byteLength: source.byteLength,
      sha256: source.sha256,
      copyMode: "EXACT_BYTE_COPY",
    })),
    l2_catalog_evidence: {
      chapterStepCounts: verified.summary.chapterStepCounts,
      totalSteps: verified.summary.totalSteps,
      orderedInventory: verified.inventory,
      uniqueRecordIdCount: verified.summary.uniqueRecordIds,
      duplicateRecordIdCount: verified.summary.duplicateRecordIds,
      duplicateCanonicalAddressCount: verified.summary.duplicateCanonicalAddresses,
      unresolvedTransformIssueCount: verified.summary.unresolvedTransformIssues,
    },
    l3_evidence: {
      relationalTraitCount: verified.summary.relationalTraits,
      interpretiveHotspotCount: verified.summary.interpretiveHotspots,
      uniqueReferencedL2RecordIdCount: verified.summary.referencedUniqueRecordIds,
      approvedEmptyRecordIdCount: verified.summary.approvedEmptyRecordIds.length,
      approvedEmptyRecordIds: verified.summary.approvedEmptyRecordIds,
      unknownL2ReferenceCount: verified.summary.unknownL2ReferenceCount,
      invalidL3BindingCount: verified.summary.invalidL3BindingCount,
      hotspot: {
        hotspotId: verified.summary.hotspotId,
        l2RecordId: verified.summary.hotspotL2RecordId,
      },
    },
    generation_evidence: {
      generatorPath: GENERATOR_PATH,
      generatorContractVersion: GENERATOR_VERSION,
      ordering: "SOURCE_ROLE_ORDER_THEN_CHAPTER_STEP_ORDER",
      copyMode: "EXACT_BYTE_COPY",
      timestampIncluded: false,
      sourceToOutputMapping: sources.map((source) => ({
        sourcePath: source.sourceRelativePath,
        assetPath: `assets/l2-l3-pilot/john-1-3/${source.assetName}`,
      })),
    },
    authorization: {
      governingOwnerDecisionPath: "docs/architecture/BRM-JOHN-1-3-GENERIC-PACKAGE-OWNER-DECISION-V1.md",
      sliceBAuthorized: true,
      sliceCAuthorized: false,
      developmentTestRegistryWiringAuthorized: false,
      productionRegistrationAuthorized: false,
      userFacingProductExposureAuthorized: false,
      nativeKjvPackageAuthorized: false,
      approvedSourceMutationAuthorized: false,
      status: "CANDIDATE_NOT_REGISTERED",
    },
    cuvs_kjv_boundary: {
      nativeSourceWorkCode: "CUVS",
      nativeBook: "John",
      nativeChapters: [1, 2, 3],
      kjvPackageCreated: false,
      kjvProjectionImplemented: false,
      nativeKjvEvidenceApproved: false,
    },
  };
  validateManifest(manifest);
  return manifest;
}

export function validateManifest(manifest: unknown): asserts manifest is JsonRecord {
  const value = record(manifest, "manifest");
  assert(value.manifest_schema === MANIFEST_SCHEMA, "wrong manifest schema.");
  assert(value.schema_version === MANIFEST_VERSION, "wrong manifest schema version.");
  assert(value.status === "SLICE_B_PREPARED", "wrong manifest status.");
  assert(value.not_production_registered === true, "manifest must not claim production registration.");
  const identity = record(value.package_identity, "package_identity");
  assert(identity.packageId === PACKAGE_ID, "wrong packageId.");
  assert(identity.contractVersion === CONTRACT_VERSION, "wrong contractVersion.");
  assert(identity.sourceWorkCode === "CUVS", "wrong source Work.");
  assert(identity.osisBookCode === "John", "wrong OSIS Book.");
  assert(identity.bookNumber === 43, "wrong canonical Book number.");
  assert(JSON.stringify(identity.includedChapters) === JSON.stringify([1, 2, 3]),
    "wrong Chapter scope.");
  const authorization = record(value.authorization, "authorization");
  assert(authorization.sliceBAuthorized === true, "Slice B must be authorized.");
  assert(authorization.sliceCAuthorized === false, "Slice C must remain unauthorized.");
  assert(authorization.productionRegistrationAuthorized === false, "production registration must remain unauthorized.");
  assert(authorization.nativeKjvPackageAuthorized === false, "native KJV must remain unauthorized.");
  assert(authorization.approvedSourceMutationAuthorized === false, "source mutation must remain unauthorized.");
  assert(array(value.source_authority, "source_authority").length === 6, "source authority count mismatch.");
  assert(array(value.browser_assets, "browser_assets").length === 6, "browser asset count mismatch.");
  const l2 = record(value.l2_catalog_evidence, "l2_catalog_evidence");
  assert(l2.totalSteps === 16, "Step count mismatch.");
  assert(l2.uniqueRecordIdCount === 16, "unique Record-ID count mismatch.");
  assert(l2.duplicateRecordIdCount === 0, "duplicate Record-ID count mismatch.");
  assert(l2.duplicateCanonicalAddressCount === 0, "duplicate address count mismatch.");
  assert(l2.unresolvedTransformIssueCount === 0, "transform issue count mismatch.");
  const l3 = record(value.l3_evidence, "l3_evidence");
  assert(l3.relationalTraitCount === 14, "trait count mismatch.");
  assert(l3.interpretiveHotspotCount === 1, "hotspot count mismatch.");
  assert(l3.uniqueReferencedL2RecordIdCount === 10, "referenced ID count mismatch.");
  assert(l3.approvedEmptyRecordIdCount === 6, "approved-empty count mismatch.");
  assert(l3.unknownL2ReferenceCount === 0, "unknown L3 reference count mismatch.");
  assert(l3.invalidL3BindingCount === 0, "invalid L3 binding count mismatch.");
  const empty = array(l3.approvedEmptyRecordIds, "approvedEmptyRecordIds").map((id) => string(id, "approved-empty ID")).sort();
  assert(JSON.stringify(empty) === JSON.stringify([...APPROVED_EMPTY_IDS].sort()),
    "manifest approved-empty inventory mismatch.");
}

export function manifestBytes(manifest: JsonRecord): Uint8Array {
  return new TextEncoder().encode(`${JSON.stringify(manifest, null, 2)}\n`);
}

export function assetNames(): readonly string[] {
  return Object.freeze([
    "john-1.l2.json",
    "john-2.l2.json",
    "john-3.l2.json",
    "l2-approval-manifest.json",
    "john-1-3.l3.json",
    "l3-approval-manifest.json",
    MANIFEST_NAME,
  ]);
}

async function checkAssetDirectory(assetDir: string): Promise<void> {
  const info = await lstat(assetDir).catch((error: unknown) => {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return undefined;
    throw error;
  });
  if (info) assert(info.isDirectory() && !info.isSymbolicLink(), "published asset target is not a directory.");
}

export async function prepare(options?: {
  readonly root?: string;
  readonly sourceDir?: string;
  readonly assetDir?: string;
}): Promise<{ readonly manifest: JsonRecord; readonly hashes: Readonly<Record<string, string>> }> {
  const root = options?.root ?? REPOSITORY_ROOT;
  const sourceDir = options?.sourceDir ?? join(root, "docs", "pilots", "active", "l2-l3-john-1-3");
  const assetDir = options?.assetDir ?? join(root, "assets", "l2-l3-pilot", "john-1-3");
  await checkAssetDirectory(assetDir);
  const sources = await readFrozenSources(sourceDir);
  const manifest = buildManifest(sources);
  const encodedManifest = manifestBytes(manifest);

  await mkdir(dirname(assetDir), { recursive: true });
  const staging = await mkdtemp(join(dirname(assetDir), ".john-1-3-slice-b-"));
  let previous: string | undefined;
  try {
    for (const source of sources) {
      await writeFile(join(staging, source.assetName), source.bytes);
    }
    await writeFile(join(staging, MANIFEST_NAME), encodedManifest);

    const stagedNames = (await readdir(staging)).sort();
    assert(stagedNames.join("|") === [...assetNames()].sort().join("|"),
      "staging directory contains missing or unexpected assets.");

    let assetInfo;
    try {
      assetInfo = await lstat(assetDir);
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === "ENOENT") assetInfo = undefined;
      else throw error;
    }
    if (assetInfo) {
      assert(assetInfo.isDirectory() && !assetInfo.isSymbolicLink(), "published asset target is not a directory.");
      previous = await mkdtemp(join(dirname(assetDir), ".john-1-3-slice-b-old-"));
      await rm(previous, { recursive: true, force: true });
      await rename(assetDir, previous);
    }
    try {
      await rename(staging, assetDir);
    } catch (error) {
      if (previous) await rename(previous, assetDir);
      throw error;
    }
    if (previous) await rm(previous, { recursive: true, force: true });
  } catch (error) {
    await rm(staging, { recursive: true, force: true }).catch(() => undefined);
    throw error;
  }

  const hashes: Record<string, string> = {};
  for (const name of assetNames()) {
    const bytes = await readFile(join(assetDir, name));
    hashes[name] = sha256Hex(bytes);
  }
  return Object.freeze({ manifest, hashes: Object.freeze(hashes) });
}

export async function check(options?: {
  readonly root?: string;
  readonly sourceDir?: string;
  readonly assetDir?: string;
}): Promise<{ readonly manifest: JsonRecord; readonly hashes: Readonly<Record<string, string>> }> {
  const root = options?.root ?? REPOSITORY_ROOT;
  const sourceDir = options?.sourceDir ?? join(root, "docs", "pilots", "active", "l2-l3-john-1-3");
  const assetDir = options?.assetDir ?? join(root, "assets", "l2-l3-pilot", "john-1-3");
  const sources = await readFrozenSources(sourceDir);
  const expectedManifest = buildManifest(sources);
  await checkAssetDirectory(assetDir);
  const info = await lstat(assetDir);
  assert(info.isDirectory() && !info.isSymbolicLink(), "published asset target is missing or not a directory.");
  assert((await readdir(assetDir)).sort().join("|") === [...assetNames()].sort().join("|"),
    "published asset directory has missing or unexpected files.");

  const hashes: Record<string, string> = {};
  for (const source of sources) {
    const output = await readFile(join(assetDir, source.assetName));
    assert(output.equals(Buffer.from(source.bytes)),
      `published asset differs from source: ${source.assetName}`);
    hashes[source.assetName] = sha256Hex(output);
  }
  const rawManifest = await readFile(join(assetDir, MANIFEST_NAME));
  const manifest = parseJson(rawManifest, MANIFEST_NAME);
  validateManifest(manifest);
  assert(Buffer.from(manifestBytes(manifest)).equals(rawManifest),
    "committed manifest is not canonical deterministic JSON.");
  assert(JSON.stringify(manifest) === JSON.stringify(expectedManifest),
    "committed manifest differs from deterministic recomputation.");
  hashes[MANIFEST_NAME] = sha256Hex(rawManifest);
  return Object.freeze({ manifest, hashes: Object.freeze(hashes) });
}

async function main(): Promise<void> {
  const args = process.argv.slice(2).filter((argument) => argument !== "--");
  const checkOnly = process.argv.includes("--check");
  if (args.length > (checkOnly ? 1 : 0) || (args.some((argument) => argument !== "--check"))) {
    throw new Error("JOHN_SLICE_B_INVALID: unsupported arguments.");
  }
  const result = checkOnly ? await check() : await prepare();
  process.stdout.write(`${checkOnly ? "JOHN_SLICE_B_CHECK_PASS" : "JOHN_SLICE_B_PREPARE_PASS"}\n`);
  for (const [name, hash] of Object.entries(result.hashes)) {
    process.stdout.write(`${name} ${hash}\n`);
  }
}

const invoked = process.argv[1]
  ? resolve(process.argv[1]).replace(/\\/gu, "/") === fileURLToPath(import.meta.url).replace(/\\/gu, "/")
  : false;
if (invoked) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
