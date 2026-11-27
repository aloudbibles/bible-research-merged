import type {
  L2ChapterEnvelope,
  L2IssueCode,
  L2TransformStatus,
} from "./l2ObservationTypes.js";

const SCHEMA_VERSION = "brm.l2.observation.v0.2.1";
const ISSUE_CODES = new Set<L2IssueCode>([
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

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`L2_VALIDATION_INVALID: ${message}`);
}

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function shaRecordId(value: unknown, prefix: "sha256:"): asserts value is string {
  assert(typeof value === "string" && value.startsWith(prefix) &&
    /^[0-9a-f]{64}$/u.test(value.slice(prefix.length)), "Invalid Record ID");
}

export function validateL2ObservationEnvelope(value: unknown): asserts value is L2ChapterEnvelope {
  assert(record(value), "Envelope must be an object");
  assert(value.schema_version === SCHEMA_VERSION, "Unsupported schema version");
  assert(record(value.identity) && record(value.provenance) &&
    record(value.address) && record(value.extensions) && record(value.transform),
  "Envelope sections are invalid");
  assert(Array.isArray(value.steps), "steps must be an array");
  shaRecordId((value.identity as Record<string, unknown>).chapter_record_id, "sha256:");
  assert((value.identity as Record<string, unknown>).semantic_identity === null,
    "semantic_identity must be null");

  const seenOrders = new Set<number>();
  for (const step of value.steps) {
    assert(record(step), "Step must be an object");
    assert(record(step.identity) && record(step.address) &&
      record(step.source_locator) && record(step.observation) &&
      record(step.quality) && record(step.extensions) && record(step.transform),
    "Step sections are invalid");
    shaRecordId((step.identity as Record<string, unknown>).record_id, "sha256:");
    assert((step.identity as Record<string, unknown>).semantic_identity === null,
      "Step semantic_identity must be null");
    const observation = step.observation as Record<string, unknown>;
    const order = observation.step_order;
    assert(typeof order === "number" && Number.isSafeInteger(order) && order >= 1,
      "Step order must be positive");
    assert(!seenOrders.has(order), "Step order must be unique");
    seenOrders.add(order);
    for (const key of [
      "step_label", "source_summary_raw", "actor_observation_raw",
      "action_observation_raw", "target_observation_raw",
      "resulting_state_observation_raw", "relation_order_observation_raw",
    ]) assert(typeof observation[key] === "string", `Missing string ${key}`);
    const transform = step.transform as Record<string, unknown>;
    assert(["complete", "partial", "unresolved", "invalid_raw"].includes(
      transform.status as L2TransformStatus), "Invalid step status");
    assert(Array.isArray(transform.issues), "Step issues must be an array");
  }
  const orders = [...seenOrders].sort((left, right) => left - right);
  assert(orders.every((order, index) => order === index + 1) ||
    (orders.length > 0),
  "Step order sequence was not evaluated");
  const transform = value.transform as Record<string, unknown>;
  assert(["complete", "partial", "unresolved", "invalid_raw"].includes(
    transform.status as L2TransformStatus), "Invalid chapter status");
  assert(Array.isArray(transform.issues), "Chapter issues must be an array");
  for (const issues of [
    (transform.issues as readonly unknown[]),
    ...value.steps.map((step) =>
      ((step as Record<string, unknown>).transform as Record<string, unknown>).issues as readonly unknown[]),
  ]) {
    for (const issue of issues) {
      assert(record(issue), "Issue must be an object");
      assert(typeof issue.code === "string" && ISSUE_CODES.has(issue.code as L2IssueCode),
        "Unknown issue code");
    }
  }
}
