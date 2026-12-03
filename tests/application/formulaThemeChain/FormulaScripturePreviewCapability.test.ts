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
      workName: "Chinese Union Version",
      bookTitle: "创世记",
      bookAbbreviation: "创",
      absoluteChapterNumber: 1,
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

    await expect(capability.loadChapter({
      ...reference,
      absoluteChapterNumber: 51,
    })).rejects.toBeInstanceOf(FormulaScripturePreviewInvalidReferenceError);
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
      .rejects.toBeInstanceOf(FormulaScripturePreviewInvalidDataError);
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

    await expect(capability.loadChapter(reference)).rejects.toMatchObject({
      ...new FormulaScripturePreviewReadError(),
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
});
