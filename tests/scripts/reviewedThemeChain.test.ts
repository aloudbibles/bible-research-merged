/// <reference types="node" />
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import initSqlJs from "sql.js";
import { describe, expect, it } from "vitest";
import { parseReviewedThemeReference } from "../../scripts/reviewed-theme-chain/reviewedThemeChainReferences.js";
import { normalizeChapterStatus, normalizeStepRowType, normalizeStrengthLabel } from "../../scripts/reviewed-theme-chain/reviewedThemeChainValidation.js";
import { APPLICATION_ID, SCHEMA_VERSION } from "../../scripts/reviewed-theme-chain/importReviewedThemeChainWorkbook.js";
import { parseReviewedThemeChainWorkbook } from "../../scripts/reviewed-theme-chain/reviewedThemeChainWorkbookParser.js";
import { createHash } from "node:crypto";
import { hashReviewedThemeContent, serializeCanonicalReviewedThemeModel } from "../../scripts/reviewed-theme-chain/reviewedThemeChainCanonicalJson.js";

describe("reviewed theme chain Slice B", () => {
  it("normalizes chapter status and detailed row types without conflating them", () => {
    expect(normalizeChapterStatus("强候选", {})).toBe("STRONG_CANDIDATE");
    expect(normalizeChapterStatus("冻结候选", {})).toBe("FROZEN_CANDIDATE");
    expect(normalizeStepRowType("冻结候选", {})).toEqual({ rowType: "FREEZE_CANDIDATE", stepNo: null });
    expect(normalizeStepRowType("Step 8", {})).toEqual({ rowType: "STEP", stepNo: 8 });
  });

  it("preserves strength labels and applies coarse classifications", () => {
    expect(normalizeStrengthLabel("极强接口")).toEqual({ code: "EXTREME", label: "极强接口" });
    expect(normalizeStrengthLabel("强反向")).toEqual({ code: "NON_MATCH", label: "强反向" });
    expect(normalizeStrengthLabel("证据不足")).toEqual({ code: "INSUFFICIENT_EVIDENCE", label: "证据不足" });
  });

  it("parses supported references and leaves narrative and missing references unanchored", () => {
    expect(parseReviewedThemeReference("可1:9–13", "MARK", 1, 2).kind).toBe("VERSE_RANGE");
    expect(parseReviewedThemeReference("王下1全章", "SECOND_KINGS", 1, 1).kind).toBe("WHOLE_CHAPTER");
    expect(parseReviewedThemeReference("可1→2", "MARK", 1, 1).kind).toBe("NARRATIVE_SCOPE");
    expect(parseReviewedThemeReference(null, "MARK", 1, 1).kind).toBe("NONE");
  });

  it("publishes a valid independent SQLite asset with the frozen schema", async () => {
    const wasm = new Uint8Array(await readFile(resolve("node_modules/sql.js/dist/sql-wasm.wasm")));
    const runtime = await initSqlJs({ wasmBinary: wasm.buffer });
    const bytes = new Uint8Array(await readFile(resolve("assets/reviewed-theme-chain/mark-2kings-1-16/brm-reviewed-theme-chain.sqlite")));
    const database = new runtime.Database(bytes);
    try {
      expect(database.exec("PRAGMA application_id")[0]?.values[0]?.[0]).toBe(APPLICATION_ID);
      expect(database.exec("PRAGMA user_version")[0]?.values[0]?.[0]).toBe(SCHEMA_VERSION);
      expect(database.exec("PRAGMA integrity_check")[0]?.values[0]?.[0]).toBe("ok");
      expect(database.exec("PRAGMA foreign_key_check")).toEqual([]);
      expect(database.exec("SELECT count(*) FROM reviewed_theme_dataset")[0]?.values[0]?.[0]).toBe(1);
      expect(database.exec("SELECT count(*) FROM reviewed_theme_revision")[0]?.values[0]?.[0]).toBe(1);
      expect(database.exec("SELECT count(*) FROM reviewed_theme_member")[0]?.values[0]?.[0]).toBe(2);
      expect(database.exec("SELECT count(*) FROM reviewed_theme_chapter")[0]?.values[0]?.[0]).toBe(16);
      expect(database.exec("SELECT count(*) FROM reviewed_theme_step")[0]?.values[0]?.[0]).toBe(168);
      expect(database.exec("SELECT count(*) FROM reviewed_theme_step_member")[0]?.values[0]?.[0]).toBe(336);
    } finally {
      database.close();
    }
  });

  it("parses the frozen workbook deterministically when the authorized source is present", async () => {
    const sourcePath = "C:\\Works\\fingerprints\\Assessment\\冻结开发版 Excel.xlsx";
    let sourceBytes: Uint8Array;
    try {
      sourceBytes = await readFile(sourcePath);
    } catch {
      return;
    }
    const sha256 = createHash("sha256").update(sourceBytes).digest("hex");
    const parsed = await parseReviewedThemeChainWorkbook(sourcePath, sha256, sourceBytes.length);
    expect(parsed.model.chapters).toHaveLength(16);
    expect(parsed.model.members).toHaveLength(2);
    expect(parsed.populatedBusinessRowCount).toBe(parsed.importedBusinessRowCount);
    expect(parsed.inspection.statusConsistency).toHaveLength(16);
  });

  it("keeps canonical IDs and hashes unchanged when member arrays are physically reversed", async () => {
    const sourcePath = "C:\\Works\\fingerprints\\Assessment\\冻结开发版 Excel.xlsx";
    let sourceBytes: Uint8Array;
    try {
      sourceBytes = await readFile(sourcePath);
    } catch {
      return;
    }
    const sha256 = createHash("sha256").update(sourceBytes).digest("hex");
    const parsed = await parseReviewedThemeChainWorkbook(sourcePath, sha256, sourceBytes.length);
    const reversed = {
      ...parsed.model,
      members: [...parsed.model.members].reverse(),
      chapters: parsed.model.chapters.map((chapter) => ({
        ...chapter,
        memberContent: [...chapter.memberContent].reverse(),
        steps: chapter.steps.map((step) => ({
          ...step,
          memberContent: [...step.memberContent].reverse(),
        })),
      })),
    };
    expect(hashReviewedThemeContent(reversed)).toBe(hashReviewedThemeContent(parsed.model));
    expect(serializeCanonicalReviewedThemeModel(reversed)).toBe(serializeCanonicalReviewedThemeModel(parsed.model));
    expect(serializeCanonicalReviewedThemeModel(parsed.model)).not.toContain("left");
    expect(serializeCanonicalReviewedThemeModel(parsed.model)).not.toContain("right");
  });
});
