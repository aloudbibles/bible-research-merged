import type { ScriptureReference } from "./ScriptureReference.js";

export interface Verse {
  readonly storageId?: string;
  readonly workCode: string;
  readonly bookNumber: number;
  readonly chapterNumber: number;
  readonly verseNumber: number;
  readonly reference: ScriptureReference;
  readonly text: string;
}
