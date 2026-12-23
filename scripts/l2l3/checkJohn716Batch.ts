/// <reference types="node" />
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import { getFingerprintsForPassage } from "../../src/application/fingerprint/getFingerprintsForPassage.js";
import { rfc8785Serialize, sha256Utf8Hex } from "../../src/core/fingerprint/l2/l2Jcs.js";
import { validateL2ObservationEnvelope } from "../../src/core/fingerprint/l2/validateL2ObservationEnvelope.js";
import { SqliteFingerprintRepository } from "../../src/platform/sqlite/SqliteFingerprintRepository.js";
import { initializeNodeSqlJs } from "../bible/initializeNodeSqlJs.js";

const ROOT = resolve(import.meta.dirname, "..", "..");
const OUTPUT_DIR = join(ROOT, "assets", "l2-l3-pilot", "john-7-16-candidate");
const SOURCE_PATH = "local-input/bible/sources/CUVS/CUVS.txt";
const SOURCE_SHA256 = "55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3";
const SOURCE_BYTE_LENGTH = 3159350;
const FINGERPRINT_PATH = "assets/fingerprint/cuvs/brm-fingerprint-cuvs.sqlite";
const FINGERPRINT_SHA256 = "cfa51a982789f14477f7f35ff69951d32a6aae55b414015f9875ebf6be36627f";
const FINGERPRINT_BYTE_LENGTH = 289927168;
const L2_CONTRACT = "brm.l2.observation.v0.2.1";
const L3_CONTRACT = "brm.l3.relational.v0.6.2";
const CANDIDATE_CONTRACT = "brm.l3.candidate-review.v1";
const PACKAGE_ID = "brm.analysis.cuvs.john.7-16";
const PROJECT_ID = "BRM-JOHN-7-16-PRODUCTION-EXTRACTION-V1";

interface NativeStep {
  readonly stepId: string;
  readonly stepLabel: string;
  readonly stepOrder: number;
  readonly sourceRange: string;
  readonly sourceSummary: string;
  readonly actorObservation: string;
  readonly actionObservation: string;
  readonly targetObservation: string;
  readonly resultingStateObservation: string;
  readonly relationOrderObservation: string;
  readonly uncertainty: unknown;
}

interface BatchStep {
  readonly recordId: string;
  readonly chapter: number;
  readonly stepOrder: number;
  readonly stepLabel: string;
  readonly sourceRange: string;
  readonly startVerse: number;
  readonly endVerse: number;
}

function sha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function jsonBytes(value: unknown): Uint8Array {
  return new TextEncoder().encode(`${JSON.stringify(value, null, 2)}\n`);
}

function equalBytes(left: Uint8Array, right: Uint8Array): boolean {
  if (left.byteLength !== right.byteLength) return false;
  for (let index = 0; index < left.byteLength; index += 1) {
    if (left[index] !== right[index]) return false;
  }
  return true;
}

function fail(message: string): never {
  throw new Error(`JOHN_7_16_BATCH_CHECK_BLOCKED: ${message}`);
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) fail(message);
}

function parseRange(sourceRange: string, chapter: number): { startVerse: number; endVerse: number } {
  const match = /^John (\d+):(\d+)(?:-(\d+))?$/u.exec(sourceRange);
  assert(match, `invalid sourceRange ${sourceRange}`);
  assert(Number(match[1]) === chapter, `sourceRange Chapter mismatch ${sourceRange}`);
  const startVerse = Number(match[2]);
  const endVerse = match[3] ? Number(match[3]) : startVerse;
  assert(endVerse >= startVerse, `sourceRange end precedes start ${sourceRange}`);
  return { startVerse, endVerse };
}

async function readJson(path: string): Promise<unknown> {
  const bytes = new Uint8Array(await readFile(path));
  try {
    return JSON.parse(Buffer.from(bytes).toString("utf8"));
  } catch {
    fail(`JSON parse failure ${path}`);
  }
}

function buildExpectedL2(
  chapter: number,
  verseCount: number,
  nativeSteps: readonly NativeStep[],
): Record<string, unknown> {
  const rawChapterIdentity = {
    identity_recipe: "brm.l2.observation.chapter-record-id.v1",
    schema_version: L2_CONTRACT,
    source_id: SOURCE_PATH,
    source_sha256: SOURCE_SHA256,
    source_byte_length: SOURCE_BYTE_LENGTH,
    project_id: PROJECT_ID,
    work_code: "CUVS",
    book_code: "John",
    chapter,
    chapter_line_start: 1,
    chapter_line_end: verseCount,
  } as const;
  const chapterRecordId = `sha256:${sha256Utf8Hex(rfc8785Serialize(rawChapterIdentity))}`;
  const steps: Record<string, unknown>[] = [];
  let nextVerse = 1;
  for (const nativeStep of nativeSteps) {
    const range = parseRange(nativeStep.sourceRange, chapter);
    assert(range.startVerse === nextVerse, `non-contiguous range John ${chapter}`);
    nextVerse = range.endVerse + 1;
    const rawStepIdentity = {
      identity_recipe: "brm.l2.observation.step-record-id.v1",
      schema_version: L2_CONTRACT,
      source_id: SOURCE_PATH,
      source_sha256: SOURCE_SHA256,
      source_byte_length: SOURCE_BYTE_LENGTH,
      project_id: PROJECT_ID,
      work_code: "CUVS",
      book_code: "John",
      chapter,
      chapter_line_start: 1,
      chapter_line_end: verseCount,
      step_line_start: range.startVerse,
      step_line_end: range.endVerse,
      step_order: nativeStep.stepOrder,
    } as const;
    const recordId = `sha256:${sha256Utf8Hex(rfc8785Serialize(rawStepIdentity))}`;
    steps.push({
      identity: {
        record_id: recordId,
        raw_instance_identity: rawStepIdentity,
        semantic_identity: null,
      },
      address: {
        chapter: { work_code: "CUVS", book_code: "John", chapter },
        source_range_raw: nativeStep.sourceRange,
        source_range_parsed: {
          book_code: "John",
          start_chapter: chapter,
          start_verse: range.startVerse,
          end_chapter: chapter,
          end_verse: range.endVerse,
          canonical_label: `John.${chapter}:${range.startVerse}-${range.endVerse}`,
        },
      },
      source_locator: {
        source_id: SOURCE_PATH,
        source_sha256: SOURCE_SHA256,
        parsed_step_span: { line_start: range.startVerse, line_end: range.endVerse },
        raw_path: `$.chapters[${chapter}].verses[${range.startVerse}-${range.endVerse}]`,
      },
      observation: {
        step_label: nativeStep.stepLabel,
        step_order: nativeStep.stepOrder,
        source_summary_raw: nativeStep.sourceSummary,
        actor_observation_raw: nativeStep.actorObservation,
        action_observation_raw: nativeStep.actionObservation,
        target_observation_raw: nativeStep.targetObservation,
        resulting_state_observation_raw: nativeStep.resultingStateObservation,
        relation_order_observation_raw: nativeStep.relationOrderObservation,
      },
      quality: {
        generator_self_check_raw: "PASS | CUVS native Fingerprint range and CUVS source coverage mechanically verified.",
      },
      extensions: {
        raw_provenance: {
          nativeFingerprintStepId: nativeStep.stepId,
          fingerprintSource: FINGERPRINT_PATH,
          fingerprintSha256: FINGERPRINT_SHA256,
          fingerprintByteLength: FINGERPRINT_BYTE_LENGTH,
          productionExtractionStatus: "CANDIDATE_NOT_APPROVED",
          l2Contract: L2_CONTRACT,
          l3GenerationAuthorized: false,
          productionRegistrationAuthorized: false,
        },
        raw_extensions: {},
        unrecognized_fields: [],
      },
      transform: { status: "complete", issues: [] },
    });
  }
  assert(nextVerse === verseCount + 1, `John ${chapter} ranges do not cover all verses`);
  return {
    schema_version: L2_CONTRACT,
    identity: {
      chapter_record_id: chapterRecordId,
      raw_instance_identity: rawChapterIdentity,
      semantic_identity: null,
    },
    provenance: {
      project_id: PROJECT_ID,
      work_code: "CUVS",
      source: { source_id: SOURCE_PATH, sha256: SOURCE_SHA256, byte_length: SOURCE_BYTE_LENGTH },
      parser_profile: {
        family: "FP01_LEGACY",
        version: 1,
        ordinal_mode: "CANONICAL",
        book_aliases: { "约翰福音": "John" },
      },
      inventory_selected_span: { line_start: 1, line_end: verseCount },
      parsed_chapter_span: { line_start: 1, line_end: verseCount },
      raw_provenance: {
        productionExtractionStatus: "CANDIDATE_NOT_APPROVED",
        l2Contract: L2_CONTRACT,
        l3Contract: L3_CONTRACT,
        l3GenerationAuthorized: false,
        productionRegistrationAuthorized: false,
      },
      unrecognized_fields: [],
    },
    address: { work_code: "CUVS", book_code: "John", chapter },
    steps,
    extensions: {
      normalized_chapter_status: "COMPLETED",
      chapter_summary_raw: `Native Fingerprint Chapter ${chapter} contains ${steps.length} ordered Steps; no separate native chapter-summary field was supplied.`,
      pressure_assessment_raw: {
        multi_action_pressure: "NOT_ASSESSED",
        multi_participant_pressure: "NOT_ASSESSED",
        granularity_pressure: "NOT_ASSESSED",
      },
      raw_provenance: {
        productionExtractionStatus: "CANDIDATE_NOT_APPROVED",
      },
    },
    transform: {
      status: "complete",
      issues: [],
      transformer: { name: "BRM_RAW_FINGERPRINT_TO_L2", version: PROJECT_ID },
      ruleset: { name: "BRM_L2_OBSERVATION_NORMALIZATION", version: "V0.2.1" },
      input_contract: { name: "NormalizedFingerprintChapter", version: 1 },
    },
  };
}

function candidateRecordId(category: string, payload: Record<string, unknown>): string {
  return `sha256:${sha256Utf8Hex(rfc8785Serialize({
    candidate_id_recipe: "brm.l3.candidate.record-id.v1",
    package_id: PACKAGE_ID,
    contract_version: "V1",
    l3_contract: L3_CONTRACT,
    category,
    ...payload,
  }))}`;
}

async function main(): Promise<void> {
  const sourceBytes = new Uint8Array(await readFile(join(ROOT, SOURCE_PATH)));
  assert(sourceBytes.byteLength === SOURCE_BYTE_LENGTH, "CUVS source byte length mismatch");
  assert(sha256Hex(sourceBytes) === SOURCE_SHA256, "CUVS source SHA-256 mismatch");
  const fingerprintBytes = new Uint8Array(await readFile(join(ROOT, FINGERPRINT_PATH)));
  assert(fingerprintBytes.byteLength === FINGERPRINT_BYTE_LENGTH, "CUVS Fingerprint byte length mismatch");
  assert(sha256Hex(fingerprintBytes) === FINGERPRINT_SHA256, "CUVS Fingerprint SHA-256 mismatch");

  await initializeNodeSqlJs();
  const wasmBinary = new Uint8Array(await readFile(join(ROOT, "node_modules", "sql.js", "dist", "sql-wasm.wasm")));
  const repository = await SqliteFingerprintRepository.open({ databaseBytes: fingerprintBytes, wasmBinary });
  const nativeByChapter = new Map<number, readonly NativeStep[]>();
  try {
    for (let chapter = 7; chapter <= 16; chapter += 1) {
      const model = await getFingerprintsForPassage(repository, {
        workCode: "CUVS",
        passage: {
          bookCode: "John",
          startChapter: chapter,
          startVerse: 1,
          endChapter: chapter,
          endVerse: Number.MAX_SAFE_INTEGER,
        },
      });
      assert(model.fingerprints.length === 1, `Fingerprint count mismatch John ${chapter}`);
      const revision = model.fingerprints[0]!.revisions[0];
      assert(revision, `missing native revision John ${chapter}`);
      nativeByChapter.set(chapter, [...revision.steps]
        .sort((left, right) => left.stepOrder - right.stepOrder)
        .map((step) => ({
          stepId: step.stepId,
          stepLabel: step.stepLabel,
          stepOrder: step.stepOrder,
          sourceRange: step.sourceRange,
          sourceSummary: step.sourceSummary,
          actorObservation: step.actorObservation,
          actionObservation: step.actionObservation,
          targetObservation: step.targetObservation,
          resultingStateObservation: step.resultingStateObservation,
          relationOrderObservation: step.relationOrderObservation,
          uncertainty: step.uncertainty,
        })));
    }
  } finally {
    await repository.dispose();
  }

  const verseCounts: Record<number, number> = {
    7: 52, 8: 59, 9: 41, 10: 42, 11: 57,
    12: 50, 13: 38, 14: 31, 15: 27, 16: 33,
  };
  const schemaBytes = await readFile(join(ROOT, "src/core/fingerprint/l2/l2ObservationSchemaV021.json"));
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const validate = ajv.compile(JSON.parse(schemaBytes.toString("utf8")));
  const batchSteps: BatchStep[] = [];
  const l2ArtifactInputs: { filename: string; sha256: string; byteLength: number }[] = [];

  for (let chapter = 7; chapter <= 16; chapter += 1) {
    const nativeSteps = nativeByChapter.get(chapter)!;
    assert(nativeSteps.map((step) => step.stepOrder).join(",") ===
      Array.from({ length: nativeSteps.length }, (_, index) => index + 1).join(","),
      `native Step order mismatch John ${chapter}`);
    const expected = buildExpectedL2(chapter, verseCounts[chapter]!, nativeSteps);
    validateL2ObservationEnvelope(expected as never);
    assert(validate(expected), `L2 schema validation failure John ${chapter}: ${JSON.stringify(validate.errors)}`);
    const filename = `john-${chapter}.l2.json`;
    const savedBytes = new Uint8Array(await readFile(join(OUTPUT_DIR, filename)));
    const expectedBytes = jsonBytes(expected);
    assert(equalBytes(savedBytes, expectedBytes), `deterministic L2 regeneration mismatch ${filename}`);
    l2ArtifactInputs.push({ filename, sha256: sha256Hex(savedBytes), byteLength: savedBytes.byteLength });

    const saved = await readJson(join(OUTPUT_DIR, filename)) as any;
    assert(saved.steps.length === nativeSteps.length, `L2 Step count mismatch John ${chapter}`);
    const recordIds = new Set<string>();
    for (let index = 0; index < nativeSteps.length; index += 1) {
      const nativeStep = nativeSteps[index]!;
      const l2Step = saved.steps[index];
      assert(l2Step.observation.step_order === nativeStep.stepOrder, `L2 Step order mismatch John ${chapter}`);
      assert(l2Step.address.source_range_raw === nativeStep.sourceRange, `L2 sourceRange mismatch ${nativeStep.stepId}`);
      assert(l2Step.observation.source_summary_raw === nativeStep.sourceSummary, `L2 sourceSummary mismatch ${nativeStep.stepId}`);
      assert(l2Step.observation.actor_observation_raw === nativeStep.actorObservation, `L2 actor mismatch ${nativeStep.stepId}`);
      assert(l2Step.observation.action_observation_raw === nativeStep.actionObservation, `L2 action mismatch ${nativeStep.stepId}`);
      assert(l2Step.observation.target_observation_raw === nativeStep.targetObservation, `L2 target mismatch ${nativeStep.stepId}`);
      assert(l2Step.observation.resulting_state_observation_raw === nativeStep.resultingStateObservation, `L2 resulting-state mismatch ${nativeStep.stepId}`);
      assert(l2Step.observation.relation_order_observation_raw === nativeStep.relationOrderObservation, `L2 relation mismatch ${nativeStep.stepId}`);
      assert(l2Step.extensions.raw_provenance.nativeFingerprintStepId === nativeStep.stepId, `native Step identity mismatch ${nativeStep.stepId}`);
      assert(!recordIds.has(l2Step.identity.record_id), `duplicate L2 Record ID ${l2Step.identity.record_id}`);
      recordIds.add(l2Step.identity.record_id);
      const range = parseRange(nativeStep.sourceRange, chapter);
      batchSteps.push({
        recordId: l2Step.identity.record_id,
        chapter,
        stepOrder: nativeStep.stepOrder,
        stepLabel: nativeStep.stepLabel,
        sourceRange: nativeStep.sourceRange,
        startVerse: range.startVerse,
        endVerse: range.endVerse,
      });
    }
  }
  assert(batchSteps.length === 62, `processed Step count mismatch ${batchSteps.length}`);

  const relationships: Record<string, unknown>[] = [];
  for (let index = 0; index < batchSteps.length - 1; index += 1) {
    const source = batchSteps[index]!;
    const target = batchSteps[index + 1]!;
    const payload = {
      relationship_type: "NARRATIVE_SEQUENCE",
      direction: "FORWARD",
      source_l2_record_id: source.recordId,
      target_l2_record_id: target.recordId,
    };
    relationships.push({
      candidateId: candidateRecordId("RELATIONSHIP", payload),
      candidateType: "RELATIONSHIP",
      relationshipType: "NARRATIVE_SEQUENCE",
      direction: "FORWARD",
      sourceStepRecordId: source.recordId,
      targetStepRecordId: target.recordId,
      sourceChapter: source.chapter,
      targetChapter: target.chapter,
      sourceRange: source.sourceRange,
      targetRange: target.sourceRange,
      rationale: source.chapter === target.chapter
        ? "The source and target are consecutive native CUVS Fingerprint Steps in the same canonical Chapter."
        : "The final native CUVS Fingerprint Step of one Chapter is followed by the first native Fingerprint Step of the next canonical Chapter.",
      evidenceRefs: [source.recordId, target.recordId],
      candidateStatus: "NOT_APPROVED",
      ownerReviewStatus: "PENDING",
    });
  }
  const l3Artifact = {
    candidateContract: CANDIDATE_CONTRACT,
    candidateStatus: "NOT_APPROVED",
    ownerReviewStatus: "PENDING",
    l3Approved: false,
    approvedEmptySetApproved: false,
    packagePublicationAuthorized: false,
    productionRegistrationAuthorized: false,
    userFacingProductExposureAuthorized: false,
    nativeKjvPackageAuthorized: false,
    package: {
      packageId: PACKAGE_ID,
      contractVersion: "V1",
      l3Contract: L3_CONTRACT,
      nativeScope: "CUVS / John / Chapters 7-16",
    },
    passageAddress: {
      workCode: "CUVS",
      bookCode: "John",
      chapters: [7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
    },
    approvedL2Inputs: l2ArtifactInputs,
    l2ApprovalManifest: null,
    relationshipCandidates: relationships,
    hotspotCandidates: [],
    approvedEmptyCandidates: [],
    ownerReviewRequired: batchSteps.map((step) => ({
      stepRecordId: step.recordId,
      disposition: "HAS_RELATIONSHIP_CANDIDATES",
    })),
    dispositionMatrix: batchSteps.map((step) => ({
      stepRecordId: step.recordId,
      chapter: step.chapter,
      stepOrder: step.stepOrder,
      sourceRange: step.sourceRange,
      disposition: "HAS_RELATIONSHIP_CANDIDATES",
    })),
    orderedApprovedL2RecordIds: batchSteps.map((step) => step.recordId),
  };
  const l3SavedBytes = new Uint8Array(await readFile(join(OUTPUT_DIR, "john-7-16.l3.candidate.json")));
  assert(equalBytes(l3SavedBytes, jsonBytes(l3Artifact)), "deterministic L3 regeneration mismatch");
  const l3Saved = await readJson(join(OUTPUT_DIR, "john-7-16.l3.candidate.json")) as any;
  assert(l3Saved.relationshipCandidates.length === 61, "L3 relationship count mismatch");
  const candidateIds = new Set<string>();
  const relationshipTuples = new Set<string>();
  const knownIds = new Set(batchSteps.map((step) => step.recordId));
  for (const candidate of l3Saved.relationshipCandidates) {
    assert(!candidateIds.has(candidate.candidateId), `duplicate candidate ID ${candidate.candidateId}`);
    candidateIds.add(candidate.candidateId);
    const tuple = `${candidate.sourceStepRecordId}|${candidate.targetStepRecordId}|${candidate.relationshipType}`;
    assert(!relationshipTuples.has(tuple), `duplicate relationship tuple ${tuple}`);
    relationshipTuples.add(tuple);
    assert(knownIds.has(candidate.sourceStepRecordId), `unknown L3 source reference ${candidate.sourceStepRecordId}`);
    assert(knownIds.has(candidate.targetStepRecordId), `unknown L3 target reference ${candidate.targetStepRecordId}`);
    assert(candidate.sourceStepRecordId !== candidate.targetStepRecordId, "L3 self-relation");
    assert(candidate.sourceChapter >= 7 && candidate.sourceChapter <= 16, "L3 source Chapter out of scope");
    assert(candidate.targetChapter >= 7 && candidate.targetChapter <= 16, "L3 target Chapter out of scope");
    assert(candidate.evidenceRefs.length === 2 &&
      candidate.evidenceRefs[0] === candidate.sourceStepRecordId &&
      candidate.evidenceRefs[1] === candidate.targetStepRecordId,
      "invalid L3 evidence references");
  }
  assert(l3Saved.hotspotCandidates.length === 0, "unexpected hotspot count");
  assert(l3Saved.approvedEmptyCandidates.length === 0, "unexpected approved-empty count");

  const manifest = await readJson(join(OUTPUT_DIR, "john-7-16-batch-manifest.json")) as any;
  assert(manifest.status === "READY_FOR_BATCH_REVIEW", "manifest status mismatch");
  assert(manifest.expectedStepCount === 62 && manifest.processedStepCount === 62, "manifest Step count mismatch");
  assert(manifest.l2RecordCount === 62, "manifest L2 count mismatch");
  assert(manifest.l3RelationshipCount === 61, "manifest relationship count mismatch");
  assert(manifest.deterministicRepeatRunStatus === "PASS", "deterministic repeat status mismatch");
  assert(manifest.source.sha256 === SOURCE_SHA256 && manifest.source.byteLength === SOURCE_BYTE_LENGTH, "manifest source mismatch");
  assert(manifest.fingerprint.sha256 === FINGERPRINT_SHA256 && manifest.fingerprint.byteLength === FINGERPRINT_BYTE_LENGTH, "manifest Fingerprint mismatch");

  const reportBytes = await readFile(join(OUTPUT_DIR, "john-7-16-batch-review-report.md"));
  const report = reportBytes.toString("utf8");
  assert(report.includes("READY_FOR_BATCH_REVIEW"), "review report status missing");
  assert(report.includes("Fixed sampling seed: 716"), "review sample seed missing");
  assert(report.includes("## Cross-chapter relationships"), "cross-chapter review section missing");
  assert(report.includes("## First and last Step of every chapter"), "first/last review section missing");
  assert(report.includes("## Deterministic 10 percent ordinary-Step sample"), "ordinary sample section missing");

  const protectedInputs = [
    ["assets/fingerprint/cuvs/brm-fingerprint-cuvs.sqlite", FINGERPRINT_SHA256],
    ["local-input/bible/sources/CUVS/CUVS.txt", SOURCE_SHA256],
    ["docs/contracts/BRM_L2_Observation_Contract_v0.2.1_Complete.md", "f600d3b375709908ba8306ec744f4e06234cc95494f6ea0147c7968d4a993b48"],
    ["src/core/fingerprint/l2/l2ObservationSchemaV021.json", "2b8159b7830d2e012ff325eaaea34f18caea728a67644ab9091d077afe0019aa"],
    ["docs/contracts/BRM_L3_v0.6.2_Complete.md", "62d828045d459f02e18c4f15e8bf29d90f0b1c661538b2611fe65cb162ef4e4b"],
  ] as const;
  for (const [relative, expectedHash] of protectedInputs) {
    const bytes = new Uint8Array(await readFile(join(ROOT, relative)));
    assert(sha256Hex(bytes) === expectedHash, `protected input changed ${relative}`);
  }

  console.log("JOHN_7_16_BATCH_CHECK_PASS");
  console.log("SCHEMA_ERRORS=0");
  console.log("REFERENCE_ERRORS=0");
  console.log("IDENTITY_ERRORS=0");
  console.log("ORDER_ERRORS=0");
  console.log("SCOPE_COLLISIONS=0");
  console.log("EVIDENCE_BOUNDARY_VIOLATIONS=0");
  console.log("MISSING_STEPS=0");
  console.log("DUPLICATE_STEPS=0");
  console.log("DETERMINISTIC_REGENERATION=PASS");
}

await main();
