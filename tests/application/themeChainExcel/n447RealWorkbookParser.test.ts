/// <reference types="node" />
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import * as XLSX from "xlsx";
import { beforeAll, describe, expect, it } from "vitest";
import {
  parseCandidateThemeChainWorkbook,
  tryParseCandidateThemeChainWorkbook,
} from "../../../src/application/themeChainExcel/index.js";
import { presentCandidateDatasetForThemeChainPreview } from "../../../src/application/themeChainExcel/presentCandidateDatasetForThemeChainPreview.js";
import { SqliteThemeChainImportStaging } from "../../../src/platform/sqlite/SqliteThemeChainImportStaging.js";

const sourcePath = "C:\\Works\\fingerprints\\n447_主题链_赛1-4_得1-4_V2_修正版.xlsx";

let sourceBytes: Uint8Array;
let sourceHash: string;
let workbook: XLSX.WorkBook;
let parsed: ReturnType<typeof parseCandidateThemeChainWorkbook>;
let wasmBinary: Uint8Array;

beforeAll(async () => {
  sourceBytes = new Uint8Array(await readFile(sourcePath));
  sourceHash = createHash("sha256").update(sourceBytes).digest("hex");
  workbook = XLSX.read(sourceBytes, {
    type: "buffer",
    cellText: true,
    cellFormula: true,
    raw: true,
  });
  parsed = parseCandidateThemeChainWorkbook({
    workbook,
    sourceFileName: "n447_主题链_赛1-4_得1-4_V2_修正版.xlsx",
    sourceHash,
  });
  const require = createRequire(import.meta.url);
  wasmBinary = new Uint8Array(await readFile(require.resolve("sql.js/dist/sql-wasm.wasm")));
});

describe("N+447 real XLSX Candidate workbook parser", () => {
  it("LAYOUT-05 through LAYOUT-09 presents the N+447 chapter range through canonical Chapter identity", () => {
    const model = presentCandidateDatasetForThemeChainPreview(
      parsed.dataset,
      "revision:n447:isaiah-1-4-ruth-1-4:v2",
    );
    expect(model.summary.title).toBe("Theme Chain");
    expect(model.summary.subtitle).toContain("路得记1（绝对章233）");
    expect(model.summary.subtitle).toContain("以赛亚书1（绝对章680）");
    expect(model.summary.metadata.find((item) => item.id === "candidate-import:chapter-range-end")?.value)
      .toBe("路得记4 ↔ 以赛亚书4");
    expect(model.summary.metadata.find((item) => item.id === "candidate-import:chapter-count")?.value)
      .toBe("4");
  });
  it("PARSER-01 reads the real XLSX and verifies its SHA-256", () => {
    expect(sourceBytes.byteLength).toBe(49961);
    expect(sourceHash).toBe("f178b96b899603f6312fe605c573db73271d390eb1fa1a39d6cbdab9d51a39c2");
    expect(parsed.dataset).toBeDefined();
  });

  it("PARSER-02 recognizes every real worksheet and distinguishes guidance sheets", () => {
    expect(parsed.metadata.workbookSheetNames).toEqual([
      "00_先读填写指令",
      "00_项目与映射",
      "01_主题总表",
      "02_逐章复核",
      "03_候选与证据",
      "04_已确认步骤",
      "05_逐章补充记录",
      "06_交付核对",
      "07_字段与映射说明",
    ]);
    expect(parsed.metadata.sheetRowCounts["01_主题总表"]).toBe(5);
    expect(parsed.metadata.sheetRowCounts["03_候选与证据"]).toBe(37);
    expect(parsed.metadata.sheetRowCounts["04_已确认步骤"]).toBe(1);
  });

  it("PARSER-03 restores exactly 4 chapters", () => {
    expect(parsed.dataset.chapters).toHaveLength(4);
    expect(parsed.dataset.chapters.map((chapter) => chapter.sequenceNo)).toEqual([1, 2, 3, 4]);
  });

  it("PARSER-04 restores exactly 36 Candidates", () => {
    expect(parsed.dataset.candidates).toHaveLength(36);
  });

  it("PARSER-05 retains formalStepCount 0 and no confirmed Step rows", () => {
    expect(parsed.dataset.formalStepCount).toBe(0);
    expect(parsed.dataset.candidates.every((candidate) =>
      candidate.candidateClass === "RESEARCH_CANDIDATE" &&
      candidate.formalStepClass === "NOT_CONFIRMED_STEP",
    )).toBe(true);
  });

  it("PARSER-06 generates stable N+447 Chapter IDs", () => {
    expect(parsed.dataset.chapters.map((chapter) => chapter.chapterThemeId)).toEqual([
      "chapter-theme:n447:01",
      "chapter-theme:n447:02",
      "chapter-theme:n447:03",
      "chapter-theme:n447:04",
    ]);
  });

  it("PARSER-07 generates or restores stable N+447 Candidate IDs", () => {
    expect(parsed.dataset.candidates.map((candidate) => candidate.id)).toContain("candidate:n447:01:A01");
    expect(new Set(parsed.dataset.candidates.map((candidate) => candidate.id)).size).toBe(36);
  });

  it("PARSER-08 restores real Isaiah and Ruth references without guessing a Work", () => {
    const first = parsed.dataset.candidates.find((candidate) => candidate.id === "candidate:n447:01:A01");
    expect(first).toBeDefined();
    expect(first!.scriptureGroups).toHaveLength(2);
    const sideA = first!.scriptureGroups[0]!;
    const sideB = first!.scriptureGroups[1]!;
    expect(sideA.passages[0]).toMatchObject({
      workCode: "CUVS",
      bookNumber: 23,
      chapterNumber: 1,
      verseStart: 2,
      verseEnd: 3,
    });
    expect(sideB.passages[0]).toMatchObject({
      workCode: "CUVS",
      bookNumber: 8,
      chapterNumber: 1,
      verseStart: 1,
      verseEnd: 6,
    });
  });

  it("PARSER-09 restores observations from both sides", () => {
    const first = parsed.dataset.candidates.find((candidate) => candidate.id === "candidate:n447:01:A01");
    expect(first!.observations).toEqual([
      "百姓是否真正认识自己的主？",
      "离乡、摩押生活、听闻耶和华赐粮",
    ]);
    expect(first).toMatchObject({
      researchQuestion: "百姓是否真正认识自己的主？",
      scriptureAObservation: "百姓是否真正认识自己的主？",
      scriptureBObservation: "离乡、摩押生活、听闻耶和华赐粮",
      evidenceNature: "未逐条标注；本章证据类型：叙述者事实、人物言语、神的直接行动、研究者推论",
      sourceRecordId: "N447-01",
      evidenceStrength: "中",
    });
  });

  it("PARSER-10 restores counterevidence and limitations", () => {
    const first = parsed.dataset.candidates.find((candidate) => candidate.id === "candidate:n447:01:A01");
    expect(first!.limitations).toEqual(["知道神的作为与实际顺从需要区分"]);
    expect(first!.counterevidence.length).toBeGreaterThan(0);
  });

  it("PARSER-10A restores B01 C01 D01 research fields", () => {
    const b01 = parsed.dataset.candidates.find((candidate) => candidate.id === "candidate:n447:02:B01");
    const c01 = parsed.dataset.candidates.find((candidate) => candidate.id === "candidate:n447:03:C01");
    const d01 = parsed.dataset.candidates.find((candidate) => candidate.id === "candidate:n447:04:D01");
    expect(b01).toMatchObject({
      researchQuestion: "谁主动寻求耶和华的道路？",
      scriptureBObservation: "波阿斯说路得投靠耶和华",
      evidenceStrength: "弱",
    });
    expect(c01).toMatchObject({
      researchQuestion: "原有保障消失后，人依靠谁？",
      scriptureBObservation: "拿俄米寻找路得的安身之处",
      evidenceStrength: "中",
    });
    expect(d01).toMatchObject({
      researchQuestion: "女人为什么希望归在男人名下？",
      scriptureBObservation: "婚姻与保存死者名字联系起来",
      evidenceStrength: "强候选主题",
    });
  });

  it("PARSER-10B handles multiple ranges, cross-chapter ranges, and missing references", () => {
    const a03 = parsed.dataset.candidates.find((candidate) => candidate.id === "candidate:n447:01:A03");
    expect(a03!.scriptureGroups[1]!.passages.map((passage) => [
      passage.chapterNumber,
      passage.verseStart,
      passage.verseEnd,
    ])).toEqual([
      [1, 3, 5],
      [1, 13, 13],
      [1, 20, 21],
    ]);

    const d07 = parsed.dataset.candidates.find((candidate) => candidate.id === "candidate:n447:04:D07");
    expect(d07!.scriptureGroups[1]!.passages.map((passage) => [
      passage.chapterNumber,
      passage.verseStart,
      passage.verseEnd,
    ])).toEqual([
      [3, 9, 9],
      [4, 13, 13],
    ]);

    const b07 = parsed.dataset.candidates.find((candidate) => candidate.id === "candidate:n447:02:B07");
    expect(b07!.scriptureGroups).toHaveLength(1);
  });

  it("PARSER-11 preserves unknown and raw research fields in extensionJson", () => {
    const first = parsed.dataset.candidates.find((candidate) => candidate.id === "candidate:n447:01:A01");
    expect(first!.extensionJson).toMatchObject({
      sourceSheet: "03_候选与证据",
      sourceRow: 2,
      evidenceNature: "未逐条标注；本章证据类型：叙述者事实、人物言语、神的直接行动、研究者推论",
      scriptureReferences: {
        sideA: "赛1:2–3",
        sideB: "得1:1–6",
        workCode: "CUVS",
      },
    });
    expect((first!.extensionJson as { rawFields: Record<string, unknown> }).rawFields["原始来源"]).toContain("N447-01");
    expect(parsed.dataset.chapters[0]!.extensionJson).toBeDefined();
  });

  it("PARSER-12 repeats the same real workbook with identical identities", () => {
    const repeated = parseCandidateThemeChainWorkbook({
      workbook,
      sourceFileName: "n447_主题链_赛1-4_得1-4_V2_修正版.xlsx",
      sourceHash,
    });
    expect(repeated.dataset.formulaId).toBe(parsed.dataset.formulaId);
    expect(repeated.dataset.datasetId).toBe(parsed.dataset.datasetId);
    expect(repeated.dataset.chapters).toEqual(parsed.dataset.chapters);
    expect(repeated.dataset.candidates.map((candidate) => candidate.id))
      .toEqual(parsed.dataset.candidates.map((candidate) => candidate.id));
  });

  it("PARSER-13 creates a staging session and writes the real CandidateDataset", async () => {
    const staging = await SqliteThemeChainImportStaging.open({ wasmBinary });
    try {
      const session = await staging.createSession({
        formulaId: parsed.dataset.formulaId,
        datasetId: parsed.dataset.datasetId,
        sourceFileName: parsed.metadata.sourceFileName,
        sourceHash,
      });
      expect(["CREATED", "ALREADY_STAGED"]).toContain(session.status);
      await staging.writeCandidateDataset(session.sessionId, parsed.dataset);
      const actual = await staging.readCandidateDataset(session.sessionId);
      expect(actual.chapters).toHaveLength(4);
      expect(actual.candidates).toHaveLength(36);
    } finally {
      await staging.close();
    }
  });

  it("PARSER-14 re-reads the real dataset from SQLite", async () => {
    const staging = await SqliteThemeChainImportStaging.open({ wasmBinary });
    try {
      const session = await staging.createSession({
        formulaId: parsed.dataset.formulaId,
        datasetId: parsed.dataset.datasetId,
        sourceFileName: parsed.metadata.sourceFileName,
        sourceHash,
      });
      await staging.writeCandidateDataset(session.sessionId, parsed.dataset);
      const actual = await staging.readCandidateDataset(session.sessionId);
      expect(actual.formulaId).toBe(parsed.dataset.formulaId);
      expect(actual.datasetId).toBe(parsed.dataset.datasetId);
      expect(actual.candidates.find((candidate) => candidate.id === "candidate:n447:01:A01")!.scriptureGroups)
        .toEqual(parsed.dataset.candidates.find((candidate) => candidate.id === "candidate:n447:01:A01")!.scriptureGroups);
    } finally {
      await staging.close();
    }
  });

  it("PARSER-15 performs structured deep SQLite comparison", async () => {
    const staging = await SqliteThemeChainImportStaging.open({ wasmBinary });
    try {
      const session = await staging.createSession({
        formulaId: parsed.dataset.formulaId,
        datasetId: parsed.dataset.datasetId,
        sourceFileName: parsed.metadata.sourceFileName,
        sourceHash,
      });
      await staging.writeCandidateDataset(session.sessionId, parsed.dataset);
      const actual = await staging.readCandidateDataset(session.sessionId);
      const comparison = staging.compareCandidateDataset(parsed.dataset, actual);
      expect(comparison, JSON.stringify(comparison.mismatches)).toMatchObject({
        equal: true,
        mismatches: [],
      });
    } finally {
      await staging.close();
    }
  });

  it("PARSER-16 deletes a SQLite staging session", async () => {
    const staging = await SqliteThemeChainImportStaging.open({ wasmBinary });
    const session = await staging.createSession({
      formulaId: parsed.dataset.formulaId,
      datasetId: `${parsed.dataset.datasetId}:delete`,
      sourceFileName: parsed.metadata.sourceFileName,
      sourceHash,
    });
    await staging.deleteSession(session.sessionId);
    await expect(staging.readCandidateDataset(session.sessionId)).rejects.toThrow(/Unknown staging session/u);
    await staging.close();
  });

  it("PARSER-17 leaves the original Excel SHA-256 unchanged", async () => {
    const before = createHash("sha256").update(await readFile(sourcePath)).digest("hex");
    const result = tryParseCandidateThemeChainWorkbook({
      workbook,
      sourceFileName: "n447_主题链_赛1-4_得1-4_V2_修正版.xlsx",
      sourceHash,
    });
    expect(result.ok).toBe(true);
    const after = createHash("sha256").update(await readFile(sourcePath)).digest("hex");
    expect(before).toBe(after);
    expect(after).toBe(sourceHash);
  });

  it("PARSER-18 does not reuse N+644 or N+737 identities", () => {
    expect(parsed.dataset.formulaId).toBe("formula:n447:isaiah-1-4-ruth-1-4");
    expect(parsed.dataset.datasetId).not.toContain("n644");
    expect(parsed.dataset.datasetId).not.toContain("n737");
    expect(parsed.dataset.formulaId).not.toContain("n644");
    expect(parsed.dataset.formulaId).not.toContain("n737");
  });
});
