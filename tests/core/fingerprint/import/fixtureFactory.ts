import { createHash } from "node:crypto";
import type {
  FingerprintImportSourceBytes,
  FingerprintScriptureInput,
  FingerprintPreparedImport,
  FingerprintScriptureChapterIndex,
  FingerprintSourceSelectionManifest,
} from "../../../../src/core/fingerprint/import/fingerprintImportTypes";
import type { PreparedFingerprintProjectionInput } from "../../../../src/core/fingerprint/import/projectPreparedFingerprintImport";

const books = [
  { bookCode: "Gen", name: "Genesis", count: 50 },
  { bookCode: "Exod", name: "Exodus", count: 40 },
  { bookCode: "Lev", name: "Leviticus", count: 27 },
] as const;

function hash(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function syntheticInputs() {
  const sourceLines: string[] = [];
  const scriptureLines: string[] = [];
  let globalChapter = 0;
  for (const book of books) {
    for (let chapter = 1; chapter <= book.count; chapter += 1) {
      globalChapter += 1;
      sourceLines.push(
        `### CHAPTER ${String(globalChapter).padStart(3, "0")} — ${book.name} ${chapter}`,
        `PASSAGE: ${book.name} ${chapter}`,
        "STATUS: COMPLETED",
        `SUMMARY: Synthetic ${book.name} ${chapter} summary.`,
        "S01",
        `sourceRange: ${book.name} ${chapter}:1`,
        "sourceSummary: Synthetic source summary",
        "actorRole: Person",
        "action: Acts",
        "target: Object",
        "stateChange: State changes",
        "relationToPrevious: START",
        "BOUNDED_FIDELITY_CHECK: PASS | Synthetic self-check",
        "CHAPTER_FIDELITY_RESULT: PASS",
      );
      scriptureLines.push(
        `CHAPTER ${String(globalChapter).padStart(3, "0")} — ${book.name} ${chapter}`,
        "1 Synthetic Scripture text",
      );
    }
  }
  const sourceBytes = new TextEncoder().encode(sourceLines.join("\n"));
  const corpusBytes = new TextEncoder().encode(scriptureLines.join("\n"));
  const corpusSha256 = hash(corpusBytes);
  const manifest: FingerprintSourceSelectionManifest = Object.freeze({
    format: "BRMFingerprintSourceSelection",
    version: 1,
    project: "FP-PROVISIONING-01",
    purpose: "Synthetic parser test input.",
    expectedScope: Object.freeze({
      firstPassage: "Gen.1",
      lastPassage: "Lev.27",
      chapterCount: 117,
      bookOrder: Object.freeze(["Gen", "Exod", "Lev"] as const),
    }),
    scriptureWitness: Object.freeze({
      workCode: "CUVS",
      languageCode: "zh-Hans",
      corpusPath: "scripture/synthetic.txt",
      corpusSha256,
      sha256RecordPath: "scripture/synthetic.sha256",
      validationPath: "scripture/synthetic.validation.txt",
    }),
    sources: Object.freeze([Object.freeze({
      sourceId: "synthetic-all",
      path: "artifacts/synthetic.txt",
      sha256: hash(sourceBytes),
      include: Object.freeze([
        Object.freeze({ bookCode: "Gen", startChapter: 1, endChapter: 50 }),
        Object.freeze({ bookCode: "Exod", startChapter: 1, endChapter: 40 }),
        Object.freeze({ bookCode: "Lev", startChapter: 1, endChapter: 27 }),
      ]),
      generatorIdentity: "SYNTHETIC",
      artifactClass: "TEST",
      qcState: "NOT_INDEPENDENTLY_REVIEWED",
    })]),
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
  const validationEvidence = [
    "STATUS: PASS",
    `OUTPUT_SHA256: ${corpusSha256}`,
    `OUTPUT_BYTES: ${corpusBytes.byteLength}`,
    "BOOK_COUNT: 3",
    "CHAPTER_COUNT: 117",
    "VERSE_COUNT: 117",
    "ADDRESS_RECOVERY_UTF8_ERRORS: 0",
    "ADDRESS_RECOVERY_LENGTH_ERRORS: 0",
    "CHAPTER_VERSE_SEQUENCE_ERRORS: 0",
  ].join("\n");
  const scripture: FingerprintScriptureInput = Object.freeze({
    corpusBytes,
    sha256Record: `${corpusSha256}  synthetic.txt`,
    validationEvidence,
  });
  const sources: readonly FingerprintImportSourceBytes[] = Object.freeze([
    Object.freeze({
      sourceId: "synthetic-all",
      path: "artifacts/synthetic.txt",
      bytes: sourceBytes,
    }),
  ]);
  return Object.freeze({ manifest, sources, scripture, sourceBytes, corpusBytes, sha256: hash });
}

export { syntheticInputs };

export function projectionFixture() {
  const base = syntheticInputs();
  const selections = [
    [{ bookCode: "Gen", startChapter: 1, endChapter: 10 }],
    [{ bookCode: "Gen", startChapter: 11, endChapter: 20 }],
    [{ bookCode: "Gen", startChapter: 21, endChapter: 50 }, { bookCode: "Exod", startChapter: 1, endChapter: 20 }],
    [{ bookCode: "Exod", startChapter: 21, endChapter: 40 }, { bookCode: "Lev", startChapter: 1, endChapter: 27 }],
  ] as const;
  const sources = selections.map((include, index) => ({
    ...base.manifest.sources[0]!, sourceId: `source-${index}`, path: `artifacts/source-${index}.txt`,
    include, sha256: hash(new TextEncoder().encode(`Synthetic source ${index}`)),
    qcState: ["PASS_WITH_MINOR_CORRECTION", "PASS_AFTER_CORRECTION", "QC1_COMPLETED", "NOT_INDEPENDENTLY_REVIEWED"][index]!,
  }));
  const manifest: FingerprintSourceSelectionManifest = { ...base.manifest, sources };
  let order = 0;
  const chapters = books.flatMap((book) => Array.from({ length: book.count }, (_, index) => {
    const chapter = index + 1;
    const count = order++ < 17 ? 5 : 4;
    const source = sources.find((entry) => entry.include.some((range) =>
      range.bookCode === book.bookCode && range.startChapter <= chapter && range.endChapter >= chapter))!;
    return {
      passage: { bookCode: book.bookCode, startChapter: chapter, startVerse: 1 as const,
        endChapter: chapter, endVerse: count, canonicalLabel: `${book.bookCode}.${chapter}.1-${book.bookCode}.${chapter}.${count}` },
      artifact: { artifactType: "PASSAGE_FINGERPRINT" as const, artifactKey: `synthetic.${book.bookCode}.${chapter}` },
      revision: {
        generatorType: "AI" as const, generatorIdentity: source.generatorIdentity,
        generationMethod: "FP_EFFICIENT_EXTRACTION" as const, generationStatus: "COMPLETED",
        chapterSummary: "Synthetic chapter summary.", qcState: source.qcState,
        steps: Array.from({ length: count }, (_, step) => ({
          stepLabel: `S${String(step + 1).padStart(2, "0")}`, stepOrder: step + 1,
          sourceRange: `${book.name} ${chapter}:${step + 1}`,
          canonicalRange: { startVerse: step + 1, endVerse: step + 1 },
          sourceSummary: "Synthetic summary", actorObservation: "Person", actionObservation: "Acts",
          targetObservation: "Object", resultingStateObservation: "Changes",
          relationOrderObservation: step === 0 ? "START" : "THEN", generatorSelfCheck: "PASS | self-check",
          extension: { generatorSelfCheck: "PASS | self-check", unrecognizedFields: [] },
          source: { file: source.path, fileSha256: source.sha256, lineStart: 10 + step * 10, lineEnd: 19 + step * 10 },
        })),
      },
      source: { sourceId: source.sourceId, fileName: source.path.split("/").at(-1)!,
        fileSha256: source.sha256, sourceChapterLineStart: 1, sourceChapterLineEnd: 100 },
    };
  }));
  const prepared: FingerprintPreparedImport = {
    format: "BRMFingerprintPreparedImport", version: 1,
    parser: { name: "brm-fingerprint-txt-parser", version: "1.0.0" },
    project: "FP-PROVISIONING-01", scope: { firstPassage: "Gen.1", lastPassage: "Lev.27", chapterCount: 117 },
    witness: { workCode: "CUVS", languageCode: "zh-Hans", sourceVersion: null, contentHash: base.manifest.scriptureWitness.corpusSha256 },
    status: "VALID", chapters, inputAnomalies: [], validation: { errors: [], warnings: [] },
    sourceFiles: sources.map((source) => ({
      sourceId: source.sourceId, path: source.path, expectedSha256: source.sha256, actualSha256: source.sha256,
      byteLength: 1000, selectedChapterRanges: source.include, generatorIdentity: source.generatorIdentity,
      artifactClass: source.artifactClass, qcState: source.qcState, hashMatch: true,
    })),
  };
  const scripture: FingerprintScriptureChapterIndex = {
    sha256: prepared.witness.contentHash, byteLength: 1000, totalVerses: 485, emptyVerses: [], diagnostics: [],
    chapters: chapters.map(({ passage }) => ({
      bookCode: passage.bookCode, chapter: passage.startChapter, lastVerse: passage.endVerse,
      verseIdentities: Array.from({ length: passage.endVerse }, (_, index) => index + 1), emptyVerseIdentities: [],
    })),
  };
  const encode = (value: unknown) => new TextEncoder().encode(JSON.stringify(value));
  const preparedBytes = encode(prepared);
  const manifestBytes = encode(manifest);
  const input: PreparedFingerprintProjectionInput = {
    preparedBytes, manifestBytes, sha256: hash, clock: () => "2026-11-11T00:00:00.000Z",
    evidence: {
      preparedPackageSha256: hash(preparedBytes), sourceSelectionManifestSha256: hash(manifestBytes),
      corpusSha256: scripture.sha256, scripture,
      sources: sources.map((source) => ({
        sourceId: source.sourceId, fileName: source.path.split("/").at(-1)!,
        fileSha256: source.sha256, byteLength: 1000, lineCount: 100,
      })),
    },
  };
  return { prepared, input };
}

export function withPrepared(input: PreparedFingerprintProjectionInput, prepared: unknown): PreparedFingerprintProjectionInput {
  const preparedBytes = new TextEncoder().encode(JSON.stringify(prepared));
  return { ...input, preparedBytes, evidence: { ...input.evidence, preparedPackageSha256: hash(preparedBytes) } };
}
