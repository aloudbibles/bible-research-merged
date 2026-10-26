export interface LegacyWorkRecord {
  readonly code: string;
  readonly work: string;
  readonly version: string;
  readonly charset: string;
  readonly locale: string;
  readonly content: string;
  readonly description: string;
  readonly metaData: string;
  readonly booksOffset: number;
  readonly chaptersOffset: number;
  readonly sectionsOffset: number;
  readonly versesOffset: number;
  readonly bookCount: number;
  readonly chapterCount: number;
  readonly sectionCount: number;
  readonly verseCount: number;
  readonly byteLength: number;
  readonly characterLength: number;
}

export interface LegacyBookRecord {
  readonly storageId: string;
  readonly workCode: string;
  readonly bookNumber: number;
  readonly title: string;
  readonly abbreviation: string;
  readonly metaData: string;
  readonly chaptersOffset: number;
  readonly chapterCount: number;
  readonly sectionCount: number;
  readonly verseCount: number;
  readonly byteStart: number;
  readonly byteLength: number;
  readonly characterStart: number;
  readonly characterLength: number;
}

export interface LegacyChapterRecord {
  readonly storageId: string;
  readonly bookId: string;
  readonly chapterNumber: number;
  readonly sectionsOffset: number;
  readonly versesOffset: number;
  readonly sectionCount: number;
  readonly verseCount: number;
  readonly byteStart: number;
  readonly byteLength: number;
  readonly characterStart: number;
  readonly characterLength: number;
}

export interface LegacySectionRecord {
  readonly storageId: string;
  readonly chapterId: string;
  readonly sectionNumber: number;
  readonly title: string;
  readonly versesOffset: number;
  readonly verseCount: number;
}

export interface LegacyVerseRecord {
  readonly storageId: string;
  readonly chapterId: string;
  readonly verseNumber: number;
  readonly byteStart: number;
  readonly byteLength: number;
  readonly characterStart: number;
  readonly characterLength: number;
}
