import type { NormalizedFingerprintChapter } from "../preparation/fingerprintPreparationTypes.js";
import type { ParserProfile } from "../preparation/fingerprintPreparationTypes.js";
import { parsePreparationSourceRange } from "../preparation/fingerprintSourceRange.js";
import { CANONICAL_BOOKS } from "../../scripture/standardBookStructure.js";
import { rfc8785Serialize } from "./l2Jcs.js";
import { aggregateL2Status, l2Issue, l2Json, validateUnrecognizedFields } from "./l2ObservationValidation.js";
import type {
  L2ChapterEnvelope,
  L2IssueCode,
  L2Json,
  L2ParsedSourceRange,
  L2StepObservation,
  L2TransformIssue,
  L2TransformStatus,
} from "./l2ObservationTypes.js";

export type L2Sha256 = (bytes: Uint8Array) => Promise<string>;

export interface L2TransformerDependencies {
  readonly sha256: L2Sha256;
  readonly serializeIdentity?: (value: unknown) => string;
}

function plainRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      Object.getPrototypeOf(value) !== Object.prototype) return null;
  return value as Record<string, unknown>;
}

function positiveSpan(value: unknown): { readonly line_start: number; readonly line_end: number } | null {
  const record = plainRecord(value);
  if (!record) return null;
  const lineStart = record.lineStart;
  const lineEnd = record.lineEnd;
  if (typeof lineStart !== "number" || typeof lineEnd !== "number" ||
      !Number.isSafeInteger(lineStart) || !Number.isSafeInteger(lineEnd) ||
      lineStart < 1 || lineEnd < lineStart) return null;
  return Object.freeze({ line_start: lineStart, line_end: lineEnd });
}

function toProvenanceJson(value: unknown): L2Json {
  try {
    return l2Json(value);
  } catch {
    return null;
  }
}

function sourceRangeParse(raw: string, profileFamily: unknown): {
  readonly parsed: L2ParsedSourceRange | null;
  readonly issues: readonly L2TransformIssue[];
} {
  if (typeof raw !== "string" || raw.length === 0) {
    return {
      parsed: null,
      issues: Object.freeze([l2Issue(
        "L2_SOURCE_RANGE_MISSING", "error", "field", "record_invalid",
        "$.sourceRange", null, raw, "sourceRange is required.",
      )]),
    };
  }
  if (/[/|;,]/u.test(raw) || /\bor\b/iu.test(raw)) {
    return {
      parsed: null,
      issues: Object.freeze([l2Issue(
        "L2_SOURCE_RANGE_AMBIGUOUS", "warning", "reference", "record_unresolved",
        "$.sourceRange", null, raw, "Source range is ambiguous.",
      )]),
    };
  }
  try {
    const profile: ParserProfile | null =
      profileFamily === "FP01_LEGACY" || profileFamily === "V05" || profileFamily === "KJV_GATE_B"
      ? {
          family: profileFamily as "FP01_LEGACY" | "V05" | "KJV_GATE_B",
          version: 1 as const,
          ordinalMode: "CANONICAL",
          bookAliases: {},
        }
      : null;
    if (!profile) throw new Error("unknown parser profile");
    const parsed = parsePreparationSourceRange(raw, profile);
    const canonicalLabel = parsed.endVerse === parsed.startVerse
      ? `${parsed.bookCode}.${parsed.chapter}:${parsed.startVerse}`
      : `${parsed.bookCode}.${parsed.chapter}:${parsed.startVerse}-${parsed.endVerse}`;
    return {
      parsed: Object.freeze({
        book_code: parsed.bookCode,
        start_chapter: parsed.chapter,
        start_verse: parsed.startVerse,
        end_chapter: parsed.chapter,
        end_verse: parsed.endVerse,
        canonical_label: canonicalLabel,
      }),
      issues: Object.freeze([]),
    };
  } catch {
    return {
      parsed: null,
      issues: Object.freeze([l2Issue(
        "L2_SOURCE_RANGE_PARSE_FAILED", "warning", "reference", "record_partial",
        "$.sourceRange", null, raw, "Source range could not be parsed.",
      )]),
    };
  }
}

function issueDisposition(status: L2TransformStatus):
  "preserved" | "record_partial" | "record_unresolved" | "record_invalid" {
  if (status === "invalid_raw") return "record_invalid";
  if (status === "unresolved") return "record_unresolved";
  if (status === "partial") return "record_partial";
  return "preserved";
}

async function shaText(dependencies: L2TransformerDependencies, text: string): Promise<string> {
  const hash = await dependencies.sha256(new TextEncoder().encode(text));
  if (!/^[0-9a-f]{64}$/u.test(hash)) {
    throw new Error("L2_SHA256_CAPABILITY_INVALID");
  }
  return hash;
}

export async function transformNormalizedFingerprintChapterToL2(
  input: NormalizedFingerprintChapter,
  dependencies: L2TransformerDependencies,
): Promise<L2ChapterEnvelope> {
  if (!input || typeof input !== "object") {
    throw new Error("L2_INPUT_INVALID: NormalizedFingerprintChapter required");
  }
  const chapterIssues: L2TransformIssue[] = [];
  const stepResults: L2StepObservation[] = [];
  const serialize = dependencies.serializeIdentity ?? rfc8785Serialize;

  const sourceId = typeof input.source?.sourceId === "string" ? input.source.sourceId : "";
  const sourceSha = typeof input.source?.sha256 === "string" ? input.source.sha256 : "";
  const sourceByteLength = typeof input.source?.byteLength === "number" ? input.source.byteLength : -1;
  const projectId = typeof input.projectId === "string" ? input.projectId : "";
  const workCode = typeof input.workCode === "string" ? input.workCode : "";
  const bookCode = typeof input.bookCode === "string" ? input.bookCode : "";
  const chapterNumber = typeof input.chapter === "number" ? input.chapter : 0;

  if (!sourceId) chapterIssues.push(l2Issue(
    "L2_SOURCE_ID_MISSING", "error", "chapter", "record_invalid",
    "$.source.sourceId", null, input.source?.sourceId, "sourceId is missing.",
  ));
  if (!/^[0-9a-f]{64}$/u.test(sourceSha)) chapterIssues.push(l2Issue(
    "L2_SOURCE_SHA256_INVALID", "error", "identity", "record_invalid",
    "$.source.sha256", null, input.source?.sha256, "Source SHA-256 is invalid.",
  ));
  if (!Number.isSafeInteger(sourceByteLength) || sourceByteLength < 0) chapterIssues.push(l2Issue(
    "L2_SOURCE_BYTE_LENGTH_INVALID", "error", "identity", "record_invalid",
    "$.source.byteLength", null, input.source?.byteLength, "Source byte length is invalid.",
  ));
  if (!projectId) chapterIssues.push(l2Issue(
    "L2_PROJECT_ID_MISSING", "error", "chapter", "record_invalid",
    "$.projectId", null, input.projectId, "projectId is missing.",
  ));
  if (!workCode) chapterIssues.push(l2Issue(
    "L2_WORK_CODE_MISSING", "error", "chapter", "record_invalid",
    "$.workCode", null, input.workCode, "workCode is missing.",
  ));
  if (!CANONICAL_BOOKS.some((book) => book.osisId === bookCode)) chapterIssues.push(l2Issue(
    "L2_BOOK_CODE_INVALID", "error", "chapter", "record_invalid",
    "$.bookCode", null, input.bookCode, "bookCode is not canonical.",
  ));
  const canonicalBook = CANONICAL_BOOKS.find((book) => book.osisId === bookCode);
  if (!canonicalBook || !Number.isSafeInteger(chapterNumber) ||
      chapterNumber < 1 || chapterNumber > canonicalBook.chapterCount) {
    chapterIssues.push(l2Issue(
      "L2_CHAPTER_INVALID", "error", "chapter", "record_invalid",
      "$.chapter", null, input.chapter, "Chapter is invalid.",
    ));
  }

  const inventorySpan = positiveSpan({ lineStart: input.inventorySelectedSpan?.lineStart,
    lineEnd: input.inventorySelectedSpan?.lineEnd });
  const parsedSpan = positiveSpan({ lineStart: input.parsedChapterSpan?.lineStart,
    lineEnd: input.parsedChapterSpan?.lineEnd });
  if (!inventorySpan) chapterIssues.push(l2Issue(
    "L2_INVENTORY_SPAN_INVALID", "error", "chapter", "record_invalid",
    "$.inventorySelectedSpan", null, input.inventorySelectedSpan, "Inventory selected span is invalid.",
  ));
  if (!parsedSpan) chapterIssues.push(l2Issue(
    "L2_CHAPTER_SPAN_INVALID", "error", "chapter", "record_invalid",
    "$.parsedChapterSpan", null, input.parsedChapterSpan, "Parsed Chapter span is invalid.",
  ));

  const parserProfile = input.parserProfile;
  if (!parserProfile ||
      !["FP01_LEGACY", "V05", "KJV_GATE_B"].includes(parserProfile.family) ||
      parserProfile.version !== 1 ||
      !["CANONICAL", "PROJECT_LOCAL"].includes(parserProfile.ordinalMode) ||
      !parserProfile.bookAliases ||
      typeof parserProfile.bookAliases !== "object") {
    chapterIssues.push(l2Issue(
      "L2_NORMALIZATION_UNKNOWN_VALUE", "warning", "normalization", "record_unresolved",
      "$.parserProfile", null, input.parserProfile, "Parser profile contains an unknown or invalid value.",
    ));
  }

  const chapterRawProvenance = toProvenanceJson(input.provenance);
  const chapterUnrecognized = validateUnrecognizedFields(
    plainRecord(input.provenance)?.unrecognizedFields,
    "$.provenance.unrecognizedFields",
  );
  chapterIssues.push(...chapterUnrecognized.issues);

  const steps = Array.isArray(input.steps) ? input.steps : [];
  if (!Array.isArray(input.steps)) {
    chapterIssues.push(l2Issue(
      "L2_RAW_REFERENCE_BROKEN", "error", "chapter", "record_invalid",
      "$.steps", null, input.steps, "Steps must be an array.",
    ));
  }

  const orderIssues = new Map<number, number>();
  const inputArrayMismatch = steps.some((step, index) =>
    typeof step?.stepOrder === "number" &&
    step.stepOrder !== index + 1);
  const validArrayOrders = steps.every((step, index) => step?.stepOrder === index + 1);
  if (!validArrayOrders && steps.length > 0 && steps.every((step) =>
    typeof step?.stepOrder === "number" && Number.isSafeInteger(step.stepOrder) && step.stepOrder >= 1)) {
    chapterIssues.push(l2Issue(
      "L2_STEP_ARRAY_ORDER_MISMATCH", "warning", "normalization", "record_partial",
      "$.steps", null, steps.map((step) => step?.stepOrder), "Transport array differs from step_order.",
    ));
  }

  const orders = steps.map((step) => step?.stepOrder);
  const seen = new Set<number>();
  let duplicateOrder = false;
  for (const order of orders) {
    if (typeof order === "number" && seen.has(order)) duplicateOrder = true;
    if (typeof order === "number") seen.add(order);
  }
  if (duplicateOrder) chapterIssues.push(l2Issue(
    "L2_STEP_ORDER_DUPLICATE", "error", "step", "record_invalid",
    "$.steps[*].stepOrder", null, orders, "Step orders contain duplicates.",
  ));
  for (let index = 0; index < orders.length; index += 1) {
    const order = orders[index];
    if (typeof order !== "number" || !Number.isSafeInteger(order) || order < 1) {
      chapterIssues.push(l2Issue(
        "L2_STEP_ORDER_INVALID", "error", "step", "record_invalid",
        `$.steps[${index}].stepOrder`, null, order, "Step order is invalid.",
      ));
    }
  }
  if (steps.length > 0 && !duplicateOrder) {
    const positiveOrders = orders.filter((order): order is number =>
      typeof order === "number" && Number.isSafeInteger(order) && order >= 1);
    const unique = new Set(positiveOrders);
    if (unique.size === positiveOrders.length && positiveOrders.length === steps.length) {
      const sorted = [...unique].sort((left, right) => left - right);
      if (sorted.some((order, index) => order !== index + 1)) {
        chapterIssues.push(l2Issue(
          "L2_STEP_ORDER_GAP", "warning", "step", "record_partial",
          "$.steps[*].stepOrder", null, sorted, "Step orders contain gaps.",
        ));
      }
    }
  }

  const sortedSteps = [...steps].sort((left, right) => {
    const leftOrder = typeof left?.stepOrder === "number" ? left.stepOrder : Number.MAX_SAFE_INTEGER;
    const rightOrder = typeof right?.stepOrder === "number" ? right.stepOrder : Number.MAX_SAFE_INTEGER;
    return leftOrder - rightOrder;
  });

  for (let index = 0; index < sortedSteps.length; index += 1) {
    const step = sortedSteps[index]!;
    const stepIssues: L2TransformIssue[] = [];
    const order = step.stepOrder;
    if (typeof order !== "number" || !Number.isSafeInteger(order) || order < 1) {
      stepIssues.push(l2Issue(
        "L2_STEP_ORDER_INVALID", "error", "step", "record_invalid",
        "$.stepOrder", null, order, "Step order is invalid.",
      ));
    }
    const span = positiveSpan({
      lineStart: step.parsedStepSpan?.lineStart,
      lineEnd: step.parsedStepSpan?.lineEnd,
    });
    if (!span) stepIssues.push(l2Issue(
      "L2_STEP_SPAN_INVALID", "error", "step", "record_invalid",
      "$.parsedStepSpan", null, step.parsedStepSpan, "Step span is invalid.",
    ));
    if (parsedSpan && span &&
        (span.line_start < parsedSpan.line_start || span.line_end > parsedSpan.line_end)) {
      stepIssues.push(l2Issue(
        "L2_STEP_SPAN_INVALID", "error", "step", "record_invalid",
        "$.parsedStepSpan", null, step.parsedStepSpan,
        "Step span lies outside the Chapter span.",
      ));
    }
    if (typeof step.stepLabel !== "string" || step.stepLabel.length === 0) {
      stepIssues.push(l2Issue(
        "L2_STEP_LABEL_MISSING", "error", "field", "record_invalid",
        "$.stepLabel", null, step.stepLabel, "stepLabel is missing.",
      ));
    }

    const observations = [
      ["source_summary_raw", "sourceSummary", "sourceSummary"],
      ["actor_observation_raw", "actorObservation", "actorObservation"],
      ["action_observation_raw", "actionObservation", "actionObservation"],
      ["target_observation_raw", "targetObservation", "targetObservation"],
      ["resulting_state_observation_raw", "resultingStateObservation", "resultingStateObservation"],
      ["relation_order_observation_raw", "relationOrderObservation", "relationOrderObservation"],
    ] as const;
    const observationRecord: Record<string, unknown> = {};
    for (const [outputKey, inputKey, rawPathName] of observations) {
      const value = (step as unknown as Record<string, unknown>)[inputKey];
      if (!(inputKey in step) || typeof value !== "string") {
        stepIssues.push(l2Issue(
          "L2_OBSERVATION_FIELD_MISSING", "error", "field", "record_invalid",
          `$.${rawPathName}`, null, value, `${inputKey} is missing or invalid.`,
        ));
        observationRecord[outputKey] = "";
      } else if (value === "") {
        stepIssues.push(l2Issue(
          "L2_OBSERVATION_FIELD_EMPTY", "warning", "field", "record_partial",
          `$.${rawPathName}`, null, value, `${inputKey} is empty.`,
        ));
        observationRecord[outputKey] = "";
      } else {
        observationRecord[outputKey] = value;
      }
    }

    if (!("generatorSelfCheck" in step) ||
        typeof step.generatorSelfCheck !== "string" ||
        step.generatorSelfCheck.length === 0) {
      stepIssues.push(l2Issue(
        "L2_GENERATOR_SELF_CHECK_MISSING", "error", "field", "record_invalid",
        "$.generatorSelfCheck", null, step.generatorSelfCheck,
        "generatorSelfCheck is missing or empty.",
      ));
    }

    const rangeResult = sourceRangeParse(typeof step.sourceRange === "string" ? step.sourceRange : "", parserProfile?.family);
    stepIssues.push(...rangeResult.issues);
    if (rangeResult.parsed) {
      if (rangeResult.parsed.start_chapter !== chapterNumber ||
          rangeResult.parsed.end_chapter !== chapterNumber) {
        if (rangeResult.parsed.start_chapter !== chapterNumber) {
          stepIssues.push(l2Issue(
            "L2_SOURCE_RANGE_CHAPTER_MISMATCH", "warning", "reference", "record_partial",
            "$.sourceRange", span ? { line_start: span.line_start, line_end: span.line_end } : null,
            step.sourceRange, "Source range is owned by a different Chapter.",
          ));
        } else {
          stepIssues.push(l2Issue(
            "L2_SOURCE_RANGE_CROSS_CHAPTER", "information", "reference", "preserved",
            "$.sourceRange", span ? { line_start: span.line_start, line_end: span.line_end } : null,
            step.sourceRange, "Source range crosses Chapters.",
          ));
        }
      }
    }

    const rawStepProvenance = toProvenanceJson(step.provenance);
    const stepUnrecognized = validateUnrecognizedFields(
      plainRecord(step.provenance)?.unrecognizedFields,
      "$.provenance.unrecognizedFields",
    );
    stepIssues.push(...stepUnrecognized.issues);

    const effectiveOrder = typeof order === "number" && Number.isSafeInteger(order) && order >= 1
      ? order
      : 1;
    let stepStatus: L2TransformStatus =
      stepIssues.some((issue) => issue.disposition === "record_invalid" ||
        issue.disposition === "field_omitted") ? "invalid_raw" :
      stepIssues.some((issue) => issue.disposition === "record_unresolved") ? "unresolved" :
      stepIssues.some((issue) => issue.disposition === "record_partial") ? "partial" :
      "complete";

    const rawIdentity = {
      identity_recipe: "brm.l2.observation.step-record-id.v1" as const,
      schema_version: "brm.l2.observation.v0.2.1" as const,
      source_id: sourceId,
      source_sha256: sourceSha,
      source_byte_length: sourceByteLength,
      project_id: projectId,
      work_code: workCode,
      book_code: bookCode,
      chapter: chapterNumber,
      chapter_line_start: parsedSpan?.line_start ?? 1,
      chapter_line_end: parsedSpan?.line_end ?? 1,
      step_line_start: span?.line_start ?? 1,
      step_line_end: span?.line_end ?? 1,
      step_order: effectiveOrder,
    };
    const canonicalIdentity = serialize(rawIdentity);
    const recordHash = await shaText(dependencies, canonicalIdentity);
    const recordId = `sha256:${recordHash}` as const;

    const stepObject = Object.freeze({
      identity: Object.freeze({
        record_id: recordId,
        raw_instance_identity: Object.freeze(rawIdentity),
        semantic_identity: null,
      }),
      address: Object.freeze({
        chapter: Object.freeze({ work_code: workCode, book_code: bookCode, chapter: chapterNumber }),
        source_range_raw: typeof step.sourceRange === "string" ? step.sourceRange : "",
        source_range_parsed: rangeResult.parsed,
      }),
      source_locator: Object.freeze({
        source_id: sourceId,
        source_sha256: sourceSha,
        parsed_step_span: span ? Object.freeze({
          line_start: span.line_start,
          line_end: span.line_end,
        }) : Object.freeze({ line_start: 1, line_end: 1 }),
        raw_path: `$.steps[${index}]`,
      }),
      observation: Object.freeze({
        step_label: typeof step.stepLabel === "string" ? step.stepLabel : "",
        step_order: effectiveOrder,
        source_summary_raw: observationRecord.source_summary_raw as string,
        actor_observation_raw: observationRecord.actor_observation_raw as string,
        action_observation_raw: observationRecord.action_observation_raw as string,
        target_observation_raw: observationRecord.target_observation_raw as string,
        resulting_state_observation_raw: observationRecord.resulting_state_observation_raw as string,
        relation_order_observation_raw: observationRecord.relation_order_observation_raw as string,
      }),
      quality: Object.freeze({
        generator_self_check_raw:
          typeof step.generatorSelfCheck === "string" ? step.generatorSelfCheck : "",
      }),
      extensions: Object.freeze({
        raw_provenance: rawStepProvenance,
        raw_extensions: toProvenanceJson(step.provenance),
        unrecognized_fields: stepUnrecognized.fields,
      }),
      transform: Object.freeze({
        status: stepStatus,
        issues: Object.freeze([...stepIssues].sort((left, right) =>
          `${left.raw_path ?? ""}|${left.code}|${l2Json(left.raw_value) === null ? "" : rfc8785Serialize(left.raw_value)}`
            .localeCompare(`${right.raw_path ?? ""}|${right.code}|${l2Json(right.raw_value) === null ? "" : rfc8785Serialize(right.raw_value)}`))),
      }),
    });
    stepResults.push(stepObject);
  }

  const recordIds = stepResults.map((step) => step.identity.record_id);
  if (new Set(recordIds).size !== recordIds.length) {
    const collisionIssues = l2Issue(
      "L2_RECORD_ID_COLLISION", "error", "identity", "record_invalid",
      "$.steps[*].identity.record_id", null, recordIds,
      "Duplicate Step Record IDs were generated.",
    );
    chapterIssues.push(collisionIssues);
  }

  const chapterRawIdentity = {
    identity_recipe: "brm.l2.observation.chapter-record-id.v1" as const,
    schema_version: "brm.l2.observation.v0.2.1" as const,
    source_id: sourceId,
    source_sha256: sourceSha,
    source_byte_length: sourceByteLength,
    project_id: projectId,
    work_code: workCode,
    book_code: bookCode,
    chapter: chapterNumber,
    chapter_line_start: parsedSpan?.line_start ?? 1,
    chapter_line_end: parsedSpan?.line_end ?? 1,
  };
  const chapterRecordHash = await shaText(dependencies, serialize(chapterRawIdentity));
  const chapterRecordId = `sha256:${chapterRecordHash}` as const;

  const chapterStatus = aggregateL2Status(
    stepResults.map((step) => step.transform.status),
    chapterIssues,
  );

  const orderedIssues = Object.freeze([...chapterIssues].sort((left, right) =>
    `${left.source_locator?.line_start ?? 0}|${left.code}|${left.raw_path ?? ""}`
      .localeCompare(`${right.source_locator?.line_start ?? 0}|${right.code}|${right.raw_path ?? ""}`)));

  const parserFamily = parserProfile?.family;
  const parserProfileOutput = {
    family: (["FP01_LEGACY", "V05", "KJV_GATE_B"].includes(parserFamily)
      ? parserFamily
      : "FP01_LEGACY") as "FP01_LEGACY" | "V05" | "KJV_GATE_B",
    version: 1 as const,
    ordinal_mode: (parserProfile?.ordinalMode === "PROJECT_LOCAL"
      ? "PROJECT_LOCAL"
      : "CANONICAL") as "CANONICAL" | "PROJECT_LOCAL",
    book_aliases: parserProfile?.bookAliases &&
      typeof parserProfile.bookAliases === "object"
      ? parserProfile.bookAliases
      : {},
  };

  return Object.freeze({
    schema_version: "brm.l2.observation.v0.2.1",
    identity: Object.freeze({
      chapter_record_id: chapterRecordId,
      raw_instance_identity: Object.freeze(chapterRawIdentity),
      semantic_identity: null,
    }),
    provenance: Object.freeze({
      project_id: projectId,
      work_code: workCode,
      source: Object.freeze({
        source_id: sourceId,
        sha256: sourceSha,
        byte_length: sourceByteLength,
      }),
      parser_profile: Object.freeze(parserProfileOutput),
      inventory_selected_span: inventorySpan
        ? Object.freeze({ line_start: inventorySpan.line_start, line_end: inventorySpan.line_end })
        : Object.freeze({ line_start: 1, line_end: 1 }),
      parsed_chapter_span: parsedSpan
        ? Object.freeze({ line_start: parsedSpan.line_start, line_end: parsedSpan.line_end })
        : Object.freeze({ line_start: 1, line_end: 1 }),
      raw_provenance: chapterRawProvenance,
      unrecognized_fields: chapterUnrecognized.fields,
    }),
    address: Object.freeze({ work_code: workCode, book_code: bookCode, chapter: chapterNumber }),
    steps: Object.freeze(stepResults),
    extensions: Object.freeze({
      normalized_chapter_status: "COMPLETED",
      chapter_summary_raw: typeof input.summary === "string" ? input.summary : "",
      pressure_assessment_raw: Object.freeze({
        multi_action_pressure: "NOT_ASSESSED",
        multi_participant_pressure: "NOT_ASSESSED",
        granularity_pressure: "NOT_ASSESSED",
      }),
      raw_provenance: chapterRawProvenance,
    }),
    transform: Object.freeze({
      status: chapterStatus,
      issues: orderedIssues,
      transformer: Object.freeze({ name: "BRM_RAW_FINGERPRINT_TO_L2", version: "0.2.1" }),
      ruleset: Object.freeze({ name: "BRM_L2_OBSERVATION_NORMALIZATION", version: "0.2.1" }),
      input_contract: Object.freeze({ name: "NormalizedFingerprintChapter", version: 1 }),
    }),
  });
}

export async function transformNormalizedFingerprintChaptersToL2(
  chapters: readonly NormalizedFingerprintChapter[],
  dependencies: L2TransformerDependencies,
): Promise<readonly L2ChapterEnvelope[]> {
  const result: L2ChapterEnvelope[] = [];
  for (const chapter of chapters) {
    result.push(await transformNormalizedFingerprintChapterToL2(chapter, dependencies));
  }
  return Object.freeze(result);
}
