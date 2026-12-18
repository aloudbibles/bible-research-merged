/// <reference types="node" />
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import * as XLSX from "xlsx";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { parseCandidateThemeChainWorkbook } from "../../../src/application/themeChainExcel/index.js";
import type { ThemeChainResearchCandidatePresentation } from "../../../src/application/themeChainPresentation/ThemeChainPresentationModel.js";
import {
  SavedThemeChainSqliteError,
  exportSavedThemeChainSqlite,
  openSavedThemeChainSqlite,
  readSavedThemeChainMetadata,
} from "../../../src/platform/sqlite/SavedThemeChainSqlite.js";
import {
  SqliteThemeChainImportStaging,
  compareCandidateDataset,
  type CandidateDataset,
  type ThemeChainImportChapter,
} from "../../../src/platform/sqlite/SqliteThemeChainImportStaging.js";
import { initializeSqlJs } from "../../../src/platform/sqlite/initializeSqlJs.js";

let wasmBinary: Uint8Array;
const stagingInstances: SqliteThemeChainImportStaging[] = [];

beforeAll(async () => {
  wasmBinary = new Uint8Array(await readFile(
    new URL("../../../node_modules/sql.js/dist/sql-wasm.wasm", import.meta.url),
  ));
});

afterEach(async () => {
  await Promise.all(stagingInstances.splice(0).map((instance) => instance.close()));
});

async function openStaging(): Promise<SqliteThemeChainImportStaging> {
  const staging = await SqliteThemeChainImportStaging.open({ wasmBinary });
  stagingInstances.push(staging);
  return staging;
}

function candidate(
  datasetId: string,
  chapterIndex: number,
  candidateIndex: number,
): ThemeChainResearchCandidatePresentation {
  const chapter = chapterIndex + 1;
  const number = String(candidateIndex + 1).padStart(2, "0");
  const provenance = {
    authority: "REVIEWED" as const,
    sourceId: `source:${datasetId}`,
    revisionId: `revision:${datasetId}:1`,
    datasetId,
  };
  return {
    id: `candidate:${datasetId}:${chapter}:${number}`,
    candidateNumber: `A${number}`,
    chapterThemeId: `chapter:${datasetId}:${chapter}`,
    status: "候选（未确认）",
    candidateClass: "RESEARCH_CANDIDATE",
    formalStepClass: "NOT_CONFIRMED_STEP",
    sourceReference: `参考:${datasetId}:${chapter}:${number}`,
    scriptureGroups: [{
      id: `scripture:${datasetId}:${chapter}:${number}`,
      label: "经文",
      passages: [{
        id: `passage:${datasetId}:${chapter}:${number}`,
        workCode: "UNSPECIFIED",
        bookNumber: chapterIndex < 2 ? 23 : 8,
        chapterNumber: chapter,
        absoluteChapterNumber: chapterIndex < 2 ? 1059 + chapter : 268 + chapter,
        verseStart: 1,
        verseEnd: 3,
        displayReference: `${datasetId} ${chapter}:1-3`,
        navigation: { kind: "unsupported", reason: "saved-test" },
        provenance,
      }],
      provenance,
    }],
    evidenceStrength: "中",
    observations: [`观察:${datasetId}:${chapter}:${number}`],
    counterevidence: [`反证:${datasetId}:${chapter}:${number}`],
    limitations: [`限制:${datasetId}:${chapter}:${number}`],
    provenance,
    extensionJson: {
      datasetId,
      nested: { preserve: true, values: ["甲", "乙"] },
    },
  };
}

function syntheticDataset(datasetId: string, candidateCount = 36): CandidateDataset {
  const chapters: ThemeChainImportChapter[] = Array.from({ length: 4 }, (_, index) => ({
    chapterThemeId: `chapter:${datasetId}:${index + 1}`,
    sequenceNo: index + 1,
    themeName: `主题:${datasetId}:${index + 1}`,
    commonQuestion: `共同问题:${datasetId}:${index + 1}`,
    extensionJson: { chapter: index + 1, retained: true },
  }));
  const candidates = Array.from({ length: candidateCount }, (_, index) =>
    candidate(datasetId, Math.floor(index / 9), index % 9));
  return {
    formulaId: `formula:${datasetId}`,
    datasetId,
    chapters,
    candidates,
    formalStepCount: 0,
    extensionJson: { root: datasetId, nested: [1, 2, { 中文: "保留" }] },
  };
}

async function stageDataset(dataset: CandidateDataset, sourceHash: string):
Promise<{ staging: SqliteThemeChainImportStaging; sessionId: string }> {
  const staging = await openStaging();
  const session = await staging.createSession({
    formulaId: dataset.formulaId,
    datasetId: dataset.datasetId,
    sourceFileName: `${dataset.datasetId}.xlsx`,
    sourceHash,
  });
  await staging.writeCandidateDataset(session.sessionId, dataset);
  return { staging, sessionId: session.sessionId };
}

async function tamperSaved(bytes: Uint8Array, sqlText: string): Promise<Uint8Array> {
  const sql = await initializeSqlJs({ wasmBinary });
  const database = new sql.Database(bytes.slice());
  database.run(sqlText);
  const output = new Uint8Array(database.export());
  database.close();
  return output;
}

async function expectSavedError(
  bytes: Uint8Array,
  code: SavedThemeChainSqliteError["code"],
): Promise<void> {
  await expect(openSavedThemeChainSqlite(bytes, { wasmBinary }))
    .rejects.toMatchObject({ code });
}

describe("SavedThemeChainSqliteRoundtrip", () => {
  it("SAVED-01/02 exports a specified Session and produces a SQLite byte file", async () => {
    const dataset = syntheticDataset("saved-a");
    const { staging, sessionId } = await stageDataset(dataset, "a".repeat(64));
    const bytes = await exportSavedThemeChainSqlite(staging, sessionId, { wasmBinary });
    expect(bytes.byteLength).toBeGreaterThan(0);
    expect(String.fromCharCode(...bytes.slice(0, 16))).toBe("SQLite format 3\u0000");
  });

  it("SAVED-03/04 reopens and deeply matches the complete Candidate Dataset", async () => {
    const dataset = syntheticDataset("saved-roundtrip");
    const { staging, sessionId } = await stageDataset(dataset, "b".repeat(64));
    const bytes = await exportSavedThemeChainSqlite(staging, sessionId, { wasmBinary });
    const restored = await openSavedThemeChainSqlite(bytes, { wasmBinary });
    const comparison = compareCandidateDataset(dataset, restored);
    expect(comparison).toEqual({ equal: true, mismatches: [] });
  });

  it("SAVED-SOURCE preserves the original Excel name and source hash in metadata", async () => {
    const dataset = syntheticDataset("saved-source");
    const staging = await openStaging();
    const sourceFileName = "n447_主题链_赛1-4_得1-4_V2_修正版.xlsx";
    const sourceHash = "a".repeat(64);
    const session = await staging.createSession({
      formulaId: dataset.formulaId,
      datasetId: dataset.datasetId,
      sourceFileName,
      sourceHash,
    });
    await staging.writeCandidateDataset(session.sessionId, dataset);
    const bytes = await exportSavedThemeChainSqlite(staging, session.sessionId, { wasmBinary });
    const { readSavedThemeChainMetadata } = await import("../../../src/platform/sqlite/SavedThemeChainSqlite.js");
    const metadata = await readSavedThemeChainMetadata(bytes, { wasmBinary });
    expect(metadata.sourceFileName).toBe(sourceFileName);
    expect(metadata.sourceHash).toBe(sourceHash);
  });

  it("SAVED-OLD restores a legacy source name and reports an absent name honestly", async () => {
    const dataset = syntheticDataset("saved-legacy-source");
    const staging = await openStaging();
    const session = await staging.createSession({
      formulaId: dataset.formulaId,
      datasetId: dataset.datasetId,
      sourceFileName: "legacy-source.xlsx",
      sourceHash: "b".repeat(64),
    });
    await staging.writeCandidateDataset(session.sessionId, dataset);
    const exported = await exportSavedThemeChainSqlite(staging, session.sessionId, { wasmBinary });
    const legacy = await tamperSaved(exported,
      "ALTER TABLE saved_theme_chain_metadata DROP COLUMN source_file_name;");
    const legacyMetadata = await readSavedThemeChainMetadata(legacy, { wasmBinary });
    expect(legacyMetadata.sourceFileName).toBe("legacy-source.xlsx");
    await expect(openSavedThemeChainSqlite(legacy, { wasmBinary })).resolves.toBeDefined();

    const withoutName = await tamperSaved(legacy,
      "UPDATE import_session SET source_file_name = '';");
    const withoutNameMetadata = await readSavedThemeChainMetadata(withoutName, { wasmBinary });
    expect(withoutNameMetadata.sourceFileName).toBeNull();
  });

  it("SAVED-05 preserves root and chapter/candidate extensionJson", async () => {
    const dataset = syntheticDataset("saved-extension");
    const { staging, sessionId } = await stageDataset(dataset, "c".repeat(64));
    const restored = await openSavedThemeChainSqlite(
      await exportSavedThemeChainSqlite(staging, sessionId, { wasmBinary }),
      { wasmBinary },
    );
    expect(restored.extensionJson).toEqual(dataset.extensionJson);
    expect(restored.chapters[0]!.extensionJson).toEqual(dataset.chapters[0]!.extensionJson);
    expect(restored.candidates[0]!.extensionJson).toEqual(dataset.candidates[0]!.extensionJson);
  });

  it("SAVED-06 preserves Scripture References", async () => {
    const dataset = syntheticDataset("saved-scripture");
    const { staging, sessionId } = await stageDataset(dataset, "d".repeat(64));
    const restored = await openSavedThemeChainSqlite(
      await exportSavedThemeChainSqlite(staging, sessionId, { wasmBinary }),
      { wasmBinary },
    );
    expect(restored.candidates[0]!.scriptureGroups).toEqual(dataset.candidates[0]!.scriptureGroups);
  });

  it("SAVED-07/08/09/10 preserves observations, counterevidence, limitations and provenance", async () => {
    const dataset = syntheticDataset("saved-details");
    const { staging, sessionId } = await stageDataset(dataset, "e".repeat(64));
    const restored = await openSavedThemeChainSqlite(
      await exportSavedThemeChainSqlite(staging, sessionId, { wasmBinary }),
      { wasmBinary },
    );
    expect(restored.candidates[0]).toMatchObject({
      observations: dataset.candidates[0]!.observations,
      counterevidence: dataset.candidates[0]!.counterevidence,
      limitations: dataset.candidates[0]!.limitations,
      provenance: dataset.candidates[0]!.provenance,
    });
  });

  it("SAVED-11 isolates two Sessions and leaves both unchanged", async () => {
    const staging = await openStaging();
    const a = syntheticDataset("saved-isolated-a");
    const b = syntheticDataset("saved-isolated-b");
    const sessionA = await staging.createSession({
      formulaId: a.formulaId, datasetId: a.datasetId,
      sourceFileName: "a.xlsx", sourceHash: "1".repeat(64),
    });
    const sessionB = await staging.createSession({
      formulaId: b.formulaId, datasetId: b.datasetId,
      sourceFileName: "b.xlsx", sourceHash: "2".repeat(64),
    });
    await staging.writeCandidateDataset(sessionA.sessionId, a);
    await staging.writeCandidateDataset(sessionB.sessionId, b);
    const restored = await openSavedThemeChainSqlite(
      await exportSavedThemeChainSqlite(staging, sessionA.sessionId, { wasmBinary }),
      { wasmBinary },
    );
    expect(restored.datasetId).toBe(a.datasetId);
    expect(restored.candidates).not.toContainEqual(expect.objectContaining({ id: b.candidates[0]!.id }));
    expect(await staging.readCandidateDataset(sessionA.sessionId)).toEqual(a);
    expect(await staging.readCandidateDataset(sessionB.sessionId)).toEqual(b);
  });

  it("SAVED-12 rejects corrupted SQLite bytes", async () => {
    await expectSavedError(new Uint8Array([1, 2, 3, 4]), "INVALID_SQLITE_FILE");
  });

  it("SAVED-13 rejects an unsupported schema version", async () => {
    const dataset = syntheticDataset("saved-version");
    const { staging, sessionId } = await stageDataset(dataset, "3".repeat(64));
    const bytes = await exportSavedThemeChainSqlite(staging, sessionId, { wasmBinary });
    const tampered = await tamperSaved(bytes,
      "UPDATE saved_theme_chain_metadata SET schema_version = 999;");
    await expectSavedError(tampered, "UNSUPPORTED_SCHEMA_VERSION");
  });

  it("SAVED-14 rejects a missing required table", async () => {
    const dataset = syntheticDataset("saved-missing-table");
    const { staging, sessionId } = await stageDataset(dataset, "4".repeat(64));
    const bytes = await exportSavedThemeChainSqlite(staging, sessionId, { wasmBinary });
    const tampered = await tamperSaved(bytes, "DROP TABLE import_candidate_detail;");
    await expectSavedError(tampered, "MISSING_REQUIRED_TABLE");
  });

  it("SAVED-15 rejects an incorrect Dataset identity", async () => {
    const dataset = syntheticDataset("saved-bad-identity");
    const { staging, sessionId } = await stageDataset(dataset, "5".repeat(64));
    const bytes = await exportSavedThemeChainSqlite(staging, sessionId, { wasmBinary });
    const tampered = await tamperSaved(bytes,
      "UPDATE saved_theme_chain_metadata SET dataset_id = 'dataset:wrong';");
    await expectSavedError(tampered, "INVALID_DATASET_IDENTITY");
  });

  it("SAVED-16 rejects foreign-key violations", async () => {
    const dataset = syntheticDataset("saved-fk");
    const { staging, sessionId } = await stageDataset(dataset, "6".repeat(64));
    const bytes = await exportSavedThemeChainSqlite(staging, sessionId, { wasmBinary });
    const tampered = await tamperSaved(bytes,
      "PRAGMA foreign_keys = OFF; INSERT INTO import_chapter " +
      "(session_id, chapter_theme_id, sequence_no, theme_name, common_question) " +
      "VALUES ('missing-session', 'missing-chapter', 99, 'bad', 'bad');");
    await expectSavedError(tampered, "FOREIGN_KEY_VIOLATION");
  });

  it("SAVED-17 rejects count mismatch", async () => {
    const dataset = syntheticDataset("saved-count");
    const { staging, sessionId } = await stageDataset(dataset, "7".repeat(64));
    const bytes = await exportSavedThemeChainSqlite(staging, sessionId, { wasmBinary });
    const tampered = await tamperSaved(bytes,
      "UPDATE saved_theme_chain_metadata SET candidate_count = 999;");
    await expectSavedError(tampered, "COUNT_MISMATCH");
  });

  it("SAVED-18 closes Staging and reopened databases cleanly", async () => {
    const dataset = syntheticDataset("saved-close");
    const { staging, sessionId } = await stageDataset(dataset, "8".repeat(64));
    const bytes = await exportSavedThemeChainSqlite(staging, sessionId, { wasmBinary });
    await openSavedThemeChainSqlite(bytes, { wasmBinary });
    await staging.close();
    await expect(staging.readCandidateDataset(sessionId)).rejects.toThrow(/closed/u);
    await expect(openSavedThemeChainSqlite(bytes, { wasmBinary })).resolves.toBeDefined();
  });

  it("SAVED-19 real N+447 Excel roundtrip is 4 chapters, 36 candidates and 0 formal steps", async () => {
    const sourcePath = "C:\\Works\\fingerprints\\n447_主题链_赛1-4_得1-4_V2_修正版.xlsx";
    let sourceBytes: Uint8Array;
    try {
      sourceBytes = new Uint8Array(await readFile(sourcePath));
    } catch (error) {
      throw new Error(`N+447 real workbook is inaccessible: ${sourcePath}`, { cause: error });
    }
    const sourceHash = createHash("sha256").update(sourceBytes).digest("hex");
    const workbook = XLSX.read(sourceBytes, {
      type: "buffer", cellText: true, cellFormula: true, raw: true,
    });
    const parsed = parseCandidateThemeChainWorkbook({
      workbook,
      sourceFileName: "n447_主题链_赛1-4_得1-4_V2_修正版.xlsx",
      sourceHash,
    });
    expect(parsed.dataset.chapters).toHaveLength(4);
    expect(parsed.dataset.candidates).toHaveLength(36);
    expect(parsed.dataset.formalStepCount).toBe(0);

    const staging = await openStaging();
    const session = await staging.createSession({
      formulaId: parsed.dataset.formulaId,
      datasetId: parsed.dataset.datasetId,
      sourceFileName: "n447_主题链_赛1-4_得1-4_V2_修正版.xlsx",
      sourceHash,
    });
    await staging.writeCandidateDataset(session.sessionId, parsed.dataset);
    const bytes = await exportSavedThemeChainSqlite(staging, session.sessionId, { wasmBinary });
    const metadata = await readSavedThemeChainMetadata(bytes, { wasmBinary });
    expect(metadata.sourceFileName).toBe("n447_主题链_赛1-4_得1-4_V2_修正版.xlsx");
    expect(metadata.sourceHash).toBe(sourceHash);
    const restored = await openSavedThemeChainSqlite(bytes, { wasmBinary });
    expect(staging.compareCandidateDataset(parsed.dataset, restored)).toEqual({
      equal: true,
      mismatches: [],
    });
  });

  it("SAVED-20 keeps N+644/N+737-style distinct identities isolated", async () => {
    const n644 = syntheticDataset("N644");
    const n737 = syntheticDataset("N737");
    const staging = await openStaging();
    const session644 = await staging.createSession({
      formulaId: n644.formulaId, datasetId: n644.datasetId,
      sourceFileName: "n644.xlsx", sourceHash: "9".repeat(64),
    });
    const session737 = await staging.createSession({
      formulaId: n737.formulaId, datasetId: n737.datasetId,
      sourceFileName: "n737.xlsx", sourceHash: "f".repeat(64),
    });
    await staging.writeCandidateDataset(session644.sessionId, n644);
    await staging.writeCandidateDataset(session737.sessionId, n737);
    const restored644 = await openSavedThemeChainSqlite(
      await exportSavedThemeChainSqlite(staging, session644.sessionId, { wasmBinary }),
      { wasmBinary },
    );
    expect(restored644.datasetId).toBe("N644");
    expect(staging.compareCandidateDataset(n644, restored644).equal).toBe(true);
    expect(staging.compareCandidateDataset(n737, await staging.readCandidateDataset(session737.sessionId)).equal).toBe(true);
  });
});
