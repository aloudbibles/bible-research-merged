export const FINGERPRINT_IMPORT_PARSER_NAME = "brm-fingerprint-txt-parser";
export const FINGERPRINT_IMPORT_PARSER_VERSION = "1.0.0";
export const FINGERPRINT_IMPORT_FORMAT = "BRMFingerprintPreparedImport";
export const FINGERPRINT_IMPORT_VERSION = 1;
export const FINGERPRINT_SOURCE_SELECTION_FORMAT = "BRMFingerprintSourceSelection";
export const FINGERPRINT_SOURCE_SELECTION_VERSION = 1;

export const FINGERPRINT_IMPORT_BOOKS = Object.freeze([
  Object.freeze({ bookCode: "Gen", englishName: "Genesis", chineseName: "创世记", chapterCount: 50 }),
  Object.freeze({ bookCode: "Exod", englishName: "Exodus", chineseName: "出埃及记", chapterCount: 40 }),
  Object.freeze({ bookCode: "Lev", englishName: "Leviticus", chineseName: "利未记", chapterCount: 27 }),
] as const);

export type FingerprintImportBookCode = (typeof FINGERPRINT_IMPORT_BOOKS)[number]["bookCode"];

export interface FingerprintImportScope {
  readonly firstPassage: "Gen.1";
  readonly lastPassage: "Lev.27";
  readonly chapterCount: 117;
  readonly bookOrder: readonly ["Gen", "Exod", "Lev"];
}

export interface FingerprintSourceRangeSelection {
  readonly bookCode: FingerprintImportBookCode;
  readonly startChapter: number;
  readonly endChapter: number;
}

export interface FingerprintSelectedSource {
  readonly sourceId: string;
  readonly path: string;
  readonly sha256: string;
  readonly include: readonly FingerprintSourceRangeSelection[];
  readonly generatorIdentity: string;
  readonly artifactClass: string;
  readonly qcState: string;
}

export interface FingerprintScriptureWitnessSelection {
  readonly workCode: string;
  readonly languageCode: string;
  readonly corpusPath: string;
  readonly corpusSha256: string;
  readonly sha256RecordPath: string;
  readonly validationPath: string;
}

export interface FingerprintSourceSelectionManifest {
  readonly format: typeof FINGERPRINT_SOURCE_SELECTION_FORMAT;
  readonly version: typeof FINGERPRINT_SOURCE_SELECTION_VERSION;
  readonly project: "FP-PROVISIONING-01";
  readonly purpose: string;
  readonly expectedScope: FingerprintImportScope;
  readonly scriptureWitness: FingerprintScriptureWitnessSelection;
  readonly sources: readonly FingerprintSelectedSource[];
  readonly selectionPolicy: {
    readonly mode: "EXPLICIT_ONLY";
    readonly allowDirectoryAutoDiscovery: false;
    readonly allowUnlistedSources: false;
    readonly allowOverlappingSelections: false;
    readonly requireSourceHashMatch: true;
    readonly requireCompleteChapterCoverage: true;
    readonly requireCanonicalOrder: true;
    readonly onConflict: "FAIL_CLOSED";
  };
}

export type FingerprintImportDiagnosticSeverity = "ERROR" | "WARNING" | "INFO";

export interface FingerprintImportDiagnostic {
  readonly code: string;
  readonly severity: FingerprintImportDiagnosticSeverity;
  readonly message: string;
  readonly sourceId: string | null;
  readonly file: string | null;
  readonly line: number | null;
  readonly bookCode: FingerprintImportBookCode | null;
  readonly chapter: number | null;
  readonly stepLabel: string | null;
  readonly field: string | null;
  readonly actualValue: string | null;
  readonly expectedRule: string | null;
}

export function fingerprintImportDiagnostic(
  code: string,
  severity: FingerprintImportDiagnosticSeverity,
  message: string,
  context: Partial<Omit<FingerprintImportDiagnostic, "code" | "severity" | "message">> = {},
): FingerprintImportDiagnostic {
  return Object.freeze({
    code,
    severity,
    message,
    sourceId: context.sourceId ?? null,
    file: context.file ?? null,
    line: context.line ?? null,
    bookCode: context.bookCode ?? null,
    chapter: context.chapter ?? null,
    stepLabel: context.stepLabel ?? null,
    field: context.field ?? null,
    actualValue: context.actualValue ?? null,
    expectedRule: context.expectedRule ?? null,
  });
}

export interface FingerprintParsedField {
  readonly sourceFile: string;
  readonly line: number;
  readonly rawFieldName: string;
  readonly normalizedFieldName: string;
  readonly rawValue: string;
  readonly normalizedValue: string;
}

export interface FingerprintParsedStep {
  readonly label: string;
  readonly sourceFile: string;
  readonly sourceId: string;
  readonly startLine: number;
  readonly endLine: number;
  readonly fields: readonly FingerprintParsedField[];
  readonly requiredFields: Readonly<Record<string, FingerprintParsedField>>;
  readonly unrecognizedFields: readonly FingerprintParsedField[];
}

export interface FingerprintParsedChapter {
  readonly bookCode: FingerprintImportBookCode | null;
  readonly chapter: number | null;
  readonly sourceFile: string;
  readonly sourceId: string;
  readonly startLine: number;
  readonly endLine: number;
  readonly passageField: FingerprintParsedField | null;
  readonly statusField: FingerprintParsedField | null;
  readonly summaryField: FingerprintParsedField | null;
  readonly fields: readonly FingerprintParsedField[];
  readonly steps: readonly FingerprintParsedStep[];
  readonly unrecognizedFields: readonly FingerprintParsedField[];
  readonly footerFields: readonly FingerprintParsedField[];
}

export interface FingerprintParsedSource {
  readonly sourceId: string;
  readonly file: string;
  readonly sha256: string;
  readonly byteLength: number;
  readonly chapters: readonly FingerprintParsedChapter[];
  readonly diagnostics: readonly FingerprintImportDiagnostic[];
}

export interface FingerprintScriptureVerseIdentity {
  readonly bookCode: FingerprintImportBookCode;
  readonly chapter: number;
  readonly verse: number;
  readonly text: string;
}

export interface FingerprintScriptureChapter {
  readonly bookCode: FingerprintImportBookCode;
  readonly chapter: number;
  readonly lastVerse: number;
  readonly verseIdentities: readonly number[];
  readonly emptyVerseIdentities: readonly number[];
}

export interface FingerprintScriptureChapterIndex {
  readonly sha256: string;
  readonly byteLength: number;
  readonly chapters: readonly FingerprintScriptureChapter[];
  readonly totalVerses: number;
  readonly emptyVerses: readonly Omit<FingerprintScriptureVerseIdentity, "text">[];
  readonly diagnostics: readonly FingerprintImportDiagnostic[];
}

export interface FingerprintPreparedSourceFile {
  readonly sourceId: string;
  readonly path: string;
  readonly expectedSha256: string;
  readonly actualSha256: string | null;
  readonly byteLength: number | null;
  readonly selectedChapterRanges: readonly FingerprintSourceRangeSelection[];
  readonly generatorIdentity: string;
  readonly artifactClass: string;
  readonly qcState: string;
  readonly hashMatch: boolean;
}

export interface FingerprintPreparedStep {
  readonly stepLabel: string;
  readonly stepOrder: number;
  readonly sourceRange: string;
  readonly canonicalRange: {
    readonly startVerse: number;
    readonly endVerse: number;
  } | null;
  readonly sourceSummary: string;
  readonly actorObservation: string;
  readonly actionObservation: string;
  readonly targetObservation: string;
  readonly resultingStateObservation: string;
  readonly relationOrderObservation: string;
  readonly generatorSelfCheck: string;
  readonly extension: {
    readonly generatorSelfCheck: string;
    readonly unrecognizedFields: readonly FingerprintParsedField[];
  };
  readonly source: {
    readonly file: string;
    readonly fileSha256: string;
    readonly lineStart: number;
    readonly lineEnd: number;
  };
}

export interface FingerprintPreparedChapter {
  readonly passage: {
    readonly bookCode: FingerprintImportBookCode;
    readonly startChapter: number;
    readonly startVerse: 1;
    readonly endChapter: number;
    readonly endVerse: number;
    readonly canonicalLabel: string;
  };
  readonly artifact: {
    readonly artifactType: "PASSAGE_FINGERPRINT";
    readonly artifactKey: string;
  };
  readonly revision: {
    readonly generatorType: "AI";
    readonly generatorIdentity: string;
    readonly generationMethod: "FP_EFFICIENT_EXTRACTION";
    readonly generationStatus: string;
    readonly chapterSummary: string;
    readonly qcState: string;
    readonly steps: readonly FingerprintPreparedStep[];
  };
  readonly source: {
    readonly sourceId: string;
    readonly fileName: string;
    readonly fileSha256: string;
    readonly sourceChapterLineStart: number;
    readonly sourceChapterLineEnd: number;
  };
}

export interface FingerprintInputAnomaly {
  readonly type: "EMPTY_SCRIPTURE_TEXT";
  readonly bookCode: FingerprintImportBookCode;
  readonly chapter: number;
  readonly verse: number;
  readonly source: "SUPPLIED_CUVS_CORPUS";
}

export interface FingerprintImportValidationSummary {
  readonly selectedChapters: number;
  readonly uniqueChapters: number;
  readonly missingChapters: number;
  readonly duplicateChapters: number;
  readonly duplicateSelections: number;
  readonly invalidStatuses: number;
  readonly invalidStepSequences: number;
  readonly missingRequiredFields: number;
  readonly duplicateRequiredFields: number;
  readonly invalidSourceRanges: number;
  readonly coverageGaps: number;
  readonly coverageOverlaps: number;
  readonly sourceHashMismatches: number;
  readonly preparedPackageErrors: number;
  readonly parserWarnings: number;
  readonly databaseWritesPerformed: 0;
}

export interface FingerprintPreparedImport {
  readonly format: typeof FINGERPRINT_IMPORT_FORMAT;
  readonly version: typeof FINGERPRINT_IMPORT_VERSION;
  readonly parser: {
    readonly name: typeof FINGERPRINT_IMPORT_PARSER_NAME;
    readonly version: typeof FINGERPRINT_IMPORT_PARSER_VERSION;
  };
  readonly project: "FP-PROVISIONING-01";
  readonly scope: {
    readonly firstPassage: "Gen.1";
    readonly lastPassage: "Lev.27";
    readonly chapterCount: 117;
  };
  readonly witness: {
    readonly workCode: string;
    readonly languageCode: string;
    readonly sourceVersion: null;
    readonly contentHash: string;
  };
  readonly status: "VALID" | "REJECTED";
  readonly chapters: readonly FingerprintPreparedChapter[];
  readonly inputAnomalies: readonly FingerprintInputAnomaly[];
  readonly sourceFiles: readonly FingerprintPreparedSourceFile[];
  readonly validation: {
    readonly errors: readonly FingerprintImportDiagnostic[];
    readonly warnings: readonly FingerprintImportDiagnostic[];
  };
}

export interface FingerprintImportSourceBytes {
  readonly sourceId: string;
  readonly path: string;
  readonly bytes: Uint8Array | null;
}

export type FingerprintImportSha256 = (bytes: Uint8Array) => string | Promise<string>;

export interface FingerprintScriptureInput {
  readonly corpusBytes: Uint8Array | null;
  readonly sha256Record: string | null;
  readonly validationEvidence: string | null;
}

export interface FingerprintPrepareResult {
  readonly preparedImport: FingerprintPreparedImport;
  readonly validationReport: {
    readonly format: "BRMFingerprintParserValidation";
    readonly version: 1;
    readonly status: "VALID" | "REJECTED";
    readonly errors: readonly FingerprintImportDiagnostic[];
    readonly warnings: readonly FingerprintImportDiagnostic[];
    readonly summary: FingerprintImportValidationSummary;
  };
  readonly sourcePreservationReport: {
    readonly format: "BRMFingerprintSourcePreservation";
    readonly version: 1;
    readonly project: "FP-PROVISIONING-01";
    readonly sources: readonly FingerprintPreparedSourceFile[];
  };
  readonly summaryText: string;
}
