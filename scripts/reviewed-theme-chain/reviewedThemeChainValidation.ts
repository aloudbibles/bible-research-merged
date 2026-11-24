import type {
  PreparedReviewedThemeDatasetModel,
  ReviewedThemeReferenceKind,
  ReviewedThemeResearchStatus,
  ReviewedThemeStepRowType,
  ReviewedThemeStrengthCode,
} from "./reviewedThemeChainPrepared.js";

export function fail(code: string, message: string, details?: Record<string, unknown>): never {
  throw new Error(JSON.stringify({ code, message, ...(details ?? {}) }));
}

export const DEFAULT_SOURCE_PROVIDER = "AloudBibles";

export function normalizeSourceProvider(value: string = DEFAULT_SOURCE_PROVIDER): string {
  const provider = value.trim();
  if (provider.length === 0 || [...provider].length > 120) {
    fail("SOURCE_PROVIDER_INVALID", "Source provider must contain 1 to 120 characters after trimming.");
  }
  return provider;
}

export function normalizeChapterStatus(value: unknown, details: Record<string, unknown>): ReviewedThemeResearchStatus {
  const map: Record<string, ReviewedThemeResearchStatus> = {
    初稿: "DRAFT",
    待细化: "NEEDS_REFINEMENT",
    候选: "CANDIDATE",
    强候选: "STRONG_CANDIDATE",
    冻结候选: "FROZEN_CANDIDATE",
    冻结: "FROZEN",
  };
  const text = typeof value === "string" ? value.trim() : "";
  const result = map[text];
  if (!result) fail("UNKNOWN_CHAPTER_STATUS", "Unknown chapter research status.", { value, ...details });
  return result;
}

export function normalizeStepRowType(value: unknown, details: Record<string, unknown>): { readonly rowType: ReviewedThemeStepRowType; readonly stepNo: number | null } {
  const text = typeof value === "string" ? value.trim() : "";
  const map: Record<string, ReviewedThemeStepRowType> = {
    基线: "BASELINE",
    增强: "ENHANCEMENT",
    反证: "COUNTEREVIDENCE",
    推进: "PROGRESSION",
    限制: "LIMITATION",
    背景: "BACKGROUND",
    冻结候选: "FREEZE_CANDIDATE",
    冻结: "FROZEN",
  };
  const stepMatch = /^Step\s*(\d+)$/u.exec(text);
  if (stepMatch) {
    return { rowType: "STEP", stepNo: Number(stepMatch[1]) };
  }
  const rowType = map[text];
  if (!rowType) fail("UNKNOWN_ROW_TYPE", "Unknown detailed-row type.", { value, ...details });
  return { rowType, stepNo: null };
}

export function normalizeStrengthLabel(label: string | null): { readonly code: ReviewedThemeStrengthCode; readonly label: string | null } {
  if (!label) return { code: "UNCLASSIFIED", label: null };
  const text = label.trim();
  if (text === "NON-MATCH" || text.includes("反向") || text.includes("反证")) return { code: "NON_MATCH", label };
  if (text.includes("证据不足")) return { code: "INSUFFICIENT_EVIDENCE", label };
  if (text.includes("部分支持")) return { code: "PARTIAL_SUPPORT", label };
  if (text.includes("极强")) return { code: "EXTREME", label };
  if (text.includes("强")) return { code: "STRONG", label };
  if (text.includes("中强")) return { code: "MEDIUM_STRONG", label };
  return { code: "UNCLASSIFIED", label };
}

export function classifyReferenceKind(sourceReference: string | null): ReviewedThemeReferenceKind {
  if (!sourceReference || sourceReference.trim() === "") return "NONE";
  const text = sourceReference.trim();
  if (/^[—－\-]+$/u.test(text)) return "NONE";
  if (/→|\u2192/u.test(text) ||
    /北国主链/u.test(text) ||
    /跨章/u.test(text) ||
    /链/u.test(text) ||
    /另列观察/u.test(text)) return "NARRATIVE_SCOPE";
  if (/全章/u.test(text) && !/[、,，；;]/u.test(text)) return "WHOLE_CHAPTER";
  const coordinatePrefix = /^[可王][下]?[\d一二三四五六七八九十]+[:：]/u;
  const chapterPrefix = /^[可王][下]?[\d一二三四五六七八九十]+(?:全章)?$/u;
  if (chapterPrefix.test(text) && !/[:：]/u.test(text)) return "WHOLE_CHAPTER";
  if (!coordinatePrefix.test(text) &&
    !/^[可王][下]?[\d一二三四五六七八九十]+/u.test(text) &&
    !/[、,，；;]/u.test(text)) return "UNPARSEABLE";
  if (/[、,，；;]/u.test(text)) {
    if (/另列观察/u.test(text)) return "NARRATIVE_SCOPE";
    return "MULTI_RANGE";
  }
  if (/[-–—－]\s*\d+/u.test(text)) return "VERSE_RANGE";
  if (/[:：]\s*\d+/u.test(text)) return "VERSE";
  return "UNPARSEABLE";
}

export function validatePreparedModel(model: PreparedReviewedThemeDatasetModel): void {
  if (normalizeSourceProvider(model.revision.sourceProvider) !== model.revision.sourceProvider) {
    fail("SOURCE_PROVIDER_INVALID", "Prepared source provider must already be normalized.");
  }
  if (model.members.length !== 2) fail("VALIDATION_MEMBER_COUNT", "The initial dataset requires exactly two members.");
  if (model.chapters.length !== 16) fail("VALIDATION_CHAPTER_COUNT", "The initial dataset requires exactly sixteen chapters.");
  const chapterNumbers = new Set(model.chapters.map((chapter) => chapter.sequenceNo));
  if (chapterNumbers.size !== 16) fail("VALIDATION_DUPLICATE_CHAPTER", "Chapter sequence numbers must be unique.");
  for (const chapter of model.chapters) {
    if (chapter.memberContent.length !== 2) fail("VALIDATION_CHAPTER_MEMBERS", "Each chapter requires exactly two member contents.", { chapter: chapter.sequenceNo });
    const displayOrders = chapter.steps.map((step) => step.displayOrder);
    if (new Set(displayOrders).size !== displayOrders.length) {
      fail("VALIDATION_DUPLICATE_STEP_ORDER", "Step display orders must be unique.", { chapter: chapter.sequenceNo });
    }
  }
}
