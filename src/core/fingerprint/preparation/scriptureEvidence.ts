import type {
  ChapterCoordinate, RawEvidenceIdentity,
} from "./fingerprintPreparationTypes.js";
import {
  canonicalChapter, chapterKey, failPreparation, preparationDigest, preparationInteger,
  preparationRecord, preparationText, snapshotPreparation, exactPreparationKeys,
} from "./fingerprintPreparationTypes.js";

export interface ScriptureEvidenceProfile {
  readonly id: string;
  readonly version: 1;
}
export interface ScriptureEvidenceIdentity {
  readonly profile: ScriptureEvidenceProfile;
  readonly workCode: string;
  readonly content: RawEvidenceIdentity;
  readonly index: RawEvidenceIdentity;
  readonly canonicalMappingIdentity: string;
  readonly manifest: RawEvidenceIdentity;
  readonly catalog: RawEvidenceIdentity;
}
export interface ScriptureWorkIdentity {
  readonly workCode: string;
  readonly books: readonly {
    readonly bookCode: string;
    readonly chapterCount: number;
  }[];
  readonly chapterCount: number;
  readonly verseCount: number;
}
export interface ScriptureChapterIdentity extends ChapterCoordinate {
  readonly workCode: string;
  readonly verseCount: number;
}
export interface ScriptureVerseIdentity extends ChapterCoordinate {
  readonly workCode: string;
  readonly verse: number;
}
export type ScriptureVerseText =
  | { readonly identity: ScriptureVerseIdentity; readonly state: "PRESENT_TEXT"; readonly text: string }
  | { readonly identity: ScriptureVerseIdentity; readonly state: "PRESENT_EMPTY"; readonly text: "" };
export interface ScriptureEvidenceChapter {
  readonly identity: ScriptureChapterIdentity;
  readonly verses: readonly ScriptureVerseText[];
  readonly rawChapterContentHash: string;
}
export interface ScriptureEvidence {
  readonly identity: ScriptureEvidenceIdentity;
  resolveWork(): ScriptureWorkIdentity;
  resolveChapter(bookCode: string, chapter: number): ScriptureChapterIdentity;
  listVerseIdentities(bookCode: string, chapter: number): readonly ScriptureVerseIdentity[];
  readVerseText(bookCode: string, chapter: number, verse: number): ScriptureVerseText;
  readChapter(bookCode: string, chapter: number): ScriptureEvidenceChapter;
  chapterContentHash(bookCode: string, chapter: number): string;
}

export function validateScriptureEvidenceIdentity(value: unknown): ScriptureEvidenceIdentity {
  const r = preparationRecord(value);
  exactPreparationKeys(r, ["profile", "workCode", "content", "index", "canonicalMappingIdentity", "manifest", "catalog"]);
  const profile = preparationRecord(r.profile);
  exactPreparationKeys(profile, ["id", "version"]);
  if (profile.version !== 1) failPreparation("SCRIPTURE_EVIDENCE_IDENTITY_MISMATCH", "Unsupported evidence version.");
  const raw = (value: unknown): RawEvidenceIdentity => {
    const record = preparationRecord(value);
    exactPreparationKeys(record, ["sha256", "byteLength"]);
    return { sha256: preparationDigest(record.sha256), byteLength: preparationInteger(record.byteLength, 0) };
  };
  return snapshotPreparation({
    profile: { id: preparationText(profile.id), version: 1 },
    workCode: preparationText(r.workCode), content: raw(r.content), index: raw(r.index),
    canonicalMappingIdentity: preparationDigest(r.canonicalMappingIdentity),
    manifest: raw(r.manifest), catalog: raw(r.catalog),
  });
}

export function validateEvidenceChapter(
  chapter: ScriptureEvidenceChapter, coordinate: ChapterCoordinate, workCode: string,
): void {
  canonicalChapter(coordinate);
  const context = { stage: "scripture", workCode, passage: chapterKey(coordinate) };
  if (chapter.identity.workCode !== workCode) {
    failPreparation("SCRIPTURE_WORK_MISMATCH", "Chapter belongs to another Work.", context);
  }
  if (chapterKey(chapter.identity) !== chapterKey(coordinate) || chapter.verses.length === 0 ||
      chapter.identity.verseCount !== chapter.verses.length) {
    failPreparation("SCRIPTURE_CHAPTER_MISSING", "Chapter identity or verse inventory is inconsistent.", context);
  }
  preparationDigest(chapter.rawChapterContentHash);
  chapter.verses.forEach((verse, index) => {
    if (verse.identity.workCode !== workCode || chapterKey(verse.identity) !== chapterKey(coordinate) ||
        verse.identity.verse !== index + 1 || typeof verse.text !== "string" ||
        (verse.text === "" ? verse.state !== "PRESENT_EMPTY" : verse.state !== "PRESENT_TEXT")) {
      failPreparation("SCRIPTURE_VERSE_MISSING", "Verse inventory must retain every identity, including present-empty.", context);
    }
  });
}
