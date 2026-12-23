import {
  FINGERPRINT_IMPORT_BOOKS,
  FINGERPRINT_IMPORT_FORMAT,
  FINGERPRINT_IMPORT_PARSER_NAME,
  FINGERPRINT_IMPORT_PARSER_VERSION,
  FINGERPRINT_IMPORT_VERSION,
  fingerprintImportDiagnostic,
  type FingerprintImportDiagnostic,
  type FingerprintImportBookCode,
  type FingerprintPreparedChapter,
  type FingerprintPreparedImport,
  type FingerprintScriptureChapterIndex,
  type FingerprintSourceSelectionManifest,
} from "./fingerprintImportTypes.js";
import { expectedChapterKeys, sourceSelectionForChapter } from "./sourceSelectionManifest.js";
import { parseFingerprintSourceRange } from "./sourceRange.js";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function findScriptureChapter(
  scripture: FingerprintScriptureChapterIndex,
  bookCode: FingerprintImportBookCode,
  chapter: number,
) {
  return scripture.chapters.find((entry) => entry.bookCode === bookCode && entry.chapter === chapter);
}

function diagnostic(
  diagnostics: FingerprintImportDiagnostic[],
  code: string,
  message: string,
  context: Partial<Omit<FingerprintImportDiagnostic, "code" | "severity" | "message">> = {},
): void {
  diagnostics.push(fingerprintImportDiagnostic(code, "ERROR", message, context));
}

export function validatePreparedFingerprintImport(
  value: unknown,
  manifest: FingerprintSourceSelectionManifest,
  scripture: FingerprintScriptureChapterIndex,
): readonly FingerprintImportDiagnostic[] {
  const diagnostics: FingerprintImportDiagnostic[] = [];
  if (!isRecord(value)) {
    diagnostic(diagnostics, "PREPARED_PACKAGE_INVALID", "Prepared Import must be a plain object.", {
      expectedRule: "Prepared Import follows BRMFingerprintPreparedImport V1.",
    });
    return Object.freeze(diagnostics);
  }
  if (
    value.format !== FINGERPRINT_IMPORT_FORMAT ||
    value.version !== FINGERPRINT_IMPORT_VERSION ||
    !isRecord(value.parser) ||
    value.parser.name !== FINGERPRINT_IMPORT_PARSER_NAME ||
    value.parser.version !== FINGERPRINT_IMPORT_PARSER_VERSION ||
    value.project !== manifest.project
  ) {
    diagnostic(diagnostics, "PREPARED_PACKAGE_INVALID", "Prepared Import format, version, parser or project is unsupported.", {
      file: "prepared-import",
      expectedRule: "Format, parser identity/version and project match the accepted V1 contract.",
    });
    return Object.freeze(diagnostics);
  }
  if (
    !isRecord(value.scope) ||
    value.scope.firstPassage !== manifest.expectedScope.firstPassage ||
    value.scope.lastPassage !== manifest.expectedScope.lastPassage ||
    value.scope.chapterCount !== manifest.expectedScope.chapterCount
  ) {
    diagnostic(diagnostics, "PREPARED_SCOPE_INVALID", "Prepared Import scope differs from the source-selection manifest.", {
      file: "prepared-import",
      expectedRule: "Scope is the manifest-selected canonical 117-chapter order.",
    });
    return Object.freeze(diagnostics);
  }
  if (
    !isRecord(value.witness) ||
    value.witness.workCode !== manifest.scriptureWitness.workCode ||
    value.witness.languageCode !== manifest.scriptureWitness.languageCode ||
    value.witness.contentHash !== scripture.sha256 ||
    value.witness.sourceVersion !== null
  ) {
    diagnostic(diagnostics, "PREPARED_WITNESS_INVALID", "Prepared Import witness does not match the verified Scripture corpus.", {
      file: "prepared-import",
      field: "witness",
      expectedRule: "Witness identifies the manifest-selected work, language and verified corpus SHA-256.",
    });
  }
  if (!Array.isArray(value.chapters)) {
    diagnostic(diagnostics, "PREPARED_CHAPTERS_INVALID", "Prepared Import chapters must be an array.", {
      file: "prepared-import",
      field: "chapters",
      expectedRule: "Valid package includes exactly one chapter for every selected canonical passage.",
    });
    return Object.freeze(diagnostics);
  }

  const expected = expectedChapterKeys();
  const selectedSources = sourceSelectionForChapter(manifest);
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const rawChapter of value.chapters) {
    if (!isRecord(rawChapter) || !isRecord(rawChapter.passage) ||
        !isRecord(rawChapter.artifact) || !isRecord(rawChapter.revision) ||
        !isRecord(rawChapter.source)) {
      diagnostic(diagnostics, "PREPARED_CHAPTER_INVALID", "Prepared chapter is missing a required record.", {
        file: "prepared-import",
        field: "chapters",
        expectedRule: "Each chapter contains passage, artifact, revision and source records.",
      });
      continue;
    }
    const passage = rawChapter.passage;
    const bookCode = passage.bookCode;
    const chapterNumber = passage.startChapter;
    if (
      typeof bookCode !== "string" ||
      !FINGERPRINT_IMPORT_BOOKS.some((book) => book.bookCode === bookCode) ||
      typeof chapterNumber !== "number" ||
      !Number.isSafeInteger(chapterNumber)
    ) {
      diagnostic(diagnostics, "PREPARED_PASSAGE_INVALID", "Prepared passage has an invalid canonical identity.", {
        file: "prepared-import",
        actualValue: JSON.stringify({ bookCode, chapterNumber }),
        expectedRule: "Passage uses a supported canonical book code and positive chapter number.",
      });
      continue;
    }
    const typedBookCode = bookCode as FingerprintImportBookCode;
    const key = `${typedBookCode}.${chapterNumber}`;
    ordered.push(key);
    if (seen.has(key)) {
      diagnostic(diagnostics, "CHAPTER_DUPLICATE", `Prepared chapter ${key} appears more than once.`, {
        sourceId: isRecord(rawChapter.source) && typeof rawChapter.source.sourceId === "string"
          ? rawChapter.source.sourceId : null,
        file: isRecord(rawChapter.source) && typeof rawChapter.source.fileName === "string"
          ? rawChapter.source.fileName : null,
        bookCode: typedBookCode,
        chapter: chapterNumber,
        expectedRule: "Each selected chapter appears exactly once.",
      });
    }
    seen.add(key);
    const source = selectedSources.get(key);
    if (!source || rawChapter.source.sourceId !== source.sourceId ||
        rawChapter.source.fileSha256 !== source.sha256) {
      diagnostic(diagnostics, "PREPARED_SOURCE_SELECTION_MISMATCH", `Prepared chapter ${key} does not match its selected source.`, {
        sourceId: typeof rawChapter.source.sourceId === "string" ? rawChapter.source.sourceId : null,
        file: typeof rawChapter.source.fileName === "string" ? rawChapter.source.fileName : null,
        bookCode: typedBookCode,
        chapter: chapterNumber,
        expectedRule: "Prepared chapter source identity and hash match the manifest selection.",
      });
    }
    if (
      passage.startVerse !== 1 ||
      passage.endChapter !== chapterNumber ||
      typeof passage.endVerse !== "number" ||
      !Number.isSafeInteger(passage.endVerse) ||
      passage.canonicalLabel !== `${typedBookCode}.${chapterNumber}.1-${typedBookCode}.${chapterNumber}.${passage.endVerse}`
    ) {
      diagnostic(diagnostics, "PREPARED_PASSAGE_INVALID", `Prepared passage ${key} is not a canonical single-chapter range.`, {
        sourceId: source?.sourceId ?? null,
        file: rawChapter.source.fileName as string | null,
        bookCode: typedBookCode,
        chapter: chapterNumber,
        field: "passage",
        actualValue: JSON.stringify(passage),
        expectedRule: "Passage spans verse 1 through the authoritative final verse of this chapter.",
      });
    }
    if (rawChapter.artifact.artifactType !== "PASSAGE_FINGERPRINT" ||
        typeof rawChapter.artifact.artifactKey !== "string" ||
        !/\S/u.test(rawChapter.artifact.artifactKey)) {
      diagnostic(diagnostics, "PREPARED_ARTIFACT_INVALID", `Prepared chapter ${key} has an invalid Artifact identity.`, {
        sourceId: source?.sourceId ?? null,
        bookCode: typedBookCode,
        chapter: chapterNumber,
        field: "artifact",
        expectedRule: "Artifact has PASSAGE_FINGERPRINT type and a stable non-empty caller-supplied key.",
      });
    }
    const revision = rawChapter.revision;
    if (
      revision.generatorType !== "AI" ||
      revision.generatorIdentity !== source?.generatorIdentity ||
      revision.generationMethod !== "FP_EFFICIENT_EXTRACTION" ||
      revision.generationStatus !== "COMPLETED" ||
      typeof revision.chapterSummary !== "string" ||
      !/\S/u.test(revision.chapterSummary) ||
      revision.qcState !== source?.qcState ||
      !Array.isArray(revision.steps) ||
      revision.steps.length === 0
    ) {
      diagnostic(diagnostics, "PREPARED_REVISION_INVALID", `Prepared chapter ${key} has invalid generation metadata or Steps.`, {
        sourceId: source?.sourceId ?? null,
        bookCode: typedBookCode,
        chapter: chapterNumber,
        field: "revision",
        expectedRule: "Revision retains source generator/QC metadata and completed chapter content.",
      });
    }
    const scriptureChapter = findScriptureChapter(scripture, typedBookCode, chapterNumber);
    if (!scriptureChapter) {
      diagnostic(diagnostics, "SCRIPTURE_CHAPTER_MISSING", `No authoritative Scripture chapter exists for ${key}.`, {
        sourceId: source?.sourceId ?? null,
        bookCode: typedBookCode,
        chapter: chapterNumber,
        expectedRule: "Verse bounds are sourced from the validated supplied Scripture corpus.",
      });
      continue;
    }
    if (passage.endVerse !== scriptureChapter.lastVerse) {
      diagnostic(diagnostics, "PREPARED_PASSAGE_INVALID", `Prepared passage ${key} does not end at the authoritative final verse.`, {
        sourceId: source?.sourceId ?? null,
        bookCode: typedBookCode,
        chapter: chapterNumber,
        field: "passage.endVerse",
        actualValue: String(passage.endVerse),
        expectedRule: `endVerse is ${scriptureChapter.lastVerse}, from the supplied Scripture corpus.`,
      });
    }
    if (!Array.isArray(revision.steps)) continue;
    const covered = new Map<number, number>();
    let previousStart = 0;
    let previousEnd = 0;
    for (let index = 0; index < revision.steps.length; index += 1) {
      const step = revision.steps[index];
      if (!isRecord(step)) continue;
      const expectedLabel = `S${String(index + 1).padStart(2, "0")}`;
      const line = isRecord(step.source) && typeof step.source.lineStart === "number"
        ? step.source.lineStart : null;
      const stepLabel = typeof step.stepLabel === "string" ? step.stepLabel : null;
      if (
        step.stepLabel !== expectedLabel ||
        step.stepOrder !== index + 1 ||
        !isRecord(step.extension) ||
        step.extension.generatorSelfCheck !== step.generatorSelfCheck ||
        !Array.isArray(step.extension.unrecognizedFields)
      ) {
        diagnostic(diagnostics, "STEP_SEQUENCE_INVALID", `Prepared chapter ${key} has invalid Step sequence or extension.`, {
          sourceId: source?.sourceId ?? null,
          file: typeof rawChapter.source.fileName === "string" ? rawChapter.source.fileName : null,
          line,
          bookCode: typedBookCode,
          chapter: chapterNumber,
          stepLabel,
          field: "stepLabel",
          actualValue: stepLabel,
          expectedRule: "Prepared Steps are ordered contiguously from S01 and preserve self-check/unknown extensions.",
        });
      }
      if (
        Object.hasOwn(step, "selectedConceptCode") ||
        Object.hasOwn(step, "concept") ||
        Object.hasOwn(step, "conceptProposal") ||
        Object.hasOwn(step, "proposal") ||
        Object.hasOwn(step, "resolutions")
      ) {
        diagnostic(diagnostics, "CONCEPT_ADOPTION_FORBIDDEN", `Prepared Step ${stepLabel ?? ""} contains unauthorized Concept mapping.`, {
          sourceId: source?.sourceId ?? null,
          bookCode: typedBookCode,
          chapter: chapterNumber,
          stepLabel,
          expectedRule: "Prepared Import preserves observation-level data and does not create Concept/resolution records.",
        });
      }
      for (const field of [
        "sourceRange", "sourceSummary", "actorObservation", "actionObservation", "targetObservation",
        "resultingStateObservation", "relationOrderObservation", "generatorSelfCheck",
      ]) {
        if (typeof step[field] !== "string" || !/\S/u.test(step[field] as string)) {
          diagnostic(diagnostics, "REQUIRED_FIELD_MISSING", `Prepared Step ${stepLabel ?? ""} is missing ${field}.`, {
            sourceId: source?.sourceId ?? null,
            file: typeof rawChapter.source.fileName === "string" ? rawChapter.source.fileName : null,
            line,
            bookCode: typedBookCode,
            chapter: chapterNumber,
            stepLabel,
            field,
            expectedRule: "Required observation fields and BOUNDED_FIDELITY_CHECK are non-empty.",
          });
        }
        if (index === 0 && step.relationOrderObservation !== "START") {
          diagnostic(diagnostics, "STEP_SEQUENCE_INVALID", `Prepared chapter ${key} S01 must declare relationToPrevious START.`, {
            sourceId: source?.sourceId ?? null,
            file: typeof rawChapter.source.fileName === "string" ? rawChapter.source.fileName : null,
            line,
            bookCode: typedBookCode,
            chapter: chapterNumber,
            stepLabel,
            field: "relationOrderObservation",
            actualValue: typeof step.relationOrderObservation === "string" ? step.relationOrderObservation : null,
            expectedRule: "S01 relationToPrevious is exactly START; later values are preserved verbatim.",
          });
        }
      }
      if (typeof step.sourceRange !== "string") continue;
      const parsed = parseFingerprintSourceRange(step.sourceRange);
      if (!parsed || parsed.bookCode !== typedBookCode || parsed.chapter !== chapterNumber) {
        diagnostic(diagnostics, "SOURCE_RANGE_INVALID", `Step ${stepLabel ?? ""} sourceRange is invalid or outside ${key}.`, {
          sourceId: source?.sourceId ?? null,
          file: typeof rawChapter.source.fileName === "string" ? rawChapter.source.fileName : null,
          line,
          bookCode: typedBookCode,
          chapter: chapterNumber,
          stepLabel,
          field: "sourceRange",
          actualValue: step.sourceRange,
          expectedRule: `One inclusive same-chapter ${key} source range with positive in-bounds verse identities.`,
        });
        continue;
      }
      if (parsed.endVerse > scriptureChapter.lastVerse) {
        diagnostic(diagnostics, "SOURCE_RANGE_INVALID", `Step ${stepLabel ?? ""} exceeds the Scripture chapter's final verse.`, {
          sourceId: source?.sourceId ?? null,
          file: typeof rawChapter.source.fileName === "string" ? rawChapter.source.fileName : null,
          line,
          bookCode: typedBookCode,
          chapter: chapterNumber,
          stepLabel,
          field: "sourceRange",
          actualValue: step.sourceRange,
          expectedRule: `endVerse must not exceed ${scriptureChapter.lastVerse}.`,
        });
        continue;
      }
      if (
        parsed.startVerse < previousStart ||
        (parsed.startVerse === previousStart && parsed.endVerse < previousEnd)
      ) {
        diagnostic(diagnostics, "RANGE_ORDER_INVALID", `Step ${stepLabel ?? ""} sourceRange is not in Scripture order.`, {
          sourceId: source?.sourceId ?? null,
          file: typeof rawChapter.source.fileName === "string" ? rawChapter.source.fileName : null,
          line,
          bookCode: typedBookCode,
          chapter: chapterNumber,
          stepLabel,
          field: "sourceRange",
          actualValue: step.sourceRange,
          expectedRule: "Step ranges ascend by startVerse and endVerse in Scripture order.",
        });
      }
      previousStart = parsed.startVerse;
      previousEnd = parsed.endVerse;
      for (let verse = parsed.startVerse; verse <= parsed.endVerse; verse += 1) {
        covered.set(verse, (covered.get(verse) ?? 0) + 1);
      }
      if (
        !isRecord(step.canonicalRange) ||
        step.canonicalRange.startVerse !== parsed.startVerse ||
        step.canonicalRange.endVerse !== parsed.endVerse
      ) {
        diagnostic(diagnostics, "PREPARED_RANGE_PROJECTION_INVALID", `Step ${stepLabel ?? ""} canonical range differs from its source range.`, {
          sourceId: source?.sourceId ?? null,
          bookCode: typedBookCode,
          chapter: chapterNumber,
          stepLabel,
          field: "canonicalRange",
          expectedRule: "Canonical verse bounds exactly project the parsed sourceRange.",
        });
      }
    }
    for (const verse of scriptureChapter.verseIdentities) {
      const count = covered.get(verse) ?? 0;
      if (count === 0) {
        diagnostic(diagnostics, "COVERAGE_GAP", `Verse ${key}:${verse} is not covered by any selected Step.`, {
          sourceId: source?.sourceId ?? null,
          bookCode: typedBookCode,
          chapter: chapterNumber,
          actualValue: String(verse),
          expectedRule: "Selected Step ranges cover every authoritative Scripture verse identity exactly once.",
        });
      } else if (count > 1) {
        diagnostic(diagnostics, "COVERAGE_OVERLAP", `Verse ${key}:${verse} is covered by more than one Step.`, {
          sourceId: source?.sourceId ?? null,
          bookCode: typedBookCode,
          chapter: chapterNumber,
          actualValue: String(verse),
          expectedRule: "Selected Step ranges have no unexpected overlap.",
        });
      }
    }
  }
  for (const key of expected) {
    if (!seen.has(key)) {
      const [bookCode, chapter] = key.split(".");
      diagnostic(diagnostics, "CHAPTER_MISSING", `Prepared Import is missing selected chapter ${key}.`, {
        bookCode: bookCode as FingerprintImportBookCode,
        chapter: Number(chapter),
        expectedRule: "Valid Prepared Import contains all selected chapters exactly once.",
      });
    }
  }
  if (ordered.some((key, index) => key !== expected[index])) {
    diagnostic(diagnostics, "CHAPTER_ORDER_INVALID", "Prepared chapters are not in canonical Scripture order.", {
      file: "prepared-import",
      expectedRule: "Genesis 1–50, Exodus 1–40, Leviticus 1–27 in order.",
    });
  }
  return Object.freeze(diagnostics);
}

export function preparedChapter(
  value: FingerprintPreparedImport,
  bookCode: FingerprintImportBookCode,
  chapter: number,
): FingerprintPreparedChapter | undefined {
  return value.chapters.find((entry) =>
    entry.passage.bookCode === bookCode && entry.passage.startChapter === chapter,
  );
}
