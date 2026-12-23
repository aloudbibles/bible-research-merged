import { describe, expect, it } from "vitest";
import {
  REVIEWED_THEME_CHAIN_V3_FIELD_STATES,
  validateReviewedThemeChainV3FieldState,
} from "../../../src/core/reviewedThemeChainV3/index.js";

describe("Reviewed Theme Chain v3 Field State contract", () => {
  it("retains each defined state without collapsing source distinctions", () => {
    const values: Record<(typeof REVIEWED_THEME_CHAIN_V3_FIELD_STATES)[number], string | null> = {
      PRESENT_VALUE: "\"source value\"",
      COLUMN_ABSENT: null,
      NULL_VALUE: "null",
      EMPTY_STRING: "\"\"",
      EXPLICIT_UNCLASSIFIED: "\"UNCLASSIFIED\"",
      NOT_APPLICABLE: "null",
      UNKNOWN_LEGACY: "\"legacy value\"",
      INVALID_SOURCE_VALUE: "\"invalid source value\"",
    };

    for (const state of REVIEWED_THEME_CHAIN_V3_FIELD_STATES) {
      const fieldState = validateReviewedThemeChainV3FieldState({
        sourceTable: "reviewed_theme_step",
        sourceRecordId: "step:1",
        fieldName: "support_assessment",
        state,
        originalValueJson: values[state],
        legacyProfileId: "LUKE_1SAMUEL_V2",
        sourceSqliteSha256: "a".repeat(64),
      });

      expect(fieldState.state).toBe(state);
      expect(fieldState.originalValueJson).toBe(values[state]);
      expect(Object.isFrozen(fieldState)).toBe(true);
    }
  });

  it("rejects state/value combinations that would erase source meaning", () => {
    const base = {
      sourceTable: "reviewed_theme_chapter",
      sourceRecordId: "chapter:1",
      fieldName: "research_confidence",
      legacyProfileId: "MARK_2KINGS_LEGACY_V2",
      sourceSqliteSha256: "b".repeat(64),
    };

    expect(() => validateReviewedThemeChainV3FieldState({
      ...base,
      state: "COLUMN_ABSENT",
      originalValueJson: "null",
    })).toThrow(expect.objectContaining({ code: "V3_FIELD_STATE_INVALID" }));
    expect(() => validateReviewedThemeChainV3FieldState({
      ...base,
      state: "NULL_VALUE",
      originalValueJson: "\"\"",
    })).toThrow(expect.objectContaining({ code: "V3_FIELD_STATE_INVALID" }));
    expect(() => validateReviewedThemeChainV3FieldState({
      ...base,
      state: "EXPLICIT_UNCLASSIFIED",
      originalValueJson: "\"unclassified\"",
    })).toThrow(expect.objectContaining({ code: "V3_FIELD_STATE_INVALID" }));
    expect(() => validateReviewedThemeChainV3FieldState({
      ...base,
      state: "PRESENT_VALUE",
      originalValueJson: "null",
    })).toThrow(expect.objectContaining({ code: "V3_FIELD_STATE_INVALID" }));
    expect(() => validateReviewedThemeChainV3FieldState({
      ...base,
      state: "PRESENT_VALUE",
      originalValueJson: "\"UNCLASSIFIED\"",
    })).toThrow(expect.objectContaining({ code: "V3_FIELD_STATE_INVALID" }));
    expect(() => validateReviewedThemeChainV3FieldState({
      ...base,
      state: "COLUMN_ABSENT",
      originalValueJson: "\"\"",
    })).toThrow(expect.objectContaining({ code: "V3_FIELD_STATE_INVALID" }));
  });
});
