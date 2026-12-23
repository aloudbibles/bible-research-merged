import type { BibleRepository } from "../../core/repository/BibleRepository.js";
import type { VerseRequest } from "../../core/repository/VerseRequest.js";
import type { VerseResolution } from "../../core/repository/VerseResolution.js";
import type { BibleWork } from "../../core/scripture/BibleWork.js";
import type { Book } from "../../core/scripture/Book.js";
import type { Chapter } from "../../core/scripture/Chapter.js";
import {
  absoluteChapterToBookChapter,
  bookChapterToAbsoluteChapter,
} from "../../core/scripture/chapterCoordinates.js";
import type { ScriptureReference } from "../../core/scripture/ScriptureReference.js";
import type { Verse } from "../../core/scripture/Verse.js";
import { CANONICAL_BOOKS, TOTAL_CHAPTERS } from "../../core/scripture/standardBookStructure.js";

interface ChapterSeed {
  readonly bookNumber: number;
  readonly chapterNumber: number;
  readonly verseNumbers: readonly number[];
}

const DEMO_WORK_CODE = "DEMO";

const CHAPTER_SEEDS: readonly ChapterSeed[] = [
  { bookNumber: 1, chapterNumber: 1, verseNumbers: [1, 2, 3] },
  { bookNumber: 1, chapterNumber: 50, verseNumbers: [] },
  { bookNumber: 2, chapterNumber: 1, verseNumbers: [1, 2, 3] },
  { bookNumber: 6, chapterNumber: 3, verseNumbers: Array.from({ length: 30 }, (_, i) => i + 1) },
  { bookNumber: 43, chapterNumber: 1, verseNumbers: [1, 2, 3] },
  { bookNumber: 43, chapterNumber: 13, verseNumbers: Array.from({ length: 30 }, (_, i) => i + 1) },
  { bookNumber: 43, chapterNumber: 21, verseNumbers: [1, 2, 3] },
  { bookNumber: 66, chapterNumber: 22, verseNumbers: [1, 2, 3] },
];

const EMPTY_VERSES: readonly Verse[] = Object.freeze([]);

function freezeReference(reference: ScriptureReference): ScriptureReference {
  return Object.freeze(reference);
}

function freezeVerse(verse: Verse): Verse {
  freezeReference(verse.reference);
  return Object.freeze(verse);
}

function freezeChapter(chapter: Chapter): Chapter {
  freezeReference(chapter.reference);
  return Object.freeze(chapter);
}

function freezeBook(book: Book): Book {
  return Object.freeze(book);
}

function freezeWork(work: BibleWork): BibleWork {
  return Object.freeze(work);
}

function createFixture() {
  const chapters = new Map<string, Chapter>();
  const versesByChapter = new Map<string, readonly Verse[]>();
  const seedVerseCounts = new Map<number, number>();

  for (const seed of CHAPTER_SEEDS) {
    const absolute = bookChapterToAbsoluteChapter(
      seed.bookNumber,
      seed.chapterNumber,
    );
    if (!absolute.valid) {
      throw new Error(absolute.error);
    }

    const location = absoluteChapterToBookChapter(absolute.value);
    if (!location.valid) {
      throw new Error(location.error);
    }

    const reference = freezeReference({
      workCode: DEMO_WORK_CODE,
      bookNumber: location.value.bookNumber,
      osisId: location.value.book.osisId,
      chapterNumber: location.value.chapterNumber,
    });
    const chapter = freezeChapter({
      workCode: DEMO_WORK_CODE,
      bookNumber: location.value.bookNumber,
      chapterNumber: location.value.chapterNumber,
      absoluteChapterNumber: location.value.absoluteChapterNumber,
      reference,
      sectionCount: 0,
      verseCount: seed.verseNumbers.length,
    });
    const chapterKey = `${chapter.bookNumber}:${chapter.chapterNumber}`;
    const verses = Object.freeze(
      seed.verseNumbers.map((verseNumber) =>
        freezeVerse({
          workCode: DEMO_WORK_CODE,
          bookNumber: chapter.bookNumber,
          chapterNumber: chapter.chapterNumber,
          verseNumber,
          reference: freezeReference({
            workCode: DEMO_WORK_CODE,
            bookNumber: chapter.bookNumber,
            osisId: location.value.book.osisId,
            chapterNumber: chapter.chapterNumber,
            verseNumber,
          }),
          text: `Synthetic fixture text for ${location.value.book.title} ${chapter.chapterNumber}:${verseNumber}.`,
        }),
      ),
    );

    chapters.set(chapterKey, chapter);
    versesByChapter.set(chapterKey, verses);
    seedVerseCounts.set(
      chapter.bookNumber,
      (seedVerseCounts.get(chapter.bookNumber) ?? 0) + verses.length,
    );
  }

  const books = Object.freeze(
    CANONICAL_BOOKS.map((canonicalBook) =>
      freezeBook({
        workCode: DEMO_WORK_CODE,
        bookNumber: canonicalBook.bookNumber,
        osisId: canonicalBook.osisId,
        title: canonicalBook.title,
        abbreviation: canonicalBook.abbreviation,
        chaptersOffset: canonicalBook.chaptersOffset,
        chapterCount: canonicalBook.chapterCount,
        sectionCount: 0,
        verseCount: seedVerseCounts.get(canonicalBook.bookNumber) ?? 0,
      }),
    ),
  );
  const verseCount = books.reduce((total, book) => total + book.verseCount, 0);
  const work = freezeWork({
    code: DEMO_WORK_CODE,
    name: "Synthetic Demo Work",
    version: "fixture-1",
    locale: "en",
    charset: "utf-8",
    bookCount: books.length,
    chapterCount: TOTAL_CHAPTERS,
    sectionCount: 0,
    verseCount,
    compatibility: "66/1189",
  });

  return {
    work,
    books,
    chapters,
    versesByChapter,
  };
}

const FIXTURE = createFixture();

function validateVerseRequest(request: VerseRequest): string | null {
  if (typeof request.workCode !== "string" || request.workCode.trim() === "") {
    return "workCode must not be empty.";
  }
  if (
    !Number.isInteger(request.absoluteChapterNumber) ||
    request.absoluteChapterNumber < 1 ||
    request.absoluteChapterNumber > TOTAL_CHAPTERS
  ) {
    return `absoluteChapterNumber must be an integer between 1 and ${TOTAL_CHAPTERS}.`;
  }
  if (
    !Number.isInteger(request.requestedVerseNumber) ||
    request.requestedVerseNumber < 1
  ) {
    return "requestedVerseNumber must be a positive integer.";
  }
  return null;
}

export class InMemoryBibleRepository implements BibleRepository {
  readonly #booksByWork = new Map<string, readonly Book[]>([
    [FIXTURE.work.code, FIXTURE.books],
  ]);
  readonly #chaptersByWork = new Map<string, ReadonlyMap<string, Chapter>>([
    [FIXTURE.work.code, FIXTURE.chapters],
  ]);
  readonly #versesByWork = new Map<
    string,
    ReadonlyMap<string, readonly Verse[]>
  >([[FIXTURE.work.code, FIXTURE.versesByChapter]]);
  readonly #works: readonly BibleWork[] = Object.freeze([FIXTURE.work]);

  async getWorks(): Promise<readonly BibleWork[]> {
    return this.#works;
  }

  async getWork(workCode: string): Promise<BibleWork | null> {
    return this.#works.find((work) => work.code === workCode) ?? null;
  }

  async getBooks(workCode: string): Promise<readonly Book[]> {
    return this.#booksByWork.get(workCode) ?? Object.freeze([]);
  }

  async getBook(workCode: string, bookNumber: number): Promise<Book | null> {
    if (!Number.isInteger(bookNumber)) {
      return null;
    }
    return (
      this.#booksByWork
        .get(workCode)
        ?.find((book) => book.bookNumber === bookNumber) ?? null
    );
  }

  async getChapter(
    workCode: string,
    bookNumber: number,
    chapterNumber: number,
  ): Promise<Chapter | null> {
    const canonicalAbsolute = bookChapterToAbsoluteChapter(
      bookNumber,
      chapterNumber,
    );
    if (!canonicalAbsolute.valid) {
      return null;
    }

    const key = `${bookNumber}:${chapterNumber}`;
    return this.#chaptersByWork.get(workCode)?.get(key) ?? null;
  }

  async getChapterByAbsoluteNumber(
    workCode: string,
    absoluteChapterNumber: number,
  ): Promise<Chapter | null> {
    const location = absoluteChapterToBookChapter(absoluteChapterNumber);
    if (!location.valid) {
      return null;
    }

    return this.getChapter(
      workCode,
      location.value.bookNumber,
      location.value.chapterNumber,
    );
  }

  async getVerses(
    workCode: string,
    bookNumber: number,
    chapterNumber: number,
  ): Promise<readonly Verse[]> {
    const chapter = await this.getChapter(workCode, bookNumber, chapterNumber);
    if (!chapter) {
      return EMPTY_VERSES;
    }
    return (
      this.#versesByWork
        .get(workCode)
        ?.get(`${bookNumber}:${chapterNumber}`) ?? EMPTY_VERSES
    );
  }

  async getVerse(
    workCode: string,
    bookNumber: number,
    chapterNumber: number,
    verseNumber: number,
  ): Promise<Verse | null> {
    if (!Number.isInteger(verseNumber) || verseNumber < 1) {
      return null;
    }
    const verses = await this.getVerses(workCode, bookNumber, chapterNumber);
    return verses.find((verse) => verse.verseNumber === verseNumber) ?? null;
  }

  async resolveVerse(request: VerseRequest): Promise<VerseResolution> {
    const requestSnapshot = Object.freeze({ ...request });
    const invalidReason = validateVerseRequest(requestSnapshot);
    if (invalidReason) {
      return {
        status: "invalid-request",
        request: requestSnapshot,
        reason: invalidReason,
      };
    }

    const work = await this.getWork(requestSnapshot.workCode);
    if (!work) {
      return { status: "work-unavailable", request: requestSnapshot };
    }

    const location = absoluteChapterToBookChapter(
      requestSnapshot.absoluteChapterNumber,
    );
    if (!location.valid) {
      return {
        status: "invalid-request",
        request: requestSnapshot,
        reason: location.error,
      };
    }

    const chapter = await this.getChapter(
      requestSnapshot.workCode,
      location.value.bookNumber,
      location.value.chapterNumber,
    );
    if (!chapter) {
      return {
        status: "chapter-unavailable",
        request: requestSnapshot,
        requestedVerseNumber: requestSnapshot.requestedVerseNumber,
      };
    }

    const verse = await this.getVerse(
      requestSnapshot.workCode,
      location.value.bookNumber,
      location.value.chapterNumber,
      requestSnapshot.requestedVerseNumber,
    );
    if (!verse) {
      return {
        status: "verse-unavailable",
        request: requestSnapshot,
        chapter,
        requestedVerseNumber: requestSnapshot.requestedVerseNumber,
      };
    }

    return {
      status: "available",
      request: requestSnapshot,
      chapter,
      verse,
    };
  }
}
