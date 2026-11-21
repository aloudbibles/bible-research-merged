/// <reference types="node" />
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import initSqlJs from "sql.js";
import * as XLSX from "xlsx";
import { describe, expect, it } from "vitest";
import { parseReviewedThemeReference } from "../../scripts/reviewed-theme-chain/reviewedThemeChainReferences.js";
import { classifyReferenceKind, normalizeChapterStatus, normalizeStepRowType, normalizeStrengthLabel } from "../../scripts/reviewed-theme-chain/reviewedThemeChainValidation.js";
import { APPLICATION_ID, SCHEMA_VERSION, appendReviewedThemeChainRevision, createReviewedThemeChainDatabase, importReviewedThemeChainWorkbook, publishCheckedAssetPair } from "../../scripts/reviewed-theme-chain/importReviewedThemeChainWorkbook.js";
import { parseReviewedThemeChainWorkbook, readReviewedThemeChainTableMetadata } from "../../scripts/reviewed-theme-chain/reviewedThemeChainWorkbookParser.js";
import { createHash } from "node:crypto";
import { hashReviewedThemeContent, serializeCanonicalReviewedThemeModel } from "../../scripts/reviewed-theme-chain/reviewedThemeChainCanonicalJson.js";

describe("reviewed theme chain Slice B", () => {
  const portableSourcePath = resolve("tests/fixtures/reviewed-theme-chain/冻结开发版 Excel.xlsx");
  const frozenSourcePath = process.env.BRM_REVIEWED_THEME_CHAIN_SOURCE;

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

  it("distinguishes multi-range, narrative, and unparseable references", () => {
    expect(classifyReferenceKind("王下4:1–7,42–44")).toBe("MULTI_RANGE");
    expect(classifyReferenceKind("可1→2")).toBe("NARRATIVE_SCOPE");
    expect(classifyReferenceKind("可13:33–37→可14:32–42")).toBe("NARRATIVE_SCOPE");
    expect(classifyReferenceKind("王下15北国主链")).toBe("NARRATIVE_SCOPE");
    expect(classifyReferenceKind("可16:1–8；16:9–20另列观察")).toBe("NARRATIVE_SCOPE");
    expect(classifyReferenceKind("可3；可7；可9")).toBe("MULTI_RANGE");
    expect(classifyReferenceKind("—")).toBe("NONE");
    expect(classifyReferenceKind(null)).toBe("NONE");

    const parsed = parseReviewedThemeReference("王下4:1–7,42–44", "SECOND_KINGS", 4, 2);
    expect(parsed.kind).toBe("MULTI_RANGE");
    expect(parsed.anchors).toHaveLength(2);
    expect(parsed.anchors[0]).toMatchObject({ startChapter: 4, startVerse: 1, endChapter: 4, endVerse: 7 });
    expect(parsed.anchors[1]).toMatchObject({ startChapter: 4, startVerse: 42, endChapter: 4, endVerse: 44 });

    expect(parseReviewedThemeReference("王下11", "SECOND_KINGS", 11, 1)).toMatchObject({ kind: "WHOLE_CHAPTER", anchors: [{ startChapter: 11, startVerse: null, endVerse: null }] });
    expect(parseReviewedThemeReference("可12", "MARK", 12, 1)).toMatchObject({ kind: "WHOLE_CHAPTER", anchors: [{ startChapter: 12, startVerse: null, endVerse: null }] });
    const markTen = parseReviewedThemeReference("可10:35–40; 51–52", "MARK", 10, 1);
    expect(markTen.kind).toBe("MULTI_RANGE");
    expect(markTen.anchors).toHaveLength(2);
    expect(markTen.anchors[0]).toMatchObject({ startChapter: 10, startVerse: 35, endVerse: 40 });
    expect(markTen.anchors[1]).toMatchObject({ startChapter: 10, startVerse: 51, endVerse: 52 });
    const kingsFifteen = parseReviewedThemeReference("王下15:8–15；23–30", "SECOND_KINGS", 15, 1);
    expect(kingsFifteen.kind).toBe("MULTI_RANGE");
    expect(kingsFifteen.anchors).toHaveLength(2);
    expect(kingsFifteen.anchors[0]).toMatchObject({ startChapter: 15, startVerse: 8, endVerse: 15 });
    expect(kingsFifteen.anchors[1]).toMatchObject({ startChapter: 15, startVerse: 23, endVerse: 30 });
    const wholeChapters = parseReviewedThemeReference("可3；可7；可9", "MARK", 1, 1);
    expect(wholeChapters.kind).toBe("MULTI_RANGE");
    expect(wholeChapters.anchors).toHaveLength(3);
    expect(parseReviewedThemeReference("可1→2、王下7→8→9", "MARK", 1, 1).kind).toBe("NARRATIVE_SCOPE");
    expect(parseReviewedThemeReference("王下15北国主链", "SECOND_KINGS", 15, 1).kind).toBe("NARRATIVE_SCOPE");
    const narrative = parseReviewedThemeReference("可16:1–8；16:9–20另列观察", "MARK", 16, 1);
    expect(narrative.kind).toBe("NARRATIVE_SCOPE");
    expect(narrative.sourceReference).toBe("可16:1–8；16:9–20另列观察");
  });

  it("publishes a valid independent SQLite asset with the frozen schema", async () => {
    const wasm = new Uint8Array(await readFile(resolve("node_modules/sql.js/dist/sql-wasm.wasm")));
    const runtime = await initSqlJs({ wasmBinary: wasm.buffer });
    const bytes = new Uint8Array(await readFile(resolve("assets/reviewed-theme-chain/mark-2kings-1-16/brm-reviewed-theme-chain.sqlite")));
    const manifest = JSON.parse(await readFile(resolve("assets/reviewed-theme-chain/mark-2kings-1-16/brm-reviewed-theme-chain.manifest.json"), "utf8")) as {
      schemaVersion: number;
      currentRevisionId: string;
      revisionCount: number;
      revisions: readonly { revisionNumber: number; importerVersion: string }[];
      sqliteSha256: string;
    };
    expect(manifest.schemaVersion).toBe(2);
    expect(manifest.revisionCount).toBe(2);
    expect(manifest.currentRevisionId).toBe("revision:mark-2kings-1-16:2");
    expect(manifest.revisions.map((revision) => [revision.revisionNumber, revision.importerVersion])).toEqual([
      [1, "BRM_REVIEWED_THEME_CHAIN_IMPORTER_V1"],
      [2, "BRM_REVIEWED_THEME_CHAIN_IMPORTER_V2"],
    ]);
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(manifest.sqliteSha256);
    const database = new runtime.Database(bytes);
    try {
      expect(database.exec("PRAGMA application_id")[0]?.values[0]?.[0]).toBe(APPLICATION_ID);
      expect(database.exec("PRAGMA user_version")[0]?.values[0]?.[0]).toBe(SCHEMA_VERSION);
      expect(database.exec("PRAGMA integrity_check")[0]?.values[0]?.[0]).toBe("ok");
      expect(database.exec("PRAGMA foreign_key_check")).toEqual([]);
      expect(database.exec("SELECT count(*) FROM reviewed_theme_dataset")[0]?.values[0]?.[0]).toBe(1);
      expect(database.exec("SELECT count(*) FROM reviewed_theme_revision")[0]?.values[0]?.[0]).toBe(2);
      expect(database.exec("SELECT count(*) FROM reviewed_theme_member")[0]?.values[0]?.[0]).toBe(4);
      expect(database.exec("SELECT count(*) FROM reviewed_theme_chapter")[0]?.values[0]?.[0]).toBe(32);
      expect(database.exec("SELECT count(*) FROM reviewed_theme_step")[0]?.values[0]?.[0]).toBe(336);
      expect(database.exec("SELECT count(*) FROM reviewed_theme_step_member")[0]?.values[0]?.[0]).toBe(672);
      expect(database.exec("SELECT revision_number,parent_revision_id,supersedes_revision_id,publication_status FROM reviewed_theme_revision ORDER BY revision_number")[0]?.values).toEqual([
        [1, null, null, "SUPERSEDED"],
        [2, "revision:mark-2kings-1-16:1", "revision:mark-2kings-1-16:1", "PUBLISHED"],
      ]);
      expect(database.exec("SELECT revision_number,importer_version FROM reviewed_theme_revision ORDER BY revision_number")[0]?.values).toEqual([
        [1, "BRM_REVIEWED_THEME_CHAIN_IMPORTER_V1"],
        [2, "BRM_REVIEWED_THEME_CHAIN_IMPORTER_V2"],
      ]);

      const rev1Id = "revision:mark-2kings-1-16:1";
      const rev2Id = "revision:mark-2kings-1-16:2";
      const rev1Chapters = database.exec(
        "SELECT c.sequence_no,c.theme_name,c.theme_short_label,c.common_question,c.boundary_counterevidence,c.research_status FROM reviewed_theme_chapter c JOIN reviewed_theme_revision r ON r.revision_id=c.revision_id WHERE r.revision_id=? ORDER BY c.sequence_no",
        [rev1Id],
      )[0]?.values;
      const rev2Chapters = database.exec(
        "SELECT c.sequence_no,c.theme_name,c.theme_short_label,c.common_question,c.boundary_counterevidence,c.research_status FROM reviewed_theme_chapter c JOIN reviewed_theme_revision r ON r.revision_id=c.revision_id WHERE r.revision_id=? ORDER BY c.sequence_no",
        [rev2Id],
      )[0]?.values;
      expect(rev2Chapters).toEqual(rev1Chapters);

      const rev1Steps = database.exec(
        "SELECT c.sequence_no,s.display_order,s.row_type,s.step_no,s.focus,s.correspondence,s.strength_code,s.strength_label,s.anomaly,s.interpretation FROM reviewed_theme_step s JOIN reviewed_theme_chapter c ON c.chapter_theme_id=s.chapter_theme_id WHERE c.revision_id=? ORDER BY c.sequence_no,s.display_order",
        [rev1Id],
      )[0]?.values;
      const rev2Steps = database.exec(
        "SELECT c.sequence_no,s.display_order,s.row_type,s.step_no,s.focus,s.correspondence,s.strength_code,s.strength_label,s.anomaly,s.interpretation FROM reviewed_theme_step s JOIN reviewed_theme_chapter c ON c.chapter_theme_id=s.chapter_theme_id WHERE c.revision_id=? ORDER BY c.sequence_no,s.display_order",
        [rev2Id],
      )[0]?.values;
      expect(rev2Steps).toEqual(rev1Steps);

    } finally {
      database.close();
    }
  });

  it.skipIf(!frozenSourcePath)("parses the frozen workbook deterministically when the authorized source is present", async () => {
    const sourcePath = frozenSourcePath!;
    const sourceBytes = await readFile(sourcePath);
    const sha256 = createHash("sha256").update(sourceBytes).digest("hex");
    const parsed = await parseReviewedThemeChainWorkbook(sourcePath, sha256, sourceBytes.length);
    expect(parsed.model.chapters).toHaveLength(16);
    expect(parsed.model.members).toHaveLength(2);
    expect(parsed.populatedBusinessRowCount).toBe(parsed.importedBusinessRowCount);
    expect(parsed.inspection.statusConsistency).toHaveLength(16);
    expect(parsed.tableRangeMismatchCount).toBe(8);
    expect(parsed.inspection.tableMetadataStatus["01_第1章"]).toBe("DECLARED_TABLE_FOUND");
  });

  it("publishes Revision 2 atomically in disposable copies and returns deterministic NO_OP", async () => {
    const sourcePath = portableSourcePath;
    const temporaryDirectory = await mkdtemp(join(tmpdir(), "brm-reviewed-theme-revision-2-"));
    const temporarySqlite = join(temporaryDirectory, "brm-reviewed-theme-chain.sqlite");
    const temporaryManifest = join(temporaryDirectory, "brm-reviewed-theme-chain.manifest.json");
    try {
      const revision1 = await importReviewedThemeChainWorkbook({
        input: sourcePath,
        output: temporarySqlite,
        manifest: temporaryManifest,
        revisionNumber: 1,
        datasetCode: "MARK_2KINGS_01_16",
      });
      expect(revision1.status).toBe("PUBLISHED");
      const rev1Manifest = revision1.manifest as {
        schemaVersion: number;
        revisionCount: number;
        currentRevisionId: string;
        revisions: readonly { revisionNumber: number; importerVersion: string }[];
      };
      expect(rev1Manifest.schemaVersion).toBe(2);
      expect(rev1Manifest.revisionCount).toBe(1);
      expect(rev1Manifest.currentRevisionId).toBe("revision:mark-2kings-1-16:1");
      expect(rev1Manifest.revisions.map((revision) => [revision.revisionNumber, revision.importerVersion])).toEqual([
        [1, "BRM_REVIEWED_THEME_CHAIN_IMPORTER_V1"],
      ]);
      const first = await importReviewedThemeChainWorkbook({
        input: sourcePath,
        output: temporarySqlite,
        manifest: temporaryManifest,
        revisionNumber: 2,
        datasetCode: "MARK_2KINGS_01_16",
      });
      expect(first.status).toBe("PUBLISHED");
      const rev2Manifest = first.manifest as {
        schemaVersion: number;
        revisionCount: number;
        currentRevisionId: string;
        revisions: readonly { revisionNumber: number; importerVersion: string }[];
        sqliteSha256: string;
      };
      expect(rev2Manifest.schemaVersion).toBe(2);
      expect(rev2Manifest.revisionCount).toBe(2);
      expect(rev2Manifest.currentRevisionId).toBe("revision:mark-2kings-1-16:2");
      expect(rev2Manifest.revisions.map((revision) => [revision.revisionNumber, revision.importerVersion])).toEqual([
        [1, "BRM_REVIEWED_THEME_CHAIN_IMPORTER_V1"],
        [2, "BRM_REVIEWED_THEME_CHAIN_IMPORTER_V2"],
      ]);
      expect(createHash("sha256").update(await readFile(temporarySqlite)).digest("hex")).toBe(rev2Manifest.sqliteSha256);
      const second = await importReviewedThemeChainWorkbook({
        input: sourcePath,
        output: temporarySqlite,
        manifest: temporaryManifest,
        revisionNumber: 2,
        datasetCode: "MARK_2KINGS_01_16",
      });
      expect(second.status).toBe("NO_OP");
      expect(second.sqliteSha256).toBe(first.sqliteSha256);
    } finally {
      await rm(temporaryDirectory, { recursive: true, force: true });
    }
  });

  it("restores the previous SQLite and manifest pair after failed checked replacement", async () => {
    const temporaryDirectory = await mkdtemp(join(tmpdir(), "brm-reviewed-theme-pair-"));
    const sqliteTarget = join(temporaryDirectory, "asset.sqlite");
    const manifestTarget = join(temporaryDirectory, "asset.manifest.json");
    const sqliteTemp = join(temporaryDirectory, "asset.sqlite.next");
    const manifestTemp = join(temporaryDirectory, "asset.manifest.json.next");
    try {
      await writeFile(sqliteTarget, Buffer.from("previous-sqlite"));
      await writeFile(manifestTarget, JSON.stringify({ schemaVersion: 2, sqliteSha256: createHash("sha256").update("previous-sqlite").digest("hex") }));
      await writeFile(sqliteTemp, Buffer.from("new-sqlite"));
      await writeFile(manifestTemp, JSON.stringify({ schemaVersion: 2, sqliteSha256: createHash("sha256").update("new-sqlite").digest("hex") }));
      await expect(publishCheckedAssetPair({
        sqliteTemp,
        manifestTemp,
        sqliteTarget,
        manifestTarget,
        failAfterSqliteReplacement: true,
      })).rejects.toThrow("PUBLICATION_INTERRUPTION_TEST");
      expect(await readFile(sqliteTarget, "utf8")).toBe("previous-sqlite");
      expect(JSON.parse(await readFile(manifestTarget, "utf8")).sqliteSha256).toBe(createHash("sha256").update("previous-sqlite").digest("hex"));
    } finally {
      await rm(temporaryDirectory, { recursive: true, force: true });
    }
  });

  it("appends an independently identified Revision 2 without rewriting Revision 1", async () => {
    const sourcePath = portableSourcePath;
    const sourceBytes = await readFile(sourcePath);
    const revision1Parsed = await parseReviewedThemeChainWorkbook(sourcePath, createHash("sha256").update(sourceBytes).digest("hex"), sourceBytes.length, 1);
    const revision2Parsed = await parseReviewedThemeChainWorkbook(sourcePath, createHash("sha256").update(sourceBytes).digest("hex"), sourceBytes.length, 2);
    const wasm = new Uint8Array(await readFile(resolve("node_modules/sql.js/dist/sql-wasm.wasm")));
    const runtime = await initSqlJs({ wasmBinary: wasm.buffer });
    const revision1 = await createReviewedThemeChainDatabase(runtime, revision1Parsed.model);
    const revision2 = await appendReviewedThemeChainRevision(runtime, revision1, revision2Parsed.model);
    const database = new runtime.Database(revision2);
    try {
      expect(database.exec("PRAGMA integrity_check")[0]?.values[0]?.[0]).toBe("ok");
      expect(database.exec("PRAGMA foreign_key_check")).toEqual([]);
      expect(database.exec("SELECT revision_number FROM reviewed_theme_revision ORDER BY revision_number")[0]?.values).toEqual([[1], [2]]);
      expect(database.exec("SELECT count(*) FROM reviewed_theme_chapter_member")[0]?.values[0]?.[0]).toBe(64);
    } finally {
      database.close();
    }
  });

  it.skipIf(!frozenSourcePath)("reads real OOXML table names and refs and distinguishes metadata states", async () => {
    const sourcePath = frozenSourcePath!;
    const tableMetadata = await readReviewedThemeChainTableMetadata(sourcePath);
    expect(tableMetadata.status["01_第1章"]).toBe("DECLARED_TABLE_FOUND");
    expect(tableMetadata.metadata["01_第1章"]).toEqual([{ tableName: "TChapter01", ref: "A1:J3" }]);
    expect(tableMetadata.tables["01_第1章"]).toEqual(["A1:J3"]);
  });

  it("keeps canonical IDs and hashes unchanged when workbook member columns are physically reversed", async () => {
    const sourcePath = portableSourcePath;
    const sourceBytes = await readFile(sourcePath);
    const sha256 = createHash("sha256").update(sourceBytes).digest("hex");
    const parsed = await parseReviewedThemeChainWorkbook(sourcePath, sha256, sourceBytes.length);

    const reversedWorkbook = XLSX.read(sourceBytes, { type: "buffer", cellFormula: true, defval: null, cellStyles: true });
    const swapColumns = (sheetName: string, leftColumn: number, rightColumn: number, leftNeighbor?: number, rightNeighbor?: number) => {
      const sheet = reversedWorkbook.Sheets[sheetName];
      const range = XLSX.utils.decode_range(sheet["!ref"] ?? "A1");
      for (let row = range.s.r; row <= range.e.r; row += 1) {
        const leftColumns = leftNeighbor === undefined ? [leftColumn] : [leftColumn, leftNeighbor];
        const rightColumns = rightNeighbor === undefined ? [rightColumn] : [rightColumn, rightNeighbor];
        const leftCells = leftColumns.map((column) => {
          const address = XLSX.utils.encode_cell({ r: row, c: column });
          return sheet[address];
        });
        const rightCells = rightColumns.map((column) => {
          const address = XLSX.utils.encode_cell({ r: row, c: column });
          return sheet[address];
        });
        for (let index = 0; index < leftColumns.length; index += 1) {
          const leftAddress = XLSX.utils.encode_cell({ r: row, c: leftColumns[index] });
          const rightAddress = XLSX.utils.encode_cell({ r: row, c: rightColumns[index] });
          if (rightCells[index] === undefined) delete sheet[leftAddress];
          else sheet[leftAddress] = rightCells[index];
          if (leftCells[index] === undefined) delete sheet[rightAddress];
          else sheet[rightAddress] = leftCells[index];
        }
      }
    };

    for (let sequence = 1; sequence <= 16; sequence += 1) {
      const sheetName = `${String(sequence).padStart(2, "0")}_第${sequence}章`;
      swapColumns(sheetName, 2, 4, 3, 5);
    }
    swapColumns("01_主题总表", 3, 4);
    swapColumns("01_复核总表_正序去重", 3, 4);

    const reversedBytes = XLSX.write(reversedWorkbook, { bookType: "xlsx", type: "buffer" }) as Uint8Array;
    const temporaryDirectory = await mkdtemp(join(tmpdir(), "brm-reviewed-theme-chain-"));
    const reversedPath = join(temporaryDirectory, "reversed.xlsx");
    try {
      await writeFile(reversedPath, reversedBytes);
      const reversedParsed = await parseReviewedThemeChainWorkbook(reversedPath, sha256, reversedBytes.length);
      expect(hashReviewedThemeContent(reversedParsed.model)).toBe(hashReviewedThemeContent(parsed.model));
      expect(serializeCanonicalReviewedThemeModel(reversedParsed.model)).toBe(serializeCanonicalReviewedThemeModel(parsed.model));
    } finally {
      await rm(temporaryDirectory, { recursive: true, force: true });
    }
    expect(serializeCanonicalReviewedThemeModel(parsed.model)).not.toContain("left");
    expect(serializeCanonicalReviewedThemeModel(parsed.model)).not.toContain("right");
  });
});
