import Ajv2020 from "ajv/dist/2020.js";
import { rfc8785Serialize, sha256Utf8Hex } from "./l2Jcs.js";
import { L2_OBSERVATION_SCHEMA_V021 } from "./l2ObservationSchemaV021.js";
import type { L2ChapterEnvelope } from "./l2ObservationTypes.js";

const ajv = new Ajv2020({
  strict: true,
  allErrors: true,
  validateFormats: true,
});
const validateSchema = ajv.compile(L2_OBSERVATION_SCHEMA_V021);
const ISSUE_CODES = new Set([
  "L2_SOURCE_ID_MISSING", "L2_SOURCE_SHA256_INVALID", "L2_SOURCE_BYTE_LENGTH_INVALID",
  "L2_SOURCE_IDENTITY_MISMATCH", "L2_PROJECT_ID_MISSING", "L2_WORK_CODE_MISSING",
  "L2_BOOK_CODE_INVALID", "L2_CHAPTER_INVALID", "L2_CHAPTER_SPAN_INVALID",
  "L2_INVENTORY_SPAN_INVALID", "L2_STEP_SPAN_INVALID", "L2_STEP_LABEL_MISSING",
  "L2_STEP_ORDER_INVALID", "L2_STEP_ORDER_DUPLICATE", "L2_STEP_ORDER_GAP",
  "L2_STEP_ARRAY_ORDER_MISMATCH", "L2_SOURCE_RANGE_MISSING",
  "L2_SOURCE_RANGE_PARSE_FAILED", "L2_SOURCE_RANGE_AMBIGUOUS",
  "L2_SOURCE_RANGE_CHAPTER_MISMATCH", "L2_SOURCE_RANGE_CROSS_CHAPTER",
  "L2_OBSERVATION_FIELD_MISSING", "L2_OBSERVATION_FIELD_INVALID",
  "L2_OBSERVATION_FIELD_EMPTY", "L2_GENERATOR_SELF_CHECK_MISSING",
  "L2_RAW_PROVENANCE_INVALID", "L2_UNRECOGNIZED_FIELD_INVALID",
  "L2_RAW_REFERENCE_BROKEN", "L2_NORMALIZATION_UNKNOWN_VALUE",
  "L2_RECORD_ID_INPUT_INVALID", "L2_RECORD_ID_COLLISION",
  "L2_SEMANTIC_IDENTITY_NOT_FROZEN",
]);

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`L2_VALIDATION_INVALID: ${message}`);
}

export function validateL2ObservationEnvelope(value: unknown): asserts value is L2ChapterEnvelope {
  if (!validateSchema(value)) {
    const detail = validateSchema.errors?.map((error) =>
      `${error.instancePath || "/"} ${error.message ?? "invalid"}`).join("; ");
    throw new Error(`L2_VALIDATION_INVALID: JSON Schema validation failed: ${detail}`);
  }

  assert(record(value), "Envelope must be an object");
  const identity = value.identity as unknown as Record<string, unknown>;
  const rawChapterIdentity = identity.raw_instance_identity as Record<string, unknown>;
  const provenance = value.provenance as unknown as Record<string, unknown>;
  const address = value.address as unknown as Record<string, unknown>;
  const steps = value.steps as readonly Record<string, unknown>[];

  assert(rawChapterIdentity.identity_recipe === "brm.l2.observation.chapter-record-id.v1",
    "Chapter identity recipe is invalid");
  assert(rawChapterIdentity.schema_version === "brm.l2.observation.v0.2.1",
    "Chapter identity schema version is invalid");
  const chapterHash = sha256Utf8Hex(rfc8785Serialize(rawChapterIdentity));
  assert(identity.chapter_record_id === `sha256:${chapterHash}`,
    "Chapter Record ID does not match recomputed JCS identity");
  assert(identity.semantic_identity === null, "Chapter semantic_identity must be null");

  assert(provenance.project_id === rawChapterIdentity.project_id,
    "Project identity differs from Chapter provenance");
  assert(provenance.work_code === rawChapterIdentity.work_code &&
    address.work_code === rawChapterIdentity.work_code,
    "Work identity differs across envelope fields");
  assert(address.book_code === rawChapterIdentity.book_code &&
    address.chapter === rawChapterIdentity.chapter,
    "Outer address differs from Chapter raw identity");
  const source = provenance.source as Record<string, unknown>;
  assert(source.source_id === rawChapterIdentity.source_id &&
    source.sha256 === rawChapterIdentity.source_sha256 &&
    source.byte_length === rawChapterIdentity.source_byte_length,
    "Source provenance differs from Chapter raw identity");
  const parsedChapterSpan = provenance.parsed_chapter_span as Record<string, unknown>;
  assert(parsedChapterSpan.line_start === rawChapterIdentity.chapter_line_start &&
    parsedChapterSpan.line_end === rawChapterIdentity.chapter_line_end,
    "Chapter span differs from Chapter raw identity");

  const seenOrders = new Set<number>();
  const seenRecordIds = new Set<string>();
  let previousOrder = 0;
  for (const step of steps) {
    const stepIdentity = step.identity as Record<string, unknown>;
    const rawStepIdentity = stepIdentity.raw_instance_identity as Record<string, unknown>;
    const observation = step.observation as Record<string, unknown>;
    const stepAddress = step.address as Record<string, unknown>;
    const sourceLocator = step.source_locator as Record<string, unknown>;
    const order = observation.step_order as number;

    assert(rawStepIdentity.identity_recipe === "brm.l2.observation.step-record-id.v1",
      "Step identity recipe is invalid");
    assert(rawStepIdentity.schema_version === "brm.l2.observation.v0.2.1",
      "Step identity schema version is invalid");
    assert(stepIdentity.semantic_identity === null, "Step semantic_identity must be null");
    assert(!seenOrders.has(order), "Step order must be unique");
    seenOrders.add(order);
    assert(order > previousOrder, "Step output order must be canonical by step_order");
    previousOrder = order;

    const stepHash = sha256Utf8Hex(rfc8785Serialize(rawStepIdentity));
    assert(stepIdentity.record_id === `sha256:${stepHash}`,
      "Step Record ID does not match recomputed JCS identity");
    assert(!seenRecordIds.has(stepIdentity.record_id as string),
      "Step Record IDs must be unique");
    seenRecordIds.add(stepIdentity.record_id as string);

    assert(rawStepIdentity.source_id === source.source_id &&
      rawStepIdentity.source_sha256 === source.sha256 &&
      rawStepIdentity.source_byte_length === source.byte_length &&
      rawStepIdentity.project_id === provenance.project_id &&
      rawStepIdentity.work_code === provenance.work_code &&
      rawStepIdentity.book_code === address.book_code &&
      rawStepIdentity.chapter === address.chapter &&
      rawStepIdentity.step_order === order,
      "Step raw identity differs from envelope provenance or address");
    assert(rawStepIdentity.chapter_line_start === parsedChapterSpan.line_start &&
      rawStepIdentity.chapter_line_end === parsedChapterSpan.line_end,
      "Step Chapter span differs from raw Chapter identity");

    const locatorSpan = sourceLocator.parsed_step_span as Record<string, unknown>;
    assert(rawStepIdentity.step_line_start === locatorSpan.line_start &&
      rawStepIdentity.step_line_end === locatorSpan.line_end,
      "Step locator differs from Step raw identity");
    assert(sourceLocator.source_id === source.source_id &&
      sourceLocator.source_sha256 === source.sha256,
      "Step source locator differs from envelope source provenance");
    const stepChapter = stepAddress.chapter as Record<string, unknown>;
    assert(stepChapter.work_code === address.work_code &&
      stepChapter.book_code === address.book_code &&
      stepChapter.chapter === address.chapter,
      "Step Chapter address differs from outer Chapter address");
  }

  const allIssueGroups = [
    (value.transform as Record<string, unknown>).issues as readonly Record<string, unknown>[],
    ...steps.map((step) =>
      (step.transform as Record<string, unknown>).issues as readonly Record<string, unknown>[]),
  ];
  for (const issues of allIssueGroups) {
    for (const issue of issues) {
      assert(typeof issue.code === "string" && ISSUE_CODES.has(issue.code),
        "Issue code is not admitted by the L2 contract");
    }
  }

  const chapterStatus = (value.transform as Record<string, unknown>).status;
  if (chapterStatus === "complete") {
    assert(steps.length === seenOrders.size,
      "Complete Chapter Step order must be contiguous");
    assert([...seenOrders].every((order, index) => order === index + 1),
      "Complete Chapter Step order must be contiguous 1..N");
  }
}
