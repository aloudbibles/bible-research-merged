import type { CandidateDataset } from "../../platform/sqlite/SqliteThemeChainImportStaging.js";
import type {
  ThemeChainDetailSectionPresentation,
  ThemeChainMetadataPresentation,
  ThemeChainNavigationPresentation,
  ThemeChainPresentationModel,
} from "../themeChainPresentation/ThemeChainPresentationModel.js";
import { createFutureThemeChainPresentationKey, validateThemeChainPresentation } from "../themeChainPresentation/index.js";
import { bookChapterToAbsoluteChapter } from "../../core/scripture/chapterCoordinates.js";
import { CANONICAL_BOOKS } from "../../core/scripture/standardBookStructure.js";

export interface CandidateChapterRangePresentation {
  readonly start: string;
  readonly end: string;
  readonly chapterCount: number;
}

export function formatCandidateChapterRange(
  chapters: CandidateDataset["chapters"],
): CandidateChapterRangePresentation {
  if (chapters.length === 0) {
    throw new Error("Candidate chapter range requires at least one Chapter.");
  }
  const sequences = chapters
    .map((chapter) => chapter.sequenceNo)
    .filter((sequence) => Number.isSafeInteger(sequence) && sequence >= 1)
    .sort((left, right) => left - right);
  if (sequences.length !== chapters.length || new Set(sequences).size !== sequences.length) {
    throw new Error("Candidate chapter sequence contains an invalid Chapter identity.");
  }
  const firstSequence = sequences[0]!;
  const lastSequence = sequences[sequences.length - 1]!;
  const ruth = CANONICAL_BOOKS.find((book) => book.osisId === "Ruth");
  const isaiah = CANONICAL_BOOKS.find((book) => book.osisId === "Isa");
  if (!ruth || !isaiah) {
    throw new Error("The canonical Ruth and Isaiah Chapter structure is unavailable.");
  }
  const firstRuth = bookChapterToAbsoluteChapter(ruth.bookNumber, firstSequence);
  const firstIsaiah = bookChapterToAbsoluteChapter(isaiah.bookNumber, firstSequence);
  const lastRuth = bookChapterToAbsoluteChapter(ruth.bookNumber, lastSequence);
  const lastIsaiah = bookChapterToAbsoluteChapter(isaiah.bookNumber, lastSequence);
  if (!firstRuth.valid || !firstIsaiah.valid || !lastRuth.valid || !lastIsaiah.valid) {
    throw new Error("The Candidate chapter range does not match the canonical Chapter structure.");
  }
  return {
    start: `路得记${firstSequence}（绝对章${firstRuth.value}） ↔ 以赛亚书${firstSequence}（绝对章${firstIsaiah.value}）`,
    end: `路得记${lastSequence} ↔ 以赛亚书${lastSequence}`,
    chapterCount: sequences.length,
  };
}

export function presentCandidateDatasetForThemeChainPreview(
  dataset: CandidateDataset,
  revisionId: string,
): ThemeChainPresentationModel {
  const provenance = {
    authority: "FUTURE" as const,
    sourceId: dataset.formulaId,
    revisionId,
    datasetId: dataset.datasetId,
  };
  const formulaMatch = dataset.formulaId.match(/n(\d+)/iu);
  const formulaLabel = formulaMatch ? `N+${formulaMatch[1]}` : "N+447";
  const chapterRange = formatCandidateChapterRange(dataset.chapters);

  const navigationItems: readonly ThemeChainNavigationPresentation[] = dataset.chapters
    .slice()
    .sort((left, right) => left.sequenceNo - right.sequenceNo)
    .map((chapter) => {
      const metadata: ThemeChainMetadataPresentation[] = [
        {
          id: `chapter:${chapter.chapterThemeId}:sequence`,
          label: "章节序号",
          value: String(chapter.sequenceNo),
          provenance,
        },
        {
          id: `chapter:${chapter.chapterThemeId}:theme`,
          label: "章节主题",
          value: chapter.themeName,
          provenance,
        },
        {
          id: `chapter:${chapter.chapterThemeId}:question`,
          label: "共同问题",
          value: chapter.commonQuestion,
          provenance,
        },
      ];
      const detailSections: ThemeChainDetailSectionPresentation[] = [{
        id: `chapter:${chapter.chapterThemeId}:common-question`,
        title: "共同问题",
        tone: "default",
        body: { kind: "paragraphs", paragraphs: [chapter.commonQuestion] },
        provenance,
      }];
      return {
        id: chapter.chapterThemeId,
        order: chapter.sequenceNo,
        title: `第${chapter.sequenceNo}章：${chapter.themeName}`,
        subtitle: chapter.commonQuestion,
        badges: [],
        metadata,
        detailSections,
        disclosures: [],
        incomingTransitions: [],
        outgoingTransitions: [],
        branches: [],
        comparisons: [],
        memberProjections: [],
        steps: [],
        provenance,
      };
    });

  return validateThemeChainPresentation({
    version: 1,
    identity: {
      presentationKey: createFutureThemeChainPresentationKey(
        dataset.formulaId,
        dataset.datasetId,
        revisionId,
      ),
      sourceId: dataset.formulaId,
      revisionId,
      datasetId: dataset.datasetId,
    },
    sourceKind: "FUTURE_THEME_CHAIN",
    entryContext: {
      kind: "FUTURE_THEME_CHAIN",
      formulaId: dataset.formulaId,
      datasetId: dataset.datasetId,
      revisionId,
      identityStatus: "UNVERIFIED_SOURCE_DATA",
    },
    summary: {
      title: "Theme Chain",
      subtitle: chapterRange.start,
      sourceLabel: formulaLabel,
      revisionLabel: revisionId,
      badges: [],
      metadata: [
        {
          id: "candidate-import:formula",
          label: "Formula",
          value: formulaLabel,
          provenance,
        },
        {
          id: "candidate-import:dataset",
          label: "Dataset",
          value: dataset.datasetId,
          provenance,
        },
        {
          id: "candidate-import:revision",
          label: "Revision",
          value: revisionId,
          provenance,
        },
        {
          id: "candidate-import:chapter-range-start",
          label: "起始章节",
          value: chapterRange.start,
          provenance,
        },
        {
          id: "candidate-import:chapter-range-end",
          label: "至",
          value: chapterRange.end,
          provenance,
        },
        {
          id: "candidate-import:chapter-count",
          label: "章节数量",
          value: String(dataset.chapters.length),
          provenance,
        },
        {
          id: "candidate-import:candidate-count",
          label: "Candidate 数量",
          value: String(dataset.candidates.length),
          provenance,
        },
        {
          id: "candidate-import:formal-step-count",
          label: "正式 Step 数量",
          value: String(dataset.formalStepCount),
          provenance,
        },
      ],
      provenance,
    },
    navigationItems,
    disclosures: [{
      id: "candidate-import:research-only",
      title: "导入边界",
      body: {
        kind: "items",
        items: [
          "所有内容均来自临时 SQLite 的重新读取。",
          "Candidate 是研究候选，不是正式 Step。",
          "本轮不写入生产数据库。",
        ],
      },
      defaultOpen: true,
      provenance,
    }],
    researchCandidates: dataset.candidates,
  });
}
