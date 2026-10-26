import type { BibleWork } from "../scripture/BibleWork.js";
import type { Book } from "../scripture/Book.js";
import type { Chapter } from "../scripture/Chapter.js";
import type { Verse } from "../scripture/Verse.js";
import type { VerseRequest } from "./VerseRequest.js";
import type { VerseResolution } from "./VerseResolution.js";

export interface BibleRepository {
  getWorks(): Promise<readonly BibleWork[]>;
  getWork(workCode: string): Promise<BibleWork | null>;
  getBooks(workCode: string): Promise<readonly Book[]>;
  getBook(workCode: string, bookNumber: number): Promise<Book | null>;
  getChapter(
    workCode: string,
    bookNumber: number,
    chapterNumber: number,
  ): Promise<Chapter | null>;
  getChapterByAbsoluteNumber(
    workCode: string,
    absoluteChapterNumber: number,
  ): Promise<Chapter | null>;
  getVerses(
    workCode: string,
    bookNumber: number,
    chapterNumber: number,
  ): Promise<readonly Verse[]>;
  getVerse(
    workCode: string,
    bookNumber: number,
    chapterNumber: number,
    verseNumber: number,
  ): Promise<Verse | null>;
  resolveVerse(request: VerseRequest): Promise<VerseResolution>;
}
