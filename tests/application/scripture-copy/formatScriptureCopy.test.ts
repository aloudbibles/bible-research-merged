import { describe, expect, it } from "vitest";
import {
  formatChapterForCopy,
  formatVersesForCopy,
  formatVerseForCopy,
  type ScriptureCopyPassage,
} from "../../../src/application/scripture-copy/formatScriptureCopy.js";

describe("formatScriptureCopy", () => {
  it("formats CUVS Mark 7:6 exactly", () => {
    const passage: ScriptureCopyPassage = {
      bookAbbreviation: "可",
      chapterNumber: 7,
      verses: [{
        verseNumber: 6,
        text: "耶稣说：“以赛亚指着你们假冒为善之人所说的预言是不错的。如经上说：‘这百姓用嘴唇尊敬我，心却远离我。",
      }],
    };
    expect(formatVerseForCopy(passage, 6)).toEqual({
      valid: true,
      value: "(可7:6)耶稣说：“以赛亚指着你们假冒为善之人所说的预言是不错的。如经上说：‘这百姓用嘴唇尊敬我，心却远离我。",
    });
  });

  it("formats KJV Mark 7:6 without normalizing double spaces", () => {
    const passage: ScriptureCopyPassage = {
      bookAbbreviation: "Mak",
      chapterNumber: 7,
      verses: [{
        verseNumber: 6,
        text: "He answered and said unto them,  Well hath Esaias prophesied of you hypocrites, as it is written, This people honoureth me with their lips, but their heart is far from me.",
      }],
    };
    const result = formatVerseForCopy(passage, 6);
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.value).toBe("(Mak7:6)He answered and said unto them,  Well hath Esaias prophesied of you hypocrites, as it is written, This people honoureth me with their lips, but their heart is far from me.");
      expect(result.value).toContain("them,  Well");
      expect(result.value).not.toContain("[");
      expect(result.value).not.toContain("\n");
      expect(result.value).not.toContain("KJV");
    }
  });

  it("formats an unsorted chapter once per actual Verse and does not mutate the array", () => {
    const verses = [
      { verseNumber: 4, text: "four" },
      { verseNumber: 1, text: "one" },
      { verseNumber: 2, text: "two" },
    ];
    const passage: ScriptureCopyPassage = {
      bookAbbreviation: "Mak",
      chapterNumber: 7,
      verses,
    };
    expect(formatChapterForCopy(passage)).toEqual({
      valid: true,
      value: "(Mak7:1)one\n(Mak7:2)two\n(Mak7:4)four",
    });
    expect(passage.verses.map((verse) => verse.verseNumber)).toEqual([4, 1, 2]);
  });

  it("formats unique deduplicated unordered multi-Verse selections in ascending order", () => {
    const passage: ScriptureCopyPassage = {
      bookAbbreviation: "Mk",
      chapterNumber: 7,
      verses: [
        { verseNumber: 6, text: "six" },
        { verseNumber: 4, text: "four" },
        { verseNumber: 5, text: "five" },
      ],
    };
    expect(formatVersesForCopy(passage, [6, 4, 6, 5])).toEqual({
      valid: true,
      value: "(Mk7:4)four\n(Mk7:5)five\n(Mk7:6)six",
    });
  });

  it("rejects missing, empty, and unordered-invalid selected Verses", () => {
    const passage: ScriptureCopyPassage = {
      bookAbbreviation: "Mk",
      chapterNumber: 7,
      verses: [{ verseNumber: 1, text: "one" }],
    };
    expect(formatVersesForCopy(passage, [])).toMatchObject({
      valid: false,
      reason: "EMPTY_CHAPTER",
    });
    expect(formatVersesForCopy(passage, [9])).toMatchObject({
      valid: false,
      reason: "VERSE_NOT_FOUND",
    });
    expect(formatVersesForCopy(passage, [0])).toMatchObject({
      valid: false,
      reason: "INVALID_VERSE_NUMBER",
    });
  });

  it("rejects invalid or ambiguous passages", () => {
    const base: ScriptureCopyPassage = {
      bookAbbreviation: "Mak",
      chapterNumber: 7,
      verses: [{ verseNumber: 1, text: "one" }],
    };
    expect(formatVerseForCopy({ ...base, bookAbbreviation: " " }, 1)).toMatchObject({
      valid: false,
      reason: "MISSING_BOOK_ABBREVIATION",
    });
    expect(formatVerseForCopy({ ...base, chapterNumber: 0 }, 1)).toMatchObject({
      valid: false,
      reason: "INVALID_CHAPTER_NUMBER",
    });
    expect(formatVerseForCopy(base, 0)).toMatchObject({
      valid: false,
      reason: "INVALID_VERSE_NUMBER",
    });
    expect(formatVerseForCopy(base, 9)).toMatchObject({
      valid: false,
      reason: "VERSE_NOT_FOUND",
    });
    expect(formatChapterForCopy({ ...base, verses: [] })).toMatchObject({
      valid: false,
      reason: "EMPTY_CHAPTER",
    });
    expect(formatChapterForCopy({
      ...base,
      verses: [{ verseNumber: 1, text: "one" }, { verseNumber: 1, text: "again" }],
    })).toMatchObject({
      valid: false,
      reason: "DUPLICATE_VERSE_NUMBER",
    });
    expect(formatVerseForCopy({
      ...base,
      verses: [{ verseNumber: 1, text: "" }],
    }, 1)).toMatchObject({
      valid: false,
      reason: "EMPTY_VERSE_TEXT",
    });
  });
});
