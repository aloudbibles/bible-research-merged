import {
  FINGERPRINT_IMPORT_BOOKS,
  fingerprintImportDiagnostic,
  type FingerprintImportBookCode,
  type FingerprintImportDiagnostic,
  type FingerprintImportSha256,
  type FingerprintScriptureChapter,
  type FingerprintScriptureChapterIndex,
  type FingerprintScriptureInput,
} from "./fingerprintImportTypes.js";
import type { FingerprintScriptureWitnessSelection } from "./fingerprintImportTypes.js";

interface PassageIdentity {
  readonly bookCode: FingerprintImportBookCode;
  readonly chapter: number;
}

interface MutableChapter {
  readonly identity: PassageIdentity;
  readonly globalNumber: number;
  readonly line: number;
  readonly verses: Map<number, string>;
}

function passageIdentity(value: string): PassageIdentity | null {
  const first = value.split("|")[0]!.trim();
  for (const book of FINGERPRINT_IMPORT_BOOKS) {
    for (const [alias, whitespace] of [
      [book.englishName, "\\s+"],
      [book.chineseName, "\\s*"],
    ] as const) {
      const match = new RegExp(`^${alias}${whitespace}(\\d+)(?:\\s|$)`, "iu").exec(first);
      if (!match) continue;
      const chapter = Number(match[1]);
      if (Number.isSafeInteger(chapter) && chapter > 0 && chapter <= book.chapterCount) {
        return Object.freeze({ bookCode: book.bookCode, chapter });
      }
    }
  }
  return null;
}

function globalChapterNumber(identity: PassageIdentity): number {
  const bookIndex = FINGERPRINT_IMPORT_BOOKS.findIndex((book) => book.bookCode === identity.bookCode);
  return FINGERPRINT_IMPORT_BOOKS
    .slice(0, bookIndex)
    .reduce((total, book) => total + book.chapterCount, 0) + identity.chapter;
}

function evidenceFields(source: string): ReadonlyMap<string, string> {
  const fields = new Map<string, string>();
  for (const line of source.replace(/\r\n?/gu, "\n").split("\n")) {
    const match = /^([A-Z][A-Z0-9_]*):\s*(.*?)\s*$/u.exec(line);
    if (match && !fields.has(match[1]!)) fields.set(match[1]!, match[2]!);
  }
  return fields;
}

function addError(
  diagnostics: FingerprintImportDiagnostic[],
  code: string,
  message: string,
  file: string,
  actualValue: string | null,
  expectedRule: string,
  line: number | null = null,
  bookCode: FingerprintImportBookCode | null = null,
  chapter: number | null = null,
): void {
  diagnostics.push(fingerprintImportDiagnostic(code, "ERROR", message, {
    file, line, bookCode, chapter, actualValue, expectedRule,
  }));
}

function validationDiagnostic(
  evidence: string | null,
  corpus: FingerprintScriptureInput["corpusBytes"],
  chapterCount: number,
  totalVerses: number,
  actualSha256: string,
  expectedSha256: string,
  path: string,
): FingerprintImportDiagnostic[] {
  const diagnostics: FingerprintImportDiagnostic[] = [];
  if (evidence === null) {
    addError(
      diagnostics,
      "SCRIPTURE_VALIDATION_EVIDENCE_MISSING",
      "The manifest-selected Scripture validation evidence is unavailable.",
      path,
      null,
      "Supply validation evidence confirming the corpus hash, byte length, chapter count and verse count.",
    );
    return diagnostics;
  }
  if (corpus === null) return diagnostics;
  const fields = evidenceFields(evidence);
  const expectations: readonly [string, string][] = [
    ["STATUS", "PASS"],
    ["OUTPUT_SHA256", actualSha256],
    ["OUTPUT_BYTES", String(corpus.byteLength)],
    ["BOOK_COUNT", String(FINGERPRINT_IMPORT_BOOKS.length)],
    ["CHAPTER_COUNT", String(chapterCount)],
    ["VERSE_COUNT", String(totalVerses)],
  ];
  for (const [key, expected] of expectations) {
    const actual = fields.get(key);
    if (actual !== expected) {
      addError(
        diagnostics,
        "SCRIPTURE_VALIDATION_EVIDENCE_MISMATCH",
        `Scripture validation evidence ${key} does not match the supplied corpus.`,
        path,
        actual ?? null,
        `${key} must be ${expected}.`,
      );
    }
  }
  for (const key of [
    "ADDRESS_RECOVERY_UTF8_ERRORS",
    "ADDRESS_RECOVERY_LENGTH_ERRORS",
    "CHAPTER_VERSE_SEQUENCE_ERRORS",
  ]) {
    if (fields.get(key) !== "0") {
      addError(
        diagnostics,
        "SCRIPTURE_VALIDATION_EVIDENCE_MISMATCH",
        `Scripture validation evidence reports a nonzero ${key}.`,
        path,
        fields.get(key) ?? null,
        `${key} must be 0.`,
      );
    }
  }
  if (fields.get("OUTPUT_SHA256") !== expectedSha256) {
    addError(
      diagnostics,
      "SCRIPTURE_VALIDATION_EVIDENCE_MISMATCH",
      "Scripture validation evidence does not name the manifest-selected corpus hash.",
      path,
      fields.get("OUTPUT_SHA256") ?? null,
      "OUTPUT_SHA256 equals scriptureWitness.corpusSha256.",
    );
  }
  return diagnostics;
}

export async function buildScriptureChapterIndex(
  input: FingerprintScriptureInput,
  witness: FingerprintScriptureWitnessSelection,
  sha256: FingerprintImportSha256,
): Promise<FingerprintScriptureChapterIndex> {
  const diagnostics: FingerprintImportDiagnostic[] = [];
  if (input.corpusBytes === null) {
    diagnostics.push(fingerprintImportDiagnostic(
      "SCRIPTURE_CORPUS_MISSING",
      "ERROR",
      "The manifest-selected Scripture corpus is unavailable.",
      { file: witness.corpusPath, expectedRule: "Read only the corpus path declared by scriptureWitness." },
    ));
    return Object.freeze({
      sha256: "",
      byteLength: 0,
      chapters: Object.freeze([]),
      totalVerses: 0,
      emptyVerses: Object.freeze([]),
      diagnostics: Object.freeze(diagnostics),
    });
  }
  const bytes = input.corpusBytes;
  const actualSha256 = await sha256(bytes);
  if (actualSha256 !== witness.corpusSha256) {
    addError(
      diagnostics,
      "SCRIPTURE_HASH_MISMATCH",
      "Scripture corpus bytes do not match the manifest-selected SHA-256.",
      witness.corpusPath,
      actualSha256,
      `SHA-256 equals ${witness.corpusSha256}.`,
    );
  }
  if (input.sha256Record === null) {
    addError(
      diagnostics,
      "SCRIPTURE_SHA256_RECORD_MISSING",
      "The manifest-selected Scripture SHA-256 record is unavailable.",
      witness.sha256RecordPath,
      null,
      "A supplied SHA-256 record matches the corpus SHA-256 and file name.",
    );
  } else {
    const record = /^([0-9a-f]{64})\s+(.+?)\s*$/u.exec(input.sha256Record.trim());
    const expectedFileName = witness.corpusPath.split(/[\\/]/u).at(-1);
    if (!record || record[1] !== witness.corpusSha256 || record[2] !== expectedFileName) {
      addError(
        diagnostics,
        "SCRIPTURE_SHA256_RECORD_MISMATCH",
        "Supplied Scripture SHA-256 record does not match the selected corpus.",
        witness.sha256RecordPath,
        input.sha256Record.trim(),
        `Record is "${witness.corpusSha256}  ${expectedFileName}".`,
      );
    }
  }

  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    addError(
      diagnostics,
      "SCRIPTURE_ENCODING_INVALID",
      "Scripture corpus is not valid UTF-8.",
      witness.corpusPath,
      null,
      "Scripture corpus decodes strictly as UTF-8.",
    );
    return Object.freeze({
      sha256: actualSha256,
      byteLength: bytes.byteLength,
      chapters: Object.freeze([]),
      totalVerses: 0,
      emptyVerses: Object.freeze([]),
      diagnostics: Object.freeze(diagnostics),
    });
  }

  const chapters: FingerprintScriptureChapter[] = [];
  const emptyVerses: { bookCode: FingerprintImportBookCode; chapter: number; verse: number }[] = [];
  let current: MutableChapter | null = null;
  let totalVerses = 0;
  const lines = text.replace(/<br\s*\/?>/giu, "\n").replace(/\r\n?/gu, "\n").split("\n");
  const finishChapter = (): void => {
    if (!current) return;
    const verseIds = [...current.verses.keys()].sort((a, b) => a - b);
    for (let index = 0; index < verseIds.length; index += 1) {
      if (verseIds[index] !== index + 1) {
        addError(
          diagnostics,
          "SCRIPTURE_VERSE_SEQUENCE_INVALID",
          "Scripture corpus verse identities are not contiguous from verse 1.",
          witness.corpusPath,
          String(verseIds[index]),
          "Verse identities are positive and contiguous in each chapter.",
          current.line,
          current.identity.bookCode,
          current.identity.chapter,
        );
        break;
      }
    }
    if (verseIds.length === 0) {
      addError(
        diagnostics,
        "SCRIPTURE_CHAPTER_EMPTY",
        "Scripture chapter contains no verse identities.",
        witness.corpusPath,
        null,
        "Every chapter has at least one canonical verse identity.",
        current.line,
        current.identity.bookCode,
        current.identity.chapter,
      );
    }
    const emptyIds = verseIds.filter((verse) => current!.verses.get(verse) === "");
    for (const verse of emptyIds) {
      emptyVerses.push({
        bookCode: current.identity.bookCode,
        chapter: current.identity.chapter,
        verse,
      });
    }
    chapters.push(Object.freeze({
      bookCode: current.identity.bookCode,
      chapter: current.identity.chapter,
      lastVerse: verseIds.at(-1) ?? 0,
      verseIdentities: Object.freeze(verseIds),
      emptyVerseIdentities: Object.freeze(emptyIds),
    }));
    totalVerses += verseIds.length;
    current = null;
  };

  for (let index = 0; index < lines.length; index += 1) {
    const lineNumber = index + 1;
    const line = lines[index]!.trimEnd();
    const header = /^CHAPTER\s+(\d+)\s*[-–—]\s*(.+)$/iu.exec(line.trim());
    if (header) {
      finishChapter();
      const identity = passageIdentity(header[2]!);
      if (!identity) {
        addError(
          diagnostics,
          "SCRIPTURE_CHAPTER_HEADER_INVALID",
          "Scripture chapter header does not identify a supported book and chapter.",
          witness.corpusPath,
          header[2]!,
          "Each CHAPTER header has a canonical Genesis, Exodus or Leviticus identity.",
          lineNumber,
        );
        continue;
      }
      const number = Number(header[1]);
      if (number !== globalChapterNumber(identity)) {
        addError(
          diagnostics,
          "SCRIPTURE_CHAPTER_ORDER_INVALID",
          "Scripture global chapter number disagrees with its canonical identity.",
          witness.corpusPath,
          String(number),
          `Global chapter number is ${globalChapterNumber(identity)}.`,
          lineNumber,
          identity.bookCode,
          identity.chapter,
        );
      }
      current = { identity, globalNumber: number, line: lineNumber, verses: new Map() };
      continue;
    }
    if (!current || !line.trim()) continue;
    const verse = /^([1-9]\d*)(?:[ \t]+(.*))?$/u.exec(line);
    if (!verse) continue;
    const verseNumber = Number(verse[1]);
    if (!Number.isSafeInteger(verseNumber) || current.verses.has(verseNumber)) {
      addError(
        diagnostics,
        "SCRIPTURE_VERSE_IDENTITY_INVALID",
        "Scripture corpus contains a duplicate or invalid verse identity.",
        witness.corpusPath,
        verse[1]!,
        "Verse identities are unique positive safe integers per chapter.",
        lineNumber,
        current.identity.bookCode,
        current.identity.chapter,
      );
      continue;
    }
    current.verses.set(verseNumber, verse[2] ?? "");
  }
  finishChapter();

  const expectedOrder = FINGERPRINT_IMPORT_BOOKS.flatMap((book) =>
    Array.from({ length: book.chapterCount }, (_, index) => `${book.bookCode}.${index + 1}`),
  );
  const actualOrder = chapters.map((entry) => `${entry.bookCode}.${entry.chapter}`);
  if (
    actualOrder.length !== expectedOrder.length ||
    actualOrder.some((key, index) => key !== expectedOrder[index])
  ) {
    diagnostics.push(fingerprintImportDiagnostic(
      "SCRIPTURE_CHAPTER_COVERAGE_INVALID",
      "ERROR",
      "Scripture corpus does not contain the exact ordered 117-chapter scope.",
      { file: witness.corpusPath, actualValue: `${actualOrder.length} chapters`, expectedRule: "Genesis 1–50, Exodus 1–40, Leviticus 1–27 in order." },
    ));
  }
  diagnostics.push(...validationDiagnostic(
    input.validationEvidence,
    bytes,
    chapters.length,
    totalVerses,
    actualSha256,
    witness.corpusSha256,
    witness.validationPath,
  ));

  return Object.freeze({
    sha256: actualSha256,
    byteLength: bytes.byteLength,
    chapters: Object.freeze(chapters),
    totalVerses,
    emptyVerses: Object.freeze(emptyVerses),
    diagnostics: Object.freeze(diagnostics),
  });
}

export function scriptureChapter(
  index: FingerprintScriptureChapterIndex,
  bookCode: FingerprintImportBookCode,
  chapter: number,
): FingerprintScriptureChapter | undefined {
  return index.chapters.find((entry) => entry.bookCode === bookCode && entry.chapter === chapter);
}
