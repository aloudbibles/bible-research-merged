import { CANONICAL_BOOKS } from "../../core/scripture/standardBookStructure.js";

export interface ThemeChainChapterPairInput {
  readonly sourceRow: number;
  readonly chapterSequence: number | null;
  readonly referenceA: string | null;
  readonly referenceB: string | null;
}

export interface ThemeChainAbsoluteChapterPairResult {
  readonly sourceRow: number;
  readonly chapterSequence: number | null;
  readonly bookA: string | null;
  readonly chapterA: number | null;
  readonly bookB: string | null;
  readonly chapterB: number | null;
  readonly absoluteA: number | null;
  readonly absoluteB: number | null;
  readonly absoluteDifference: number | null;
  readonly targetDifference: number;
  readonly passed: boolean;
  readonly errorCode: "PASS" | "UNKNOWN_BOOK" | "INVALID_CHAPTER" | "MISSING_PAIR" | "DUPLICATE_PAIR" | "DIFFERENCE_MISMATCH";
  readonly errorReason: string | null;
}

export interface ThemeChainAbsoluteChapterValidation {
  readonly targetFormulaExpression: string;
  readonly targetDifference: number;
  readonly passed: boolean;
  readonly pairs: readonly ThemeChainAbsoluteChapterPairResult[];
  readonly errors: readonly string[];
}

const CHINESE_ALIASES: Readonly<Record<string, number>> = Object.freeze({
  "赛": 23,
  "以赛亚": 23,
  "以赛亚书": 23,
  "得": 8,
  "路得": 8,
  "路得记": 8,
});

export function parseThemeChainFormulaOffset(expression: string): number | null {
  const match = expression.trim().toLowerCase().match(/^n\s*\+\s*(\d+)$/u);
  if (!match) return null;
  const offset = Number(match[1]);
  return Number.isSafeInteger(offset) && offset >= 0 ? offset : null;
}

function normalizeReference(value: string): string {
  return value.replace(/[：:]/gu, "").replace(/[，,]/gu, "").trim();
}

export function resolveThemeChainBookChapter(reference: string): {
  readonly bookNumber: number;
  readonly bookName: string;
  readonly chapterNumber: number;
} | null {
  const normalized = normalizeReference(reference);
  const chapterMatch = normalized.match(/(\d+)$/u);
  if (!chapterMatch) return null;
  const chapterNumber = Number(chapterMatch[1]);
  if (!Number.isSafeInteger(chapterNumber) || chapterNumber < 1) return null;

  const bookPart = normalized.slice(0, -chapterMatch[1]!.length).trim();
  const alias = CHINESE_ALIASES[bookPart];
  let book = alias === undefined
    ? CANONICAL_BOOKS.find((candidate) =>
        candidate.title.toLowerCase() === bookPart.toLowerCase()
        || candidate.abbreviation.toLowerCase() === bookPart.toLowerCase()
        || candidate.osisId.toLowerCase() === bookPart.toLowerCase())
    : CANONICAL_BOOKS.find((candidate) => candidate.bookNumber === alias);
  if (!book) return null;
  if (chapterNumber < 1 || chapterNumber > book.chapterCount) return null;
  return { bookNumber: book.bookNumber, bookName: book.title, chapterNumber };
}

export function validateThemeChainAbsoluteChapterPairs(input: {
  readonly targetFormulaExpression: string;
  readonly pairs: readonly ThemeChainChapterPairInput[];
  readonly sourceFormulaExpression?: string | null;
}): ThemeChainAbsoluteChapterValidation {
  const targetDifference = parseThemeChainFormulaOffset(input.targetFormulaExpression);
  const errors: string[] = [];
  if (targetDifference === null) {
    errors.push("目标公式必须是可解析的 N+数字。");
  }

  if (input.sourceFormulaExpression &&
      parseThemeChainFormulaOffset(input.sourceFormulaExpression) !== targetDifference) {
    errors.push(`目标公式与 Excel 内容不一致：目标 ${input.targetFormulaExpression}，Excel ${input.sourceFormulaExpression}。`);
  }

  const effectiveTarget = targetDifference ?? 0;
  const seenPairs = new Map<string, number>();
  const pairs = input.pairs.map((pair): ThemeChainAbsoluteChapterPairResult => {
    if (pair.referenceA === null || pair.referenceB === null) {
      const result = {
        sourceRow: pair.sourceRow,
        chapterSequence: pair.chapterSequence,
        bookA: null,
        chapterA: null,
        bookB: null,
        chapterB: null,
        absoluteA: null,
        absoluteB: null,
        absoluteDifference: null,
        targetDifference: effectiveTarget,
        passed: false,
        errorCode: "MISSING_PAIR" as const,
        errorReason: "经文 A 或经文 B 缺失配对。",
      };
      errors.push(`Excel 第 ${pair.sourceRow} 行：经文 A 或经文 B 缺失配对。`);
      return result;
    }

    const locatedA = resolveThemeChainBookChapter(pair.referenceA);
    const locatedB = resolveThemeChainBookChapter(pair.referenceB);
    if (!locatedA || !locatedB) {
      const result = {
        sourceRow: pair.sourceRow,
        chapterSequence: pair.chapterSequence,
        bookA: locatedA?.bookName ?? null,
        chapterA: locatedA?.chapterNumber ?? null,
        bookB: locatedB?.bookName ?? null,
        chapterB: locatedB?.chapterNumber ?? null,
        absoluteA: locatedA ? CANONICAL_BOOKS[locatedA.bookNumber - 1]!.chaptersOffset + locatedA.chapterNumber : null,
        absoluteB: locatedB ? CANONICAL_BOOKS[locatedB.bookNumber - 1]!.chaptersOffset + locatedB.chapterNumber : null,
        absoluteDifference: null,
        targetDifference: effectiveTarget,
        passed: false,
        errorCode: "UNKNOWN_BOOK" as const,
        errorReason: "未知书卷或非法章节。",
      };
      errors.push(`Excel 第 ${pair.sourceRow} 行：未知书卷或非法章节。`);
      return result;
    }

    const absoluteA = CANONICAL_BOOKS[locatedA.bookNumber - 1]!.chaptersOffset + locatedA.chapterNumber;
    const absoluteB = CANONICAL_BOOKS[locatedB.bookNumber - 1]!.chaptersOffset + locatedB.chapterNumber;
    const absoluteDifference = Math.abs(absoluteB - absoluteA);
    const pairKeyParts = [
      `${locatedA.bookNumber}:${locatedA.chapterNumber}`,
      `${locatedB.bookNumber}:${locatedB.chapterNumber}`,
    ].sort();
    const pairKey = pairKeyParts.join("|");
    const seenRow = seenPairs.get(pairKey);
    if (seenRow !== undefined) {
      const result = {
        sourceRow: pair.sourceRow,
        chapterSequence: pair.chapterSequence,
        bookA: locatedA.bookName,
        chapterA: locatedA.chapterNumber,
        bookB: locatedB.bookName,
        chapterB: locatedB.chapterNumber,
        absoluteA,
        absoluteB,
        absoluteDifference,
        targetDifference: effectiveTarget,
        passed: false,
        errorCode: "DUPLICATE_PAIR" as const,
        errorReason: `重复配对；首次出现在 Excel 第 ${seenRow} 行。`,
      };
      errors.push(`Excel 第 ${pair.sourceRow} 行：重复配对，首次出现在第 ${seenRow} 行。`);
      return result;
    }
    seenPairs.set(pairKey, pair.sourceRow);

    const passed = targetDifference !== null && absoluteDifference === targetDifference;
    const result = {
      sourceRow: pair.sourceRow,
      chapterSequence: pair.chapterSequence,
      bookA: locatedA.bookName,
      chapterA: locatedA.chapterNumber,
      bookB: locatedB.bookName,
      chapterB: locatedB.chapterNumber,
      absoluteA,
      absoluteB,
      absoluteDifference,
      targetDifference: effectiveTarget,
      passed,
      errorCode: passed ? ("PASS" as const) : ("DIFFERENCE_MISMATCH" as const),
      errorReason: passed ? null : `绝对章差为 ${absoluteDifference}，目标差值为 ${effectiveTarget}。`,
    };
    if (!passed) errors.push(`Excel 第 ${pair.sourceRow} 行：绝对章差为 ${absoluteDifference}，目标差值为 ${effectiveTarget}。`);
    return result;
  });

  if (pairs.length !== 4) {
    errors.push(`本轮四章主题链必须包含且仅包含 4 组配对；实际找到 ${pairs.length} 组。`);
  }

  return Object.freeze({
    targetFormulaExpression: input.targetFormulaExpression,
    targetDifference: effectiveTarget,
    passed: targetDifference !== null && pairs.length === 4 && pairs.every((pair) => pair.passed) && errors.length === 0,
    pairs: Object.freeze(pairs),
    errors: Object.freeze(errors),
  });
}
