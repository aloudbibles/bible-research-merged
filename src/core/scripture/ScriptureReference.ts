export interface ScriptureReference {
  readonly workCode: string;
  readonly bookNumber: number;
  readonly osisId: string;
  readonly chapterNumber: number;
  readonly verseNumber?: number;
  readonly endVerseNumber?: number;
}
