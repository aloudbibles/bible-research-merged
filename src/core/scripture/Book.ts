export interface Book {
  readonly storageId?: string;
  readonly workCode: string;
  readonly bookNumber: number;
  readonly osisId: string;
  readonly title: string;
  readonly abbreviation: string;
  readonly chaptersOffset: number;
  readonly chapterCount: number;
  readonly sectionCount: number;
  readonly verseCount: number;
}
