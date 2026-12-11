import { ReviewedThemeChainV3Error } from "./ReviewedThemeChainV3Errors.js";
import {
  type ReviewedThemeChainV3FieldState,
} from "./ReviewedThemeChainV3Types.js";

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function fieldStateError(message: string, cause?: unknown): never {
  throw new ReviewedThemeChainV3Error("V3_FIELD_STATE_INVALID", message, { cause });
}

export function validateReviewedThemeChainV3FieldState(value: unknown): ReviewedThemeChainV3FieldState {
  if (!isObject(value)) fieldStateError("Field State must be an object.");
  if (value.sourceTable !== "reviewed_theme_chapter" && value.sourceTable !== "reviewed_theme_step") {
    fieldStateError("Field State sourceTable is invalid.");
  }
  if (typeof value.sourceRecordId !== "string" || value.sourceRecordId.length === 0) {
    fieldStateError("Field State sourceRecordId is invalid.");
  }
  if (typeof value.fieldName !== "string" || value.fieldName.length === 0) {
    fieldStateError("Field State fieldName is invalid.");
  }
  if (value.legacyProfileId !== "MARK_2KINGS_LEGACY_V2" && value.legacyProfileId !== "LUKE_1SAMUEL_V2") {
    fieldStateError("Field State legacyProfileId is invalid.");
  }
  if (typeof value.sourceSqliteSha256 !== "string" || !/^[0-9a-f]{64}$/u.test(value.sourceSqliteSha256)) {
    fieldStateError("Field State sourceSqliteSha256 is invalid.");
  }

  const base = {
    sourceTable: value.sourceTable,
    sourceRecordId: value.sourceRecordId,
    fieldName: value.fieldName,
    legacyProfileId: value.legacyProfileId,
    sourceSqliteSha256: value.sourceSqliteSha256,
  } as const;

  if (value.state === "COLUMN_ABSENT") {
    if (value.originalValueJson !== null) fieldStateError("COLUMN_ABSENT must retain a null originalValueJson.");
    return Object.freeze({ ...base, state: "COLUMN_ABSENT", originalValueJson: null });
  }
  if (typeof value.originalValueJson !== "string") {
    fieldStateError("A present source field must retain its JSON-encoded original value.");
  }

  let originalValue: unknown;
  try {
    originalValue = JSON.parse(value.originalValueJson);
  } catch (error) {
    fieldStateError("Field State originalValueJson must contain valid JSON.", error);
  }
  switch (value.state) {
    case "NULL_VALUE":
      if (originalValue !== null) fieldStateError("NULL_VALUE must retain JSON null.");
      return Object.freeze({ ...base, state: "NULL_VALUE", originalValueJson: "null" });
    case "EMPTY_STRING":
      if (originalValue !== "") fieldStateError("EMPTY_STRING must retain the empty string.");
      return Object.freeze({ ...base, state: "EMPTY_STRING", originalValueJson: '""' });
    case "EXPLICIT_UNCLASSIFIED":
      if (originalValue !== "UNCLASSIFIED") {
        fieldStateError("EXPLICIT_UNCLASSIFIED must retain the explicit UNCLASSIFIED value.");
      }
      return Object.freeze({ ...base, state: "EXPLICIT_UNCLASSIFIED", originalValueJson: '"UNCLASSIFIED"' });
    case "PRESENT_VALUE":
      if (originalValue === null || originalValue === "" || originalValue === "UNCLASSIFIED") {
        fieldStateError("PRESENT_VALUE must not collapse a distinct Field State.");
      }
      return Object.freeze({ ...base, state: "PRESENT_VALUE", originalValueJson: value.originalValueJson });
    case "NOT_APPLICABLE":
    case "UNKNOWN_LEGACY":
    case "INVALID_SOURCE_VALUE":
      return Object.freeze({
        ...base,
        state: value.state,
        originalValueJson: value.originalValueJson,
      });
    default:
      fieldStateError("Field State state is invalid.");
  }
}
