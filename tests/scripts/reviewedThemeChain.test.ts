/// <reference types="node" />
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import initSqlJs from "sql.js";
import * as XLSX from "xlsx";
import { describe, expect, it } from "vitest";
import { parseReviewedThemeReference } from "../../scripts/reviewed-theme-chain/reviewedThemeChainReferences.js";
import { classifyReferenceKind, normalizeChapterStatus, normalizeStepRowType, normalizeStrengthLabel, normalizeSourceProvider } from "../../scripts/reviewed-theme-chain/reviewedThemeChainValidation.js";
import { APPLICATION_ID, SCHEMA_VERSION, appendReviewedThemeChainRevision, createReviewedThemeChainDatabase, importReviewedThemeChainWorkbook, publishCheckedAssetPair, parseArguments, migrateReviewedThemeChainDatabase, reviewedThemeRevisionResearchRows } from "../../scripts/reviewed-theme-chain/importReviewedThemeChainWorkbook.js";
import { parseReviewedThemeChainWorkbook, readReviewedThemeChainTableMetadata } from "../../scripts/reviewed-theme-chain/reviewedThemeChainWorkbookParser.js";
import { createHash } from "node:crypto";
import { hashReviewedThemeContent, serializeCanonicalReviewedThemeModel } from "../../scripts/reviewed-theme-chain/reviewedThemeChainCanonicalJson.js";
import { summarizeReviewedThemeChainDiff } from "../../scripts/reviewed-theme-chain/reviewedThemeChainDiff.js";

describe("reviewed theme chain Slice B", () => {
  const portableSourcePath = resolve("tests/fixtures/reviewed-theme-chain/冻结开发版 Excel.xlsx");
  const frozenSourcePath = process.env.BRM_REVIEWED_THEME_CHAIN_SOURCE;
  const publicationCreatedAt = "2026-01-02T03:04:05.000Z";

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
    expect(manifest.schemaVersion).toBe(3);
    expect(manifest.revisionCount).toBe(3);
    expect(manifest.currentRevisionId).toBe("revision:mark-2kings-1-16:3");
    expect(manifest.revisions.map((revision) => [revision.revisionNumber, revision.importerVersion])).toEqual([
      [1, "BRM_REVIEWED_THEME_CHAIN_IMPORTER_V1"],
      [2, "BRM_REVIEWED_THEME_CHAIN_IMPORTER_V2"],
      [3, "BRM_REVIEWED_THEME_CHAIN_IMPORTER_V3"],
    ]);
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(manifest.sqliteSha256);
    const database = new runtime.Database(bytes);
    try {
      expect(database.exec("PRAGMA application_id")[0]?.values[0]?.[0]).toBe(APPLICATION_ID);
      expect(database.exec("PRAGMA user_version")[0]?.values[0]?.[0]).toBe(SCHEMA_VERSION);
      expect(database.exec("PRAGMA integrity_check")[0]?.values[0]?.[0]).toBe("ok");
      expect(database.exec("PRAGMA foreign_key_check")).toEqual([]);
      expect(database.exec("SELECT count(*) FROM reviewed_theme_dataset")[0]?.values[0]?.[0]).toBe(1);
      expect(database.exec("SELECT count(*) FROM reviewed_theme_revision")[0]?.values[0]?.[0]).toBe(3);
      expect(database.exec("SELECT count(*) FROM reviewed_theme_member")[0]?.values[0]?.[0]).toBe(6);
      expect(database.exec("SELECT count(*) FROM reviewed_theme_chapter")[0]?.values[0]?.[0]).toBe(48);
      expect(database.exec("SELECT count(*) FROM reviewed_theme_step")[0]?.values[0]?.[0]).toBe(504);
      expect(database.exec("SELECT count(*) FROM reviewed_theme_step_member")[0]?.values[0]?.[0]).toBe(1008);
      expect(database.exec("SELECT revision_number,parent_revision_id,supersedes_revision_id,publication_status FROM reviewed_theme_revision ORDER BY revision_number")[0]?.values).toEqual([
        [1, null, null, "SUPERSEDED"],
        [2, "revision:mark-2kings-1-16:1", "revision:mark-2kings-1-16:1", "SUPERSEDED"],
        [3, "revision:mark-2kings-1-16:2", "revision:mark-2kings-1-16:2", "PUBLISHED"],
      ]);
      expect(database.exec("SELECT revision_number,importer_version FROM reviewed_theme_revision ORDER BY revision_number")[0]?.values).toEqual([
        [1, "BRM_REVIEWED_THEME_CHAIN_IMPORTER_V1"],
        [2, "BRM_REVIEWED_THEME_CHAIN_IMPORTER_V2"],
        [3, "BRM_REVIEWED_THEME_CHAIN_IMPORTER_V3"],
      ]);
      expect(database.exec("SELECT revision_number,source_provider FROM reviewed_theme_revision ORDER BY revision_number")[0]?.values)
        .toEqual([[1, "AloudBibles"], [2, "AloudBibles"], [3, "AloudBibles"]]);
      expect(database.exec("SELECT revision_number,content_hash FROM reviewed_theme_revision WHERE revision_number<3 ORDER BY revision_number")[0]?.values)
        .toEqual([
          [1, "4c67f1798d95757285864b5c8717c732db031c7a882319354afbb07db40e0e71"],
          [2, "771c4b303c7342ffbfee7f11409c4822e34278db7c485d21a63cfc1295e0f9b6"],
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
      const revisedThemes = database.exec("SELECT sequence_no,theme_name FROM reviewed_theme_chapter WHERE revision_id='revision:mark-2kings-1-16:3' AND sequence_no BETWEEN 7 AND 14 ORDER BY sequence_no")[0]?.values;
      expect(revisedThemes).toEqual([
        [7, "听辨"], [8, "定夺／顺服"], [9, "是，就说是／忠实输出"], [10, "获取还是领受"],
        [11, "领受后的使用权"], [12, "领受后的处置权"], [13, "领受后的警醒"], [14, "价值的衡量"],
      ]);
      expect(database.exec("SELECT source_file_hash FROM reviewed_theme_revision WHERE revision_number=3")[0]?.values[0]?.[0])
        .toBe("ea3c1f8bf8b73f3585aa7b420d1babbe0e2c231da2223be802feed44a7f9293f");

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
        createdAt: publicationCreatedAt,
      });
      expect(revision1.status).toBe("PUBLISHED");
      const rev1Manifest = revision1.manifest as {
        schemaVersion: number;
        revisionCount: number;
        currentRevisionId: string;
        revisions: readonly { revisionNumber: number; importerVersion: string }[];
      };
      expect(rev1Manifest.schemaVersion).toBe(3);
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
        createdAt: publicationCreatedAt,
      });
      expect(first.status).toBe("PUBLISHED");
      const rev2Manifest = first.manifest as {
        schemaVersion: number;
        revisionCount: number;
        currentRevisionId: string;
        revisions: readonly { revisionNumber: number; importerVersion: string }[];
        sqliteSha256: string;
      };
      expect(rev2Manifest.schemaVersion).toBe(3);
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
        createdAt: publicationCreatedAt,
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
      await writeFile(manifestTarget, JSON.stringify({ schemaVersion: 3, sqliteSha256: createHash("sha256").update("previous-sqlite").digest("hex") }));
      await writeFile(sqliteTemp, Buffer.from("new-sqlite"));
      await writeFile(manifestTemp, JSON.stringify({ schemaVersion: 3, sqliteSha256: createHash("sha256").update("new-sqlite").digest("hex") }));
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
    const revision1Parsed = await parseReviewedThemeChainWorkbook(sourcePath, createHash("sha256").update(sourceBytes).digest("hex"), sourceBytes.length, 1, "AloudBibles", publicationCreatedAt);
    const revision2Parsed = await parseReviewedThemeChainWorkbook(sourcePath, createHash("sha256").update(sourceBytes).digest("hex"), sourceBytes.length, 2, "AloudBibles", publicationCreatedAt);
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

    const reversedWorkbook = XLSX.read(sourceBytes, { type: "buffer", cellFormula: true, cellStyles: true });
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

  it("normalizes CLI providers without inferring authorship, case, or internal spaces", () => {
    const args = ["--input", "source.xlsx", "--output", "asset.sqlite", "--manifest", "manifest.json"];
    expect(parseArguments(args).sourceProvider).toBe("AloudBibles");
    for (const [input, expected] of [
      ["AloudBibles", "AloudBibles"], ["  AloudBibles  ", "AloudBibles"],
      ["资料 提供者", "资料 提供者"], ["aLoUd  Bibles", "aLoUd  Bibles"],
      ["界".repeat(120), "界".repeat(120)],
    ]) expect(parseArguments([...args, "--source-provider", input]).sourceProvider).toBe(expected);
    for (const invalid of ["   ", "x".repeat(121)]) {
      expect(() => normalizeSourceProvider(invalid)).toThrow("SOURCE_PROVIDER_INVALID");
    }
  });

  it("migrates two legacy revisions without changing hashes or any child rows and is repeat-safe", async () => {
    const bytes = await readFile(portableSourcePath);
    const hash = createHash("sha256").update(bytes).digest("hex");
    const runtime = await initSqlJs({ wasmBinary: (await readFile(resolve("node_modules/sql.js/dist/sql-wasm.wasm"))).buffer });
    const first = (await parseReviewedThemeChainWorkbook(portableSourcePath, hash, bytes.length, 1, "AloudBibles", publicationCreatedAt)).model;
    const second = (await parseReviewedThemeChainWorkbook(portableSourcePath, hash, bytes.length, 2, "AloudBibles", publicationCreatedAt)).model;
    const database = new runtime.Database(await appendReviewedThemeChainRevision(runtime, await createReviewedThemeChainDatabase(runtime, first), second));
    try {
      database.run("ALTER TABLE reviewed_theme_revision DROP COLUMN source_provider; PRAGMA user_version=1");
      const legacy = Buffer.from(database.export());
      const originalBytes = Buffer.from(legacy);
      const originalHashes = database.exec("SELECT revision_id,content_hash,importer_version FROM reviewed_theme_revision ORDER BY 1");
      const originalResearch = [1, 2].map((number) => reviewedThemeRevisionResearchRows(database, `revision:mark-2kings-1-16:${number}`));
      const migratedBytes = migrateReviewedThemeChainDatabase(runtime, legacy);
      expect(legacy).toEqual(originalBytes);
      const migrated = new runtime.Database(migratedBytes);
      try {
        expect(migrated.exec("PRAGMA user_version")[0].values[0][0]).toBe(2);
        expect(migrated.exec("SELECT source_provider FROM reviewed_theme_revision ORDER BY revision_number")[0].values).toEqual([["AloudBibles"], ["AloudBibles"]]);
        expect(migrated.exec("SELECT revision_id,content_hash,importer_version FROM reviewed_theme_revision ORDER BY 1")).toEqual(originalHashes);
        expect([1, 2].map((number) => reviewedThemeRevisionResearchRows(migrated, `revision:mark-2kings-1-16:${number}`))).toEqual(originalResearch);
        expect(migrateReviewedThemeChainDatabase(runtime, migratedBytes)).toEqual(migratedBytes);
      } finally { migrated.close(); }
    } finally { database.close(); }
  });

  it("persists same-version migration columns and preserves old rows after reopen", async () => {
    const bytes = await readFile(portableSourcePath);
    const hash = createHash("sha256").update(bytes).digest("hex");
    const runtime = await initSqlJs({ wasmBinary: (await readFile(resolve("node_modules/sql.js/dist/sql-wasm.wasm"))).buffer });
    const model = (await parseReviewedThemeChainWorkbook(portableSourcePath, hash, bytes.length, 1, "AloudBibles", publicationCreatedAt)).model;
    const database = new runtime.Database(await createReviewedThemeChainDatabase(runtime, model));
    try {
      database.run("ALTER TABLE reviewed_theme_chapter DROP COLUMN research_confidence");
      database.run("ALTER TABLE reviewed_theme_step DROP COLUMN evidence_strength");
      database.run("ALTER TABLE reviewed_theme_step DROP COLUMN support_assessment");
      database.run("PRAGMA user_version=2");
      const before = Buffer.from(database.export());
      const oldChapterRows = database.exec("SELECT chapter_theme_id,sequence_no,theme_name FROM reviewed_theme_chapter ORDER BY chapter_theme_id");
      const oldRevisionRows = database.exec("SELECT revision_id,revision_number,content_hash FROM reviewed_theme_revision ORDER BY revision_id");
      const migratedBytes = migrateReviewedThemeChainDatabase(runtime, before);
      const reopened = new runtime.Database(migratedBytes);
      try {
        const chapterColumns = reopened.exec("PRAGMA table_info(reviewed_theme_chapter)")[0]?.values.map((row) => String(row[1]));
        const stepColumns = reopened.exec("PRAGMA table_info(reviewed_theme_step)")[0]?.values.map((row) => String(row[1]));
        expect(chapterColumns).toContain("research_confidence");
        expect(stepColumns).toContain("evidence_strength");
        expect(stepColumns).toContain("support_assessment");
        expect(reopened.exec("SELECT chapter_theme_id,sequence_no,theme_name FROM reviewed_theme_chapter ORDER BY chapter_theme_id"))
          .toEqual(oldChapterRows);
        expect(reopened.exec("SELECT revision_id,revision_number,content_hash FROM reviewed_theme_revision ORDER BY revision_id"))
          .toEqual(oldRevisionRows);
      } finally {
        reopened.close();
      }
    } finally {
      database.close();
    }
  });

  it("publishes revised workbook provenance as Revision 3 and proves exact NO_OP and provider conflicts", async () => {
    const directory = await mkdtemp(join(tmpdir(), "brm-theme-provider-"));
    const output = join(directory, "asset.sqlite");
    const manifest = join(directory, "asset.json");
    const input = join(directory, "下载更新后的冻结开发版 Excel.xlsx");
    try {
      const options = { input: portableSourcePath, output, manifest, datasetCode: "MARK_2KINGS_01_16", createdAt: publicationCreatedAt };
      await importReviewedThemeChainWorkbook({ ...options, revisionNumber: 1 });
      await importReviewedThemeChainWorkbook({ ...options, revisionNumber: 2 });
      const workbook = XLSX.read(await readFile(portableSourcePath), { type: "buffer" });
      workbook.Sheets["01_主题总表"].B2.v = "Updated test theme";
      await writeFile(input, XLSX.write(workbook, { bookType: "xlsx", type: "buffer" }));
      const bytes = await readFile(input);
      const hash = createHash("sha256").update(bytes).digest("hex");
      const prepared = (await parseReviewedThemeChainWorkbook(input, hash, bytes.length, 3, "资料提供者")).model;
      const runtime = await initSqlJs({ wasmBinary: (await readFile(resolve("node_modules/sql.js/dist/sql-wasm.wasm"))).buffer });
      const previous = new runtime.Database(await readFile(output));
      try {
        const diff = summarizeReviewedThemeChainDiff(previous, "revision:mark-2kings-1-16:2", prepared);
        expect(diff.chapters[0].themeName.changed).toBe(true);
        expect(diff.chapters.slice(1).every((chapter) => !chapter.themeName.changed)).toBe(true);
        expect(diff.chapters.every((chapter) => chapter.stepAddedCount === 0 && chapter.stepDeletedCount === 0 &&
          chapter.stepModifiedCount === 0 && chapter.referenceChangeCount === 0 &&
          !chapter.memberSummaryChanged && !chapter.actionChainChanged)).toBe(true);
      } finally { previous.close(); }
      const changedProvider = (await parseReviewedThemeChainWorkbook(input, hash, bytes.length, 3, "Other Provider")).model;
      expect(changedProvider.chapters).toEqual(prepared.chapters);
      expect(changedProvider.revision.contentHash).not.toBe(prepared.revision.contentHash);
      const result = await importReviewedThemeChainWorkbook({ ...options, input, revisionNumber: 3, sourceProvider: "  资料提供者  " });
      expect(result.status).toBe("PUBLISHED");
      const published = JSON.parse(await readFile(manifest, "utf8"));
      expect(published).toMatchObject({
        schemaVersion: 3, userVersion: 2, currentRevisionNumber: 3, revisionCount: 3,
        sourceProvider: "资料提供者", importerVersion: "BRM_REVIEWED_THEME_CHAIN_IMPORTER_V3",
        parentRevisionId: "revision:mark-2kings-1-16:2", supersedesRevisionId: "revision:mark-2kings-1-16:2",
      });
      expect(published.sourceIdentities).toEqual([{
        sourceFileName: "下载更新后的冻结开发版 Excel.xlsx",
        sourceFileHash: published.sourceFileSha256,
      }]);
      expect(published.revisions.map((entry: { sourceProvider: string }) => entry.sourceProvider)).toEqual(["AloudBibles", "AloudBibles", "资料提供者"]);
      const before = [await readFile(output), await readFile(manifest)];
      expect((await importReviewedThemeChainWorkbook({ ...options, input, revisionNumber: 3, sourceProvider: "资料提供者" })).status).toBe("NO_OP");
      expect([await readFile(output), await readFile(manifest)]).toEqual(before);
      await expect(importReviewedThemeChainWorkbook({ ...options, input, revisionNumber: 3, sourceProvider: "Other Provider" })).rejects.toThrow("PARITY_FAILED");
      expect([await readFile(output), await readFile(manifest)]).toEqual(before);
    } finally { await rm(directory, { recursive: true, force: true }); }
  }, 10_000);
});
