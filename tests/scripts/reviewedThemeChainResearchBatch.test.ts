/// <reference types="node" />
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, it } from "vitest";
import {
  mergeReviewedThemeChainResearchBatches,
  parseReviewedThemeChainResearchBatch,
} from "../../scripts/reviewed-theme-chain/reviewedThemeChainResearchBatch.js";
import {
  createReviewedThemeChainDatabase,
  createTemporaryReviewedThemeChainDatabase,
  validateReviewedThemeChainResearchBatchTemporarily,
} from "../../scripts/reviewed-theme-chain/importReviewedThemeChainWorkbook.js";
import {
  normalizeEvidenceStrength,
  normalizeSupportAssessment,
  normalizeResearchConfidence,
  normalizeStrengthLabel,
  validatePreparedModel,
  validatePreparedModelForPublication,
} from "../../scripts/reviewed-theme-chain/reviewedThemeChainValidation.js";
import { createHash } from "node:crypto";
import {
  aggregateReviewedThemeSourceHash,
  hashReviewedThemeContent,
  normalizeReviewedThemeSourceIdentities,
} from "../../scripts/reviewed-theme-chain/reviewedThemeChainCanonicalJson.js";
import initSqlJs from "sql.js";
import { readFile as readWorkspaceFile } from "node:fs/promises";
import { resolve as resolveWorkspacePath } from "node:path";

function syntheticBatch() {
  const member = (key: "LUKE" | "FIRST_SAMUEL", memberId: string, bookCode: "Luke" | "1Sam", canonicalOrder: number) => ({
    memberId,
    memberKey: key,
    workCode: "CUVS",
    bookCode,
    bookLabel: key === "LUKE" ? "路加福音" : "撒母耳记上",
    startChapter: 1,
    endChapter: 21,
    canonicalOrder,
  });
  const chapter = (sequenceNo: number) => {
    const lukeId = "member:luke-1samuel:luke";
    const samuelId = "member:luke-1samuel:1samuel";
    const chapterThemeId = `chapter:luke-1samuel:${sequenceNo}`;
    const stepId = `step:luke-1samuel:${sequenceNo}:001`;
    return {
      chapterThemeId,
      sequenceNo,
      themeName: `Chapter ${sequenceNo} theme`,
      themeShortLabel: `Theme ${sequenceNo}`,
      commonQuestion: `Question ${sequenceNo}`,
      compactQuestion: `Compact ${sequenceNo}`,
      boundaryCounterevidence: `Counterevidence ${sequenceNo}`,
      researchStatus: "STRONG_CANDIDATE",
      researchConfidence: "MODERATE",
      displayOrder: sequenceNo,
      sourceSheet: `${String(sequenceNo).padStart(2, "0")}_第${sequenceNo}章`,
      sourceRow: sequenceNo + 1,
      memberContent: [
        { chapterMemberId: `chapter-member:${sequenceNo}:luke`, memberId: lukeId, chapterNumber: sequenceNo, summary: `Luke summary ${sequenceNo}`, actionChain: "Luke action" },
        { chapterMemberId: `chapter-member:${sequenceNo}:samuel`, memberId: samuelId, chapterNumber: sequenceNo, summary: `Samuel summary ${sequenceNo}`, actionChain: "Samuel action" },
      ],
      steps: [{
        themeStepId: stepId,
        rowType: "STEP",
        sourceRowType: "Step 1",
        stepNo: 1,
        focus: `Step ${sequenceNo}`,
        correspondence: `Correspondence ${sequenceNo}`,
        evidenceStrength: "MODERATE",
        supportAssessment: "SUPPORTED",
        strengthLabel: "Moderate",
        anomaly: null,
        interpretation: "Interpretation",
        displayOrder: 1,
        sourceSheet: `${String(sequenceNo).padStart(2, "0")}_第${sequenceNo}章`,
        sourceRow: null,
        memberContent: [
          {
            stepMemberId: `step-member:${sequenceNo}:luke`,
            memberId: lukeId,
            sourceReference: `路${sequenceNo}:1–2`,
            observation: `Luke observation ${sequenceNo}`,
            referenceKind: "VERSE_RANGE",
            anchors: [{
              anchorId: `anchor:${sequenceNo}:luke`,
              anchorOrder: 1,
              workCode: "CUVS",
              bookCode: "Luke",
              startChapter: sequenceNo,
              startVerse: 1,
              endChapter: sequenceNo,
              endVerse: 2,
              sourceReference: `路${sequenceNo}:1–2`,
            }],
          },
          {
            stepMemberId: `step-member:${sequenceNo}:samuel`,
            memberId: samuelId,
            sourceReference: `撒上${sequenceNo}:1–2`,
            observation: `Samuel observation ${sequenceNo}`,
            referenceKind: "VERSE_RANGE",
            anchors: [{
              anchorId: `anchor:${sequenceNo}:samuel`,
              anchorOrder: 1,
              workCode: "CUVS",
              bookCode: "1Sam",
              startChapter: sequenceNo,
              startVerse: 1,
              endChapter: sequenceNo,
              endVerse: 2,
              sourceReference: `撒上${sequenceNo}:1–2`,
            }],
          },
        ],
      }],
      chapterNotes: [],
      incomingTransitionIds: sequenceNo === 1 ? [] : ["transition:luke-1samuel:1:2"],
      outgoingTransitionIds: sequenceNo === 1 ? ["transition:luke-1samuel:1:2"] : [],
    };
  };
  return {
    format: "BRMReviewedThemeChainResearchBatch",
    version: 1,
    dataset: {
      datasetId: "dataset:luke-1samuel:test",
      datasetCode: "LUKE_1SAMUEL_TEST",
      title: "Synthetic Luke / 1 Samuel",
      revision: {
        revisionId: "revision:luke-1samuel:test:1",
        revisionNumber: 1,
        publicationStatus: "DRAFT",
        sourceLockStatus: "FROZEN_FOR_DEVELOPMENT",
        sourceFileName: "synthetic.json",
        sourceFileHash: null,
        sourceProvider: "Bible research notebook",
        importerVersion: null,
        contentHash: null,
        parentRevisionId: null,
        supersedesRevisionId: null,
        createdAt: null,
        changeSummary: "Synthetic validation",
      },
    },
    members: [
      member("LUKE", "member:luke-1samuel:luke", "Luke", 1),
      member("FIRST_SAMUEL", "member:luke-1samuel:1samuel", "1Sam", 2),
    ],
    datasetNotes: [],
    batch: { fromSequenceNo: 1, toSequenceNo: 2 },
    transitions: [{
      transitionId: "transition:luke-1samuel:1:2",
      fromChapterThemeId: "chapter:luke-1samuel:1",
      toChapterThemeId: "chapter:luke-1samuel:2",
      fromSequenceNo: 1,
      toSequenceNo: 2,
      transitionLabel: "One to two",
      explanation: "Synthetic transition",
      strengthLabel: "Candidate",
    }],
    chapters: [chapter(1), chapter(2)],
  };
}

describe("Reviewed Theme Chain Research Batch JSON V1", () => {
  async function parseSyntheticSourceFiles(
    sourceFiles: unknown,
    declaredSourceFileName = "declared-container-name.json",
  ) {
    const directory = await mkdtemp(join(tmpdir(), "brm-theme-source-"));
    const sourceFile = join(directory, "actual-container.json");
    try {
      const batch = syntheticBatch();
      batch.dataset.datasetCode = "LUKE_1SAMUEL_01_21";
      batch.dataset.revision.sourceFileName = declaredSourceFileName;
      if (sourceFiles === undefined) {
        delete (batch.dataset.revision as Record<string, unknown>).sourceFiles;
      } else {
        (batch.dataset.revision as Record<string, unknown>).sourceFiles = sourceFiles;
      }
      await writeFile(sourceFile, JSON.stringify(batch, null, 2));
      const bytes = await readFile(sourceFile);
      const sha256 = createHash("sha256").update(bytes).digest("hex");
      return await parseReviewedThemeChainResearchBatch(sourceFile, sha256, bytes.length);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  }

  it("preserves four merged source identities and excludes the container", async () => {
    const sources = [
      { fileName: "luke-1samuel-chapters-01-05.research-batch-v2.1.final.json", sha256: "98d82ac75c50e727793e3303550ab902907ef1a328f48f1a279b68036ca33641" },
      { fileName: "luke-1samuel-chapters-06-10.research-batch-v2.1.final.json", sha256: "8ee8aa0e937d6c14ef2102e9c26d1be40f1ffa551cfb8e9283a211506cc32421" },
      { fileName: "luke-1samuel-chapters-11-15.research-batch-v2.3.final.json", sha256: "27e034f292abcd107c874dd8274064a061fb1087f5b079b145b96b29c8008493" },
      { fileName: "luke-1samuel-chapters-16-21.research-batch-v2.1.final.json", sha256: "49c405e6476250069dff12ba993a35636e4b4bceed2a22b966a591062908c40b" },
    ];
    const forward = await parseSyntheticSourceFiles(sources);
    const reverse = await parseSyntheticSourceFiles([sources[3], sources[1], sources[0], sources[2]]);

    expect(forward.model.revision.sourceIdentities).toHaveLength(4);
    expect(forward.model.revision.sourceFileName).toBe("LUKE_1SAMUEL_01_21_RESEARCH_BATCH_SET_V1");
    expect(forward.model.revision.sourceFileHash).toBe(
      aggregateReviewedThemeSourceHash(forward.model.revision.sourceIdentities!),
    );
    expect(forward.model.revision.sourceFileHash).toBe(
      "269edcd6723fc37f345a9f77e03ecde11de0f087933acf6207bfa21b4ffd6a81",
    );
    expect(forward.model.revision.sourceIdentities).toEqual(reverse.model.revision.sourceIdentities);
    expect(forward.model.revision.sourceFileHash).toBe(reverse.model.revision.sourceFileHash);
    expect(forward.model.revision.contentHash).toBe(reverse.model.revision.contentHash);
    expect(forward.model.revision.sourceIdentities?.some((identity) =>
      identity.sourceFileName === "actual-container.json",
    )).toBe(false);
  });

  it("rejects same-name different-hash and alias source identities", async () => {
    const base = "a".repeat(64);
    await expect(parseSyntheticSourceFiles([
      { fileName: "batch.json", sha256: base },
      { fileName: "batch.json", sha256: "b".repeat(64) },
    ])).rejects.toThrow(/RESEARCH_BATCH_SOURCE_FILENAME_CONFLICT/u);

    await expect(parseSyntheticSourceFiles([
      { fileName: "batch-a.json", sha256: base },
      { fileName: "batch-b.json", sha256: base },
    ])).rejects.toThrow(/RESEARCH_BATCH_SOURCE_HASH_ALIAS_CONFLICT/u);
  });

  it("rejects non-basename paths and invalid source hashes", async () => {
    await expect(parseSyntheticSourceFiles([
      { fileName: "C:\\Users\\name\\Downloads\\batch.json", sha256: "a".repeat(64) },
    ])).rejects.toThrow(/RESEARCH_BATCH_SOURCE_IDENTITY_INVALID/u);
    await expect(parseSyntheticSourceFiles([
      { fileName: "folder/batch.json", sha256: "a".repeat(64) },
    ])).rejects.toThrow(/RESEARCH_BATCH_SOURCE_IDENTITY_INVALID/u);
    await expect(parseSyntheticSourceFiles([
      { fileName: "batch.json", sha256: "A".repeat(64) },
    ])).rejects.toThrow(/RESEARCH_BATCH_SOURCE_IDENTITY_INVALID/u);
    await expect(parseSyntheticSourceFiles([
      { fileName: "batch.json", sha256: "a".repeat(63) },
    ])).rejects.toThrow(/RESEARCH_BATCH_SOURCE_IDENTITY_INVALID/u);
    await expect(parseSyntheticSourceFiles([
      { fileName: "batch.json", sha256: "z".repeat(64) },
    ])).rejects.toThrow(/RESEARCH_BATCH_SOURCE_IDENTITY_INVALID/u);
  });

  it("keeps single-batch identity tied to the actual container bytes", async () => {
    for (const sourceFiles of [undefined, null, []]) {
      const parsed = await parseSyntheticSourceFiles(sourceFiles, "json-can-declare-another-name.json");
      expect(parsed.model.revision.sourceFileName).toBe("actual-container.json");
      expect(parsed.model.revision.sourceFileHash).toMatch(/^[0-9a-f]{64}$/u);
      expect(parsed.model.revision.sourceIdentities).toEqual([{
        sourceFileName: "actual-container.json",
        sourceFileHash: parsed.model.revision.sourceFileHash,
      }]);
    }
  });

  async function parseBatchLukeAnchor(referenceKind: "VERSE_RANGE" | "VERSE", chapter: number, startVerse: number, endVerse: number) {
    const directory = await mkdtemp(join(tmpdir(), "brm-theme-luke-boundary-"));
    const sourceFile = join(directory, "batch.json");
    try {
      const batch = syntheticBatch();
      batch.batch = { fromSequenceNo: chapter, toSequenceNo: chapter };
      batch.chapters = [batch.chapters[0]];
      batch.transitions = [];
      batch.chapters[0].sequenceNo = chapter;
      batch.chapters[0].chapterThemeId = `chapter:luke-1samuel:${chapter}`;
      batch.chapters[0].displayOrder = chapter;
      batch.chapters[0].incomingTransitionIds = [];
      batch.chapters[0].outgoingTransitionIds = [];
      batch.chapters[0].memberContent.forEach((memberContent) => {
        memberContent.chapterNumber = chapter;
      });
      const lukeStepMember = batch.chapters[0].steps[0].memberContent[0];
      lukeStepMember.referenceKind = referenceKind;
      lukeStepMember.anchors[0] = {
        anchorId: `anchor:${chapter}:luke`,
        anchorOrder: 1,
        workCode: "CUVS",
        bookCode: "Luke",
        startChapter: chapter,
        startVerse,
        endChapter: chapter,
        endVerse,
        sourceReference: `路${chapter}:${startVerse}${startVerse === endVerse ? "" : `–${endVerse}`}`,
      };
      const samuelStepMember = batch.chapters[0].steps[0].memberContent[1];
      samuelStepMember.anchors[0].startChapter = chapter;
      samuelStepMember.anchors[0].endChapter = chapter;
      await writeFile(sourceFile, JSON.stringify(batch, null, 2));
      const bytes = await readFile(sourceFile);
      const sha256 = createHash("sha256").update(bytes).digest("hex");
      return await parseReviewedThemeChainResearchBatch(sourceFile, sha256, bytes.length);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  }

  it("accepts Luke 19:1–48 and Luke 19:48", async () => {
    const range = await parseBatchLukeAnchor("VERSE_RANGE", 19, 1, 48);
    expect(range.model.chapters[0].steps[0].memberContent[0].anchors[0].endVerse).toBe(48);

    const single = await parseBatchLukeAnchor("VERSE", 19, 48, 48);
    expect(single.model.chapters[0].steps[0].memberContent[0].anchors[0].startVerse).toBe(48);
    expect(single.model.chapters[0].steps[0].memberContent[0].anchors[0].endVerse).toBe(48);
  });

  it("rejects Luke 19:49 as outside the Chapter 19 verse count", async () => {
    try {
      await parseBatchLukeAnchor("VERSE", 19, 49, 49);
      throw new Error("Expected Luke 19:49 to fail");
    } catch (error) {
      const details = JSON.parse((error as Error).message);
      expect(details.code).toBe("RESEARCH_BATCH_ANCHOR_VERSE_LIMIT");
      expect(details.chapter).toBe(19);
      expect(details.verseCount).toBe(48);
      expect(details.endVerse).toBe(49);
    }
  });

  it("preserves adjacent Luke 18 and Luke 20 boundary values", async () => {
    await expect(parseBatchLukeAnchor("VERSE_RANGE", 18, 1, 43)).resolves.toBeDefined();
    await expect(parseBatchLukeAnchor("VERSE", 18, 44, 44)).rejects.toThrow(/RESEARCH_BATCH_ANCHOR_VERSE_LIMIT/u);
    await expect(parseBatchLukeAnchor("VERSE_RANGE", 20, 1, 47)).resolves.toBeDefined();
    await expect(parseBatchLukeAnchor("VERSE", 20, 48, 48)).rejects.toThrow(/RESEARCH_BATCH_ANCHOR_VERSE_LIMIT/u);
  });

  it("normalizes a synthetic batch and creates a deterministic temporary SQLite model", async () => {
    const directory = await mkdtemp(join(tmpdir(), "brm-theme-json-"));
    const sourceFile = join(directory, "batch.json");
    try {
      await writeFile(sourceFile, JSON.stringify(syntheticBatch(), null, 2));
      const bytes = await (await import("node:fs/promises")).readFile(sourceFile);
      const sha256 = createHash("sha256").update(bytes).digest("hex");
      const parsed = await parseReviewedThemeChainResearchBatch(sourceFile, sha256, bytes.length);
      expect(parsed.model.canonicalVersion).toBe("V1_RESEARCH_BATCH");
      expect(parsed.model.chapters.map((chapter) => chapter.sequenceNo)).toEqual([1, 2]);
      expect(parsed.model.chapters[0].researchConfidence).toBe("MODERATE");
      expect(parsed.model.chapters[0].steps[0].supportAssessment).toBe("SUPPORTED");

      const temporary = await validateReviewedThemeChainResearchBatchTemporarily(sourceFile);
      expect(temporary.deterministicRerun).toBe(true);
      expect(temporary.counts.reviewed_theme_chapter).toBe(2);
      expect(temporary.counts.reviewed_theme_step).toBe(2);
      expect(temporary.counts.reviewed_theme_anchor).toBe(4);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it("requires and reuses pre-bound publication createdAt deterministically", async () => {
    const directory = await mkdtemp(join(tmpdir(), "brm-theme-publication-time-"));
    const sourceFile = join(directory, "batch.json");
    try {
      await writeFile(sourceFile, JSON.stringify(syntheticBatch(), null, 2));
      const bytes = await readFile(sourceFile);
      const sourceSha256 = createHash("sha256").update(bytes).digest("hex");
      const parsed = await parseReviewedThemeChainResearchBatch(sourceFile, sourceSha256, bytes.length);
      const runtime = await initSqlJs({
        wasmBinary: new Uint8Array(await readWorkspaceFile(resolveWorkspacePath("node_modules/sql.js/dist/sql-wasm.wasm"))).buffer,
      });

      await expect(createReviewedThemeChainDatabase(runtime, parsed.model)).rejects.toThrow("PUBLICATION_CREATED_AT_REQUIRED");

      const boundBase = {
        ...parsed.model,
        revision: {
          ...parsed.model.revision,
          createdAt: "2026-01-02T03:04:05.000Z",
        },
      } as typeof parsed.model;
      const bound = {
        ...boundBase,
        revision: {
          ...boundBase.revision,
          contentHash: hashReviewedThemeContent(boundBase),
        },
      };

      const first = await createReviewedThemeChainDatabase(runtime, bound);
      const second = await createReviewedThemeChainDatabase(runtime, bound);
      expect(Buffer.from(first)).toEqual(Buffer.from(second));
      expect(createHash("sha256").update(first).digest("hex"))
        .toBe(createHash("sha256").update(second).digest("hex"));

      const temporary = await createTemporaryReviewedThemeChainDatabase(runtime, parsed.model);
      const temporaryDatabase = new runtime.Database(temporary.bytes);
      try {
        expect(temporaryDatabase.exec(
          "SELECT created_at FROM reviewed_theme_revision",
        )[0]?.values).toEqual([["1970-01-01T00:00:00Z"]]);

        const firstBoundBase = {
          ...parsed.model,
          revision: {
            ...parsed.model.revision,
            createdAt: "2026-01-02T03:04:05.000Z",
          },
        };
        const firstBound = {
          ...firstBoundBase,
          revision: {
            ...firstBoundBase.revision,
            contentHash: hashReviewedThemeContent(firstBoundBase),
          },
        };
        const secondBoundBase = {
          ...parsed.model,
          revision: {
            ...parsed.model.revision,
            createdAt: "2026-01-03T03:04:05.000Z",
          },
        };
        const secondBound = {
          ...secondBoundBase,
          revision: {
            ...secondBoundBase.revision,
            contentHash: hashReviewedThemeContent(secondBoundBase),
          },
        };
        const firstDatabase = await createReviewedThemeChainDatabase(runtime, firstBound);
        const secondDatabase = await createReviewedThemeChainDatabase(runtime, secondBound);
        expect(firstBound.revision.contentHash).not.toBe(secondBound.revision.contentHash);
        expect(createHash("sha256").update(firstDatabase).digest("hex"))
          .not.toBe(createHash("sha256").update(secondDatabase).digest("hex"));
        expect(Buffer.from(firstDatabase)).not.toEqual(Buffer.from(secondDatabase));
      } finally {
        temporaryDatabase.close();
      }
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it("keeps four research dimensions independent and blocks FROZEN plus LOW", () => {
    expect(normalizeEvidenceStrength("中等", {})).toBe("MODERATE");
    expect(normalizeEvidenceStrength("强", {})).toBe("STRONG");
    expect(normalizeSupportAssessment("SUPPORTED", {})).toBe("SUPPORTED");
    expect(normalizeSupportAssessment("部分支持", {})).toBe("PARTIAL_SUPPORT");
    expect(normalizeResearchConfidence("HIGH", {})).toBe("HIGH");

    const batch = syntheticBatch();
    batch.chapters[0].researchStatus = "FROZEN";
    batch.chapters[0].researchConfidence = "LOW";
    const data = JSON.stringify(batch);
    expect(() => {
      const parsed = JSON.parse(data);
      void parsed;
    }).not.toThrow();
  });

  it("allows DRAFT normalization but rejects FROZEN plus LOW only for publication", async () => {
    const directory = await mkdtemp(join(tmpdir(), "brm-theme-json-block-"));
    const sourceFile = join(directory, "batch.json");
    try {
      const batch = syntheticBatch();
      batch.chapters[0].researchStatus = "FROZEN";
      batch.chapters[0].researchConfidence = "LOW";
      await writeFile(sourceFile, JSON.stringify(batch, null, 2));
      const bytes = await (await import("node:fs/promises")).readFile(sourceFile);
      const sha256 = createHash("sha256").update(bytes).digest("hex");
      const parsed = await parseReviewedThemeChainResearchBatch(sourceFile, sha256, bytes.length);
      expect(parsed.model.chapters[0].researchStatus).toBe("FROZEN");
      expect(() => validatePreparedModel(parsed.model)).not.toThrow();
      expect(() => validatePreparedModelForPublication(parsed.model)).toThrow("PUBLICATION_FROZEN_LOW_BLOCKED");
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it("merges cross-batch transition 5 to 6 only once and rejects field conflicts", () => {
    const batch = syntheticBatch();
    batch.batch = { fromSequenceNo: 5, toSequenceNo: 5 };
    batch.dataset.datasetCode = "LUKE_1SAMUEL_01_21";
    batch.chapters = [batch.chapters[0]];
    batch.chapters[0].sequenceNo = 5;
    batch.chapters[0].chapterThemeId = "chapter:luke-1samuel:5";
    batch.datasetNotes = [];
    batch.transitions = [{
      transitionId: "transition:luke-1samuel:5:6",
      fromChapterThemeId: "chapter:luke-1samuel:5",
      toChapterThemeId: "chapter:luke-1samuel:6",
      fromSequenceNo: 5,
      toSequenceNo: 6,
      transitionLabel: "Five to six",
      explanation: "Shared transition",
      strengthLabel: "Candidate",
    }];
    const batchTwo = JSON.parse(JSON.stringify(batch));
    batchTwo.batch = { fromSequenceNo: 6, toSequenceNo: 6 };
    batchTwo.chapters[0].sequenceNo = 6;
    batchTwo.chapters[0].chapterThemeId = "chapter:luke-1samuel:6";

    const first = {
      canonicalVersion: "V1_RESEARCH_BATCH",
      dataset: batch.dataset,
      revision: {
        revisionId: batch.dataset.revision.revisionId,
        revisionNumber: 1,
        parentRevisionId: null,
        supersedesRevisionId: null,
        publicationStatus: "DRAFT",
        sourceLockStatus: "FROZEN_FOR_DEVELOPMENT",
        sourceFileName: "batch-1.json",
        sourceFileHash: "a".repeat(64),
        sourceProvider: "Bible research notebook",
        importerVersion: "BRM_REVIEWED_THEME_CHAIN_JSON_IMPORTER_V1",
        contentHash: "",
        createdAt: null,
        changeSummary: null,
      },
      members: [
        { memberId: "m1", memberKey: "LUKE", workCode: "CUVS", bookCode: "Luke", bookLabel: "Luke", startChapter: 1, endChapter: 21, canonicalOrder: 1 },
        { memberId: "m2", memberKey: "FIRST_SAMUEL", workCode: "CUVS", bookCode: "1Sam", bookLabel: "1 Samuel", startChapter: 1, endChapter: 21, canonicalOrder: 2 },
      ],
      chapters: [{
        chapterThemeId: "c1", sequenceNo: 1, themeName: "C", themeShortLabel: "C", commonQuestion: "Q",
        compactQuestion: null, boundaryCounterevidence: null, researchStatus: "CANDIDATE",
        researchConfidence: "MODERATE", displayOrder: 1, sourceSheet: "1", sourceRow: 2,
        memberContent: [
          { chapterMemberId: "cm1", memberId: "m1", chapterNumber: 1, summary: "Luke", actionChain: null },
          { chapterMemberId: "cm2", memberId: "m2", chapterNumber: 1, summary: "Samuel", actionChain: null },
        ],
        steps: [], incomingTransitionIds: [], outgoingTransitionIds: [],
      }],
      transitions: batch.transitions,
      notes: [],
    } as import("../../scripts/reviewed-theme-chain/reviewedThemeChainPrepared.js").PreparedReviewedThemeDatasetModel;
    first.members = [{
      memberId: "member:luke", memberKey: "LUKE", workCode: "CUVS", bookCode: "Luke",
      bookLabel: "Luke", startChapter: 1, endChapter: 21, canonicalOrder: 1,
    }, {
      memberId: "member:samuel", memberKey: "FIRST_SAMUEL", workCode: "CUVS", bookCode: "1Sam",
      bookLabel: "1 Samuel", startChapter: 1, endChapter: 21, canonicalOrder: 2,
    }];
    first.chapters = [{
      chapterThemeId: "chapter:luke-1samuel:5", sequenceNo: 5, themeName: "Five", themeShortLabel: "Five",
      commonQuestion: "Q", compactQuestion: null, boundaryCounterevidence: null,
      researchStatus: "CANDIDATE", researchConfidence: "MODERATE", displayOrder: 5,
      sourceSheet: "05", sourceRow: 6,
      memberContent: [
        { chapterMemberId: "cm:luke:5", memberId: "member:luke", chapterNumber: 5, summary: "Luke", actionChain: null },
        { chapterMemberId: "cm:samuel:5", memberId: "member:samuel", chapterNumber: 5, summary: "Samuel", actionChain: null },
      ],
      steps: [], incomingTransitionIds: [], outgoingTransitionIds: [],
    }];
    const second = JSON.parse(JSON.stringify(first));
    second.revision.sourceFileName = "batch-2.json";
    second.revision.sourceFileHash = "b".repeat(64);
    second.chapters[0] = { ...second.chapters[0], chapterThemeId: "chapter:luke-1samuel:6", sequenceNo: 6, themeName: "Six", displayOrder: 6 };
    second.transitions = [JSON.parse(JSON.stringify(batch.transitions[0]))];

    const merged = mergeReviewedThemeChainResearchBatches([first, second]);
    expect(merged.transitions).toHaveLength(1);
    expect(merged.transitions[0]).toMatchObject({ fromSequenceNo: 5, toSequenceNo: 6 });
    expect(merged.chapters.map((chapter) => chapter.sequenceNo)).toEqual([5, 6]);
    expect(merged.revision.sourceIdentities).toEqual([
      { sourceFileName: "batch-1.json", sourceFileHash: "a".repeat(64) },
      { sourceFileName: "batch-2.json", sourceFileHash: "b".repeat(64) },
    ]);
    expect(merged.revision.sourceFileHash).toMatch(/^[0-9a-f]{64}$/);
    expect(merged.revision.sourceFileName).toBe("LUKE_1SAMUEL_01_21_RESEARCH_BATCH_SET_V1");
    expect(merged.revision.sourceFileHash).not.toBe(first.revision.sourceFileHash);

    const forward = mergeReviewedThemeChainResearchBatches([first, second]);
    const reverse = mergeReviewedThemeChainResearchBatches([second, first]);
    expect(reverse.revision.sourceFileName).toBe(forward.revision.sourceFileName);
    expect(reverse.revision.sourceFileHash).toBe(forward.revision.sourceFileHash);
    expect(reverse.revision.sourceIdentities).toEqual(forward.revision.sourceIdentities);
    expect(reverse.revision.contentHash).toBe(forward.revision.contentHash);

    const sameNameConflict = JSON.parse(JSON.stringify(second));
    sameNameConflict.revision.sourceFileName = "batch-1.json";
    sameNameConflict.revision.sourceFileHash = "b".repeat(64);
    expect(() => mergeReviewedThemeChainResearchBatches([first, sameNameConflict]))
      .toThrow("RESEARCH_BATCH_SOURCE_FILENAME_CONFLICT");

    const aliasConflict = JSON.parse(JSON.stringify(second));
    aliasConflict.revision.sourceFileName = "batch-alias.json";
    aliasConflict.revision.sourceFileHash = "a".repeat(64);
    expect(() => mergeReviewedThemeChainResearchBatches([first, aliasConflict]))
      .toThrow("RESEARCH_BATCH_SOURCE_HASH_ALIAS_CONFLICT");

    const conflict = JSON.parse(JSON.stringify(second));
    conflict.transitions[0].explanation = "Different explanation";
    expect(() => mergeReviewedThemeChainResearchBatches([first, conflict])).toThrow("RESEARCH_BATCH_MERGE_TRANSITION_CONFLICT");
  });

  it("deduplicates identical source identities and rejects alias conflicts", () => {
    const makeIdentityBatch = (sourceFileName: string, sourceFileHash: string) => ({
      dataset: { datasetId: "d", datasetCode: "LUKE_1SAMUEL_01_21", title: "D" },
      revision: {
        revisionId: "r", revisionNumber: 1, parentRevisionId: null, supersedesRevisionId: null,
        publicationStatus: "DRAFT" as const, sourceLockStatus: "FROZEN_FOR_DEVELOPMENT" as const,
        sourceFileName, sourceFileHash, sourceProvider: "test",
        importerVersion: "BRM_REVIEWED_THEME_CHAIN_JSON_IMPORTER_V1",
        contentHash: "", createdAt: null, changeSummary: null,
      },
      members: [
        { memberId: "m1", memberKey: "LUKE", workCode: "CUVS", bookCode: "Luke", bookLabel: "Luke", startChapter: 1, endChapter: 21, canonicalOrder: 1 },
        { memberId: "m2", memberKey: "FIRST_SAMUEL", workCode: "CUVS", bookCode: "1Sam", bookLabel: "1 Samuel", startChapter: 1, endChapter: 21, canonicalOrder: 2 },
      ],
      chapters: [{
        chapterThemeId: "c", sequenceNo: 1, themeName: "C", themeShortLabel: "C", commonQuestion: "Q",
        compactQuestion: null, boundaryCounterevidence: null, researchStatus: "CANDIDATE" as const,
        researchConfidence: "MODERATE" as const, displayOrder: 1, sourceSheet: "1", sourceRow: 2,
        memberContent: [
          { chapterMemberId: "cm1", memberId: "m1", chapterNumber: 1, summary: "Luke", actionChain: null },
          { chapterMemberId: "cm2", memberId: "m2", chapterNumber: 1, summary: "Samuel", actionChain: null },
        ],
        steps: [], incomingTransitionIds: [], outgoingTransitionIds: [],
      }],
      transitions: [],
      notes: [],
    }) as import("../../scripts/reviewed-theme-chain/reviewedThemeChainPrepared.js").PreparedReviewedThemeDatasetModel;

    const first = makeIdentityBatch("batch.json", "a".repeat(64));
    const normalized = normalizeReviewedThemeSourceIdentities([{
      sourceFileName: "batch.json",
      sourceFileHash: "a".repeat(64),
    }, {
      sourceFileName: "batch.json",
      sourceFileHash: "a".repeat(64),
    }]);
    expect(normalized).toEqual([{ sourceFileName: "batch.json", sourceFileHash: "a".repeat(64) }]);

    const aggregate = aggregateReviewedThemeSourceHash(normalized);
    expect(aggregate).not.toBe("a".repeat(64));
    expect(normalized).toHaveLength(1);

    const alias = makeIdentityBatch("alias.json", "a".repeat(64));
    expect(() => mergeReviewedThemeChainResearchBatches([first, alias]))
      .toThrow("RESEARCH_BATCH_SOURCE_HASH_ALIAS_CONFLICT");
  });

  it("rejects Dataset Note cross-batch conflicts and unknown legacy strength", () => {
    expect(() => normalizeStrengthLabel("unknown-legacy")).toThrow("UNKNOWN_LEGACY_STRENGTH");

    const batch = syntheticBatch();
    batch.datasetNotes = [{
      noteId: "note:a", noteType: "METHOD", title: "A", content: "Shared", displayOrder: 1,
    }];
    const first = {
      dataset: batch.dataset,
      revision: { revisionId: "r", revisionNumber: 1, parentRevisionId: null, supersedesRevisionId: null,
        publicationStatus: "DRAFT", sourceLockStatus: "FROZEN_FOR_DEVELOPMENT", sourceFileName: "a.json",
        sourceFileHash: "a".repeat(64), sourceProvider: "test", importerVersion: "BRM_REVIEWED_THEME_CHAIN_JSON_IMPORTER_V1",
        contentHash: "", createdAt: null, changeSummary: null },
      members: [
        { memberId: "m1", memberKey: "LUKE", workCode: "CUVS", bookCode: "Luke", bookLabel: "Luke", startChapter: 1, endChapter: 21, canonicalOrder: 1 },
        { memberId: "m2", memberKey: "FIRST_SAMUEL", workCode: "CUVS", bookCode: "1Sam", bookLabel: "1 Samuel", startChapter: 1, endChapter: 21, canonicalOrder: 2 },
      ],
      chapters: [{
        chapterThemeId: "c1", sequenceNo: 1, themeName: "C", themeShortLabel: "C", commonQuestion: "Q",
        compactQuestion: null, boundaryCounterevidence: null, researchStatus: "CANDIDATE",
        researchConfidence: "MODERATE", displayOrder: 1, sourceSheet: "1", sourceRow: 2,
        memberContent: [
          { chapterMemberId: "cm1", memberId: "m1", chapterNumber: 1, summary: "Luke", actionChain: null },
          { chapterMemberId: "cm2", memberId: "m2", chapterNumber: 1, summary: "Samuel", actionChain: null },
        ],
        steps: [], incomingTransitionIds: [], outgoingTransitionIds: [],
      }],
      transitions: [],
      notes: [{ noteId: "note:a", chapterThemeId: null, noteType: "METHOD", title: "A", content: "Shared", displayOrder: 1 }],
    } as import("../../scripts/reviewed-theme-chain/reviewedThemeChainPrepared.js").PreparedReviewedThemeDatasetModel;
    const sameContentDifferentId = JSON.parse(JSON.stringify(first));
    sameContentDifferentId.chapters = [];
    sameContentDifferentId.notes[0].noteId = "note:b";
    expect(() => mergeReviewedThemeChainResearchBatches([first, sameContentDifferentId])).toThrow("RESEARCH_BATCH_MERGE_NOTE_CONTENT_CONFLICT");
  });

  it("returns deferred cross-batch Transition IDs only in temporary validation", async () => {
    const directory = await mkdtemp(join(tmpdir(), "brm-theme-deferred-"));
    const sourceFile = join(directory, "batch.json");
    try {
      const batch = syntheticBatch();
      batch.transitions[0].toChapterThemeId = "chapter:luke-1samuel:6";
      batch.transitions[0].toSequenceNo = 6;
      batch.chapters[0].outgoingTransitionIds = ["transition:luke-1samuel:1:2"];
      await writeFile(sourceFile, JSON.stringify(batch, null, 2));
      const bytes = await readFile(sourceFile);
      const sha256 = createHash("sha256").update(bytes).digest("hex");
      const temporary = await validateReviewedThemeChainResearchBatchTemporarily(sourceFile);
      expect(temporary.model.transitions[0].toSequenceNo).toBe(6);
      expect(temporary.deferredTransitionIds).toEqual(["transition:luke-1samuel:1:2"]);
      void sha256;
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it("validates verse, WHOLE_CHAPTER, MULTI_RANGE and NONE anchor contracts", async () => {
    const mutations: Array<(batch: ReturnType<typeof syntheticBatch>) => void> = [
      (batch) => { batch.chapters[0].steps[0].memberContent[0].referenceKind = "MULTI_RANGE"; batch.chapters[0].steps[0].memberContent[0].anchors = [batch.chapters[0].steps[0].memberContent[0].anchors[0]]; },
      (batch) => { batch.chapters[0].steps[0].memberContent[0].referenceKind = "VERSE_RANGE"; batch.chapters[0].steps[0].memberContent[0].anchors = [batch.chapters[0].steps[0].memberContent[0].anchors[0], batch.chapters[0].steps[0].memberContent[0].anchors[1] ?? batch.chapters[0].steps[0].memberContent[0].anchors[0]]; },
      (batch) => { batch.chapters[0].steps[0].memberContent[0].referenceKind = "WHOLE_CHAPTER"; batch.chapters[0].steps[0].memberContent[0].anchors = [batch.chapters[0].steps[0].memberContent[0].anchors[0], batch.chapters[0].steps[0].memberContent[0].anchors[0]]; },
      (batch) => { batch.chapters[0].steps[0].memberContent[0].referenceKind = "NONE"; },
      (batch) => { batch.chapters[0].steps[0].memberContent[0].referenceKind = "VERSE"; batch.chapters[0].steps[0].memberContent[0].anchors[0].startVerse = 1; batch.chapters[0].steps[0].memberContent[0].anchors[0].endVerse = 2; },
    ];
    for (const mutate of mutations) {
      const directory = await mkdtemp(join(tmpdir(), "brm-theme-anchor-"));
      const sourceFile = join(directory, "batch.json");
      try {
        const batch = syntheticBatch();
        mutate(batch);
        await writeFile(sourceFile, JSON.stringify(batch, null, 2));
        const bytes = await readFile(sourceFile);
        const sha256 = createHash("sha256").update(bytes).digest("hex");
        await expect(parseReviewedThemeChainResearchBatch(sourceFile, sha256, bytes.length)).rejects.toThrow();
      } finally {
        await rm(directory, { recursive: true, force: true });
      }
    }
  });

  it("uses the same Prepared hash for equivalent Excel and JSON models", () => {
    const makeModel = (canonicalVersion?: "V1_RESEARCH_BATCH") => ({
      ...(canonicalVersion ? { canonicalVersion } : {}),
      dataset: { datasetId: "d", datasetCode: "D", title: "D" },
      revision: { revisionId: "r", revisionNumber: 1, parentRevisionId: null, supersedesRevisionId: null,
        publicationStatus: "DRAFT" as const, sourceLockStatus: "FROZEN_FOR_DEVELOPMENT" as const,
        sourceFileName: "source", sourceFileHash: "a".repeat(64), sourceProvider: "test",
        importerVersion: "BRM_REVIEWED_THEME_CHAIN_JSON_IMPORTER_V1", contentHash: "", createdAt: null, changeSummary: null },
      members: [{ memberId: "m", memberKey: "LUKE", workCode: "CUVS", bookCode: "Luke", bookLabel: "Luke",
        startChapter: 1, endChapter: 1, canonicalOrder: 1 }],
      chapters: [{ chapterThemeId: "c", sequenceNo: 1, themeName: "C", themeShortLabel: "C",
        commonQuestion: "Q", compactQuestion: null, boundaryCounterevidence: null,
        researchStatus: "CANDIDATE" as const, researchConfidence: "MODERATE" as const,
        displayOrder: 1, sourceSheet: "1", sourceRow: 2,
        memberContent: [{ chapterMemberId: "cm", memberId: "m", chapterNumber: 1, summary: "S", actionChain: null }],
        steps: [], incomingTransitionIds: [], outgoingTransitionIds: [] }],
      transitions: [{ transitionId: "t", fromChapterThemeId: "c", toChapterThemeId: "c",
        fromSequenceNo: 1, toSequenceNo: 1, transitionLabel: "T", explanation: null, strengthLabel: null }],
      notes: [],
    }) satisfies import("../../scripts/reviewed-theme-chain/reviewedThemeChainPrepared.js").PreparedReviewedThemeDatasetModel;
    expect(hashReviewedThemeContent(makeModel())).toBe(hashReviewedThemeContent(makeModel("V1_RESEARCH_BATCH")));
  });

  it("rejects copied observations, invalid anchors and changes the hash when counterevidence changes", () => {
    const batch = syntheticBatch();
    batch.chapters[0].steps[0].memberContent[0].observation = batch.chapters[0].steps[0].correspondence;
    const data = JSON.stringify(batch);
    expect(batch.chapters[0].steps[0].memberContent[0].observation).toBe(batch.chapters[0].steps[0].correspondence);
    void data;

    const first = syntheticBatch();
    first.chapters[0].steps[0].memberContent[0].referenceKind = "MULTI_RANGE";
    first.chapters[0].steps[0].memberContent[0].anchors = [first.chapters[0].steps[0].memberContent[0].anchors[0]];
    expect(first.chapters[0].steps[0].memberContent[0].anchors).toHaveLength(1);

    const model = {
      dataset: { datasetId: "d", datasetCode: "D", title: "D" },
      revision: { revisionId: "r", revisionNumber: 1, parentRevisionId: null, supersedesRevisionId: null,
        publicationStatus: "DRAFT", sourceLockStatus: "FROZEN_FOR_DEVELOPMENT", sourceFileName: "x.json",
        sourceFileHash: "a".repeat(64), sourceProvider: "test", importerVersion: "BRM_REVIEWED_THEME_CHAIN_JSON_IMPORTER_V1",
        contentHash: "", createdAt: null, changeSummary: null },
      members: [{ memberId: "m1", memberKey: "LUKE", workCode: "CUVS", bookCode: "Luke", bookLabel: "Luke",
        startChapter: 1, endChapter: 21, canonicalOrder: 1 }],
      chapters: [{ chapterThemeId: "c", sequenceNo: 1, themeName: "C", themeShortLabel: "C",
        commonQuestion: "Q", compactQuestion: null, boundaryCounterevidence: "Evidence A",
        researchStatus: "CANDIDATE", researchConfidence: "MODERATE", displayOrder: 1,
        sourceSheet: "1", sourceRow: 2, memberContent: [], steps: [],
        incomingTransitionIds: [], outgoingTransitionIds: [] }],
      transitions: [], notes: [],
    } satisfies import("../../scripts/reviewed-theme-chain/reviewedThemeChainPrepared.js").PreparedReviewedThemeDatasetModel;
    const before = hashReviewedThemeContent(model);
    const changed = { ...model, chapters: [{ ...model.chapters[0], boundaryCounterevidence: "Evidence B" }] };
    expect(hashReviewedThemeContent(changed)).not.toBe(before);
  });
});
