import { describe, expect, it } from "vitest";
import {
  absoluteChapterToBookChapter,
  bookChapterToAbsoluteChapter,
} from "../../../src/core/scripture/chapterCoordinates.js";
import {
  CANONICAL_BOOKS,
  TOTAL_CHAPTERS,
} from "../../../src/core/scripture/standardBookStructure.js";

describe("absolute chapter locator", () => {
  it("contains the standard 66-book, 1189-chapter structure", () => {
    expect(CANONICAL_BOOKS).toHaveLength(66);
    expect(TOTAL_CHAPTERS).toBe(1189);
  });

  it.each([
    [1, "Genesis", 1],
    [50, "Genesis", 50],
    [51, "Exodus", 1],
    [90, "Exodus", 40],
    [91, "Leviticus", 1],
    [929, "Malachi", 4],
    [930, "Matthew", 1],
    [997, "Luke", 24],
    [998, "John", 1],
    [1018, "John", 21],
    [1167, "Jude", 1],
    [1168, "Revelation", 1],
    [1189, "Revelation", 22],
  ])(
    "locates absolute chapter %i",
    (absoluteChapterNumber, bookTitle, chapterNumber) => {
      const result = absoluteChapterToBookChapter(absoluteChapterNumber);

      expect(result.valid).toBe(true);
      if (result.valid) {
        expect(result.value.book.title).toBe(bookTitle);
        expect(result.value.chapterNumber).toBe(chapterNumber);
      }
    },
  );

  it("round-trips every canonical Book and Chapter coordinate", () => {
    for (const book of CANONICAL_BOOKS) {
      for (
        let chapterNumber = 1;
        chapterNumber <= book.chapterCount;
        chapterNumber += 1
      ) {
        const absolute = bookChapterToAbsoluteChapter(
          book.bookNumber,
          chapterNumber,
        );
        expect(absolute.valid).toBe(true);
        if (!absolute.valid) {
          continue;
        }

        const located = absoluteChapterToBookChapter(absolute.value);
        expect(located.valid).toBe(true);
        if (located.valid) {
          expect(located.value.bookNumber).toBe(book.bookNumber);
          expect(located.value.chapterNumber).toBe(chapterNumber);
          expect(located.value.absoluteChapterNumber).toBe(absolute.value);
        }
      }
    }
  });

  it.each([0, 1190, 1.5, Number.NaN])(
    "returns validation failure for invalid absolute chapter %s",
    (absoluteChapterNumber) => {
      expect(
        absoluteChapterToBookChapter(absoluteChapterNumber).valid,
      ).toBe(false);
    },
  );

  it("does not clamp invalid book or chapter coordinates", () => {
    expect(bookChapterToAbsoluteChapter(0, 1).valid).toBe(false);
    expect(bookChapterToAbsoluteChapter(1, 0).valid).toBe(false);
    expect(bookChapterToAbsoluteChapter(1, 51).valid).toBe(false);
  });
});
