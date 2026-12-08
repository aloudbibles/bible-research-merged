import { CANONICAL_BOOKS, type CanonicalBook } from "../../core/scripture/standardBookStructure.js";
import {
  countScriptureSearchMatches,
  type ScriptureSearchResult,
} from "../../core/search/index.js";

export type ScriptureSearchTestament = "OLD_TESTAMENT" | "NEW_TESTAMENT";

export type ScriptureSearchBookCategory =
  | "PENTATEUCH"
  | "HISTORY"
  | "POETRY_WISDOM"
  | "PROPHETS"
  | "GOSPELS"
  | "ACTS"
  | "PAULINE_EPISTLES"
  | "GENERAL_EPISTLES"
  | "REVELATION";

export interface ScriptureSearchResultCounts {
  readonly verseCount: number;
  readonly matchCount: number;
}

export interface ScriptureSearchTestamentGroup extends ScriptureSearchResultCounts {
  readonly testament: ScriptureSearchTestament;
  readonly categories: readonly ScriptureSearchCategoryGroup[];
}

export interface ScriptureSearchCategoryGroup extends ScriptureSearchResultCounts {
  readonly category: ScriptureSearchBookCategory;
  readonly books: readonly ScriptureSearchBookGroup[];
}

export interface ScriptureSearchBookGroup extends ScriptureSearchResultCounts {
  readonly bookNumber: number;
  readonly bookLabel: string;
  readonly verses: readonly ScriptureSearchResult[];
}

export interface ScriptureSearchResultTree {
  readonly testaments: readonly ScriptureSearchTestamentGroup[];
}

export type ScriptureSearchBookLabelResolver = (
  workCode: string,
  book: CanonicalBook,
) => string;

const TESTAMENT_ORDER: readonly ScriptureSearchTestament[] = [
  "OLD_TESTAMENT",
  "NEW_TESTAMENT",
];

const CATEGORY_ORDER: Readonly<Record<
  ScriptureSearchTestament,
  readonly ScriptureSearchBookCategory[]
>> = {
  OLD_TESTAMENT: ["PENTATEUCH", "HISTORY", "POETRY_WISDOM", "PROPHETS"],
  NEW_TESTAMENT: [
    "GOSPELS",
    "ACTS",
    "PAULINE_EPISTLES",
    "GENERAL_EPISTLES",
    "REVELATION",
  ],
};

interface MutableBookGroup {
  readonly canonicalBook: CanonicalBook;
  readonly verses: ScriptureSearchResult[];
}

type MutableCategoryGroups = Map<
  ScriptureSearchBookCategory,
  Map<number, MutableBookGroup>
>;

export function bookNumberToSearchCategory(
  bookNumber: number,
): ScriptureSearchBookCategory {
  const book = CANONICAL_BOOKS.find((candidate) => candidate.bookNumber === bookNumber);
  if (!book) {
    throw new RangeError(`Book number must be between 1 and ${CANONICAL_BOOKS.length}.`);
  }

  if (bookNumber <= 5) return "PENTATEUCH";
  if (bookNumber <= 17) return "HISTORY";
  if (bookNumber <= 22) return "POETRY_WISDOM";
  if (bookNumber <= 39) return "PROPHETS";
  if (bookNumber <= 43) return "GOSPELS";
  if (bookNumber === 44) return "ACTS";
  if (bookNumber <= 57) return "PAULINE_EPISTLES";
  if (bookNumber <= 65) return "GENERAL_EPISTLES";
  return "REVELATION";
}

function testamentForBook(bookNumber: number): ScriptureSearchTestament {
  return bookNumber <= 39 ? "OLD_TESTAMENT" : "NEW_TESTAMENT";
}

function resolveCanonicalBook(bookNumber: number): CanonicalBook {
  const book = CANONICAL_BOOKS.find((candidate) => candidate.bookNumber === bookNumber);
  if (!book) {
    throw new RangeError(`Book number must be between 1 and ${CANONICAL_BOOKS.length}.`);
  }
  return book;
}

function sumCounts(
  groups: readonly ScriptureSearchResultCounts[],
): ScriptureSearchResultCounts {
  return groups.reduce(
    (total, group) => ({
      verseCount: total.verseCount + group.verseCount,
      matchCount: total.matchCount + group.matchCount,
    }),
    { verseCount: 0, matchCount: 0 },
  );
}

export function buildScriptureSearchResultTree(
  results: readonly ScriptureSearchResult[],
  resolveBookLabel: ScriptureSearchBookLabelResolver = (_workCode, book) => book.title,
): ScriptureSearchResultTree {
  const groups = new Map<ScriptureSearchTestament, MutableCategoryGroups>();
  const firstWorkCode = results[0]?.span.workCode;

  for (const result of results) {
    const { bookNumber } = result.span;
    const canonicalBook = resolveCanonicalBook(bookNumber);
    if (result.span.workCode !== firstWorkCode) {
      throw new Error("Scripture search results must belong to one Work.");
    }

    const testament = testamentForBook(bookNumber);
    const category = bookNumberToSearchCategory(bookNumber);
    let categories = groups.get(testament);
    if (!categories) {
      categories = new Map();
      groups.set(testament, categories);
    }

    let books = categories.get(category);
    if (!books) {
      books = new Map();
      categories.set(category, books);
    }

    let book = books.get(bookNumber);
    if (!book) {
      book = { canonicalBook, verses: [] };
      books.set(bookNumber, book);
    }
    book.verses.push(result);
  }

  const testaments = TESTAMENT_ORDER.flatMap((testament) => {
    const categories = groups.get(testament);
    if (!categories) return [];

    const categoryGroups = CATEGORY_ORDER[testament].flatMap((category) => {
      const books = categories.get(category);
      if (!books) return [];

      const bookGroups = Array.from(books.values())
        .sort((left, right) =>
          left.canonicalBook.bookNumber - right.canonicalBook.bookNumber
        )
        .map(({ canonicalBook, verses }) => {
          const orderedVerses = verses
            .map((verse, inputOrder) => ({ verse, inputOrder }))
            .sort((left, right) =>
              left.verse.span.absoluteChapterNumber -
                right.verse.span.absoluteChapterNumber ||
              left.verse.span.verseNumber - right.verse.span.verseNumber ||
              left.inputOrder - right.inputOrder
            )
            .map(({ verse }) => verse);
          const matchCount = countScriptureSearchMatches(orderedVerses);
          return Object.freeze({
            bookNumber: canonicalBook.bookNumber,
            bookLabel: resolveBookLabel(firstWorkCode ?? "", canonicalBook),
            verseCount: orderedVerses.length,
            matchCount,
            verses: Object.freeze(orderedVerses),
          });
        });
      const counts = sumCounts(bookGroups);

      return [Object.freeze({
        category,
        ...counts,
        books: Object.freeze(bookGroups),
      })];
    });

    const counts = sumCounts(categoryGroups);
    return [Object.freeze({
      testament,
      ...counts,
      categories: Object.freeze(categoryGroups),
    })];
  });

  return Object.freeze({ testaments: Object.freeze(testaments) });
}
