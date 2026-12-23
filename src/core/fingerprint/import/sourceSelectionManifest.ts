import {
  FINGERPRINT_IMPORT_BOOKS,
  FINGERPRINT_SOURCE_SELECTION_FORMAT,
  FINGERPRINT_SOURCE_SELECTION_VERSION,
  fingerprintImportDiagnostic,
  type FingerprintImportDiagnostic,
  type FingerprintImportScope,
  type FingerprintImportBookCode,
  type FingerprintSelectedSource,
  type FingerprintSourceRangeSelection,
  type FingerprintSourceSelectionManifest,
} from "./fingerprintImportTypes.js";

const SHA256_PATTERN = /^[0-9a-f]{64}$/u;
const EXPECTED_BOOK_ORDER = ["Gen", "Exod", "Lev"] as const;
const EXPECTED_SCOPE: FingerprintImportScope = Object.freeze({
  firstPassage: "Gen.1",
  lastPassage: "Lev.27",
  chapterCount: 117,
  bookOrder: EXPECTED_BOOK_ORDER,
});

export interface SourceSelectionManifestResult {
  readonly manifest: FingerprintSourceSelectionManifest | null;
  readonly diagnostics: readonly FingerprintImportDiagnostic[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasExactKeys(value: Record<string, unknown>, expected: readonly string[]): boolean {
  return Reflect.ownKeys(value).length === expected.length &&
    expected.every((key) => Object.hasOwn(value, key));
}

function field(
  value: Record<string, unknown>,
  key: string,
  type: "string" | "number" | "boolean" | "object" | "array",
): unknown {
  const found = value[key];
  if (
    type === "array" ? !Array.isArray(found)
      : type === "object" ? !isRecord(found)
        : typeof found !== type
  ) {
    throw new Error(`Manifest field ${key} must be ${type}.`);
  }
  return found;
}

function normalizedRange(value: unknown): FingerprintSourceRangeSelection {
  if (!isRecord(value) || !hasExactKeys(value, ["bookCode", "startChapter", "endChapter"])) {
    throw new Error("Every include range must contain exactly bookCode, startChapter and endChapter.");
  }
  const bookCode = field(value, "bookCode", "string");
  const book = FINGERPRINT_IMPORT_BOOKS.find((entry) => entry.bookCode === bookCode);
  const startChapter = field(value, "startChapter", "number");
  const endChapter = field(value, "endChapter", "number");
  if (
    !book || !Number.isSafeInteger(startChapter) || !Number.isSafeInteger(endChapter) ||
    (startChapter as number) < 1 || (endChapter as number) < (startChapter as number) ||
    (endChapter as number) > book.chapterCount
  ) {
    throw new Error("Include range must use a supported canonical book and in-bounds positive chapters.");
  }
  return Object.freeze({
    bookCode: book.bookCode,
    startChapter: startChapter as number,
    endChapter: endChapter as number,
  });
}

function normalizedSource(value: unknown): FingerprintSelectedSource {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, [
      "sourceId", "path", "sha256", "include", "generatorIdentity", "artifactClass", "qcState",
    ])
  ) throw new Error("Every source must contain exactly the required selection fields.");
  const sourceId = field(value, "sourceId", "string");
  const path = field(value, "path", "string");
  const sha256 = field(value, "sha256", "string");
  const generatorIdentity = field(value, "generatorIdentity", "string");
  const artifactClass = field(value, "artifactClass", "string");
  const qcState = field(value, "qcState", "string");
  const include = field(value, "include", "array") as unknown[];
  const pathValue = path as string;
  if (![sourceId, path, generatorIdentity, artifactClass, qcState].every((item) => /\S/u.test(item as string))) {
    throw new Error("Source identifiers and metadata must be non-empty.");
  }
  if (!SHA256_PATTERN.test(sha256 as string)) throw new Error(`Source ${sourceId} must provide a lowercase SHA-256.`);
  if (
    pathValue === "." || pathValue.startsWith("/") || pathValue.startsWith("\\") ||
    /^[a-z]:/iu.test(pathValue) ||
    pathValue.split(/[\\/]/u).some((part) => part === ".." || part === "")
  ) throw new Error(`Source ${sourceId} path must be relative and remain under the manifest directory.`);
  if (include.length === 0) throw new Error(`Source ${sourceId} must select at least one chapter range.`);
  return Object.freeze({
    sourceId: sourceId as string,
    path: path as string,
    sha256: sha256 as string,
    include: Object.freeze(include.map(normalizedRange)),
    generatorIdentity: generatorIdentity as string,
    artifactClass: artifactClass as string,
    qcState: qcState as string,
  });
}

function normalizedManifest(value: unknown): FingerprintSourceSelectionManifest {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, [
      "format", "version", "project", "purpose", "expectedScope", "scriptureWitness", "sources",
      "selectionPolicy",
    ])
  ) throw new Error("Manifest must contain exactly the supported top-level fields.");
  if (field(value, "format", "string") !== FINGERPRINT_SOURCE_SELECTION_FORMAT) {
    throw new Error("Unsupported source-selection format.");
  }
  if (field(value, "version", "number") !== FINGERPRINT_SOURCE_SELECTION_VERSION) {
    throw new Error("Unsupported source-selection version.");
  }
  if (field(value, "project", "string") !== "FP-PROVISIONING-01") {
    throw new Error("Manifest project must be FP-PROVISIONING-01.");
  }
  const purpose = field(value, "purpose", "string");
  if (!/\S/u.test(purpose as string)) throw new Error("Manifest purpose must be non-empty.");

  const expectedScope = field(value, "expectedScope", "object") as Record<string, unknown>;
  if (
    !hasExactKeys(expectedScope, ["firstPassage", "lastPassage", "chapterCount", "bookOrder"]) ||
    expectedScope.firstPassage !== EXPECTED_SCOPE.firstPassage ||
    expectedScope.lastPassage !== EXPECTED_SCOPE.lastPassage ||
    expectedScope.chapterCount !== EXPECTED_SCOPE.chapterCount ||
    !Array.isArray(expectedScope.bookOrder) ||
    JSON.stringify(expectedScope.bookOrder) !== JSON.stringify(EXPECTED_BOOK_ORDER)
  ) throw new Error("Manifest expectedScope must cover Gen.1 through Lev.27 in canonical book order.");

  const witness = field(value, "scriptureWitness", "object") as Record<string, unknown>;
  if (
    !hasExactKeys(witness, [
      "workCode", "languageCode", "corpusPath", "corpusSha256", "sha256RecordPath", "validationPath",
    ])
  ) throw new Error("scriptureWitness must contain exactly its supported fields.");
  const witnessString = (key: string) => field(witness, key, "string") as string;
  const scriptureWitness = {
    workCode: witnessString("workCode"),
    languageCode: witnessString("languageCode"),
    corpusPath: witnessString("corpusPath"),
    corpusSha256: witnessString("corpusSha256"),
    sha256RecordPath: witnessString("sha256RecordPath"),
    validationPath: witnessString("validationPath"),
  };
  if (
    !scriptureWitness.workCode || !scriptureWitness.languageCode ||
    !SHA256_PATTERN.test(scriptureWitness.corpusSha256)
  ) throw new Error("scriptureWitness identity or corpus SHA-256 is invalid.");
  for (const [name, path] of [
    ["corpusPath", scriptureWitness.corpusPath],
    ["sha256RecordPath", scriptureWitness.sha256RecordPath],
    ["validationPath", scriptureWitness.validationPath],
  ] as const) {
    const pathValue = path as string;
    if (
      !pathValue || pathValue.startsWith("/") || pathValue.startsWith("\\") || /^[a-z]:/iu.test(pathValue) ||
      pathValue.split(/[\\/]/u).some((part) => part === ".." || part === "")
    ) throw new Error(`scriptureWitness ${name} must be relative and remain under the manifest directory.`);
  }

  const sourcesRaw = field(value, "sources", "array") as unknown[];
  if (sourcesRaw.length === 0) throw new Error("Manifest must select at least one source.");
  const sources = sourcesRaw.map(normalizedSource);
  const sourceIds = new Set<string>();
  const paths = new Set<string>();
  const selected = new Map<string, string>();
  const diagnostics: FingerprintImportDiagnostic[] = [];
  for (const source of sources) {
    if (sourceIds.has(source.sourceId)) {
      throw new Error(`Duplicate sourceId ${source.sourceId}.`);
    }
    if (paths.has(source.path)) throw new Error(`Source path ${source.path} is selected more than once.`);
    sourceIds.add(source.sourceId);
    paths.add(source.path);
    for (const range of source.include) {
      for (let chapter = range.startChapter; chapter <= range.endChapter; chapter += 1) {
        const key = `${range.bookCode}.${chapter}`;
        const previous = selected.get(key);
        if (previous) {
          diagnostics.push(fingerprintImportDiagnostic(
            "SOURCE_SELECTION_OVERLAP",
            "ERROR",
            `Chapter ${key} is selected by more than one source.`,
            {
              sourceId: source.sourceId,
              file: source.path,
              bookCode: range.bookCode,
              chapter,
              actualValue: `${previous}, ${source.sourceId}`,
              expectedRule: "Each canonical chapter must be selected by exactly one manifest source.",
            },
          ));
        } else {
          selected.set(key, source.sourceId);
        }
      }
    }
  }
  const expectedKeys = expectedChapterKeys();
  for (const key of expectedKeys) {
    if (!selected.has(key)) {
      const [bookCode, chapter] = key.split(".");
      diagnostics.push(fingerprintImportDiagnostic(
        "CHAPTER_MISSING",
        "ERROR",
        `Manifest does not select required chapter ${key}.`,
        {
          bookCode: bookCode as FingerprintImportBookCode,
          chapter: Number(chapter),
          expectedRule: "Manifest selections must cover all 117 chapters from Gen.1 through Lev.27.",
        },
      ));
    }
  }
  for (const key of selected.keys()) {
    if (!expectedKeys.includes(key)) {
      const [bookCode, chapter] = key.split(".");
      diagnostics.push(fingerprintImportDiagnostic(
        "CHAPTER_OUT_OF_SCOPE",
        "ERROR",
        `Manifest selects out-of-scope chapter ${key}.`,
        {
          bookCode: bookCode as FingerprintImportBookCode,
          chapter: Number(chapter),
          expectedRule: "Selections must remain within Genesis 1–50, Exodus 1–40 and Leviticus 1–27.",
        },
      ));
    }
  }
  if (selected.size !== EXPECTED_SCOPE.chapterCount) {
    diagnostics.push(fingerprintImportDiagnostic(
      "SELECTED_CHAPTER_COUNT_INVALID",
      "ERROR",
      "Manifest selection does not contain exactly 117 unique chapters.",
      {
        actualValue: String(selected.size),
        expectedRule: "Exactly 117 unique canonical chapters are selected.",
      },
    ));
  }

  const policy = field(value, "selectionPolicy", "object") as Record<string, unknown>;
  const policyKeys = [
    "mode", "allowDirectoryAutoDiscovery", "allowUnlistedSources", "allowOverlappingSelections",
    "requireSourceHashMatch", "requireCompleteChapterCoverage", "requireCanonicalOrder", "onConflict",
  ] as const;
  if (
    !hasExactKeys(policy, policyKeys) || policy.mode !== "EXPLICIT_ONLY" ||
    policy.allowDirectoryAutoDiscovery !== false || policy.allowUnlistedSources !== false ||
    policy.allowOverlappingSelections !== false || policy.requireSourceHashMatch !== true ||
    policy.requireCompleteChapterCoverage !== true || policy.requireCanonicalOrder !== true ||
    policy.onConflict !== "FAIL_CLOSED"
  ) throw new Error("selectionPolicy must explicitly enforce fail-closed, complete, non-overlapping source selection.");
  if (diagnostics.some((entry) => entry.severity === "ERROR")) {
    const error = new Error("Source-selection manifest does not describe the required non-overlapping 117-chapter scope.");
    Object.assign(error, { diagnostics });
    throw error;
  }

  return Object.freeze({
    format: FINGERPRINT_SOURCE_SELECTION_FORMAT,
    version: FINGERPRINT_SOURCE_SELECTION_VERSION,
    project: "FP-PROVISIONING-01",
    purpose: purpose as string,
    expectedScope: EXPECTED_SCOPE,
    scriptureWitness: Object.freeze(scriptureWitness),
    sources: Object.freeze(sources),
    selectionPolicy: Object.freeze({
      mode: "EXPLICIT_ONLY",
      allowDirectoryAutoDiscovery: false,
      allowUnlistedSources: false,
      allowOverlappingSelections: false,
      requireSourceHashMatch: true,
      requireCompleteChapterCoverage: true,
      requireCanonicalOrder: true,
      onConflict: "FAIL_CLOSED",
    }),
  });
}

export function expectedChapterKeys(): readonly string[] {
  return Object.freeze(FINGERPRINT_IMPORT_BOOKS.flatMap((book) =>
    Array.from({ length: book.chapterCount }, (_, index) => `${book.bookCode}.${index + 1}`),
  ));
}

export function validateSourceSelectionManifest(
  value: unknown,
  file = "FP-PROVISIONING-01-SOURCE-SELECTION.json",
): SourceSelectionManifestResult {
  try {
    return Object.freeze({ manifest: normalizedManifest(value), diagnostics: Object.freeze([]) });
  } catch (error) {
    const manifestDiagnostics = error instanceof Error && "diagnostics" in error
      ? (error as Error & { diagnostics: FingerprintImportDiagnostic[] }).diagnostics
      : [];
    return Object.freeze({
      manifest: null,
      diagnostics: Object.freeze([
        ...manifestDiagnostics,
        fingerprintImportDiagnostic(
          "SOURCE_SELECTION_MANIFEST_INVALID",
          "ERROR",
          error instanceof Error ? error.message : "Source-selection manifest is invalid.",
          { file, expectedRule: "Manifest must satisfy BRMFingerprintSourceSelection V1 exactly." },
        ),
      ]),
    });
  }
}

export function readSourceSelectionManifest(
  input: Uint8Array | string,
  file = "FP-PROVISIONING-01-SOURCE-SELECTION.json",
): SourceSelectionManifestResult {
  let text: string;
  try {
    text = typeof input === "string" ? input : new TextDecoder("utf-8", { fatal: true }).decode(input);
  } catch {
    return Object.freeze({
      manifest: null,
      diagnostics: Object.freeze([
        fingerprintImportDiagnostic(
          "SOURCE_SELECTION_MANIFEST_ENCODING_INVALID",
          "ERROR",
          "Manifest bytes are not valid UTF-8.",
          { file, expectedRule: "Manifest encoding is strict UTF-8." },
        ),
      ]),
    });
  }
  try {
    return validateSourceSelectionManifest(JSON.parse(text) as unknown, file);
  } catch (error) {
    return Object.freeze({
      manifest: null,
      diagnostics: Object.freeze([
        fingerprintImportDiagnostic(
          "SOURCE_SELECTION_MANIFEST_INVALID",
          "ERROR",
          error instanceof Error ? error.message : "Manifest JSON is invalid.",
          { file, expectedRule: "Manifest must be valid JSON and satisfy BRMFingerprintSourceSelection V1." },
        ),
      ]),
    });
  }
}

export function sourceSelectionForChapter(
  manifest: FingerprintSourceSelectionManifest,
): ReadonlyMap<string, FingerprintSelectedSource> {
  const selected = new Map<string, FingerprintSelectedSource>();
  for (const source of manifest.sources) {
    for (const range of source.include) {
      for (let chapter = range.startChapter; chapter <= range.endChapter; chapter += 1) {
        selected.set(`${range.bookCode}.${chapter}`, source);
      }
    }
  }
  return selected;
}
