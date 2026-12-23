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

export function normalizeEvidenceStrength(value: unknown, details: Record<string, unknown>): PreparedReviewedThemeDatasetModel["chapters"][number]["steps"][number]["evidenceStrength"] {
  const text = typeof value === "string" ? value.trim() : "";
  if (text === "中等" || text === "MODERATE") return "MODERATE";
  if (text === "强" || text === "STRONG") return "STRONG";
  if (text === "极强" || text === "EXTREME") return "EXTREME";
  if (text === "中强" || text === "MEDIUM_STRONG") return "MEDIUM_STRONG";
  if (text === "弱" || text === "WEAK") return "WEAK";
  if (text === "UNCLASSIFIED") return "UNCLASSIFIED";
  if (["EXTREME", "STRONG", "MEDIUM_STRONG", "MODERATE", "WEAK", "UNCLASSIFIED"].includes(text)) {
    return text as PreparedReviewedThemeDatasetModel["chapters"][number]["steps"][number]["evidenceStrength"];
  }
  fail("UNKNOWN_EVIDENCE_STRENGTH", "Unknown evidence strength.", { value, ...details });
}

export function normalizeSupportAssessment(value: unknown, details: Record<string, unknown>): PreparedReviewedThemeDatasetModel["chapters"][number]["steps"][number]["supportAssessment"] {
  const text = typeof value === "string" ? value.trim() : "";
  if (text === "支持" || text === "SUPPORTED") return "SUPPORTED";
  if (text === "部分支持" || text === "PARTIAL_SUPPORT") return "PARTIAL_SUPPORT";
  if (text === "冲突" || text === "CONFLICT") return "CONFLICT";
  if (text === "证据不足" || text === "INSUFFICIENT_EVIDENCE") return "INSUFFICIENT_EVIDENCE";
  if (text === "不匹配" || text === "NON_MATCH") return "NON_MATCH";
  if (text === "UNCLASSIFIED") return "UNCLASSIFIED";
  if (["SUPPORTED", "PARTIAL_SUPPORT", "CONFLICT", "INSUFFICIENT_EVIDENCE", "NON_MATCH", "UNCLASSIFIED"].includes(text)) {
    return text as PreparedReviewedThemeDatasetModel["chapters"][number]["steps"][number]["supportAssessment"];
  }
  fail("UNKNOWN_SUPPORT_ASSESSMENT", "Unknown support assessment.", { value, ...details });
}

export function normalizeResearchConfidence(value: unknown, details: Record<string, unknown>): PreparedReviewedThemeDatasetModel["chapters"][number]["researchConfidence"] {
  const text = typeof value === "string" ? value.trim() : "";
  if (["HIGH", "MODERATE", "LOW", "UNCLASSIFIED"].includes(text)) {
    return text as PreparedReviewedThemeDatasetModel["chapters"][number]["researchConfidence"];
  }
  fail("UNKNOWN_RESEARCH_CONFIDENCE", "Unknown research confidence.", { value, ...details });
}

export function normalizeSourceProvider(value: string = DEFAULT_SOURCE_PROVIDER): string {
  const provider = value.trim();
  if (provider.length === 0 || [...provider].length > 120) {
    fail("SOURCE_PROVIDER_INVALID", "Source provider must contain 1 to 120 characters after trimming.");
  }
  return provider;
}

export function normalizeReviewedThemeCreatedAt(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value)) {
    fail("CREATED_AT_INVALID", "createdAt must be an ISO 8601 UTC timestamp.");
  }
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) {
    fail("CREATED_AT_INVALID", "createdAt must be an ISO 8601 UTC timestamp.");
  }
  return new Date(parsed).toISOString();
}

export function normalizeChapterStatus(value: unknown, details: Record<string, unknown>): ReviewedThemeResearchStatus {
  const direct = typeof value === "string" ? value.trim() : "";
  if (["DRAFT", "NEEDS_REFINEMENT", "CANDIDATE", "STRONG_CANDIDATE", "FROZEN_CANDIDATE", "FROZEN"].includes(direct)) {
    return direct as ReviewedThemeResearchStatus;
  }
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
  if (text.includes("中等") || text.includes("弱") || text === "MODERATE" || text === "WEAK") {
    return { code: "UNCLASSIFIED", label };
  }
  fail("UNKNOWN_LEGACY_STRENGTH", "Unknown legacy strength label.", { label });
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
  if (model.members.length < 2) fail("VALIDATION_MEMBER_COUNT", "Prepared datasets require at least two members.");
  if (model.dataset.datasetCode === "MARK_2KINGS_01_16" && model.chapters.length !== 16) {
    fail("VALIDATION_CHAPTER_COUNT", "The initial Mark/2 Kings dataset requires exactly sixteen chapters.");
  }
  if (model.chapters.length === 0) fail("VALIDATION_CHAPTER_COUNT", "Prepared dataset must contain at least one chapter.");
  const chapterNumbers = new Set(model.chapters.map((chapter) => chapter.sequenceNo));
  if (chapterNumbers.size !== model.chapters.length) fail("VALIDATION_DUPLICATE_CHAPTER", "Chapter sequence numbers must be unique.");
  for (const chapter of model.chapters) {
    if (chapter.memberContent.length !== model.members.length) {
      fail("VALIDATION_CHAPTER_MEMBERS", "Each chapter requires one member content per dataset member.", { chapter: chapter.sequenceNo });
    }
    const displayOrders = chapter.steps.map((step) => step.displayOrder);
    if (new Set(displayOrders).size !== displayOrders.length) {
      fail("VALIDATION_DUPLICATE_STEP_ORDER", "Step display orders must be unique.", { chapter: chapter.sequenceNo });
    }
    for (const step of chapter.steps) {
      if (step.rowType === "STEP" && step.correspondence !== null) {
        for (const member of step.memberContent) {
          if (member.observation !== null && member.observation.trim() === step.correspondence.trim()) {
            fail("VALIDATION_OBSERVATION_COPY_CORRESPONDENCE", "A STEP member Observation must not copy the Step Correspondence.", {
              chapter: chapter.sequenceNo,
              themeStepId: step.themeStepId,
              stepMemberId: member.stepMemberId,
            });
          }
        }
      }
    }
  }
}

export function validatePreparedModelForPublication(model: PreparedReviewedThemeDatasetModel): void {
  validatePreparedModel(model);
  for (const chapter of model.chapters) {
    if (chapter.researchConfidence === "LOW" && chapter.researchStatus === "FROZEN") {
      fail("PUBLICATION_FROZEN_LOW_BLOCKED", "FROZEN + LOW blocks publication.", { chapter: chapter.sequenceNo });
    }
  }
}
