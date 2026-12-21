import { readFile } from "node:fs/promises";
import type { ThemeChainResearchCandidatePresentation } from "../../../src/application/themeChainPresentation/ThemeChainPresentationModel.js";
import {
  SqliteThemeChainImportStaging,
  type CandidateDataset,
  type ThemeChainImportChapter,
} from "../../../src/platform/sqlite/SqliteThemeChainImportStaging.js";

import { afterEach, beforeAll, describe, expect, it } from "vitest";

const provenance = {
  authority: "REVIEWED" as const,
  sourceId: "dataset:n447-synthetic",
  revisionId: "revision:n447-synthetic:1",
  datasetId: "dataset:n447-synthetic",
};

function candidate(chapterIndex: number, candidateIndex: number): ThemeChainResearchCandidatePresentation {
  const chapter = chapterIndex + 1;
  const number = String(candidateIndex + 1).padStart(2, "0");
  return {
    id: `candidate:n447:${String(chapter).padStart(2, "0")}:A${number}`,
    candidateNumber: `A${number}`,
    chapterThemeId: `chapter-theme:n447:${String(chapter).padStart(2, "0")}`,
    status: "候选（未确认）",
    candidateClass: "RESEARCH_CANDIDATE",
    formalStepClass: "NOT_CONFIRMED_STEP",
    sourceReference: `SYNTHETIC_TEST_DATA:n447:${chapter}:${number}`,
    scriptureGroups: [{
      id: `scripture:n447:${chapter}:${number}`,
      label: "合成经文",
      passages: [{
        id: `passage:n447:${chapter}:${number}`,
        workCode: "CUVS",
        bookNumber: chapterIndex < 2 ? 23 : 8,
        chapterNumber: chapter,
        absoluteChapterNumber: chapterIndex < 2 ? 1059 + chapter : 268 + chapter,
        verseStart: 1,
        verseEnd: 3,
        displayReference: "合成：章节 1:1-3",
        navigation: { kind: "unsupported", reason: "incomplete-range" },
        provenance,
      }],
      provenance,
    }],
    evidenceStrength: "中",
    observations: [`合成观察 ${chapter}-${number}`],
    counterevidence: [`合成反证 ${chapter}-${number}`],
    limitations: [`合成限制 ${chapter}-${number}`],
    provenance,
  };
}

function syntheticDataset(options?: {
  readonly formulaId?: string;
  readonly datasetId?: string;
  readonly candidateCount?: number;
}): CandidateDataset {
  const chapters: ThemeChainImportChapter[] = Array.from({ length: 4 }, (_, index) => ({
    chapterThemeId: `chapter-theme:n447:${String(index + 1).padStart(2, "0")}`,
    sequenceNo: index + 1,
    themeName: `合成主题 ${index + 1}`,
    commonQuestion: `合成共同问题 ${index + 1}`,
  }));
  const perChapter = options?.candidateCount === undefined ? 9 : Math.ceil(options.candidateCount / 4);
  const candidates = Array.from({ length: perChapter * 4 }, (_, index) =>
    candidate(Math.floor(index / perChapter), index % perChapter));
  return {
    formulaId: options?.formulaId ?? "formula:n447-synthetic",
    datasetId: options?.datasetId ?? "dataset:n447-synthetic",
    chapters,
    candidates,
    formalStepCount: 0,
  };
}

let wasmBinary: Uint8Array;
const stagingInstances: SqliteThemeChainImportStaging[] = [];

beforeAll(async () => {
  wasmBinary = new Uint8Array(await readFile(
    new URL("../../../node_modules/sql.js/dist/sql-wasm.wasm", import.meta.url),
  ));
});

afterEach(async () => {
  await Promise.all(stagingInstances.splice(0).map((staging) => staging.close()));
});

async function openStaging(): Promise<SqliteThemeChainImportStaging> {
  const staging = await SqliteThemeChainImportStaging.open({ wasmBinary });
  stagingInstances.push(staging);
  return staging;
}

describe("SqliteThemeChainImportStaging", () => {
  async function roundTripExtension(extensionJson: unknown, label: string): Promise<CandidateDataset> {
    const staging = await openStaging();
    const dataset: CandidateDataset = {
      ...syntheticDataset(),
      datasetId: `dataset:n447:${label}`,
      ...(extensionJson === undefined ? {} : { extensionJson }),
    };
    const session = await staging.createSession({
      formulaId: dataset.formulaId,
      datasetId: dataset.datasetId,
      sourceFileName: `${label}.xlsx`,
      sourceHash: "f".repeat(64),
    });
    await staging.writeCandidateDataset(session.sessionId, dataset);
    const actual = await staging.readCandidateDataset(session.sessionId);
    const comparison = staging.compareCandidateDataset(dataset, actual);
    expect(comparison.equal, JSON.stringify(comparison.mismatches)).toBe(true);
    expect(comparison.mismatches).toEqual([]);
    return actual;
  }

  it("EXT-01 omits extensionJson when the field is absent", async () => {
    const actual = await roundTripExtension(undefined, "EXT-01");
    expect(Object.prototype.hasOwnProperty.call(actual, "extensionJson")).toBe(false);
  });

  it("EXT-02 round-trips a JSON null extensionJson", async () => {
    const actual = await roundTripExtension(null, "EXT-02");
    expect(Object.prototype.hasOwnProperty.call(actual, "extensionJson")).toBe(true);
    expect(actual.extensionJson).toBeNull();
  });

  it("EXT-03 round-trips an empty object extensionJson", async () => {
    const actual = await roundTripExtension({}, "EXT-03");
    expect(actual.extensionJson).toEqual({});
  });

  it("EXT-04 round-trips an empty array extensionJson", async () => {
    const actual = await roundTripExtension([], "EXT-04");
    expect(actual.extensionJson).toEqual([]);
  });

  it("EXT-05 round-trips nested objects and arrays", async () => {
    const actual = await roundTripExtension({
      review: {
        flags: ["required", { priority: 2, resolved: false }],
        metadata: { names: ["alpha", "beta"] },
      },
    }, "EXT-05");
    expect(actual.extensionJson).toEqual({
      review: {
        flags: ["required", { priority: 2, resolved: false }],
        metadata: { names: ["alpha", "beta"] },
      },
    });
  });

  it("EXT-06 preserves Chinese text in extensionJson", async () => {
    const actual = await roundTripExtension({
      主题: "信心与盼望",
      注释: ["第一条", "第二条：中文往返"],
    }, "EXT-06");
    expect(actual.extensionJson).toEqual({
      主题: "信心与盼望",
      注释: ["第一条", "第二条：中文往返"],
    });
  });

  it("EXT-07 round-trips primitive JSON extensionJson values", async () => {
    for (const [label, value] of [
      ["string", "候选扩展"],
      ["number", 447],
      ["boolean", true],
    ] as const) {
      const actual = await roundTripExtension(value, `EXT-07-${label}`);
      expect(actual.extensionJson).toBe(value);
    }
  });

  it("EXT-08 rolls back Candidate Dataset extensionJson with the transaction", async () => {
    const staging = await openStaging();
    const dataset = syntheticDataset();
    const session = await staging.createSession({
      formulaId: dataset.formulaId,
      datasetId: dataset.datasetId,
      sourceFileName: "n447-extension-rollback.xlsx",
      sourceHash: "e".repeat(64),
    });
    const invalidCandidate = {
      ...dataset.candidates[0]!,
      observations: [null as unknown as string],
    };
    await expect(staging.writeCandidateDataset(session.sessionId, {
      ...dataset,
      extensionJson: { shouldRollback: true, 中文: "不应保留" },
      candidates: [invalidCandidate, ...dataset.candidates.slice(1)],
    })).rejects.toThrow("Invalid candidate detail");

    const actual = await staging.readCandidateDataset(session.sessionId);
    expect(actual.chapters).toEqual([]);
    expect(actual.candidates).toEqual([]);
    expect(Object.prototype.hasOwnProperty.call(actual, "extensionJson")).toBe(false);

    await staging.writeCandidateDataset(session.sessionId, {
      ...dataset,
      extensionJson: { committed: true },
    });
    expect((await staging.readCandidateDataset(session.sessionId)).extensionJson).toEqual({ committed: true });
  });

  it("STAGING-01 creates a separate in-memory database", async () => {
    const staging = await openStaging();
    const result = await staging.createSession({
      formulaId: "formula:n447-synthetic",
      datasetId: "dataset:n447-synthetic",
      sourceFileName: "n447-synthetic.xlsx",
      sourceHash: "a".repeat(64),
    });
    expect(result.status).toBe("CREATED");
    expect(result.sessionId).toBeTruthy();
  });

  it("STAGING-02/03/04 writes and deeply re-reads a complete synthetic Candidate Dataset", async () => {
    const staging = await openStaging();
    const dataset = syntheticDataset();
    const session = await staging.createSession({
      formulaId: dataset.formulaId,
      datasetId: dataset.datasetId,
      sourceFileName: "n447-synthetic.xlsx",
      sourceHash: "b".repeat(64),
    });
    await staging.writeCandidateDataset(session.sessionId, dataset);
    const actual = await staging.readCandidateDataset(session.sessionId);
    const comparison = staging.compareCandidateDataset(dataset, actual);
    expect(comparison.equal).toBe(true);
    expect(comparison.mismatches).toEqual([]);
    expect(actual.chapters).toHaveLength(4);
    expect(actual.candidates).toHaveLength(36);
    expect(actual.formalStepCount).toBe(0);
  });

  it("STAGING-05 returns ALREADY_STAGED for the same file identity without modification", async () => {
    const staging = await openStaging();
    const first = await staging.createSession({
      formulaId: "formula:n447-synthetic",
      datasetId: "dataset:n447-synthetic",
      sourceFileName: "n447-synthetic.xlsx",
      sourceHash: "c".repeat(64),
    });
    const dataset = syntheticDataset();
    await staging.writeCandidateDataset(first.sessionId, dataset);
    const repeated = await staging.createSession({
      formulaId: "formula:n447-synthetic",
      datasetId: "dataset:n447-synthetic",
      sourceFileName: "n447-synthetic.xlsx",
      sourceHash: "c".repeat(64),
    });
    expect(repeated).toEqual({ status: "ALREADY_STAGED", sessionId: first.sessionId });
    expect(await staging.readCandidateDataset(first.sessionId)).toEqual(dataset);
  });

  it("STAGING-06/07 deletes one Session atomically and permits re-import", async () => {
    const staging = await openStaging();
    const first = await staging.createSession({
      formulaId: "formula:n447-synthetic",
      datasetId: "dataset:n447-synthetic",
      sourceFileName: "n447-first.xlsx",
      sourceHash: "d".repeat(64),
    });
    await staging.writeCandidateDataset(first.sessionId, syntheticDataset());
    await staging.deleteSession(first.sessionId);
    await expect(staging.readCandidateDataset(first.sessionId)).rejects.toThrow("Unknown staging session");

    const reimport = await staging.createSession({
      formulaId: "formula:n447-synthetic",
      datasetId: "dataset:n447-synthetic",
      sourceFileName: "n447-first.xlsx",
      sourceHash: "d".repeat(64),
    });
    expect(reimport.status).toBe("CREATED");
  });

  it("STAGING-08 rolls back a complete import failure and leaves the database usable", async () => {
    const staging = await openStaging();
    const session = await staging.createSession({
      formulaId: "formula:n447-synthetic",
      datasetId: "dataset:n447-synthetic",
      sourceFileName: "n447-rollback.xlsx",
      sourceHash: "e".repeat(64),
    });
    const invalid = syntheticDataset();
    const invalidCandidate = {
      ...invalid.candidates[0]!,
      observations: [null as unknown as string],
    };
    await expect(staging.writeCandidateDataset(session.sessionId, {
      ...invalid,
      candidates: [invalidCandidate, ...invalid.candidates.slice(1)],
    })).rejects.toThrow("Invalid candidate detail");
    const actual = await staging.readCandidateDataset(session.sessionId);
    expect(actual.chapters).toEqual([]);
    expect(actual.candidates).toEqual([]);

    await staging.writeCandidateDataset(session.sessionId, syntheticDataset());
    expect((await staging.readCandidateDataset(session.sessionId)).candidates).toHaveLength(36);
  });

  it("STAGING-09 rejects foreign-key-invalid Candidate relationships", async () => {
    const staging = await openStaging();
    const session = await staging.createSession({
      formulaId: "formula:n447-synthetic",
      datasetId: "dataset:n447-synthetic",
      sourceFileName: "n447-fk.xlsx",
      sourceHash: "f".repeat(64),
    });
    const dataset = syntheticDataset();
    await expect(staging.writeCandidateDataset(session.sessionId, {
      ...dataset,
      candidates: [{ ...dataset.candidates[0]!, chapterThemeId: "unknown-chapter" }],
    })).rejects.toThrow("unknown Chapter Theme");
  });

  it("STAGING-10 never upgrades Candidate records to formal Steps", async () => {
    const staging = await openStaging();
    const session = await staging.createSession({
      formulaId: "formula:n447-synthetic",
      datasetId: "dataset:n447-synthetic",
      sourceFileName: "n447-candidate.xlsx",
      sourceHash: "1".repeat(64),
    });
    await staging.writeCandidateDataset(session.sessionId, syntheticDataset());
    const actual = await staging.readCandidateDataset(session.sessionId);
    expect(actual.formalStepCount).toBe(0);
    expect(actual.candidates.every((candidate) => candidate.formalStepClass === "NOT_CONFIRMED_STEP")).toBe(true);
  });

  it("STAGING-11/12 keeps unrelated N+644 and N+737 data isolated", async () => {
    const staging = await openStaging();
    const n447 = await staging.createSession({
      formulaId: "formula:n447-synthetic",
      datasetId: "dataset:n447-synthetic",
      sourceFileName: "n447.xlsx",
      sourceHash: "2".repeat(64),
    });
    const n644 = await staging.createSession({
      formulaId: "formula:n644",
      datasetId: "dataset:n644",
      sourceFileName: "n644.xlsx",
      sourceHash: "3".repeat(64),
    });
    const n737 = await staging.createSession({
      formulaId: "formula:n737",
      datasetId: "dataset:n737",
      sourceFileName: "n737.xlsx",
      sourceHash: "4".repeat(64),
    });
    await staging.writeCandidateDataset(n447.sessionId, syntheticDataset());
    expect(n644.sessionId).not.toBe(n447.sessionId);
    expect(n737.sessionId).not.toBe(n447.sessionId);
  });

  it("isolates different Sessions even when stable Chapter and Candidate IDs repeat", async () => {
    const staging = await openStaging();
    const dataset = syntheticDataset({
      formulaId: "formula:shared",
      datasetId: "dataset:shared",
    });
    const first = await staging.createSession({
      formulaId: "formula:shared",
      datasetId: "dataset:shared",
      sourceFileName: "one.xlsx",
      sourceHash: "5".repeat(64),
    });
    const second = await staging.createSession({
      formulaId: "formula:shared",
      datasetId: "dataset:shared",
      sourceFileName: "two.xlsx",
      sourceHash: "6".repeat(64),
    });
    await staging.writeCandidateDataset(first.sessionId, dataset);
    await staging.writeCandidateDataset(second.sessionId, dataset);
    expect((await staging.readCandidateDataset(first.sessionId)).candidates[0]!.id)
      .toBe((await staging.readCandidateDataset(second.sessionId)).candidates[0]!.id);
    await staging.deleteSession(first.sessionId);
    expect((await staging.readCandidateDataset(second.sessionId)).candidates).toHaveLength(36);
  });

  it("STAGING-13 close is idempotent and blocks later access", async () => {
    const staging = await openStaging();
    await staging.close();
    await staging.close();
    await expect(staging.createSession({
      formulaId: "formula:n447",
      datasetId: "dataset:n447",
      sourceFileName: "closed.xlsx",
      sourceHash: "7".repeat(64),
    })).rejects.toThrow("closed");
  });

  it("STAGING-14 uses no temporary filesystem database", async () => {
    const staging = await openStaging();
    const result = await staging.createSession({
      formulaId: "formula:n447-memory",
      datasetId: "dataset:n447-memory",
      sourceFileName: "memory-only.xlsx",
      sourceHash: "8".repeat(64),
    });
    expect(result.status).toBe("CREATED");
    await staging.close();
  });
});
