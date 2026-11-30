/// <reference types="node" />
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateL2ObservationEnvelope } from "../../src/core/fingerprint/l2/validateL2ObservationEnvelope.js";
import type { L2ChapterEnvelope } from "../../src/core/fingerprint/l2/l2ObservationTypes.js";
import {
  buildCandidateArtifactSet,
  CANDIDATE_DIR,
  CANDIDATE_PACKAGE_ID,
  CONTRACT_VERSION,
  jsonBytes,
  strictByteArraysEqual,
} from "./generateJohn46Candidates.js";

export const APPROVED_DIR = "assets/l2-l3-pilot/john-4-6";
export const APPROVED_MANIFEST_NAME = "l2-approval-manifest.json";
export const APPROVED_PACKAGE_ID = CANDIDATE_PACKAGE_ID;
export const OWNER_DECISION = "APPROVE_REVISED_L2_BATCH";
export const OWNER_REVIEW_COMMIT = "7e085b62814c6deccfd87037e733baa2c188d6f5";
export const CANDIDATE_GENERATION_COMMIT = "78e20910182162637704698a6bd9a0e9e8e6a007";
export const STRICT_IDENTITY_COMMIT = "5fe2a82b6a11fb0c8f5ccc90146f902efc4f5b02";

export const APPROVED_OUTPUT_ALLOWLIST = Object.freeze([
  "john-4.l2.json",
  "john-5.l2.json",
  "john-6.l2.json",
  APPROVED_MANIFEST_NAME,
]);

export interface John46L2ApprovalCheckOptions {
  readonly john13Dir?: string;
  readonly productionSourceRoot?: string;
  readonly repositoryRoot?: string;
}

export const CANDIDATE_EXPECTED = Object.freeze({
  "john-4.l2.candidate.json": Object.freeze({
    sha256: "c41b8ff42c86cb4e2cf48decd541c448a44f40f07743ab534d78eb78f039ebb4",
    byteLength: 21948,
  }),
  "john-5.l2.candidate.json": Object.freeze({
    sha256: "40a1b90370ba674b8044a521a7fe4a37aa9ec70bf4df4e22f405d4be5f40b930",
    byteLength: 18895,
  }),
  "john-6.l2.candidate.json": Object.freeze({
    sha256: "1680417ff211031c79b1462eb2769dca5eaf24f108a68cdb47a626ea8843c6d4",
    byteLength: 28521,
  }),
  "l2-candidate-manifest.json": Object.freeze({
    sha256: "f926af02ab6e9edab2f764479a929d17a588f26062d16c547064752dbe3b2f46",
    byteLength: 3405,
  }),
});

export const SOURCE_EXPECTED = Object.freeze({
  path: "local-input/bible/sources/CUVS/CUVS.txt",
  sha256: "55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3",
  byteLength: 3159350,
});

export const APPROVED_MATRIX = Object.freeze({
  4: Object.freeze([[1, 3], [4, 15], [16, 26], [27, 38], [39, 42], [43, 54]]),
  5: Object.freeze([[1, 9], [10, 15], [16, 18], [19, 30], [31, 47]]),
  6: Object.freeze([[1, 15], [16, 21], [22, 27], [28, 40], [41, 51], [52, 59], [60, 66], [67, 71]]),
});

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
export const REPOSITORY_ROOT = resolve(SCRIPT_DIR, "..", "..");

function sha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function setApprovalState(value: L2ChapterEnvelope): L2ChapterEnvelope {
  const approved = cloneJson(value) as unknown as Record<string, unknown>;
  const provenance = approved.provenance as Record<string, unknown>;
  const provenanceRaw = provenance.raw_provenance as Record<string, unknown>;
  provenanceRaw.candidateStatus = "APPROVED_AS_L2";
  provenanceRaw.ownerReviewStatus = "APPROVED";
  provenanceRaw.sourceAuthority = "OWNER_APPROVED_L2";
  provenanceRaw.l2Approved = true;
  provenanceRaw.l3GenerationAuthorized = false;
  provenanceRaw.productionRegistrationAuthorized = false;
  provenanceRaw.userFacingProductExposureAuthorized = false;

  const chapterExtensions = approved.extensions as Record<string, unknown>;
  const chapterRaw = chapterExtensions.raw_provenance as Record<string, unknown>;
  chapterRaw.candidateStatus = "APPROVED_AS_L2";
  chapterRaw.ownerReviewStatus = "APPROVED";
  chapterRaw.l2Approved = true;
  chapterRaw.l3GenerationAuthorized = false;
  chapterRaw.productionRegistrationAuthorized = false;
  chapterRaw.userFacingProductExposureAuthorized = false;

  for (const rawStep of approved.steps as readonly Record<string, unknown>[]) {
    const extensions = rawStep.extensions as Record<string, unknown>;
    const raw = extensions.raw_provenance as Record<string, unknown>;
    raw.candidateStatus = "APPROVED_AS_L2";
    raw.reviewStatus = "APPROVED";
    raw.l2Approved = true;
    raw.l3GenerationAuthorized = false;
    raw.productionRegistrationAuthorized = false;
    raw.userFacingProductExposureAuthorized = false;
    const rawExtensions = extensions.raw_extensions as Record<string, unknown>;
    rawExtensions.candidateStatus = "APPROVED_AS_L2";
    rawExtensions.reviewStatus = "APPROVED";
  }
  return approved as unknown as L2ChapterEnvelope;
}

function candidateArtifactName(chapter: 4 | 5 | 6): string {
  return `john-${chapter}.l2.candidate.json`;
}

function approvedArtifactName(chapter: 4 | 5 | 6): string {
  return `john-${chapter}.l2.json`;
}

export async function verifyCandidateIdentity(outputDir: string): Promise<void> {
  for (const [name, expected] of Object.entries(CANDIDATE_EXPECTED)) {
    let bytes: Uint8Array;
    try {
      bytes = new Uint8Array(await readFile(join(outputDir, name)));
    } catch {
      throw new Error(`JOHN_4_6_L2_APPROVAL_CANDIDATE_IDENTITY_MISMATCH: missing ${name}`);
    }
    if (bytes.byteLength !== expected.byteLength || sha256Hex(bytes) !== expected.sha256) {
      throw new Error(`JOHN_4_6_L2_APPROVAL_CANDIDATE_IDENTITY_MISMATCH: ${name}`);
    }
  }
  const candidateSet = await buildCandidateArtifactSet();
  const candidateManifest = JSON.parse(await readFile(join(outputDir, "l2-candidate-manifest.json"), "utf8")) as Record<string, unknown>;
  if (candidateManifest.orderedCandidateRecordIds === undefined) {
    throw new Error("JOHN_4_6_L2_APPROVAL_CANDIDATE_IDENTITY_MISMATCH");
  }
  for (const chapter of [4, 5, 6] as const) {
    const artifact = (candidateSet as unknown as Record<string, unknown>)[`chapter${chapter}`] as L2ChapterEnvelope;
    validateL2ObservationEnvelope(artifact);
  }
}

function stripApprovalMetadata(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripApprovalMetadata);
  if (!isRecord(value)) return value;
  const result: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value)) {
    if (
      key === "candidateStatus" ||
      key === "ownerReviewStatus" ||
      key === "reviewStatus" ||
      key === "l2Approved" ||
      key === "l3GenerationAuthorized" ||
      key === "productionRegistrationAuthorized" ||
      key === "userFacingProductExposureAuthorized" ||
      key === "sourceAuthority"
    ) continue;
    result[key] = stripApprovalMetadata(child);
  }
  return result;
}

export function assertCandidateToApprovedEquality(candidate: L2ChapterEnvelope, approved: L2ChapterEnvelope): void {
  if (!strictByteArraysEqual(
    new TextEncoder().encode(JSON.stringify(stripApprovalMetadata(candidate))),
    new TextEncoder().encode(JSON.stringify(stripApprovalMetadata(approved))),
  )) {
    throw new Error("JOHN_4_6_L2_APPROVAL_CONTENT_DRIFT");
  }
}

export function assertApprovedMatrix(artifact: L2ChapterEnvelope): void {
  const chapter = artifact.address.chapter as 4 | 5 | 6;
  const actual = artifact.steps.map((step) => {
    const range = step.address.source_range_parsed;
    return [range.start_verse, range.end_verse] as const;
  }).map(([start, end]) => [start, end]);
  const expected = APPROVED_MATRIX[chapter].map(([start, end]) => [start, end]);
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error("JOHN_4_6_L2_APPROVAL_CONTENT_DRIFT");
  }
}

export async function buildApprovedArtifactSet(): Promise<{
  readonly chapter4: L2ChapterEnvelope;
  readonly chapter5: L2ChapterEnvelope;
  readonly chapter6: L2ChapterEnvelope;
  readonly manifest: Record<string, unknown>;
}> {
  const candidateSet = await buildCandidateArtifactSet();
  const candidate4 = candidateSet.chapter4;
  const candidate5 = candidateSet.chapter5;
  const candidate6 = candidateSet.chapter6;
  const chapter4 = setApprovalState(candidate4);
  const chapter5 = setApprovalState(candidate5);
  const chapter6 = setApprovalState(candidate6);
  validateL2ObservationEnvelope(chapter4);
  validateL2ObservationEnvelope(chapter5);
  validateL2ObservationEnvelope(chapter6);
  assertApprovedMatrix(chapter4);
  assertApprovedMatrix(chapter5);
  assertApprovedMatrix(chapter6);
  assertCandidateToApprovedEquality(candidate4, chapter4);
  assertCandidateToApprovedEquality(candidate5, chapter5);
  assertCandidateToApprovedEquality(candidate6, chapter6);

  const artifacts = [
    ["john-4.l2.json", chapter4],
    ["john-5.l2.json", chapter5],
    ["john-6.l2.json", chapter6],
  ] as const;
  const orderedRecordIds = [...chapter4.steps, ...chapter5.steps, ...chapter6.steps]
    .map((step) => step.identity.record_id);
  const uniqueRecordIds = new Set(orderedRecordIds);
  if (uniqueRecordIds.size !== 19) throw new Error("JOHN_4_6_L2_APPROVAL_CONTENT_DRIFT");

  const approvedArtifactEntries = artifacts.map(([filename, artifact]) => {
    const bytes = jsonBytes(artifact);
    return {
      label: `John ${artifact.address.chapter}`,
      filename,
      chapter: artifact.address.chapter,
      byteLength: bytes.byteLength,
      sha256: sha256Hex(bytes),
      stepCount: artifact.steps.length,
      recordIdCount: artifact.steps.length,
    };
  });
  const manifest = {
    manifestType: "BRM_L2_APPROVAL_MANIFEST",
    status: "APPROVED_AS_L2",
    approvalIdentity: "BRM-JOHN-4-6-L2-APPROVAL-V1",
    packageCandidateIdentity: APPROVED_PACKAGE_ID,
    contractVersion: CONTRACT_VERSION,
    l2Contract: "brm.l2.observation.v0.2.1",
    ownerDecision: OWNER_DECISION,
    ownerReviewStatus: "APPROVED",
    nativeScope: "CUVS / John / Chapters 4-6",
    workCode: "CUVS",
    book: "John",
    chapterRange: [4, 5, 6],
    source: {
      path: SOURCE_EXPECTED.path,
      sha256: SOURCE_EXPECTED.sha256,
      byteLength: SOURCE_EXPECTED.byteLength,
    },
    approvedArtifacts: approvedArtifactEntries,
    chapterStepCounts: { "4": 6, "5": 5, "6": 8 },
    totalStepCount: 19,
    orderedApprovedRecordIds: orderedRecordIds,
    schemaValidationStatus: "PASS",
    candidateToApprovedSemanticEquality: "PASS",
    deterministicRepeatRunStatus: "PASS",
    reviewedCandidateCommit: CANDIDATE_GENERATION_COMMIT,
    strictIdentityFollowUpCommit: STRICT_IDENTITY_COMMIT,
    boundaryRevisionCommit: OWNER_REVIEW_COMMIT,
    l2ApprovalCommitBaseline: OWNER_REVIEW_COMMIT,
    l3GenerationAuthorized: false,
    productionRegistrationAuthorized: false,
    userFacingProductExposureAuthorized: false,
    l2Approved: true,
  };
  return Object.freeze({ chapter4, chapter5, chapter6, manifest });
}

export async function prepareApproved(outputDir: string): Promise<{
  readonly hashes: Readonly<Record<string, string>>;
  readonly byteLengths: Readonly<Record<string, number>>;
}> {
  await mkdir(outputDir, { recursive: true });
  const first = await buildApprovedArtifactSet();
  const second = await buildApprovedArtifactSet();
  const firstJson = {
    "john-4.l2.json": jsonBytes(first.chapter4),
    "john-5.l2.json": jsonBytes(first.chapter5),
    "john-6.l2.json": jsonBytes(first.chapter6),
  } as const;
  const firstManifestBytes = jsonBytes(first.manifest);
  const secondManifestBytes = jsonBytes(second.manifest);
  if (!strictByteArraysEqual(firstManifestBytes, secondManifestBytes)) {
    throw new Error("JOHN_4_6_L2_APPROVAL_NONDETERMINISTIC");
  }
  for (const name of Object.keys(firstJson) as (keyof typeof firstJson)[]) {
    if (!strictByteArraysEqual(firstJson[name], jsonBytes((({ "john-4.l2.json": second.chapter4, "john-5.l2.json": second.chapter5, "john-6.l2.json": second.chapter6 }) as Record<string, L2ChapterEnvelope>)[name]))) {
      throw new Error("JOHN_4_6_L2_APPROVAL_NONDETERMINISTIC");
    }
  }

  const hashes: Record<string, string> = {};
  const byteLengths: Record<string, number> = {};
  for (const name of Object.keys(firstJson) as (keyof typeof firstJson)[]) {
    await writeFile(join(outputDir, name), firstJson[name]);
    hashes[name] = sha256Hex(firstJson[name]);
    byteLengths[name] = firstJson[name].byteLength;
  }
  await writeFile(join(outputDir, APPROVED_MANIFEST_NAME), firstManifestBytes);
  hashes[APPROVED_MANIFEST_NAME] = sha256Hex(firstManifestBytes);
  byteLengths[APPROVED_MANIFEST_NAME] = firstManifestBytes.byteLength;
  return Object.freeze({ hashes: Object.freeze(hashes), byteLengths: Object.freeze(byteLengths) });
}

async function assertApprovedDirectoryAllowlist(outputDir: string): Promise<void> {
  let entries: readonly import("node:fs").Dirent[];
  try {
    entries = await readdir(outputDir, { withFileTypes: true });
  } catch {
    throw new Error("JOHN_4_6_L2_APPROVAL_MISSING_OUTPUT");
  }
  for (const entry of entries) {
    if (!APPROVED_OUTPUT_ALLOWLIST.includes(entry.name)) {
      throw new Error(`JOHN_4_6_L2_APPROVAL_UNEXPECTED_OUTPUT: ${entry.name}`);
    }
  }
}

function collectRecordIds(artifact: unknown): readonly string[] {
  if (!isRecord(artifact) || !Array.isArray(artifact.steps)) return [];
  const ids: string[] = [];
  for (const step of artifact.steps) {
    if (!isRecord(step) || !isRecord(step.identity)) continue;
    if (typeof step.identity.record_id === "string") ids.push(step.identity.record_id);
  }
  return ids;
}

export async function assertNoJohn13RecordIdCollision(
  john13Dir: string,
  approvedIds: readonly string[],
): Promise<void> {
  const approved = new Set(approvedIds);
  for (const filename of ["john-1.l2.json", "john-2.l2.json", "john-3.l2.json"]) {
    let artifact: unknown;
    try {
      artifact = JSON.parse(await readFile(join(john13Dir, filename), "utf8"));
    } catch {
      throw new Error(`JOHN_4_6_L2_APPROVAL_JOHN_1_3_RECORD_ID_COLLISION: missing ${filename}`);
    }
    for (const recordId of collectRecordIds(artifact)) {
      if (approved.has(recordId)) {
        throw new Error(`JOHN_4_6_L2_APPROVAL_JOHN_1_3_RECORD_ID_COLLISION: ${recordId}`);
      }
    }
  }
}

async function assertNoUnauthorizedL3State(
  outputDir: string,
  candidateDir: string,
  repositoryRoot: string,
): Promise<void> {
  const directories = [
    outputDir,
    candidateDir,
    join(repositoryRoot, "assets", "l2-l3-pilot", "john-4-6"),
    join(repositoryRoot, "assets", "l2-l3-pilot", "john-4-6-candidate"),
  ];
  const prohibitedNames = [
    /john-4-6.*\.l3(?:\.json)?$/u,
    /^john-4-6.*l3.*manifest\.json$/u,
    /^l3-candidate-manifest\.json$/u,
    /^l3-approval-manifest\.json$/u,
    /^approved-analysis-package\.manifest\.json$/u,
  ];
  const visited = new Set<string>();
  const visit = async (directory: string): Promise<void> => {
    if (visited.has(directory)) return;
    visited.add(directory);
    let entries: readonly import("node:fs").Dirent[];
    try {
      entries = await readdir(directory, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) {
        await visit(path);
        continue;
      }
      if (prohibitedNames.some((pattern) => pattern.test(entry.name))) {
        throw new Error(`JOHN_4_6_L2_APPROVAL_UNAUTHORIZED_L3_STATE: ${entry.name}`);
      }
      if (!entry.name.toLowerCase().endsWith(".json")) continue;
      let text: string;
      try {
        text = await readFile(path, "utf8");
      } catch {
        continue;
      }
      if (/"l3GenerationAuthorized"\s*:\s*true\b/u.test(text)) {
        throw new Error(`JOHN_4_6_L2_APPROVAL_UNAUTHORIZED_L3_STATE: ${entry.name}`);
      }
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        continue;
      }
      const stack: unknown[] = [parsed];
      while (stack.length > 0) {
        const value = stack.pop();
        if (Array.isArray(value)) {
          stack.push(...value);
        } else if (isRecord(value)) {
          if (value.l3GenerationAuthorized === true) {
            throw new Error(`JOHN_4_6_L2_APPROVAL_UNAUTHORIZED_L3_STATE: ${entry.name}`);
          }
          stack.push(...Object.values(value));
        }
      }
    }
  };
  for (const directory of directories) await visit(directory);
}

async function assertNoProductionRegistration(
  productionSourceRoot: string,
): Promise<void> {
  const textFiles: { readonly path: string; readonly text: string }[] = [];
  const visit = async (directory: string): Promise<void> => {
    let entries: readonly import("node:fs").Dirent[];
    try {
      entries = await readdir(directory, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) {
        await visit(path);
      } else if (/\.(?:ts|tsx|js|jsx|json)$/u.test(entry.name)) {
        try {
          textFiles.push({ path, text: await readFile(path, "utf8") });
        } catch {
          // An unreadable production source file is reported only through the source boundary, not as missing data.
        }
      }
    }
  };
  await visit(productionSourceRoot);
  for (const file of textFiles) {
    const compact = file.text.replace(/\s+/gu, "");
    if (
      file.text.includes("brm.analysis.cuvs.john.4-6") ||
      file.text.includes("assets/l2-l3-pilot/john-4-6") ||
      /john-[456]\.l2\.json/u.test(file.text)
    ) {
      throw new Error(`JOHN_4_6_L2_APPROVAL_UNAUTHORIZED_PRODUCTION_REGISTRATION: ${file.path}`);
    }
    if (
      /"sourceWorkCode"\s*:\s*"CUVS"/iu.test(compact) &&
      /"osisBookCode"\s*:\s*"John"/iu.test(compact) &&
      (
        compact.includes('"chapterRange":[4,5,6]') ||
        compact.includes('"chapters":[4,5,6]') ||
        /(?:chapterRange|chapters)"?:\[4,5,6\]/iu.test(compact)
      )
    ) {
      throw new Error(`JOHN_4_6_L2_APPROVAL_UNAUTHORIZED_PRODUCTION_REGISTRATION: ${file.path}`);
    }
  }
}

export async function checkApproved(
  outputDir: string,
  candidateDir: string = join(REPOSITORY_ROOT, CANDIDATE_DIR),
  options: John46L2ApprovalCheckOptions = {},
): Promise<{
  readonly hashes: Readonly<Record<string, string>>;
  readonly byteLengths: Readonly<Record<string, number>>;
}> {
  await assertApprovedDirectoryAllowlist(outputDir);
  const repositoryRoot = options.repositoryRoot ?? REPOSITORY_ROOT;
  await assertNoUnauthorizedL3State(outputDir, candidateDir, repositoryRoot);
  await assertNoProductionRegistration(
    options.productionSourceRoot ?? join(repositoryRoot, "src"),
  );
  await verifyCandidateIdentity(candidateDir);
  const generated = await buildApprovedArtifactSet();
  await assertNoJohn13RecordIdCollision(
    options.john13Dir ?? join(repositoryRoot, "assets", "l2-l3-pilot", "john-1-3"),
    [...generated.chapter4.steps, ...generated.chapter5.steps, ...generated.chapter6.steps]
      .map((step) => step.identity.record_id),
  );
  const names = ["john-4.l2.json", "john-5.l2.json", "john-6.l2.json", APPROVED_MANIFEST_NAME] as const;
  const expected: Record<string, Uint8Array> = {
    "john-4.l2.json": jsonBytes(generated.chapter4),
    "john-5.l2.json": jsonBytes(generated.chapter5),
    "john-6.l2.json": jsonBytes(generated.chapter6),
    [APPROVED_MANIFEST_NAME]: jsonBytes(generated.manifest),
  };
  const hashes: Record<string, string> = {};
  const byteLengths: Record<string, number> = {};
  for (const name of names) {
    let actual: Uint8Array;
    try {
      actual = new Uint8Array(await readFile(join(outputDir, name)));
    } catch {
      throw new Error(`JOHN_4_6_L2_APPROVAL_MISSING_OUTPUT: ${name}`);
    }
    if (!strictByteArraysEqual(actual, expected[name])) {
      throw new Error(`JOHN_4_6_L2_APPROVAL_SAVED_OUTPUT_DIFFERS: ${name}`);
    }
    hashes[name] = sha256Hex(actual);
    byteLengths[name] = actual.byteLength;
  }
  return Object.freeze({ hashes: Object.freeze(hashes), byteLengths: Object.freeze(byteLengths) });
}

const isMain = process.argv[1] &&
  resolve(process.argv[1]).replace(/\\/gu, "/") === fileURLToPath(import.meta.url).replace(/\\/gu, "/");
if (isMain) {
  const checkOnly = process.argv.includes("--check");
  const outputDir = join(REPOSITORY_ROOT, APPROVED_DIR);
  try {
    const candidateDir = join(REPOSITORY_ROOT, CANDIDATE_DIR);
    await verifyCandidateIdentity(candidateDir);
    const result = checkOnly
      ? await checkApproved(outputDir, candidateDir)
      : await prepareApproved(outputDir);
    for (const name of Object.keys(result.hashes).sort()) {
      console.log(`${name} ${result.hashes[name]} (${result.byteLengths[name]} bytes)`);
    }
    console.log(checkOnly ? "JOHN_4_6_L2_APPROVAL_CHECK_PASS" : "JOHN_4_6_L2_APPROVAL_PASS");
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
