import type { FingerprintJson } from "../FingerprintPersistence.js";
import { fingerprintJson } from "../fingerprintPersistenceValidation.js";
import { CANONICAL_BOOKS } from "../../scripture/standardBookStructure.js";
import { parsePreparationSourceRange, resolvePreparationBookCode } from "./fingerprintSourceRange.js";
import {
  canonicalChapter, chapterKey, failPreparation, snapshotPreparation,
  type NormalizedFingerprintChapter, type ParserProfile, type SelectedPreparationSource,
} from "./fingerprintPreparationTypes.js";
import type { GrokParseResult } from "./grokProvisioningParser.js";

export const GROK_CHINESE_BOOK_ALIASES: Readonly<Record<string, string>> = Object.freeze({
  约书亚记: "Josh", 士师记: "Judg", 路得记: "Ruth", 撒母耳记上: "1Sam", 撒母耳记下: "2Sam",
  列王记上: "1Kgs", 列王记下: "2Kgs", 历代记上: "1Chr", 历代记下: "2Chr", 以斯拉: "Ezra", 尼希米: "Neh", 以斯贴: "Esth",
  约伯记: "Job", 诗篇: "Ps", 箴言书: "Prov", 传道书: "Eccl", 雅歌: "Song",
  以赛亚书: "Isa", 耶利米书: "Jer", 耶利米哀歌: "Lam", 以西结书: "Ezek", 但以理书: "Dan", 何西阿书: "Hos",
  约珥书: "Joel", 阿摩司书: "Amos", 俄巴底亚书: "Obad", 约拿书: "Jonah", 弥迦书: "Mic", 那鸿书: "Nah",
  哈巴谷书: "Hab", 西番雅书: "Zeph", 哈该书: "Hag", 撒迦利亚书: "Zech", 玛拉基书: "Mal",
  马太福音: "Matt", 马可福音: "Mark", 路加福音: "Luke", 约翰福音: "John", 使徒行传: "Acts", 罗马书: "Rom",
  哥林多前书: "1Cor", 哥林多后书: "2Cor", 加拉太书: "Gal", 以弗所书: "Eph", 腓立比书: "Phil", 歌罗西书: "Col",
  贴撒罗尼迦前书: "1Thess", 贴撒罗尼迦后书: "2Thess", 提摩太前书: "1Tim", 提摩太后书: "2Tim", 提多书: "Titus",
  腓利门书: "Phlm", 希伯来书: "Heb", 雅各书: "Jas", 彼得前书: "1Pet", 彼得后书: "2Pet",
  约翰一书: "1John", 约翰二书: "2John", 约翰三书: "3John", 犹大书: "Jude", 启示录: "Rev",
});

export const GROK_PARSER_PROFILE: ParserProfile = Object.freeze({
  family: "V05", version: 1, ordinalMode: "PROJECT_LOCAL", bookAliases: GROK_CHINESE_BOOK_ALIASES,
});

export interface GrokNormalizationInput {
  readonly projectId: string;
  readonly workCode: string;
  readonly source: SelectedPreparationSource;
}

const NO_ALIAS_PROFILE: ParserProfile = Object.freeze({ ...GROK_PARSER_PROFILE, bookAliases: Object.freeze({}) });

// Stored ranges use canonical English titles so profile-free consumers (UI structure projection) can parse them;
// the authored text is retained in Step provenance.
function canonicalSourceRange(range: ReturnType<typeof parsePreparationSourceRange>): string {
  const title = CANONICAL_BOOKS.find((book) => book.osisId === range.bookCode)!.title;
  const text = `${title} ${range.chapter}:${range.startVerse}${range.endVerse > range.startVerse ? `-${range.endVerse}` : ""}`;
  const back = parsePreparationSourceRange(text, NO_ALIAS_PROFILE);
  if (back.bookCode !== range.bookCode || back.chapter !== range.chapter ||
      back.startVerse !== range.startVerse || back.endVerse !== range.endVerse) {
    failPreparation("SCRIPTURE_RANGE_INVALID", "Canonical Step range does not round-trip.");
  }
  return text;
}

// Chapter and Step content is carried verbatim; only parsed/validated structure is added.
export function normalizeGrokProvisioning(
  parsed: GrokParseResult, input: GrokNormalizationInput,
): readonly NormalizedFingerprintChapter[] {
  if (!parsed.valid) {
    failPreparation("PARSER_REQUIRED_FIELD_INVALID", "Only a valid Grok parse result can be normalized.", {
      projectId: input.projectId, workCode: input.workCode, source: input.source.sourceId,
    });
  }
  const seen = new Set<string>();
  const chapters = parsed.chapters.map((chapter): NormalizedFingerprintChapter => {
    const context = {
      projectId: input.projectId, workCode: input.workCode, source: input.source.sourceId,
      passage: chapter.passage, line: chapter.headingLine,
    };
    const bookCode = resolvePreparationBookCode(chapter.englishBookName, GROK_PARSER_PROFILE);
    if (!bookCode) failPreparation("PARSER_REQUIRED_FIELD_INVALID", "PASSAGE book is not canonical.", { ...context, field: "PASSAGE" });
    const coordinate = { bookCode, chapter: chapter.chapterNumber };
    canonicalChapter(coordinate);
    const key = chapterKey(coordinate);
    if (seen.has(key)) failPreparation("CHAPTER_DUPLICATE", `Chapter ${key} is repeated.`, context);
    seen.add(key);
    const range = chapter.passageRange;
    const passageBook = range && resolvePreparationBookCode(range.bookName, GROK_PARSER_PROFILE);
    if (!range || passageBook !== bookCode) {
      failPreparation("PARSER_REQUIRED_FIELD_INVALID", "PASSAGE parenthetical book differs from its English book.", { ...context, field: "PASSAGE" });
    }
    const steps = chapter.steps.map((step, index) => {
      const parsedRange = parsePreparationSourceRange(step.sourceRange, GROK_PARSER_PROFILE);
      if (parsedRange.bookCode !== bookCode || parsedRange.chapter !== chapter.chapterNumber) {
        failPreparation("SCRIPTURE_RANGE_INVALID", `Step ${step.label} names another chapter.`, { ...context, line: step.lineStart, field: "sourceRange" });
      }
      const canonicalRange = canonicalSourceRange(parsedRange);
      return {
        stepLabel: step.label, stepOrder: index + 1, sourceRange: canonicalRange, sourceSummary: step.sourceSummary,
        actorObservation: step.actorRole, actionObservation: step.action, targetObservation: step.target,
        resultingStateObservation: step.stateChange, relationOrderObservation: step.relationToPrevious,
        generatorSelfCheck: step.boundedFidelityCheck.raw,
        parsedStepSpan: { lineStart: step.lineStart, lineEnd: step.lineEnd },
        provenance: fingerprintJson({
          authoredSourceRange: step.sourceRange,
          boundedFidelityCheckStatus: step.boundedFidelityCheck.status,
          boundedFidelityCheckExplanation: step.boundedFidelityCheck.explanation,
          labelSuffix: step.labelSuffix,
          unrecognizedFields: step.unrecognizedFields.map((field) => ({ name: field.name, value: field.value })),
        }) as FingerprintJson,
      };
    });
    const span = { lineStart: chapter.lineStart, lineEnd: chapter.lineEnd };
    return {
      ...coordinate, workCode: input.workCode, projectId: input.projectId, source: input.source,
      parserProfile: GROK_PARSER_PROFILE, inventorySelectedSpan: span, parsedChapterSpan: span,
      status: "COMPLETED", summary: chapter.summary, steps,
      pressureAssessment: {
        multiActionPressure: "NOT_ASSESSED", multiParticipantPressure: "NOT_ASSESSED", granularityPressure: "NOT_ASSESSED",
      },
      provenance: fingerprintJson({
        artifactVersion: parsed.artifactVersion, projectLocalOrdinal: chapter.ordinal,
        passage: chapter.passage, headingChinese: chapter.headingChinese,
        majorMovementsIdentified: chapter.majorMovementsIdentified,
        majorMovementsRepresented: chapter.majorMovementsRepresented,
        movementMappingNote: chapter.movementMappingNote,
        correctionV05R: parsed.corrections.map((correction) => correction.text),
        unrecognizedFields: chapter.unrecognizedFields.map((field) => ({ name: field.name, value: field.value })),
      }) as FingerprintJson,
    };
  });
  return snapshotPreparation(chapters);
}
