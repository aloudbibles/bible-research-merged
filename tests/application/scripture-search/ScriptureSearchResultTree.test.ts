import { describe, expect, it } from "vitest";
import { CANONICAL_BOOKS } from "../../../src/core/scripture/standardBookStructure.js";
import type { ScriptureSearchResult } from "../../../src/core/search/index.js";
import {
  bookNumberToSearchCategory,
  buildScriptureSearchResultTree,
} from "../../../src/application/scripture-search/scriptureSearchResultTree.js";

function result(
  bookNumber: number,
  chapterNumber: number,
  verseNumber: number,
  matchCount = 1,
  workCode = "CUVS",
): ScriptureSearchResult {
  const book = CANONICAL_BOOKS[bookNumber - 1];
  if (!book) throw new Error(`Unknown test book ${bookNumber}.`);
  return {
    span: {
      workCode,
      storageId: `${workCode}-${bookNumber}-${chapterNumber}-${verseNumber}`,
      bookNumber,
      chapterNumber,
      absoluteChapterNumber: book.chaptersOffset + chapterNumber,
      verseNumber,
      osisId: `${book.osisId}.${chapterNumber}.${verseNumber}`,
      characterStart: 0,
      characterLength: 10,
    },
    verseText: "abcdefghij",
    matches: Array.from({ length: matchCount }, (_, index) => ({
      characterStart: index,
      characterLength: 1,
      characterEnd: index + 1,
      matchedText: "a",
      captureGroups: [],
    })),
  };
}

function flattenBooks(
  tree: ReturnType<typeof buildScriptureSearchResultTree>,
) {
  return tree.testaments.flatMap((testament) =>
    testament.categories.flatMap((category) => category.books)
  );
}

describe("ScriptureSearchResultTree", () => {
  it("uses canonical book numbers for testament and literary categories", () => {
    expect([
      1, 6, 18, 23, 40, 44, 45, 58, 66,
    ].map(bookNumberToSearchCategory)).toEqual([
      "PENTATEUCH",
      "HISTORY",
      "POETRY_WISDOM",
      "PROPHETS",
      "GOSPELS",
      "ACTS",
      "PAULINE_EPISTLES",
      "GENERAL_EPISTLES",
      "REVELATION",
    ]);
    expect(() => bookNumberToSearchCategory(0)).toThrow(RangeError);
    expect(() => bookNumberToSearchCategory(67)).toThrow(RangeError);
  });

  it("sorts unordered results by testament, category, canon, chapter and verse", () => {
    const tree = buildScriptureSearchResultTree([
      result(66, 22, 21),
      result(40, 2, 1),
      result(4, 3, 5),
      result(1, 2, 8),
      result(4, 1, 2),
      result(39, 4, 1),
      result(44, 1, 1),
      result(58, 1, 2),
    ]);

    expect(tree.testaments.map(({ testament }) => testament)).toEqual([
      "OLD_TESTAMENT",
      "NEW_TESTAMENT",
    ]);
    expect(tree.testaments[0]?.categories.map(({ category }) => category)).toEqual([
      "PENTATEUCH",
      "PROPHETS",
    ]);
    expect(tree.testaments[1]?.categories.map(({ category }) => category)).toEqual([
      "GOSPELS",
      "ACTS",
      "GENERAL_EPISTLES",
      "REVELATION",
    ]);
    const books = flattenBooks(tree);
    expect(books.map(({ bookNumber }) => bookNumber)).toEqual([
      1, 4, 39, 40, 44, 58, 66,
    ]);
    expect(books.find(({ bookNumber }) => bookNumber === 4)?.verses.map(
      ({ span }) => [span.chapterNumber, span.verseNumber],
    )).toEqual([[1, 2], [3, 5]]);
  });

  it("sums verse and occurrence counts from leaves through every parent", () => {
    const tree = buildScriptureSearchResultTree([
      result(5, 10, 14, 3),
      result(40, 1, 1, 2),
      result(6, 1, 2, 4),
    ]);

    expect(tree.testaments.map(({ verseCount, matchCount }) => [
      verseCount,
      matchCount,
    ])).toEqual([[2, 7], [1, 2]]);
    for (const testament of tree.testaments) {
      expect(testament.verseCount).toBe(
        testament.categories.reduce((sum, group) => sum + group.verseCount, 0),
      );
      expect(testament.matchCount).toBe(
        testament.categories.reduce((sum, group) => sum + group.matchCount, 0),
      );
      for (const category of testament.categories) {
        expect(category.verseCount).toBe(
          category.books.reduce((sum, group) => sum + group.verseCount, 0),
        );
        expect(category.matchCount).toBe(
          category.books.reduce((sum, group) => sum + group.matchCount, 0),
        );
      }
    }
    expect(flattenBooks(tree).map(({ matchCount }) => matchCount)).toContain(3);
  });

  it("keeps all 66 canonical books in order and uses injected Work labels", () => {
    const input = [...CANONICAL_BOOKS]
      .reverse()
      .map((book) => result(book.bookNumber, 1, 1));
    const before = input.slice();
    const tree = buildScriptureSearchResultTree(input, (_workCode, book) =>
      `Source title ${book.bookNumber}`
    );
    const books = flattenBooks(tree);

    expect(books.map(({ bookNumber }) => bookNumber)).toEqual(
      CANONICAL_BOOKS.map(({ bookNumber }) => bookNumber),
    );
    expect(books[0]?.bookLabel).toBe("Source title 1");
    expect(books.at(-1)?.bookLabel).toBe("Source title 66");
    expect(input).toEqual(before);
    expect(input[0]?.span.bookNumber).toBe(66);
    expect(books[0]?.verses[0]).toBe(input.at(-1));
  });

  it("returns no empty groups for empty or single-book results and freezes the tree", () => {
    expect(buildScriptureSearchResultTree([])).toEqual({ testaments: [] });

    const tree = buildScriptureSearchResultTree([result(19, 1, 1)]);
    expect(tree.testaments).toHaveLength(1);
    expect(tree.testaments[0]?.categories).toHaveLength(1);
    expect(tree.testaments[0]?.categories[0]?.books).toHaveLength(1);
    expect(Object.isFrozen(tree)).toBe(true);
    expect(Object.isFrozen(tree.testaments)).toBe(true);
    expect(Object.isFrozen(tree.testaments[0]?.categories)).toBe(true);
    expect(Object.isFrozen(tree.testaments[0]?.categories[0]?.books)).toBe(true);
    expect(Object.isFrozen(tree.testaments[0]?.categories[0]?.books[0]?.verses)).toBe(true);
  });

  it("rejects mixed Work results rather than combining identical book coordinates", () => {
    expect(() =>
      buildScriptureSearchResultTree([
        result(1, 1, 1, 1, "CUVS"),
        result(1, 1, 2, 1, "KJV"),
      ])
    ).toThrow("Scripture search results must belong to one Work.");
  });
});
