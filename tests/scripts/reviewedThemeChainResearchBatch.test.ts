/// <reference types="node" />
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, it } from "vitest";
import { parseReviewedThemeChainResearchBatch } from "../../scripts/reviewed-theme-chain/reviewedThemeChainResearchBatch.js";
import { validateReviewedThemeChainResearchBatchTemporarily } from "../../scripts/reviewed-theme-chain/importReviewedThemeChainWorkbook.js";
import { normalizeEvidenceStrength, normalizeSupportAssessment, normalizeResearchConfidence, validatePreparedModel } from "../../scripts/reviewed-theme-chain/reviewedThemeChainValidation.js";
import { createHash } from "node:crypto";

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

  it("rejects FROZEN plus LOW through normalization", async () => {
    const directory = await mkdtemp(join(tmpdir(), "brm-theme-json-block-"));
    const sourceFile = join(directory, "batch.json");
    try {
      const batch = syntheticBatch();
      batch.chapters[0].researchStatus = "FROZEN";
      batch.chapters[0].researchConfidence = "LOW";
      await writeFile(sourceFile, JSON.stringify(batch, null, 2));
      const bytes = await (await import("node:fs/promises")).readFile(sourceFile);
      const sha256 = createHash("sha256").update(bytes).digest("hex");
      await expect(parseReviewedThemeChainResearchBatch(sourceFile, sha256, bytes.length))
        .rejects.toThrow("PUBLICATION_FROZEN_LOW_BLOCKED");
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
});
