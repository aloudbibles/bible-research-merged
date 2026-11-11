import { createHash } from "node:crypto";
import type {
  FingerprintImportSourceBytes,
  FingerprintScriptureInput,
  FingerprintSourceSelectionManifest,
} from "../../../../src/core/fingerprint/import/fingerprintImportTypes";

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
