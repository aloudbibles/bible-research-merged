import type { ReviewedThemeChainReader } from "./ReviewedThemeChainReader.js";
import type { StructureStepResearchInput, StructureStepResearchResult } from "./resolveStructureStepResearch.js";
import { resolveStructureStepResearch } from "./resolveStructureStepResearch.js";

export function structureStepResearchCacheKey(input: StructureStepResearchInput): string {
  return JSON.stringify([
    input.revisionId,
    input.workCode,
    input.bookCode,
    input.chapter,
    input.structureStepIdentity,
  ]);
}

export interface StructureStepResearchResolver {
  resolve(input: StructureStepResearchInput): StructureStepResearchResult;
  clear(): void;
  readonly size: number;
}

export function createStructureStepResearchCache(): StructureStepResearchResolver {
  const cache = new Map<string, StructureStepResearchResult>();
  return Object.freeze({
    resolve(input: StructureStepResearchInput): StructureStepResearchResult {
      const key = structureStepResearchCacheKey(input);
      const existing = cache.get(key);
      if (existing) return existing;
      const result = resolveStructureStepResearch(input);
      cache.set(key, result);
      return result;
    },
    clear(): void {
      cache.clear();
    },
    get size(): number {
      return cache.size;
    },
  });
}

export async function resolveStructureStepResearchWithReader(
  reader: ReviewedThemeChainReader,
  input: Omit<StructureStepResearchInput, "themeChainDetail" | "themeChainOverview" | "revisionId">,
  cache: StructureStepResearchResolver = createStructureStepResearchCache(),
): Promise<StructureStepResearchResult> {
  try {
    const datasets = await reader.listDatasets();
    if (datasets.length === 0) {
      return Object.freeze({
        kind: "UNAVAILABLE",
        reason: "THEME_CHAIN_READER_NO_DATA",
        message: "The Theme Chain reader has no published dataset.",
      });
    }
    const dataset = datasets[0]!;
    const overview = await reader.loadOverview(dataset.datasetId);
    if (!overview) {
      return Object.freeze({
        kind: "UNAVAILABLE",
        reason: "THEME_CHAIN_READER_NO_DATA",
        message: "The published Theme Chain dataset has no overview.",
      });
    }

    const memberById = new Map(overview.members.map((member) => [member.memberId, member]));
    const paneMemberIds = new Set(input.paneMembers.map((pane) => pane.memberId));
    const matchingChapter = overview.chapters.find((chapter) =>
      chapter.memberContent.some((content) => {
        const member = memberById.get(content.memberId);
        return paneMemberIds.has(content.memberId) &&
          member?.workCode === input.workCode &&
          content.chapterNumber === input.chapter;
      }),
    );
    const detail = matchingChapter
      ? await reader.loadChapter(dataset.datasetId, matchingChapter.sequenceNo)
      : null;
    const resolvedInput: StructureStepResearchInput = {
      ...input,
      revisionId: overview.dataset.currentRevision.revisionId,
      themeChainOverview: overview,
      themeChainDetail: detail,
    };
    return cache.resolve(resolvedInput);
  } catch (error) {
    return Object.freeze({
      kind: "UNAVAILABLE",
      reason: "THEME_CHAIN_READER_FAILURE",
      message: error instanceof Error ? error.message : "Theme Chain reader failed.",
    });
  }
}
