import { describe, expect, it } from "vitest";
import { InMemoryBibleRepository } from "../../../src/platform/memory/InMemoryBibleRepository.js";

describe("InMemoryBibleRepository", () => {
  const repository = new InMemoryBibleRepository();

  it("returns the synthetic compatible Work", async () => {
    const works = await repository.getWorks();

    expect(works).toHaveLength(1);
    expect(works[0]).toMatchObject({
      code: "DEMO",
      name: "Synthetic Demo Work",
      bookCount: 66,
      chapterCount: 1189,
      compatibility: "66/1189",
    });
  });

  it("gets a Work by code and returns null for an unknown Work", async () => {
    expect(await repository.getWork("DEMO")).toMatchObject({ code: "DEMO" });
    expect(await repository.getWork("UNKNOWN")).toBeNull();
  });

  it("returns only Books belonging to the requested Work", async () => {
    const books = await repository.getBooks("DEMO");

    expect(books).toHaveLength(66);
    expect(books.every((book) => book.workCode === "DEMO")).toBe(true);
    expect(await repository.getBooks("UNKNOWN")).toEqual([]);
  });

  it("gets a Book by Work and canonical book number", async () => {
    expect(await repository.getBook("DEMO", 43)).toMatchObject({
      workCode: "DEMO",
      bookNumber: 43,
      title: "John",
      chaptersOffset: 997,
      chapterCount: 21,
    });
    expect(await repository.getBook("DEMO", 0)).toBeNull();
    expect(await repository.getBook("UNKNOWN", 43)).toBeNull();
  });

  it("gets a Chapter by Work, Book, and local chapter coordinates", async () => {
    expect(await repository.getChapter("DEMO", 43, 13)).toMatchObject({
      workCode: "DEMO",
      bookNumber: 43,
      chapterNumber: 13,
      absoluteChapterNumber: 1010,
    });
    expect(await repository.getChapter("DEMO", 43, 14)).toBeNull();
    expect(await repository.getChapter("UNKNOWN", 43, 13)).toBeNull();
  });

  it("returns verses in ascending local verse order", async () => {
    const verses = await repository.getVerses("DEMO", 6, 3);

    expect(verses.map((verse) => verse.verseNumber)).toEqual(
      Array.from({ length: 30 }, (_, index) => index + 1),
    );
    expect(verses.every((verse) => verse.workCode === "DEMO")).toBe(true);
  });

  it("resolves one exact Verse and returns null for a missing Verse", async () => {
    expect(await repository.getVerse("DEMO", 6, 3, 3)).toMatchObject({
      bookNumber: 6,
      chapterNumber: 3,
      verseNumber: 3,
    });
    expect(await repository.getVerse("DEMO", 6, 3, 31)).toBeNull();
    expect(await repository.getVerse("DEMO", 6, 3, 0)).toBeNull();
  });

  it("returns immutable collections and records without exposing repository state", async () => {
    const books = await repository.getBooks("DEMO");
    const verses = await repository.getVerses("DEMO", 1, 1);
    const chapter = await repository.getChapter("DEMO", 1, 1);

    expect(Object.isFrozen(books)).toBe(true);
    expect(Object.isFrozen(books[0])).toBe(true);
    expect(Object.isFrozen(verses)).toBe(true);
    expect(Object.isFrozen(verses[0])).toBe(true);
    expect(Object.isFrozen(chapter)).toBe(true);
    expect(Reflect.set(books, "0", null)).toBe(false);
    expect(Reflect.set(verses, "0", null)).toBe(false);
    expect((await repository.getBooks("DEMO"))[0].bookNumber).toBe(1);
    expect((await repository.getVerses("DEMO", 1, 1))[0].verseNumber).toBe(1);
  });

  it.each([
    [1, 1, 1, "Genesis"],
    [50, 1, 50, "Genesis"],
    [51, 2, 1, "Exodus"],
    [998, 43, 1, "John"],
    [1010, 43, 13, "John"],
    [1018, 43, 21, "John"],
    [1189, 66, 22, "Revelation"],
  ])(
    "resolves absolute chapter %i through Core coordinates",
    async (absoluteChapter, bookNumber, chapterNumber, title) => {
      const chapter = await repository.getChapterByAbsoluteNumber(
        "DEMO",
        absoluteChapter,
      );

      expect(chapter).toMatchObject({
        absoluteChapterNumber: absoluteChapter,
        bookNumber,
        chapterNumber,
      });
      expect(
        await repository.getBook("DEMO", bookNumber),
      ).toMatchObject({ title });
    },
  );

  it.each([0, 1190, 1.5, Number.NaN])(
    "returns null for invalid absolute chapter %s",
    async (absoluteChapter) => {
      expect(
        await repository.getChapterByAbsoluteNumber("DEMO", absoluteChapter),
      ).toBeNull();
    },
  );

  it("does not use persistence identity for chapter lookup", async () => {
    const chapter = await repository.getChapterByAbsoluteNumber("DEMO", 1010);

    expect(chapter?.absoluteChapterNumber).toBe(1010);
    expect(chapter?.storageId).toBeUndefined();
  });
});
