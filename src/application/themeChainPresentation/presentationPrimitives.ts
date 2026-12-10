import { bookChapterToAbsoluteChapter } from "../../core/scripture/chapterCoordinates.js";
import { CANONICAL_BOOKS } from "../../core/scripture/standardBookStructure.js";
import { ThemeChainPresentationError } from "./ThemeChainPresentationError.js";
import type {
  ThemeChainDetailSectionPresentation,
  ThemeChainFieldProvenance,
  ThemeChainMetadataPresentation,
  ThemeChainPassagePresentation,
  ThemeChainScriptureGroupPresentation,
  ThemeChainStructuredContent,
} from "./ThemeChainPresentationModel.js";

export function requiredText(
  value: unknown,
  path: string,
): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new ThemeChainPresentationError(
      "THEME_CHAIN_PRESENTATION_MAPPING_FAILED",
      "A required presentation value is missing.",
      path,
    );
  }
  return value;
}

export function makeProvenance(
  authority: ThemeChainFieldProvenance["authority"],
  sourceId: string,
  revisionId: string | null,
  datasetId: string | null,
): ThemeChainFieldProvenance {
  return { authority, sourceId, revisionId, datasetId };
}

export function makeMetadata(
  id: string,
  label: string,
  value: string | null | undefined,
  provenance: ThemeChainFieldProvenance,
): ThemeChainMetadataPresentation | null {
  if (value === null || value === undefined || value.trim().length === 0) return null;
  return { id, label, value, provenance };
}

export function makeSection(
  id: string,
  title: string,
  tone: ThemeChainDetailSectionPresentation["tone"],
  paragraphs: readonly (string | null | undefined)[],
  provenance: ThemeChainFieldProvenance,
): ThemeChainDetailSectionPresentation | null {
  const content = paragraphs.filter(
    (paragraph): paragraph is string => typeof paragraph === "string" && paragraph.trim().length > 0,
  );
  if (content.length === 0) return null;
  return {
    id,
    title,
    tone,
    body: { kind: "paragraphs", paragraphs: content },
    provenance,
  };
}

export function makeDisclosure(
  id: string,
  title: string,
  items: readonly (string | null | undefined)[],
  provenance: ThemeChainFieldProvenance,
): {
  readonly id: string;
  readonly title: string;
  readonly body: ThemeChainStructuredContent;
  readonly defaultOpen: false;
  readonly provenance: ThemeChainFieldProvenance;
} | null {
  const content = items.filter(
    (item): item is string => typeof item === "string" && item.trim().length > 0,
  );
  if (content.length === 0) return null;
  return {
    id,
    title,
    body: { kind: "items", items: content },
    defaultOpen: false,
    provenance,
  };
}

function canonicalBookNumber(bookCode: string, path: string): number {
  const book = CANONICAL_BOOKS.find((candidate) =>
    candidate.osisId === bookCode ||
    candidate.abbreviation === bookCode ||
    candidate.title === bookCode,
  );
  if (!book) {
    throw new ThemeChainPresentationError(
      "THEME_CHAIN_SCRIPTURE_RANGE_INVALID",
      "The Scripture Book identity is not canonical.",
      path,
    );
  }
  return book.bookNumber;
}

export interface ScriptureRangeInput {
  readonly id: string;
  readonly workCode: string;
  readonly bookCode: string;
  readonly startChapter: number;
  readonly endChapter: number;
  readonly startVerse: number | null;
  readonly endVerse: number | null;
  readonly sourceReference: string;
  readonly wholeChapter?: boolean;
  readonly allowUnsupportedVerseRanges?: boolean;
}

export function makeScriptureGroup(
  id: string,
  label: string | null,
  ranges: readonly ScriptureRangeInput[],
  provenance: ThemeChainFieldProvenance,
): ThemeChainScriptureGroupPresentation | null {
  if (ranges.length === 0) return null;
  const passages: ThemeChainPassagePresentation[] = [];

  ranges.forEach((range, rangeIndex) => {
    requiredText(range.workCode, `$.scriptureGroups.${id}[${rangeIndex}].workCode`);
    const bookNumber = canonicalBookNumber(range.bookCode, `$.scriptureGroups.${id}[${rangeIndex}].bookCode`);
    if (!Number.isSafeInteger(range.startChapter) || !Number.isSafeInteger(range.endChapter) ||
        range.startChapter < 1 || range.endChapter < range.startChapter) {
      throw new ThemeChainPresentationError(
        "THEME_CHAIN_SCRIPTURE_RANGE_INVALID",
        "The Scripture chapter range is invalid.",
        `$.scriptureGroups.${id}[${rangeIndex}]`,
      );
    }
    const invalidVerseRange =
      (range.startVerse !== null && (!Number.isSafeInteger(range.startVerse) || range.startVerse < 1)) ||
        (range.endVerse !== null && (!Number.isSafeInteger(range.endVerse) || range.endVerse < 1)) ||
        (range.startChapter === range.endChapter && range.startVerse !== null && range.endVerse !== null &&
          range.endVerse < range.startVerse);
    if (invalidVerseRange && !range.allowUnsupportedVerseRanges) {
      throw new ThemeChainPresentationError(
        "THEME_CHAIN_SCRIPTURE_RANGE_INVALID",
        "The Scripture verse range is invalid.",
        `$.scriptureGroups.${id}[${rangeIndex}]`,
      );
    }

    for (let chapterNumber = range.startChapter; chapterNumber <= range.endChapter; chapterNumber += 1) {
      const location = bookChapterToAbsoluteChapter(bookNumber, chapterNumber);
      if (!location.valid) {
        throw new ThemeChainPresentationError(
          "THEME_CHAIN_SCRIPTURE_RANGE_INVALID",
          location.error,
          `$.scriptureGroups.${id}[${rangeIndex}]`,
        );
      }
      const isFirst = chapterNumber === range.startChapter;
      const isLast = chapterNumber === range.endChapter;
      const verseStart = range.wholeChapter
        ? null
        : isFirst
          ? range.startVerse
          : range.startVerse === null
            ? null
            : 1;
      const verseEnd = range.wholeChapter
        ? null
        : isLast
          ? range.endVerse
          : null;
      const displayReference = range.wholeChapter
        ? `${bookNumber}.${chapterNumber}`
        : `${bookNumber}.${chapterNumber}${verseStart === null && verseEnd === null
          ? ""
          : `:${verseStart ?? ""}-${verseEnd ?? ""}`}`;
      const endpointsAreValid =
        (verseStart === null || (Number.isSafeInteger(verseStart) && verseStart > 0)) &&
        (verseEnd === null || (Number.isSafeInteger(verseEnd) && verseEnd > 0));
      const hasIncompleteRange = (verseStart === null) !== (verseEnd === null);
      const hasInvalidRange =
        !endpointsAreValid ||
        (verseStart !== null && verseEnd !== null && verseEnd < verseStart);
      const navigation = hasInvalidRange
        ? { kind: "unsupported" as const, reason: "invalid-range" as const }
        : hasIncompleteRange
          ? { kind: "unsupported" as const, reason: "incomplete-range" as const }
          : {
              kind: "supported" as const,
              target: {
                workCode: range.workCode,
                absoluteChapterNumber: location.value,
                requestedVerseRange: verseStart === null
                  ? null
                  : { verseStart, verseEnd: verseEnd! },
              },
            };

      passages.push({
        id: `${range.id}:${chapterNumber}`,
        workCode: range.workCode,
        bookNumber,
        chapterNumber,
        absoluteChapterNumber: location.value,
        verseStart,
        verseEnd,
        displayReference,
        navigation,
        provenance,
      });
    }
  });

  return { id, label, passages, provenance };
}
