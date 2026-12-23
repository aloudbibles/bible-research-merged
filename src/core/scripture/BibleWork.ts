export type WorkCompatibility = "66/1189" | "unsupported";

export interface BibleWork {
  readonly storageId?: string;
  readonly code: string;
  readonly name: string;
  readonly version: string;
  readonly locale: string;
  readonly charset: string;
  readonly bookCount: number;
  readonly chapterCount: number;
  readonly sectionCount: number;
  readonly verseCount: number;
  readonly compatibility: WorkCompatibility;
}
