import { describe, expect, it, vi } from "vitest";
import type { BibleRepository } from "../../../src/core/repository/BibleRepository.js";
import type { Book } from "../../../src/core/scripture/Book.js";
import type { BibleWork } from "../../../src/core/scripture/BibleWork.js";
import type { Chapter } from "../../../src/core/scripture/Chapter.js";
import type { Verse } from "../../../src/core/scripture/Verse.js";
import type { ScriptureReference } from "../../../src/core/formulaThemeChain/index.js";
import {
  createFormulaScripturePreviewCapability,
  FormulaScripturePreviewChapterNotFoundError,
  FormulaScripturePreviewInvalidDataError,
  FormulaScripturePreviewInvalidReferenceError,
  FormulaScripturePreviewReadError,
  FormulaScripturePreviewRequestAbortedError,
  FormulaScripturePreviewUnsupportedWorkError,
  FormulaScripturePreviewVerseRangeUnavailableError,
  FormulaScripturePreviewWorkNotFoundError,
} from "../../../src/application/formulaThemeChain/FormulaScripturePreviewCapability.js";

const reference: ScriptureReference = {
  workCode: "CUVS",
  bookNumber: 1,
  chapterNumber: 1,
  absoluteChapterNumber: 1,
  verseStart: 2,
  verseEnd: 2,
};

const work: BibleWork = {
  code: "CUVS",
  name: "Chinese Union Version",
  version: "1919",
  locale: "zh",
  charset: "utf-8",
  bookCount: 66,
  chapterCount: 1189,
  sectionCount: 0,
  verseCount: 31100,
  compatibility: "66/1189",
};

const book: Book = {
  workCode: "CUVS",
  bookNumber: 1,
  osisId: "Gen",
  title: "创世记",
  abbreviation: "创",
  chaptersOffset: 0,
  chapterCount: 50,
  sectionCount: 0,
  verseCount: 1533,
};

const chapter: Chapter = {
  workCode: "CUVS",
  bookNumber: 1,
  chapterNumber: 1,
  absoluteChapterNumber: 1,
  reference: {
    workCode: "CUVS",
    bookNumber: 1,
    osisId: "Gen",
    chapterNumber: 1,
  },
  sectionCount: 0,
  verseCount: 2,
};

const verses: readonly Verse[] = [
  {
    workCode: "CUVS",
    bookNumber: 1,
    chapterNumber: 1,
    verseNumber: 1,
    reference: {
      workCode: "CUVS",
      bookNumber: 1,
      osisId: "Gen",
      chapterNumber: 1,
      verseNumber: 1,
    },
    text: "",
  },
  {
    workCode: "CUVS",
    bookNumber: 1,
    chapterNumber: 1,
    verseNumber: 2,
    reference: {
      workCode: "CUVS",
      bookNumber: 1,
      osisId: "Gen",
      chapterNumber: 1,
      verseNumber: 2,
    },
    text: "起初，神创造天地。",
  },
];

function createRepository(
  overrides: Partial<BibleRepository> = {},
): BibleRepository {
  return {
    getWorks: vi.fn(async () => [work]),
    getWork: vi.fn(async () => work),
    getBooks: vi.fn(async () => [book]),
    getBook: vi.fn(async () => book),
    getChapter: vi.fn(async () => chapter),
    getChapterByAbsoluteNumber: vi.fn(async () => chapter),
    getVerses: vi.fn(async () => verses),
    getVerse: vi.fn(async () => verses[0] ?? null),
    resolveVerse: vi.fn(async () => { throw new Error("Not used by preview."); }),
    ...overrides,
  };
}

describe("FormulaScripturePreviewCapability", () => {
  it("maps full chapter data and metadata from BibleRepository into an immutable preview", async () => {
    const repository = createRepository();
    const capability = createFormulaScripturePreviewCapability(repository);

    const preview = await capability.loadChapter(reference);

    expect(preview).toEqual({
      key: { workCode: "CUVS", bookNumber: 1, chapterNumber: 1 },
      workName: "Chinese Union Version",
      bookTitle: "创世记",
      bookAbbreviation: "创",
      absoluteChapterNumber: 1,
      requestedVerseRange: { verseStart: 2, verseEnd: 2 },
      verses: [
        { verseNumber: 1, text: "" },
        { verseNumber: 2, text: "起初，神创造天地。" },
      ],
    });
    expect(repository.getWork).toHaveBeenCalledWith("CUVS");
    expect(repository.getBook).toHaveBeenCalledWith("CUVS", 1);
    expect(repository.getChapter).toHaveBeenCalledWith("CUVS", 1, 1);
    expect(repository.getVerses).toHaveBeenCalledWith("CUVS", 1, 1);
    expect(repository.getVerse).not.toHaveBeenCalled();
    expect(Object.isFrozen(preview)).toBe(true);
    expect(Object.isFrozen(preview.key)).toBe(true);
    expect(Object.isFrozen(preview.verses)).toBe(true);
    expect(Object.isFrozen(preview.verses[0])).toBe(true);
  });

  it("validates the canonical chapter and verse range before repository access", async () => {
    const repository = createRepository();
    const capability = createFormulaScripturePreviewCapability(repository);

    const invalid = capability.loadChapter({
      ...reference,
      absoluteChapterNumber: 51,
    });
    await expect(invalid).rejects.toBeInstanceOf(FormulaScripturePreviewInvalidReferenceError);
    await expect(invalid).rejects.toMatchObject({
      issues: expect.arrayContaining([
        expect.objectContaining({ code: "scripture.coordinates.mismatch" }),
      ]),
    });
    await expect(capability.loadChapter({
      ...reference,
      verseStart: 3,
      verseEnd: 2,
    })).rejects.toBeInstanceOf(FormulaScripturePreviewInvalidReferenceError);
    expect(repository.getWork).not.toHaveBeenCalled();
  });

  it("distinguishes unavailable and unsupported Scripture Works", async () => {
    const missingWork = createFormulaScripturePreviewCapability(
      createRepository({ getWork: vi.fn(async () => null) }),
    );
    const unsupportedWork = createFormulaScripturePreviewCapability(
      createRepository({
        getWork: vi.fn(async () => ({ ...work, compatibility: "unsupported" })),
      }),
    );

    await expect(missingWork.loadChapter(reference))
      .rejects.toBeInstanceOf(FormulaScripturePreviewWorkNotFoundError);
    await expect(unsupportedWork.loadChapter(reference))
      .rejects.toBeInstanceOf(FormulaScripturePreviewUnsupportedWorkError);
  });

  it("reports an unavailable chapter without manufacturing an empty preview", async () => {
    const capability = createFormulaScripturePreviewCapability(
      createRepository({ getChapter: vi.fn(async () => null) }),
    );

    await expect(capability.loadChapter(reference))
      .rejects.toBeInstanceOf(FormulaScripturePreviewChapterNotFoundError);
  });

  it("rejects inconsistent Repository metadata and incomplete Verse arrays", async () => {
    const invalidBook = createFormulaScripturePreviewCapability(
      createRepository({ getBook: vi.fn(async () => ({ ...book, chaptersOffset: 1 })) }),
    );
    const incompleteChapter = createFormulaScripturePreviewCapability(
      createRepository({ getVerses: vi.fn(async () => [verses[0]]) }),
    );
    const wrongVerse = createFormulaScripturePreviewCapability(
      createRepository({
        getVerses: vi.fn(async () => [
          verses[0],
          { ...verses[1], workCode: "KJV" },
        ]),
      }),
    );

    await expect(invalidBook.loadChapter(reference))
      .rejects.toMatchObject({
        kind: "invalid-data",
        issues: [
          expect.objectContaining({
            code: "repository.book.structure.mismatch",
            path: "book.chaptersOffset",
          }),
        ],
      });
    await expect(incompleteChapter.loadChapter(reference))
      .rejects.toBeInstanceOf(FormulaScripturePreviewInvalidDataError);
    await expect(wrongVerse.loadChapter(reference))
      .rejects.toBeInstanceOf(FormulaScripturePreviewInvalidDataError);
  });

  it("maps Repository exceptions to a typed read failure without exposing source details", async () => {
    const capability = createFormulaScripturePreviewCapability(
      createRepository({
        getVerses: vi.fn(async () => {
          throw new Error("DATABASE_PASSWORD=secret");
        }),
      }),
    );

    const request = capability.loadChapter(reference);
    await expect(request).rejects.toBeInstanceOf(FormulaScripturePreviewReadError);
    await expect(request).rejects.toMatchObject({
      kind: "read-failure",
      stage: "verses",
      message: "Scripture preview could not be read.",
    });
  });

  it("cancels a pending Repository read and ignores its eventual result", async () => {
    let finishRead: ((value: readonly Verse[]) => void) | undefined;
    const repository = createRepository({
      getVerses: vi.fn(() => new Promise((resolve) => {
        finishRead = resolve;
      })),
    });
    const capability = createFormulaScripturePreviewCapability(repository);
    const controller = new AbortController();
    const pending = capability.loadChapter(reference, controller.signal);

    await vi.waitFor(() => expect(finishRead).toBeTypeOf("function"));
    controller.abort();

    await expect(pending).rejects.toBeInstanceOf(
      FormulaScripturePreviewRequestAbortedError,
    );
    finishRead?.(verses);
  });

  it("caches validated chapters while returning each caller's requested verse range", async () => {
    const repository = createRepository();
    const capability = createFormulaScripturePreviewCapability(repository);

    const first = await capability.loadChapter(reference);
    const second = await capability.loadChapter({
      ...reference,
      verseStart: 1,
      verseEnd: 1,
    });

    expect(repository.getWork).toHaveBeenCalledTimes(1);
    expect(repository.getBook).toHaveBeenCalledTimes(1);
    expect(repository.getChapter).toHaveBeenCalledTimes(1);
    expect(repository.getVerses).toHaveBeenCalledTimes(1);
    expect(first.requestedVerseRange).toEqual({ verseStart: 2, verseEnd: 2 });
    expect(second.requestedVerseRange).toEqual({ verseStart: 1, verseEnd: 1 });
    expect(first.requestedVerseRange).not.toBe(second.requestedVerseRange);
    expect(first.verses).toBe(second.verses);
  });

  it("requires both requested range endpoints to exist in the full Chapter", async () => {
    const repository = createRepository();
    const capability = createFormulaScripturePreviewCapability(repository);

    await capability.loadChapter(reference);
    const request = capability.loadChapter({
      ...reference,
      verseStart: 1,
      verseEnd: 3,
    });
    await expect(request).rejects.toBeInstanceOf(
      FormulaScripturePreviewVerseRangeUnavailableError,
    );
    await expect(request).rejects.toMatchObject({
      requestedVerseRange: { verseStart: 1, verseEnd: 3 },
      missingVerseNumbers: [3],
    });
    expect(repository.getVerses).toHaveBeenCalledTimes(1);

    const missingStartCapability = createFormulaScripturePreviewCapability(
      createRepository({
        getChapter: vi.fn(async () => ({ ...chapter, verseCount: 1 })),
        getVerses: vi.fn(async () => [verses[1]]),
      }),
    );
    await expect(missingStartCapability.loadChapter({
      ...reference,
      verseStart: 1,
      verseEnd: 2,
    })).rejects.toMatchObject({ missingVerseNumbers: [1] });
  });

  it("shares same-Chapter in-flight reads across callers with different ranges", async () => {
    let finishRead!: (value: readonly Verse[]) => void;
    const deferredVerses = new Promise<readonly Verse[]>((resolve) => {
      finishRead = resolve;
    });
    const repository = createRepository({
      getVerses: vi.fn(() => deferredVerses),
    });
    const capability = createFormulaScripturePreviewCapability(repository);

    const firstRequest = capability.loadChapter(reference);
    const secondRequest = capability.loadChapter({
      ...reference,
      verseStart: 1,
      verseEnd: 1,
    });
    await vi.waitFor(() => expect(repository.getVerses).toHaveBeenCalledTimes(1));
    finishRead(verses);
    const [first, second] = await Promise.all([firstRequest, secondRequest]);

    expect(first.requestedVerseRange).toEqual({ verseStart: 2, verseEnd: 2 });
    expect(second.requestedVerseRange).toEqual({ verseStart: 1, verseEnd: 1 });
    expect(repository.getWork).toHaveBeenCalledTimes(1);
    expect(repository.getBook).toHaveBeenCalledTimes(1);
    expect(repository.getChapter).toHaveBeenCalledTimes(1);
    expect(repository.getVerses).toHaveBeenCalledTimes(1);
  });

  it("isolates one consumer's cancellation while another shares the read", async () => {
    let finishRead!: (value: readonly Verse[]) => void;
    const deferredVerses = new Promise<readonly Verse[]>((resolve) => {
      finishRead = resolve;
    });
    const repository = createRepository({
      getVerses: vi.fn(() => deferredVerses),
    });
    const capability = createFormulaScripturePreviewCapability(repository);
    const cancelledConsumer = new AbortController();
    const activeConsumer = new AbortController();
    const cancelledRequest = capability.loadChapter(
      reference,
      cancelledConsumer.signal,
    );
    const activeRequest = capability.loadChapter(
      { ...reference, verseStart: 1, verseEnd: 1 },
      activeConsumer.signal,
    );
    await vi.waitFor(() => expect(repository.getVerses).toHaveBeenCalledTimes(1));

    cancelledConsumer.abort();
    await expect(cancelledRequest).rejects.toBeInstanceOf(
      FormulaScripturePreviewRequestAbortedError,
    );
    finishRead(verses);

    await expect(activeRequest).resolves.toMatchObject({
      requestedVerseRange: { verseStart: 1, verseEnd: 1 },
    });
    expect(repository.getVerses).toHaveBeenCalledTimes(1);
  });

  it("invalidates a shared read after its final consumer aborts and ignores late data", async () => {
    let finishRead!: (value: readonly Verse[]) => void;
    const deferredVerses = new Promise<readonly Verse[]>((resolve) => {
      finishRead = resolve;
    });
    let readNumber = 0;
    const repository = createRepository({
      getVerses: vi.fn(() => {
        readNumber += 1;
        return readNumber === 1 ? deferredVerses : Promise.resolve(verses);
      }),
    });
    const capability = createFormulaScripturePreviewCapability(repository);
    const controller = new AbortController();
    const request = capability.loadChapter(reference, controller.signal);
    await vi.waitFor(() => expect(repository.getVerses).toHaveBeenCalledTimes(1));

    controller.abort();
    await expect(request).rejects.toBeInstanceOf(
      FormulaScripturePreviewRequestAbortedError,
    );
    finishRead(verses);

    await expect(capability.loadChapter(reference)).resolves.toMatchObject({
      requestedVerseRange: { verseStart: 2, verseEnd: 2 },
    });
    expect(repository.getVerses).toHaveBeenCalledTimes(2);
  });

  it("keeps Work, Book and Chapter cache keys independent", async () => {
    const exodus: Book = {
      ...book,
      workCode: "CUVS",
      bookNumber: 2,
      osisId: "Exod",
      title: "出埃及记",
      abbreviation: "出",
      chaptersOffset: 50,
      chapterCount: 40,
    };
    const makeChapter = (
      workCode: string,
      bookNumber: number,
      chapterNumber: number,
      absoluteChapterNumber: number,
    ): Chapter => ({
      ...chapter,
      workCode,
      bookNumber,
      chapterNumber,
      absoluteChapterNumber,
      verseCount: 1,
    });
    const makeVerse = (
      workCode: string,
      bookNumber: number,
      chapterNumber: number,
    ): Verse => ({
      ...verses[0],
      workCode,
      bookNumber,
      chapterNumber,
      verseNumber: 1,
      reference: {
        workCode,
        bookNumber,
        osisId: bookNumber === 2 ? "Exod" : "Gen",
        chapterNumber,
        verseNumber: 1,
      },
    });
    const repository = createRepository({
      getWork: vi.fn(async (workCode) => ({
        ...work,
        code: workCode,
        name: workCode,
      })),
      getBook: vi.fn(async (workCode, bookNumber) =>
        bookNumber === 2
          ? exodus
          : { ...book, workCode },
      ),
      getChapter: vi.fn(async (workCode, bookNumber, chapterNumber) =>
        workCode === "CUVS" && bookNumber === 1 && chapterNumber === 1
          ? chapter
          : makeChapter(
              workCode,
              bookNumber,
              chapterNumber,
              bookNumber === 2 ? 51 : chapterNumber,
            ),
      ),
      getVerses: vi.fn(async (workCode, bookNumber, chapterNumber) =>
        workCode === "CUVS" && bookNumber === 1 && chapterNumber === 1
          ? verses
          : [makeVerse(workCode, bookNumber, chapterNumber)],
      ),
    });
    const capability = createFormulaScripturePreviewCapability(repository);

    await capability.loadChapter(reference);
    await capability.loadChapter({
      ...reference,
      chapterNumber: 2,
      absoluteChapterNumber: 2,
      verseStart: 1,
      verseEnd: 1,
    });
    await capability.loadChapter({
      ...reference,
      bookNumber: 2,
      absoluteChapterNumber: 51,
      verseStart: 1,
      verseEnd: 1,
    });
    await capability.loadChapter({
      ...reference,
      workCode: "KJV",
      verseStart: 1,
      verseEnd: 1,
    });

    expect(repository.getVerses).toHaveBeenCalledTimes(4);
  });

  it("does not cache Repository failures or invalid Chapter data", async () => {
    let readAttempt = 0;
    const failingRepository = createRepository({
      getVerses: vi.fn(async () => {
        readAttempt += 1;
        if (readAttempt === 1) throw new Error("temporary read failure");
        return verses;
      }),
    });
    const failingCapability = createFormulaScripturePreviewCapability(
      failingRepository,
    );
    await expect(failingCapability.loadChapter(reference))
      .rejects.toBeInstanceOf(FormulaScripturePreviewReadError);
    await expect(failingCapability.loadChapter(reference)).resolves.toBeDefined();
    expect(failingRepository.getVerses).toHaveBeenCalledTimes(2);

    let invalidAttempt = 0;
    const invalidRepository = createRepository({
      getVerses: vi.fn(async () => {
        invalidAttempt += 1;
        return invalidAttempt === 1
          ? [{ ...verses[1], workCode: "KJV" }]
          : verses;
      }),
    });
    const invalidCapability = createFormulaScripturePreviewCapability(
      invalidRepository,
    );
    await expect(invalidCapability.loadChapter(reference))
      .rejects.toBeInstanceOf(FormulaScripturePreviewInvalidDataError);
    await expect(invalidCapability.loadChapter(reference)).resolves.toBeDefined();
    expect(invalidRepository.getVerses).toHaveBeenCalledTimes(2);
  });

  it("does not mutate or freeze Repository-owned inputs", async () => {
    const before = structuredClone({ work, book, chapter, verses });
    const repository = createRepository();
    const capability = createFormulaScripturePreviewCapability(repository);

    await capability.loadChapter(reference);

    expect({ work, book, chapter, verses }).toEqual(before);
    for (const value of [work, book, chapter, verses, ...verses]) {
      expect(Object.isFrozen(value)).toBe(false);
    }
  });
});
