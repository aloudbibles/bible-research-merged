import {
  FINGERPRINT_IMPORT_FORMAT,
  FINGERPRINT_IMPORT_PARSER_NAME,
  FINGERPRINT_IMPORT_PARSER_VERSION,
  FINGERPRINT_IMPORT_VERSION,
  fingerprintImportDiagnostic,
  type FingerprintImportDiagnostic,
  type FingerprintImportBookCode,
  type FingerprintImportSourceBytes,
  type FingerprintImportSha256,
  type FingerprintImportValidationSummary,
  type FingerprintInputAnomaly,
  type FingerprintParsedChapter,
  type FingerprintParsedField,
  type FingerprintParsedSource,
  type FingerprintParsedStep,
  type FingerprintPrepareResult,
  type FingerprintPreparedChapter,
  type FingerprintPreparedImport,
  type FingerprintPreparedSourceFile,
  type FingerprintScriptureChapterIndex,
  type FingerprintScriptureInput,
  type FingerprintSourceSelectionManifest,
} from "./fingerprintImportTypes.js";
import { parseFingerprintTxt } from "./parseFingerprintTxt.js";
import { scriptureChapter, buildScriptureChapterIndex } from "./scriptureChapterIndex.js";
import { canonicalChapterLabel, parseFingerprintSourceRange } from "./sourceRange.js";
import { expectedChapterKeys, sourceSelectionForChapter, validateSourceSelectionManifest } from "./sourceSelectionManifest.js";
import { validatePreparedFingerprintImport } from "./validatePreparedFingerprintImport.js";

export interface PrepareFingerprintImportInput {
  readonly manifest: FingerprintSourceSelectionManifest;
  readonly sources: readonly FingerprintImportSourceBytes[];
  readonly scripture: FingerprintScriptureInput;
  readonly sha256: FingerprintImportSha256;
}

function fileName(path: string): string {
  return path.split(/[\\/]/u).at(-1) ?? path;
}

function fieldValue(step: FingerprintParsedStep, name: string): string {
  return step.requiredFields[name]?.normalizedValue ?? "";
}

function sourceMap(
  input: readonly FingerprintImportSourceBytes[],
  diagnostics: FingerprintImportDiagnostic[],
): ReadonlyMap<string, FingerprintImportSourceBytes> {
  const result = new Map<string, FingerprintImportSourceBytes>();
  for (const source of input) {
    if (result.has(source.sourceId)) {
      diagnostics.push(fingerprintImportDiagnostic(
        "SOURCE_INPUT_DUPLICATE",
        "ERROR",
        `Source bytes for ${source.sourceId} were supplied more than once.`,
        { sourceId: source.sourceId, file: source.path, expectedRule: "Each manifest sourceId has at most one byte input." },
      ));
      continue;
    }
    result.set(source.sourceId, source);
  }
  return result;
}

function parsedChapterMap(
  source: FingerprintParsedSource,
  manifestSource: FingerprintSourceSelectionManifest["sources"][number],
  diagnostics: FingerprintImportDiagnostic[],
): ReadonlyMap<string, FingerprintParsedChapter> {
  const selectedKeys = new Set<string>();
  for (const range of manifestSource.include) {
    for (let chapter = range.startChapter; chapter <= range.endChapter; chapter += 1) {
      selectedKeys.add(`${range.bookCode}.${chapter}`);
    }
  }
  const chapters = new Map<string, FingerprintParsedChapter>();
  const duplicateKeys = new Set<string>();
  for (const chapter of source.chapters) {
    if (chapter.bookCode === null || chapter.chapter === null) continue;
    const key = `${chapter.bookCode}.${chapter.chapter}`;
    if (!selectedKeys.has(key)) continue;
    if (chapters.has(key)) {
      duplicateKeys.add(key);
      diagnostics.push(fingerprintImportDiagnostic(
        "CHAPTER_DUPLICATE",
        "ERROR",
        `Selected chapter ${key} occurs more than once in its source.`,
        {
          sourceId: manifestSource.sourceId,
          file: source.file,
          line: chapter.startLine,
          bookCode: chapter.bookCode,
          chapter: chapter.chapter,
          expectedRule: "Each selected chapter appears once in its manifest-selected source.",
        },
      ));
    } else {
      chapters.set(key, chapter);
    }
  }
  for (const key of duplicateKeys) chapters.delete(key);
  return chapters;
}

function preparedStep(
  step: FingerprintParsedStep,
  parsedSource: FingerprintParsedSource,
): FingerprintPreparedChapter["revision"]["steps"][number] {
  const sourceRange = fieldValue(step, "sourceRange");
  const range = parseFingerprintSourceRange(sourceRange);
  const selfCheck = fieldValue(step, "BOUNDED_FIDELITY_CHECK");
  return Object.freeze({
    stepLabel: step.label,
    stepOrder: Number(step.label.slice(1)),
    sourceRange,
    canonicalRange: range ? Object.freeze({
      startVerse: range.startVerse,
      endVerse: range.endVerse,
    }) : null,
    sourceSummary: fieldValue(step, "sourceSummary"),
    actorObservation: fieldValue(step, "actorRole"),
    actionObservation: fieldValue(step, "action"),
    targetObservation: fieldValue(step, "target"),
    resultingStateObservation: fieldValue(step, "stateChange"),
    relationOrderObservation: fieldValue(step, "relationToPrevious"),
    generatorSelfCheck: selfCheck,
    extension: Object.freeze({
      generatorSelfCheck: selfCheck,
      unrecognizedFields: step.unrecognizedFields,
    }),
    source: Object.freeze({
      file: parsedSource.file,
      fileSha256: parsedSource.sha256,
      lineStart: step.startLine,
      lineEnd: step.endLine,
    }),
  });
}

function preparedChapter(
  chapter: FingerprintParsedChapter,
  source: FingerprintSourceSelectionManifest["sources"][number],
  parsedSource: FingerprintParsedSource,
  scripture: FingerprintScriptureChapterIndex,
): FingerprintPreparedChapter | null {
  if (chapter.bookCode === null || chapter.chapter === null) return null;
  const scriptureChapterEntry = scriptureChapter(scripture, chapter.bookCode, chapter.chapter);
  if (!scriptureChapterEntry) return null;
  const summary = chapter.summaryField?.normalizedValue ?? "";
  const passage = Object.freeze({
    bookCode: chapter.bookCode,
    startChapter: chapter.chapter,
    startVerse: 1 as const,
    endChapter: chapter.chapter,
    endVerse: scriptureChapterEntry.lastVerse,
    canonicalLabel: `${canonicalChapterLabel(chapter.bookCode, chapter.chapter)}.1-${canonicalChapterLabel(chapter.bookCode, chapter.chapter)}.${scriptureChapterEntry.lastVerse}`,
  });
  const sourceIdPart = source.sourceId.toLowerCase().replace(/[^a-z0-9._-]/gu, "-");
  return Object.freeze({
    passage,
    artifact: Object.freeze({
      artifactType: "PASSAGE_FINGERPRINT",
      artifactKey: `brm.fp.provisioning.${sourceIdPart}.${chapter.bookCode.toLowerCase()}.${String(chapter.chapter).padStart(3, "0")}`,
    }),
    revision: Object.freeze({
      generatorType: "AI",
      generatorIdentity: source.generatorIdentity,
      generationMethod: "FP_EFFICIENT_EXTRACTION",
      generationStatus: chapter.statusField?.normalizedValue ?? "",
      chapterSummary: summary,
      qcState: source.qcState,
      steps: Object.freeze(chapter.steps.map((step) => preparedStep(step, parsedSource))),
    }),
    source: Object.freeze({
      sourceId: source.sourceId,
      fileName: fileName(source.path),
      fileSha256: parsedSource.sha256,
      sourceChapterLineStart: chapter.startLine,
      sourceChapterLineEnd: chapter.endLine,
    }),
  });
}

function anomaliesFor(
  scripture: FingerprintScriptureChapterIndex,
): readonly FingerprintInputAnomaly[] {
  return Object.freeze(scripture.emptyVerses.map((verse) => Object.freeze({
    type: "EMPTY_SCRIPTURE_TEXT",
    bookCode: verse.bookCode,
    chapter: verse.chapter,
    verse: verse.verse,
    source: "SUPPLIED_CUVS_CORPUS",
  })));
}

function summaryFromDiagnostics(
  diagnostics: readonly FingerprintImportDiagnostic[],
  selectedChapters: number,
  uniqueChapters: number,
): FingerprintImportValidationSummary {
  const count = (code: string) => diagnostics.filter((entry) => entry.code === code).length;
  return Object.freeze({
    selectedChapters,
    uniqueChapters,
    missingChapters: count("CHAPTER_MISSING"),
    duplicateChapters: count("CHAPTER_DUPLICATE"),
    duplicateSelections: count("SOURCE_SELECTION_OVERLAP"),
    invalidStatuses: count("STATUS_NOT_COMPLETED"),
    invalidStepSequences: count("STEP_SEQUENCE_INVALID"),
    missingRequiredFields: count("REQUIRED_FIELD_MISSING") + count("CHAPTER_FIELD_MISSING"),
    duplicateRequiredFields: count("REQUIRED_FIELD_DUPLICATE") + count("CHAPTER_FIELD_DUPLICATE"),
    invalidSourceRanges: count("SOURCE_RANGE_INVALID") + count("RANGE_ORDER_INVALID"),
    coverageGaps: count("COVERAGE_GAP"),
    coverageOverlaps: count("COVERAGE_OVERLAP"),
    sourceHashMismatches: count("SOURCE_HASH_MISMATCH") + count("SCRIPTURE_HASH_MISMATCH"),
    preparedPackageErrors: diagnostics.filter((entry) => entry.severity === "ERROR").length,
    parserWarnings: diagnostics.filter((entry) => entry.severity === "WARNING").length,
    databaseWritesPerformed: 0,
  });
}

function summaryText(summary: FingerprintImportValidationSummary, status: "VALID" | "REJECTED"): string {
  return [
    "FP-PROVISIONING-01 BRM FINGERPRINT IMPORT DRY-RUN SUMMARY V1",
    `prepared import status: ${status}`,
    `selected chapters: ${summary.selectedChapters}`,
    `unique chapters: ${summary.uniqueChapters}`,
    `missing chapters: ${summary.missingChapters}`,
    `duplicate chapters: ${summary.duplicateChapters}`,
    `duplicate selections: ${summary.duplicateSelections}`,
    `invalid statuses: ${summary.invalidStatuses}`,
    `invalid Step sequences: ${summary.invalidStepSequences}`,
    `missing required fields: ${summary.missingRequiredFields}`,
    `duplicate required fields: ${summary.duplicateRequiredFields}`,
    `invalid sourceRanges: ${summary.invalidSourceRanges}`,
    `coverage gaps: ${summary.coverageGaps}`,
    `unexpected overlaps: ${summary.coverageOverlaps}`,
    `source hash mismatches: ${summary.sourceHashMismatches}`,
    `prepared package errors: ${summary.preparedPackageErrors}`,
    `parser warnings: ${summary.parserWarnings}`,
    "generator self-checks: preserved as provenance only; not independent review",
    `database writes performed: ${summary.databaseWritesPerformed}`,
    "",
  ].join("\n");
}

function buildSelectedChapterMap(
  manifest: FingerprintSourceSelectionManifest,
  parsedBySource: ReadonlyMap<string, FingerprintParsedSource>,
  diagnostics: FingerprintImportDiagnostic[],
): ReadonlyMap<string, {
  readonly chapter: FingerprintParsedChapter;
  readonly source: FingerprintSourceSelectionManifest["sources"][number];
  readonly parsedSource: FingerprintParsedSource;
}> {
  const selections = sourceSelectionForChapter(manifest);
  const result = new Map<string, {
    chapter: FingerprintParsedChapter;
    source: FingerprintSourceSelectionManifest["sources"][number];
    parsedSource: FingerprintParsedSource;
  }>();
  for (const key of expectedChapterKeys()) {
    const selectedSource = selections.get(key);
    if (!selectedSource) continue;
    const parsedSource = parsedBySource.get(selectedSource.sourceId);
    if (!parsedSource) {
      diagnostics.push(fingerprintImportDiagnostic(
        "CHAPTER_MISSING",
        "ERROR",
        `Selected chapter ${key} cannot be read because its source is unavailable or hash-mismatched.`,
        {
          sourceId: selectedSource.sourceId,
          file: selectedSource.path,
          bookCode: key.split(".")[0] as FingerprintImportBookCode,
          chapter: Number(key.split(".")[1]),
          expectedRule: "A verified manifest-selected source contains this selected chapter.",
        },
      ));
      continue;
    }
    const sourceChapters = parsedChapterMap(parsedSource, selectedSource, diagnostics);
    const chapter = sourceChapters.get(key);
    if (!chapter) {
      diagnostics.push(fingerprintImportDiagnostic(
        "CHAPTER_MISSING",
        "ERROR",
        `Manifest-selected source does not contain selected chapter ${key}.`,
        {
          sourceId: selectedSource.sourceId,
          file: selectedSource.path,
          bookCode: key.split(".")[0] as FingerprintImportBookCode,
          chapter: Number(key.split(".")[1]),
          expectedRule: "Every manifest-selected chapter occurs exactly once in its selected source artifact.",
        },
      ));
      continue;
    }
    result.set(key, { chapter, source: selectedSource, parsedSource });
  }
  return result;
}

export async function prepareFingerprintImport(
  input: PrepareFingerprintImportInput,
): Promise<FingerprintPrepareResult> {
  const manifestResult = validateSourceSelectionManifest(input.manifest);
  if (!manifestResult.manifest) {
    throw new Error(manifestResult.diagnostics.map((entry) => entry.message).join("\n"));
  }
  const manifest = manifestResult.manifest;
  const allDiagnostics: FingerprintImportDiagnostic[] = [];
  const supplied = sourceMap(input.sources, allDiagnostics);
  const manifestSourceIds = new Set(manifest.sources.map((source) => source.sourceId));
  for (const suppliedSource of supplied.values()) {
    if (!manifestSourceIds.has(suppliedSource.sourceId)) {
      allDiagnostics.push(fingerprintImportDiagnostic(
        "UNLISTED_SOURCE_INPUT",
        "ERROR",
        `Source bytes for unlisted source ${suppliedSource.sourceId} were supplied.`,
        {
          sourceId: suppliedSource.sourceId,
          file: suppliedSource.path,
          expectedRule: "Only source files explicitly selected by the manifest may be supplied or parsed.",
        },
      ));
    }
  }
  const sourceFiles: FingerprintPreparedSourceFile[] = [];
  const parsedBySource = new Map<string, FingerprintParsedSource>();
  for (const source of manifest.sources) {
    const sourceInput = supplied.get(source.sourceId);
    if (!sourceInput || sourceInput.bytes === null) {
      allDiagnostics.push(fingerprintImportDiagnostic(
        "SOURCE_FILE_MISSING",
        "ERROR",
        `Manifest-selected source ${source.sourceId} is missing.`,
        {
          sourceId: source.sourceId,
          file: source.path,
          expectedRule: "Read this exact manifest-relative source path; do not substitute another file.",
        },
      ));
      sourceFiles.push(Object.freeze({
        sourceId: source.sourceId,
        path: source.path,
        expectedSha256: source.sha256,
        actualSha256: null,
        byteLength: null,
        selectedChapterRanges: source.include,
        generatorIdentity: source.generatorIdentity,
        artifactClass: source.artifactClass,
        qcState: source.qcState,
        hashMatch: false,
      }));
      continue;
    }
    if (sourceInput.path !== source.path) {
      allDiagnostics.push(fingerprintImportDiagnostic(
        "SOURCE_PATH_MISMATCH",
        "ERROR",
        `Source ${source.sourceId} was supplied from a path other than its manifest path.`,
        {
          sourceId: source.sourceId,
          file: sourceInput.path,
          actualValue: sourceInput.path,
          expectedRule: `Use exactly the manifest-relative path ${source.path}.`,
        },
      ));
      sourceFiles.push(Object.freeze({
        sourceId: source.sourceId,
        path: source.path,
        expectedSha256: source.sha256,
        actualSha256: null,
        byteLength: null,
        selectedChapterRanges: source.include,
        generatorIdentity: source.generatorIdentity,
        artifactClass: source.artifactClass,
        qcState: source.qcState,
        hashMatch: false,
      }));
      continue;
    }
    const actualSha256 = await input.sha256(sourceInput.bytes);
    const hashMatch = actualSha256 === source.sha256;
    sourceFiles.push(Object.freeze({
      sourceId: source.sourceId,
      path: source.path,
      expectedSha256: source.sha256,
      actualSha256,
      byteLength: sourceInput.bytes.byteLength,
      selectedChapterRanges: source.include,
      generatorIdentity: source.generatorIdentity,
      artifactClass: source.artifactClass,
      qcState: source.qcState,
      hashMatch,
    }));
    if (!hashMatch) {
      allDiagnostics.push(fingerprintImportDiagnostic(
        "SOURCE_HASH_MISMATCH",
        "ERROR",
        `Source ${source.sourceId} does not match its manifest SHA-256.`,
        {
          sourceId: source.sourceId,
          file: source.path,
          actualValue: actualSha256,
          expectedRule: `SHA-256 equals ${source.sha256}; source bytes are never normalized before hashing.`,
        },
      ));
      continue;
    }
    const parsed = parseFingerprintTxt({
      sourceId: source.sourceId,
      path: source.path,
      bytes: sourceInput.bytes,
    });
    const parsedWithHash = Object.freeze({ ...parsed, sha256: actualSha256 });
    parsedBySource.set(source.sourceId, parsedWithHash);
    allDiagnostics.push(...parsedWithHash.diagnostics);
  }
  const selected = buildSelectedChapterMap(manifest, parsedBySource, allDiagnostics);

  const scripture = await buildScriptureChapterIndex(input.scripture, manifest.scriptureWitness, input.sha256);
  allDiagnostics.push(...scripture.diagnostics);
  const anomalies = anomaliesFor(scripture);
  for (const anomaly of anomalies) {
    allDiagnostics.push(fingerprintImportDiagnostic(
      "EMPTY_SCRIPTURE_TEXT",
      "WARNING",
      `Supplied Scripture verse ${anomaly.bookCode}.${anomaly.chapter}.${anomaly.verse} has an empty text value; its verse identity is retained.`,
      {
        file: manifest.scriptureWitness.corpusPath,
        bookCode: anomaly.bookCode,
        chapter: anomaly.chapter,
        actualValue: "",
        expectedRule: "Empty Scripture text remains a canonical verse identity and participates in coverage.",
      },
    ));
  }

  const candidates: FingerprintPreparedChapter[] = [];
  for (const key of expectedChapterKeys()) {
    const selectedChapter = selected.get(key);
    if (!selectedChapter) continue;
    const value = preparedChapter(
      selectedChapter.chapter,
      selectedChapter.source,
      selectedChapter.parsedSource,
      scripture,
    );
    if (!value) {
      allDiagnostics.push(fingerprintImportDiagnostic(
        "SCRIPTURE_CHAPTER_MISSING",
        "ERROR",
        `Authoritative Scripture index has no chapter ${key}.`,
        {
          sourceId: selectedChapter.source.sourceId,
          file: manifest.scriptureWitness.corpusPath,
          bookCode: selectedChapter.chapter.bookCode,
          chapter: selectedChapter.chapter.chapter,
          expectedRule: "Prepared passage bounds come from the supplied validated Scripture corpus.",
        },
      ));
      continue;
    }
    candidates.push(value);
    for (const step of selectedChapter.chapter.steps) {
      allDiagnostics.push(fingerprintImportDiagnostic(
        "GENERATOR_SELF_CHECK_ONLY",
        "INFO",
        "BOUNDED_FIDELITY_CHECK is retained as generator self-check text, not independent review evidence.",
        {
          sourceId: selectedChapter.source.sourceId,
          file: selectedChapter.parsedSource.file,
          line: step.requiredFields.BOUNDED_FIDELITY_CHECK?.line ?? step.startLine,
          bookCode: selectedChapter.chapter.bookCode,
          chapter: selectedChapter.chapter.chapter,
          stepLabel: step.label,
          field: "BOUNDED_FIDELITY_CHECK",
          actualValue: fieldValue(step, "BOUNDED_FIDELITY_CHECK"),
          expectedRule: "Preserve exact text without promoting it to an independent QC decision.",
        },
      ));
    }
  }

  const orderedCandidates = candidates;
  const errorsBeforeValidation = allDiagnostics.some((entry) => entry.severity === "ERROR");
  const candidatePackage: FingerprintPreparedImport = Object.freeze({
    format: FINGERPRINT_IMPORT_FORMAT,
    version: FINGERPRINT_IMPORT_VERSION,
    parser: Object.freeze({
      name: FINGERPRINT_IMPORT_PARSER_NAME,
      version: FINGERPRINT_IMPORT_PARSER_VERSION,
    }),
    project: manifest.project,
    scope: Object.freeze({
      firstPassage: manifest.expectedScope.firstPassage,
      lastPassage: manifest.expectedScope.lastPassage,
      chapterCount: manifest.expectedScope.chapterCount,
    }),
    witness: Object.freeze({
      workCode: manifest.scriptureWitness.workCode,
      languageCode: manifest.scriptureWitness.languageCode,
      sourceVersion: null,
      contentHash: scripture.sha256,
    }),
    status: errorsBeforeValidation ? "REJECTED" : "VALID",
    chapters: Object.freeze(orderedCandidates),
    inputAnomalies: anomalies,
    sourceFiles: Object.freeze(sourceFiles),
    validation: Object.freeze({
      errors: Object.freeze([]),
      warnings: Object.freeze([]),
    }),
  });
  const preparedDiagnostics = validatePreparedFingerprintImport(candidatePackage, manifest, scripture);
  allDiagnostics.push(...preparedDiagnostics);
  const errors = allDiagnostics.filter((entry) => entry.severity === "ERROR");
  const warnings = allDiagnostics.filter((entry) => entry.severity === "WARNING");
  const finalStatus = errors.length === 0 ? "VALID" : "REJECTED";
  const summary = summaryFromDiagnostics(
    allDiagnostics,
    manifest.expectedScope.chapterCount,
    new Set([...selected.keys()]).size,
  );
  const preparedImport: FingerprintPreparedImport = Object.freeze({
    ...candidatePackage,
    status: finalStatus,
    chapters: finalStatus === "VALID" ? Object.freeze(orderedCandidates) : Object.freeze([]),
    validation: Object.freeze({
      errors: Object.freeze(errors),
      warnings: Object.freeze(warnings),
    }),
  });
  const validationReport = Object.freeze({
    format: "BRMFingerprintParserValidation" as const,
    version: 1 as const,
    status: finalStatus,
    errors: Object.freeze(errors),
    warnings: Object.freeze(warnings),
    summary,
  });
  const sourcePreservationReport = Object.freeze({
    format: "BRMFingerprintSourcePreservation" as const,
    version: 1 as const,
    project: manifest.project,
    sources: Object.freeze(sourceFiles),
  });
  return Object.freeze({
    preparedImport,
    validationReport,
    sourcePreservationReport,
    summaryText: summaryText(summary, finalStatus),
  });
}
