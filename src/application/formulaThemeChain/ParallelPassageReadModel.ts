import type { BibleRepository } from "../../core/repository/BibleRepository.js";
import type { Verse } from "../../core/scripture/Verse.js";
import type {
  ReviewedThemeMember,
  ReviewedThemeStep,
  ReviewedThemeAnchor,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import { CANONICAL_BOOKS } from "../../core/scripture/standardBookStructure.js";
import { absoluteChapterToBookChapter, bookChapterToAbsoluteChapter } from "../../core/scripture/chapterCoordinates.js";

export interface ParallelPassageRequest {
  readonly themeStepId: string;
  readonly memberId: string;
  readonly anchorId: string;
  readonly workCode: string;
  readonly bookCode: string;
  readonly startChapter: number;
  readonly endChapter: number;
  readonly startAbsoluteChapter: number;
  readonly endAbsoluteChapter: number;
  readonly startVerse: number | null;
  readonly endVerse: number | null;
  readonly sourceReference: string;
}

export type ParallelPassagePlan =
  | { readonly status: "ready"; readonly requests: readonly ParallelPassageRequest[] }
  | { readonly status: "none"; readonly reason: "none-reference" | "no-anchor" | "no-member" }
  | { readonly status: "unmapped"; readonly reason: string }
  | { readonly status: "invalid-request"; readonly reason: string };

export interface PassageBlock {
  readonly request: ParallelPassageRequest;
  readonly chapterNumber: number;
  readonly verses: readonly Verse[];
}

export type ParallelPassageReadResult =
  | { readonly status: "available"; readonly chapterNumber: number; readonly verses: readonly Verse[] }
  | { readonly status: "verse-unavailable"; readonly requestedVerseNumber: number }
  | { readonly status: "chapter-unavailable" }
  | { readonly status: "work-unavailable" }
  | { readonly status: "invalid-request"; readonly reason: string };

export interface ParallelPassageReadCapability {
  read(request: ParallelPassageRequest): Promise<ParallelPassageReadResult>;
}

export function stableRequestKey(request: ParallelPassageRequest): string {
  return [
    request.themeStepId,
    request.memberId,
    request.anchorId,
    request.workCode,
    request.bookCode,
    request.startChapter,
    request.endChapter,
    request.startAbsoluteChapter,
    request.endAbsoluteChapter,
    request.startVerse ?? "x",
    request.endVerse ?? "x",
  ].join(":");
}

function canonicalBookNumberForCode(bookCode: string): number | null {
  const exact = CANONICAL_BOOKS.find((book) =>
    book.osisId === bookCode ||
    book.abbreviation === bookCode ||
    book.title === bookCode
  );
  return exact?.bookNumber ?? null;
}

function validateAnchor(anchor: ReviewedThemeAnchor, workCode: string, themeStepId: string, memberId: string): readonly ParallelPassageRequest[] | string {
  if (!Number.isInteger(anchor.startChapter) || !Number.isInteger(anchor.endChapter) ||
      anchor.startChapter < 1 || anchor.endChapter < anchor.startChapter) {
    return "锚点章范围无效。";
  }
  if (anchor.startVerse !== null && anchor.endVerse !== null &&
      (!Number.isInteger(anchor.startVerse) || !Number.isInteger(anchor.endVerse) ||
       anchor.startVerse < 1 || anchor.endVerse < 1 ||
       (anchor.startChapter === anchor.endChapter && anchor.endVerse < anchor.startVerse))) {
    return "锚点经节范围无效。";
  }
  const bookNumber = canonicalBookNumberForCode(anchor.bookCode);
  if (bookNumber === null) return "锚点中的书卷代码无法映射到规范经卷。";

  const requests: ParallelPassageRequest[] = [];
  for (let chapter = anchor.startChapter; chapter <= anchor.endChapter; chapter += 1) {
    const absolute = bookChapterToAbsoluteChapter(bookNumber, chapter);
    if (!absolute.valid) return absolute.error;
  }

  for (let chapter = anchor.startChapter; chapter <= anchor.endChapter; chapter += 1) {
    const absolute = bookChapterToAbsoluteChapter(bookNumber, chapter);
    if (!absolute.valid) return absolute.error;
    const located = absoluteChapterToBookChapter(absolute.value);
    if (!located.valid) return located.error;
    const isFirst = chapter === anchor.startChapter;
    const isLast = chapter === anchor.endChapter;
    const startVerse = isFirst ? anchor.startVerse : (anchor.startVerse === null ? null : 1);
    const endVerse = isLast ? anchor.endVerse : null;
    requests.push({
      themeStepId,
      memberId,
      anchorId: anchor.anchorId,
      workCode,
      bookCode: anchor.bookCode,
      startChapter: chapter,
      endChapter: chapter,
      startAbsoluteChapter: absolute.value,
      endAbsoluteChapter: absolute.value,
      startVerse,
      endVerse,
      sourceReference: anchor.sourceReference,
    });
  }
  return requests;
}

export function planParallelPassageRequests(
  step: ReviewedThemeStep,
  member: ReviewedThemeMember,
  workCodeOverride?: string | null,
): ParallelPassagePlan {
  const content = step.memberContent.find((candidate) => candidate.memberId === member.memberId);
  if (!content) return { status: "none", reason: "no-member" };
  if (content.referenceKind === "NONE") return { status: "none", reason: "none-reference" };
  if (content.anchors.length === 0) return { status: "none", reason: "no-anchor" };

  const requests: ParallelPassageRequest[] = [];
  const seen = new Set<string>();
  const orderedAnchors = [...content.anchors].sort((left, right) => left.anchorOrder - right.anchorOrder);
  for (const anchor of orderedAnchors) {
    const workCode = workCodeOverride ?? anchor.workCode ?? member.workCode;
    if (!workCode) return { status: "unmapped", reason: "锚点和正式成员均未登记 WorkCode。" };
    if (workCode === anchor.bookCode || workCode === member.bookCode) {
      return { status: "unmapped", reason: "正式成员的 WorkCode 缺失或被书卷代码误填，未进行版本回退。" };
    }
    const planned = validateAnchor(anchor, workCode, step.themeStepId, member.memberId);
    if (typeof planned === "string") return { status: "invalid-request", reason: planned };
    for (const request of planned) {
      const key = stableRequestKey(request);
      if (!seen.has(key)) {
        seen.add(key);
        requests.push(request);
      }
    }
  }
  return { status: "ready", requests };
}

export function createParallelPassageReadCapability(
  repository: BibleRepository,
): ParallelPassageReadCapability {
  return {
    async read(request) {
      if (!Number.isInteger(request.startAbsoluteChapter) ||
          !Number.isInteger(request.endAbsoluteChapter) ||
          request.startAbsoluteChapter < 1 ||
          request.endAbsoluteChapter < request.startAbsoluteChapter) {
        return { status: "invalid-request", reason: "章范围无效。" };
      }
      if (request.startVerse !== null && request.endVerse !== null &&
          (!Number.isInteger(request.startVerse) || !Number.isInteger(request.endVerse) ||
           request.startVerse < 1 || request.endVerse < request.startVerse)) {
        return { status: "invalid-request", reason: "经节范围无效。" };
      }

      const work = await repository.getWork(request.workCode);
      if (!work) return { status: "work-unavailable" };

      const chapter = await repository.getChapterByAbsoluteNumber(
        request.workCode,
        request.startAbsoluteChapter,
      );
      if (!chapter) return { status: "chapter-unavailable" };

      if (request.startVerse === null && request.endVerse === null) {
        const verses = await repository.getVerses(
          request.workCode,
          chapter.bookNumber,
          chapter.chapterNumber,
        );
        return { status: "available", chapterNumber: chapter.chapterNumber, verses };
      }

      if (request.startVerse !== null && request.endVerse === null) {
        const startVerse = request.startVerse;
        const startResolution = await repository.resolveVerse({
          workCode: request.workCode,
          absoluteChapterNumber: request.startAbsoluteChapter,
          requestedVerseNumber: startVerse,
        });
        if (startResolution.status !== "available") {
          return { status: "verse-unavailable", requestedVerseNumber: startVerse };
        }
        const verses = await repository.getVerses(
          request.workCode,
          chapter.bookNumber,
          chapter.chapterNumber,
        );
        return {
          status: "available",
          chapterNumber: chapter.chapterNumber,
          verses: verses.filter((verse) => verse.verseNumber >= startVerse),
        };
      }

      if (request.startVerse === null && request.endVerse !== null) {
        const endVerse = request.endVerse;
        const endResolution = await repository.resolveVerse({
          workCode: request.workCode,
          absoluteChapterNumber: request.endAbsoluteChapter,
          requestedVerseNumber: endVerse,
        });
        if (endResolution.status !== "available") {
          return { status: "verse-unavailable", requestedVerseNumber: endVerse };
        }
        const verses = await repository.getVerses(
          request.workCode,
          chapter.bookNumber,
          chapter.chapterNumber,
        );
        return {
          status: "available",
          chapterNumber: chapter.chapterNumber,
          verses: verses.filter((verse) => verse.verseNumber <= endVerse),
        };
      }

      const startVerse = request.startVerse!;
      const endVerse = request.endVerse!;
      const startResolution = await repository.resolveVerse({
        workCode: request.workCode,
        absoluteChapterNumber: request.startAbsoluteChapter,
        requestedVerseNumber: startVerse,
      });
      if (startResolution.status !== "available") {
        return {
          status: "verse-unavailable",
          requestedVerseNumber: startVerse,
        };
      }
      if (endVerse !== startVerse) {
        const endResolution = await repository.resolveVerse({
          workCode: request.workCode,
          absoluteChapterNumber: request.endAbsoluteChapter,
          requestedVerseNumber: endVerse,
        });
        if (endResolution.status !== "available") {
          return {
            status: "verse-unavailable",
            requestedVerseNumber: endVerse,
          };
        }
      }

      const verses = await repository.getVerses(
        request.workCode,
        chapter.bookNumber,
        chapter.chapterNumber,
      );
      return {
        status: "available",
        chapterNumber: chapter.chapterNumber,
        verses: verses.filter((verse) => verse.verseNumber >= startVerse && verse.verseNumber <= endVerse),
      };
    },
  };
}
