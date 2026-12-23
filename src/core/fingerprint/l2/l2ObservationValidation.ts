import type {
  L2Json,
  L2IssueCode,
  L2IssueScope,
  L2TransformIssue,
  L2TransformStatus,
  L2UnrecognizedField,
} from "./l2ObservationTypes.js";

export function l2Json(value: unknown): L2Json {
  if (value === null || typeof value === "boolean" || typeof value === "string") return value;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("L2 JSON rejects non-finite numbers");
    return value;
  }
  if (Array.isArray(value)) return Object.freeze(value.map(l2Json));
  if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    const result: Record<string, L2Json> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      result[key] = l2Json(entry);
    }
    return Object.freeze(result);
  }
  throw new Error("L2 JSON rejects unsupported values");
}

export function l2Issue(
  code: L2IssueCode,
  severity: "information" | "warning" | "error",
  scope: L2IssueScope,
  disposition: "preserved" | "field_omitted" | "record_partial" | "record_unresolved" | "record_invalid",
  rawPath: string | null,
  sourceLocator: { readonly line_start: number; readonly line_end: number } | null,
  rawValue: unknown,
  message: string,
): L2TransformIssue {
  let frozenRaw: L2Json;
  try {
    frozenRaw = l2Json(rawValue);
  } catch {
    frozenRaw = String(rawValue);
  }
  return Object.freeze({
    code,
    severity,
    scope,
    disposition,
    raw_path: rawPath,
    source_locator: sourceLocator ? Object.freeze(sourceLocator) : null,
    raw_value: frozenRaw,
    message,
  });
}

export function aggregateL2Status(
  stepStatuses: readonly L2TransformStatus[],
  chapterIssues: readonly L2TransformIssue[],
): L2TransformStatus {
  if (chapterIssues.some((issue) =>
    ["invalid_raw", "record_invalid", "field_omitted"].includes(issue.disposition))) {
    return "invalid_raw";
  }
  if (chapterIssues.some((issue) =>
    issue.disposition === "record_unresolved" ||
    issue.code === "L2_SOURCE_RANGE_AMBIGUOUS")) return "unresolved";
  if (stepStatuses.includes("invalid_raw")) return "invalid_raw";
  if (stepStatuses.includes("unresolved")) return "unresolved";
  if (stepStatuses.includes("partial")) return "partial";
  if (chapterIssues.length > 0) return "partial";
  return "complete";
}

export function validateUnrecognizedFields(
  value: unknown,
  rawPath: string,
): { readonly fields: readonly L2UnrecognizedField[]; readonly issues: readonly L2TransformIssue[] } {
  if (value === undefined) return { fields: Object.freeze([]), issues: Object.freeze([]) };
  if (!Array.isArray(value)) {
    return {
      fields: Object.freeze([]),
      issues: Object.freeze([l2Issue(
        "L2_UNRECOGNIZED_FIELD_INVALID", "error", "field", "record_partial",
        rawPath, null, value, "Unrecognized fields must be an array.",
      )]),
    };
  }
  const fields: L2UnrecognizedField[] = [];
  const issues: L2TransformIssue[] = [];
  for (let index = 0; index < value.length; index += 1) {
    const entry = value[index];
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      issues.push(l2Issue("L2_UNRECOGNIZED_FIELD_INVALID", "warning", "field", "record_partial",
        `${rawPath}[${index}]`, null, entry, "Unrecognized field entry is invalid."));
      continue;
    }
    const record = entry as Record<string, unknown>;
    const name = record.name;
    const fieldValue = record.value;
    const originalOrder = record.originalOrder;
    const span = record.sourceSpan;
    const spanRecord = span && typeof span === "object" && !Array.isArray(span)
      ? span as Record<string, unknown>
      : null;
    const spanValid = spanRecord !== null &&
      Number.isSafeInteger(spanRecord.lineStart) &&
      Number.isSafeInteger(spanRecord.lineEnd) &&
      (spanRecord.lineStart as number) >= 1 &&
      (spanRecord.lineEnd as number) >= 1 &&
      (spanRecord.lineEnd as number) >= (spanRecord.lineStart as number);
    if (typeof name !== "string" || typeof fieldValue !== "string" ||
        typeof originalOrder !== "number" || !Number.isSafeInteger(originalOrder) || originalOrder < 0 ||
        (span !== undefined && span !== null && spanRecord === null)) {
      issues.push(l2Issue("L2_UNRECOGNIZED_FIELD_INVALID", "warning", "field", "record_partial",
        `${rawPath}[${index}]`, null, entry, "Unrecognized field provenance is invalid."));
      continue;
    }
    const sourceSpan = spanValid ? {
      line_start: (span as Record<string, number>).lineStart,
      line_end: (span as Record<string, number>).lineEnd,
    } : null;
    fields.push(Object.freeze({
      name,
      value: fieldValue,
      source_span: sourceSpan ? Object.freeze(sourceSpan) : null,
      original_order: originalOrder,
    }));
  }
  return { fields: Object.freeze(fields), issues: Object.freeze(issues) };
}
