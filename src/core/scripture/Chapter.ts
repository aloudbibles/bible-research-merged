import type { ScriptureReference } from "./ScriptureReference.js";

export interface Chapter {
  readonly storageId?: string;
  readonly workCode: string;
  readonly bookNumber: number;
  readonly chapterNumber: number;
  readonly absoluteChapterNumber: number;
  readonly reference: ScriptureReference;
  readonly sectionCount: number;
  readonly verseCount: number;
}
