import type { CandidateDataset } from "../../platform/sqlite/SqliteThemeChainImportStaging.js";
import type {
  ThemeChainDetailSectionPresentation,
  ThemeChainMetadataPresentation,
  ThemeChainNavigationPresentation,
  ThemeChainPresentationModel,
} from "../themeChainPresentation/ThemeChainPresentationModel.js";
import { createFutureThemeChainPresentationKey, validateThemeChainPresentation } from "../themeChainPresentation/index.js";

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
      title: "N+447 Excel Research Candidates",
      subtitle: "临时导入预览；未升级为正式 Step",
      sourceLabel: "FUTURE Theme Chain",
      revisionLabel: revisionId,
      badges: [],
      metadata: [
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
