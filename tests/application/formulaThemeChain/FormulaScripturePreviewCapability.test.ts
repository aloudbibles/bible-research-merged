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
      work: {
        code: "CUVS",
        name: "Chinese Union Version",
        version: "1919",
        locale: "zh",
      },
      book: {
        bookNumber: 1,
        osisId: "Gen",
        title: "创世记",
        abbreviation: "创",
      },
      chapter: { chapterNumber: 1, absoluteChapterNumber: 1 },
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
    expect(Object.isFrozen(preview.work)).toBe(true);
    expect(Object.isFrozen(preview.book)).toBe(true);
    expect(Object.isFrozen(preview.chapter)).toBe(true);
    expect(Object.isFrozen(preview.requestedVerseRange)).toBe(true);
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
            code: "preview.book.structureMismatch",
            entity: "book",
            path: "book.chaptersOffset",
          }),
        ],
      });
    await expect(incompleteChapter.loadChapter(reference))
      .rejects.toBeInstanceOf(FormulaScripturePreviewInvalidDataError);
    await expect(wrongVerse.loadChapter(reference))
      .rejects.toBeInstanceOf(FormulaScripturePreviewInvalidDataError);
  });

  it.each([
    ["code", { code: "KJV" }, "preview.work.codeMismatch", "work.code"],
    ["name", { name: "" }, "preview.work.nameInvalid", "work.name"],
    ["version", { version: "" }, "preview.work.versionInvalid", "work.version"],
    ["locale", { locale: "" }, "preview.work.localeInvalid", "work.locale"],
  ] as const)(
    "reports a structured Work %s issue",
    async (_field, change, code, path) => {
      const capability = createFormulaScripturePreviewCapability(
        createRepository({
          getWork: vi.fn(async () => ({ ...work, ...change })),
        }),
      );

      await expect(capability.loadChapter(reference)).rejects.toMatchObject({
        issues: [expect.objectContaining({ code, entity: "work", path })],
      });
    },
  );

  it.each([
    ["workCode", { workCode: "KJV" }, "preview.book.workMismatch", "book.workCode"],
    ["bookNumber", { bookNumber: 2 }, "preview.book.numberMismatch", "book.bookNumber"],
    ["osisId", { osisId: "" }, "preview.book.osisIdInvalid", "book.osisId"],
    ["title", { title: "" }, "preview.book.titleInvalid", "book.title"],
    ["abbreviation", { abbreviation: "" }, "preview.book.abbreviationInvalid", "book.abbreviation"],
    ["structure", { chaptersOffset: 1 }, "preview.book.structureMismatch", "book.chaptersOffset"],
  ] as const)(
    "reports a structured Book %s issue",
    async (_field, change, code, path) => {
      const capability = createFormulaScripturePreviewCapability(
        createRepository({
          getBook: vi.fn(async () => ({ ...book, ...change })),
        }),
      );

      await expect(capability.loadChapter(reference)).rejects.toMatchObject({
        issues: [expect.objectContaining({ code, entity: "book", path })],
      });
    },
  );

  it.each([
    [
      "workCode",
      { workCode: "KJV" },
      "preview.chapter.workMismatch",
      "chapter.workCode",
    ],
    [
      "bookNumber",
      { bookNumber: 2 },
      "preview.chapter.bookMismatch",
      "chapter.bookNumber",
    ],
    [
      "chapterNumber",
      { chapterNumber: 2 },
      "preview.chapter.numberMismatch",
      "chapter.chapterNumber",
    ],
    [
      "absoluteChapterNumber",
      { absoluteChapterNumber: 2 },
      "preview.chapter.absoluteMismatch",
      "chapter.absoluteChapterNumber",
    ],
    ["verseCount", { verseCount: -1 }, "preview.chapter.verseCountInvalid", "chapter.verseCount"],
    [
      "reference",
      { reference: { ...chapter.reference, chapterNumber: 2 } },
      "preview.chapter.referenceMismatch",
      "chapter.reference.chapterNumber",
    ],
  ] as const)(
    "reports a structured Chapter %s issue",
    async (_field, change, code, path) => {
      const capability = createFormulaScripturePreviewCapability(
        createRepository({
          getChapter: vi.fn(async () => ({ ...chapter, ...change })),
        }),
      );

      await expect(capability.loadChapter(reference)).rejects.toMatchObject({
        issues: [expect.objectContaining({ code, entity: "chapter", path })],
      });
    },
  );

  it("accumulates all Chapter identity and nested-reference issues", async () => {
    const invalidChapter: Chapter = {
      ...chapter,
      workCode: "KJV",
      bookNumber: 2,
      chapterNumber: 2,
      absoluteChapterNumber: 51,
      reference: {
        ...chapter.reference,
        workCode: "KJV",
        bookNumber: 2,
        osisId: "Exod",
        chapterNumber: 2,
      },
    };
    const capability = createFormulaScripturePreviewCapability(
      createRepository({
        getChapter: vi.fn(async () => invalidChapter),
      }),
    );

    await expect(capability.loadChapter(reference)).rejects.toMatchObject({
      issues: expect.arrayContaining([
        expect.objectContaining({
          code: "preview.chapter.workMismatch",
          entity: "chapter",
          path: "chapter.workCode",
        }),
        expect.objectContaining({
          code: "preview.chapter.bookMismatch",
          entity: "chapter",
          path: "chapter.bookNumber",
        }),
        expect.objectContaining({
          code: "preview.chapter.numberMismatch",
          entity: "chapter",
          path: "chapter.chapterNumber",
        }),
        expect.objectContaining({
          code: "preview.chapter.absoluteMismatch",
          entity: "chapter",
          path: "chapter.absoluteChapterNumber",
        }),
        expect.objectContaining({
          code: "preview.chapter.referenceMismatch",
          entity: "chapter",
          path: "chapter.reference.chapterNumber",
        }),
      ]),
    });
  });

  it("accumulates Verse identity issues with indexed paths", async () => {
    const invalidVerses: readonly Verse[] = [
      { ...verses[0], workCode: "KJV" },
      { ...verses[1], bookNumber: 2, verseNumber: 2 },
      {
        ...verses[1],
        chapterNumber: 2,
        verseNumber: 3,
        reference: { ...verses[1].reference, verseNumber: 3 },
      },
    ];
    const capability = createFormulaScripturePreviewCapability(
      createRepository({
        getChapter: vi.fn(async () => ({ ...chapter, verseCount: 3 })),
        getVerses: vi.fn(async () => invalidVerses),
      }),
    );

    await expect(capability.loadChapter(reference)).rejects.toMatchObject({
      issues: expect.arrayContaining([
        expect.objectContaining({
          code: "preview.verse.workMismatch",
          entity: "verse",
          path: "verses[0].workCode",
        }),
        expect.objectContaining({
          code: "preview.verse.bookMismatch",
          entity: "verse",
          path: "verses[1].bookNumber",
        }),
        expect.objectContaining({
          code: "preview.verse.chapterMismatch",
          entity: "verse",
          path: "verses[2].chapterNumber",
        }),
      ]),
    });
  });

  it.each([
    ["workCode", { workCode: "KJV" }, "preview.verse.workMismatch", "verses[0].workCode"],
    ["bookNumber", { bookNumber: 2 }, "preview.verse.bookMismatch", "verses[0].bookNumber"],
    ["chapterNumber", { chapterNumber: 2 }, "preview.verse.chapterMismatch", "verses[0].chapterNumber"],
    [
      "reference",
      { reference: { ...verses[0].reference, chapterNumber: 2 } },
      "preview.verse.referenceMismatch",
      "verses[0].reference.chapterNumber",
    ],
    [
      "text",
      { text: 10 as unknown as string },
      "preview.verse.textInvalid",
      "verses[0].text",
    ],
  ] as const)(
    "reports a structured Verse %s issue",
    async (_field, change, code, path) => {
      const changedVerse = { ...verses[0], ...change };
      const capability = createFormulaScripturePreviewCapability(
        createRepository({
          getVerses: vi.fn(async () => [changedVerse, verses[1]]),
        }),
      );

      await expect(capability.loadChapter(reference)).rejects.toMatchObject({
        issues: [expect.objectContaining({ code, entity: "verse", path })],
      });
    },
  );

  it("distinguishes invalid, duplicate, and out-of-order Verse numbers", async () => {
    const cases = [
      {
        verses: [{ ...verses[0], verseNumber: 0 }, verses[1]],
        code: "preview.verse.numberInvalid",
        path: "verses[0].verseNumber",
      },
      {
        verses: [verses[0], { ...verses[0] }],
        code: "preview.verse.numberDuplicate",
        path: "verses[1].verseNumber",
      },
      {
        verses: [verses[1], verses[0]],
        code: "preview.verse.orderInvalid",
        path: "verses[1].verseNumber",
      },
    ] as const;

    for (const testCase of cases) {
      const capability = createFormulaScripturePreviewCapability(
        createRepository({
          getVerses: vi.fn(async () => testCase.verses),
        }),
      );
      await expect(capability.loadChapter(reference)).rejects.toMatchObject({
        issues: expect.arrayContaining([
          expect.objectContaining({
            code: testCase.code,
            entity: "verse",
            path: testCase.path,
          }),
        ]),
      });
    }
  });

  it("reports both missing Verse-range endpoints as structured issues", async () => {
    const capability = createFormulaScripturePreviewCapability(
      createRepository({
        getChapter: vi.fn(async () => ({ ...chapter, verseCount: 0 })),
        getVerses: vi.fn(async () => []),
      }),
    );

    await expect(capability.loadChapter({
      ...reference,
      verseStart: 3,
      verseEnd: 4,
    })).rejects.toMatchObject({
      issues: expect.arrayContaining([
        expect.objectContaining({
          code: "preview.range.startMissing",
          entity: "verse-range",
          path: "reference.verseStart",
        }),
        expect.objectContaining({
          code: "preview.range.endMissing",
          entity: "verse-range",
          path: "reference.verseEnd",
        }),
      ]),
    });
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
    await expect(request).rejects.toMatchObject({
      kind: "invalid-data",
      issues: [
        expect.objectContaining({
          code: "preview.range.endMissing",
          entity: "verse-range",
          path: "reference.verseEnd",
        }),
      ],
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
    })).rejects.toMatchObject({
      issues: [
        expect.objectContaining({
          code: "preview.range.startMissing",
          entity: "verse-range",
          path: "reference.verseStart",
        }),
      ],
    });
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

  it("keeps the first consumer active when the second consumer cancels", async () => {
    let finishRead!: (value: readonly Verse[]) => void;
    const deferredVerses = new Promise<readonly Verse[]>((resolve) => {
      finishRead = resolve;
    });
    const repository = createRepository({
      getVerses: vi.fn(() => deferredVerses),
    });
    const capability = createFormulaScripturePreviewCapability(repository);
    const cancelledConsumer = new AbortController();
    const activeRequest = capability.loadChapter(reference);
    const cancelledRequest = capability.loadChapter(
      { ...reference, verseStart: 1, verseEnd: 1 },
      cancelledConsumer.signal,
    );
    await vi.waitFor(() => expect(repository.getVerses).toHaveBeenCalledTimes(1));

    cancelledConsumer.abort();
    await expect(cancelledRequest).rejects.toBeInstanceOf(
      FormulaScripturePreviewRequestAbortedError,
    );
    finishRead(verses);
    await expect(activeRequest).resolves.toMatchObject({
      requestedVerseRange: { verseStart: 2, verseEnd: 2 },
    });
    expect(repository.getVerses).toHaveBeenCalledTimes(1);
  });

  it("invalidates the shared read after both consumers abort and ignores late data", async () => {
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
    const firstController = new AbortController();
    const secondController = new AbortController();
    const firstRequest = capability.loadChapter(reference, firstController.signal);
    let secondSettled = false;
    const secondRequest = capability.loadChapter(
      { ...reference, verseStart: 1, verseEnd: 1 },
      secondController.signal,
    );
    void secondRequest.then(
      () => { secondSettled = true; },
      () => { secondSettled = true; },
    );
    await vi.waitFor(() => expect(repository.getVerses).toHaveBeenCalledTimes(1));

    firstController.abort();
    await expect(firstRequest).rejects.toBeInstanceOf(
      FormulaScripturePreviewRequestAbortedError,
    );
    expect(secondSettled).toBe(false);
    secondController.abort();
    await expect(secondRequest).rejects.toBeInstanceOf(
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
      reference: {
        ...chapter.reference,
        workCode,
        bookNumber,
        osisId: bookNumber === 2 ? "Exod" : "Gen",
        chapterNumber,
      },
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

  it.each(["work", "book", "chapter"] as const)(
    "does not cache a missing %s and succeeds after it becomes available",
    async (missingStage) => {
      const readCounts = { work: 0, book: 0, chapter: 0 };
      const repository = createRepository({
        getWork: vi.fn(async () => {
          readCounts.work += 1;
          return missingStage === "work" && readCounts.work === 1
            ? null
            : work;
        }),
        getBook: vi.fn(async () => {
          readCounts.book += 1;
          return missingStage === "book" && readCounts.book === 1
            ? null
            : book;
        }),
        getChapter: vi.fn(async () => {
          readCounts.chapter += 1;
          return missingStage === "chapter" && readCounts.chapter === 1
            ? null
            : chapter;
        }),
      });
      const capability = createFormulaScripturePreviewCapability(repository);

      await expect(capability.loadChapter(reference)).rejects.toMatchObject({
        kind: `${missingStage}-not-found`,
      });
      await expect(capability.loadChapter(reference)).resolves.toBeDefined();
      expect(readCounts[missingStage]).toBe(2);
    },
  );

  it("keeps completed Chapter caches local to each Capability instance", async () => {
    const repository = createRepository();
    const firstCapability = createFormulaScripturePreviewCapability(repository);
    const secondCapability = createFormulaScripturePreviewCapability(repository);

    await firstCapability.loadChapter(reference);
    await secondCapability.loadChapter(reference);

    expect(repository.getWork).toHaveBeenCalledTimes(2);
    expect(repository.getBook).toHaveBeenCalledTimes(2);
    expect(repository.getChapter).toHaveBeenCalledTimes(2);
    expect(repository.getVerses).toHaveBeenCalledTimes(2);
  });

  it("keeps a different Chapter cache warm when another key fails", async () => {
    let firstChapterAttempts = 0;
    const chapterTwo: Chapter = {
      ...chapter,
      chapterNumber: 2,
      absoluteChapterNumber: 2,
      reference: { ...chapter.reference, chapterNumber: 2 },
      verseCount: 1,
    };
    const verseTwo: Verse = {
      ...verses[0],
      chapterNumber: 2,
      reference: { ...verses[0].reference, chapterNumber: 2 },
    };
    const repository = createRepository({
      getChapter: vi.fn(async (_workCode, _bookNumber, chapterNumber) =>
        chapterNumber === 1 ? chapter : chapterTwo,
      ),
      getVerses: vi.fn(async (_workCode, _bookNumber, chapterNumber) => {
        if (chapterNumber === 1 && firstChapterAttempts++ === 0) {
          throw new Error("temporary Genesis 1 read failure");
        }
        return chapterNumber === 1 ? verses : [verseTwo];
      }),
    });
    const capability = createFormulaScripturePreviewCapability(repository);
    const chapterTwoReference = {
      ...reference,
      chapterNumber: 2,
      absoluteChapterNumber: 2,
      verseStart: 1,
      verseEnd: 1,
    };

    await expect(capability.loadChapter(reference)).rejects.toBeInstanceOf(
      FormulaScripturePreviewReadError,
    );
    await capability.loadChapter(chapterTwoReference);
    await capability.loadChapter(chapterTwoReference);
    await capability.loadChapter(reference);

    expect(repository.getVerses).toHaveBeenCalledTimes(3);
  });

  it("keeps a different Chapter cache warm when another key is cancelled", async () => {
    let finishAbortedRead!: (value: readonly Verse[]) => void;
    const deferredVerses = new Promise<readonly Verse[]>((resolve) => {
      finishAbortedRead = resolve;
    });
    let firstChapterAttempts = 0;
    const chapterTwo: Chapter = {
      ...chapter,
      chapterNumber: 2,
      absoluteChapterNumber: 2,
      reference: { ...chapter.reference, chapterNumber: 2 },
      verseCount: 1,
    };
    const verseTwo: Verse = {
      ...verses[0],
      chapterNumber: 2,
      reference: { ...verses[0].reference, chapterNumber: 2 },
    };
    const repository = createRepository({
      getChapter: vi.fn(async (_workCode, _bookNumber, chapterNumber) =>
        chapterNumber === 1 ? chapter : chapterTwo,
      ),
      getVerses: vi.fn((_workCode, _bookNumber, chapterNumber) => {
        if (chapterNumber === 1 && firstChapterAttempts++ === 0) {
          return deferredVerses;
        }
        return Promise.resolve(chapterNumber === 1 ? verses : [verseTwo]);
      }),
    });
    const capability = createFormulaScripturePreviewCapability(repository);
    const abortedController = new AbortController();
    const abortedRequest = capability.loadChapter(
      reference,
      abortedController.signal,
    );
    const chapterTwoReference = {
      ...reference,
      chapterNumber: 2,
      absoluteChapterNumber: 2,
      verseStart: 1,
      verseEnd: 1,
    };
    const otherKeyRequest = capability.loadChapter(chapterTwoReference);
    await vi.waitFor(() => expect(repository.getVerses).toHaveBeenCalledTimes(2));
    await otherKeyRequest;
    abortedController.abort();
    await expect(abortedRequest).rejects.toBeInstanceOf(
      FormulaScripturePreviewRequestAbortedError,
    );
    finishAbortedRead(verses);

    await capability.loadChapter(chapterTwoReference);
    await capability.loadChapter(reference);
    expect(repository.getVerses).toHaveBeenCalledTimes(3);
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
