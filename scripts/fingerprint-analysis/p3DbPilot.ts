/// <reference types="node" />
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { getFingerprintsForPassage, type PassageFingerprintReadModel } from "../../src/application/fingerprint/getFingerprintsForPassage.js";
import { AloudBiblesReader } from "../../src/core/legacy/AloudBiblesReader.js";
import { DefaultLegacyContentVerifier } from "../../src/core/legacy/LegacyContentVerifier.js";
import type { Sha256Provider } from "../../src/core/legacy/Sha256Provider.js";
import type { BibleRepository } from "../../src/core/repository/BibleRepository.js";
import { absoluteChapterToBookChapter } from "../../src/core/scripture/chapterCoordinates.js";
import { parsePreparationSourceRange } from "../../src/core/fingerprint/preparation/fingerprintSourceRange.js";
import type { ParserProfile } from "../../src/core/fingerprint/preparation/fingerprintPreparationTypes.js";
import type { FingerprintPassageReader } from "../../src/core/fingerprint/FingerprintPersistence.js";
import { SqliteAloudBiblesRepositorySource } from "../../src/platform/aloudbibles/SqliteAloudBiblesRepositorySource.js";
import { AloudBiblesRepository } from "../../src/platform/aloudbibles/AloudBiblesRepository.js";
import type { RawByteFileReader } from "../../src/platform/files/RawByteFileReader.js";
import { TextDecoderLegacyTextDecoder } from "../../src/platform/encoding/TextDecoderLegacyTextDecoder.js";
import { SqliteFingerprintRepository } from "../../src/platform/sqlite/SqliteFingerprintRepository.js";
import type {
  P3ChapterIdentity, P3InputPackage, P3InputPackageDependencies, P3RunManifest,
} from "./p3DbPilotTypes.js";
import { P3PilotError, validateP3RunManifest } from "./p3DbPilotValidation.js";
import {
  extractP3ResultContext,
  generateP3ModelPrompt,
  P3_BASE_INPUT_FILES,
  P3_HASH_FILE_NAME,
  P3_PROMPT_FILE_NAME,
} from "./p3DbPilotPrompt.js";
import { parseP3ModelResult } from "./p3DbPilotResultValidation.js";

const REPOSITORY_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const FINGERPRINT_DATABASE = join(REPOSITORY_ROOT, "assets", "fingerprint", "kjv", "brm-fingerprint-kjv.sqlite");
const FINGERPRINT_ASSET_MANIFEST = join(REPOSITORY_ROOT, "assets", "fingerprint", "kjv", "brm-fingerprint-kjv.manifest.json");
const SCRIPTURE_DATABASE = join(REPOSITORY_ROOT, "local-input", "bible", "bibles.sqlite");
const SCRIPTURE_DIRECTORY = join(REPOSITORY_ROOT, "local-input", "bible");
const OUTPUT_DIRECTORY = join(REPOSITORY_ROOT, "local-output", "fingerprint-analysis", "p3-gca-db-v1");
const WASM_PATH = join(REPOSITORY_ROOT, "node_modules", "sql.js", "dist", "sql-wasm.wasm");
const SOURCE_RANGE_PROFILE: ParserProfile = Object.freeze({
  family: "V05", version: 1, ordinalMode: "CANONICAL", bookAliases: Object.freeze({}),
});
const INPUT_FILE_NAMES = Object.freeze([
  "chapter-a-fingerprint.json",
  "chapter-b-fingerprint.json",
  "chapter-a-kjv.json",
  "chapter-b-kjv.json",
  "run-manifest.normalized.json",
] as const);

interface DatabaseSnapshot {
  readonly path: string;
  readonly displayPath: string;
  readonly bytes: Uint8Array;
  readonly byteLength: number;
  readonly mtimeMs: number;
  readonly sha256: string;
}

interface P3DatabaseProof {
  readonly format: "BRMP3DatabaseReadOnlyProof";
  readonly version: 1;
  readonly databases: readonly {
    readonly fileName: string;
    readonly byteLengthBefore: number;
    readonly byteLengthAfter: number;
    readonly mtimeMsBefore: number;
    readonly mtimeMsAfter: number;
    readonly sha256Before: string;
    readonly sha256After: string;
    readonly bytesUnchanged: boolean;
    readonly hashUnchanged: boolean;
  }[];
  readonly result: "PASS";
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function stableJson(value: unknown): Uint8Array {
  const normalize = (entry: unknown): unknown => {
    if (Array.isArray(entry)) return entry.map(normalize);
    if (entry && typeof entry === "object") {
      const sorted: Record<string, unknown> = {};
      for (const key of Object.keys(entry).sort()) sorted[key] = normalize((entry as Record<string, unknown>)[key]);
      return sorted;
    }
    if (entry === null || typeof entry === "string" || typeof entry === "boolean" ||
        (typeof entry === "number" && Number.isFinite(entry))) return entry;
    throw new P3PilotError("INPUT_BOUNDARY_CONTAMINATION", "Input package contains a non-JSON value.");
  };
  return new TextEncoder().encode(`${JSON.stringify(normalize(value), null, 2)}\n`);
}

function identityJson(identity: P3ChapterIdentity): Record<string, unknown> {
  return {
    workCode: "KJV",
    bookCode: identity.bookCode,
    chapter: identity.chapter,
    absoluteChapter: identity.absoluteChapter,
  };
}

function revisionsForChapter(model: PassageFingerprintReadModel) {
  return model.fingerprints.flatMap((fingerprint) =>
    fingerprint.revisions.map((revision) => ({ fingerprint, revision })),
  );
}

function chooseRevision(
  model: PassageFingerprintReadModel,
  explicitRevisionId: string | null,
  chapterLabel: string,
): string {
  const revisions = revisionsForChapter(model);
  if (revisions.length === 0) {
    throw new P3PilotError("FINGERPRINT_CHAPTER_UNAVAILABLE", `No KJV Fingerprint Revision matches ${chapterLabel}.`);
  }
  if (explicitRevisionId !== null) {
    const matches = revisions.filter(({ revision }) => revision.revisionId === explicitRevisionId);
    if (matches.length !== 1) {
      throw new P3PilotError("INPUT_IDENTITY_MISMATCH", `The selected Revision ID does not uniquely match ${chapterLabel}.`);
    }
    return explicitRevisionId;
  }
  if (revisions.length !== 1) {
    throw new P3PilotError(
      "REVISION_SELECTION_REQUIRED",
      `${chapterLabel} has ${revisions.length} matching Revisions; provide its explicit Revision ID in revisionSelection.`,
    );
  }
  return revisions[0]!.revision.revisionId;
}

function fingerprintBundle(
  model: PassageFingerprintReadModel,
  identity: P3ChapterIdentity,
  verses: readonly { readonly verseNumber: number; readonly text: string }[],
): Record<string, unknown> {
  const verseCount = verses.length;
  const revisions = revisionsForChapter(model);
  const firstWitness = revisions[0]?.revision.witness;
  if (!firstWitness || revisions.some(({ revision }) =>
    revision.witness.workCode !== firstWitness.workCode ||
    revision.witness.languageCode !== firstWitness.languageCode ||
    revision.witness.sourceVersion !== firstWitness.sourceVersion)) {
    throw new P3PilotError(
      "INPUT_IDENTITY_MISMATCH",
      `Matching KJV Revisions for ${identity.bookCode}.${identity.chapter} do not share one witness identity.`,
    );
  }
  const artifacts = model.fingerprints.map((fingerprint) => ({
    artifactId: fingerprint.artifactId,
    artifactKey: fingerprint.artifactKey,
    artifactType: fingerprint.artifactType,
    passage: {
      canonicalLabel: fingerprint.passage.canonicalLabel,
      bookCode: fingerprint.passage.bookCode,
      startChapter: fingerprint.passage.startChapter,
      startVerse: fingerprint.passage.startVerse,
      endChapter: fingerprint.passage.endChapter,
      endVerse: fingerprint.passage.endVerse,
    },
    revisions: fingerprint.revisions.map((revision) => ({
      revisionId: revision.revisionId,
      revisionNumber: revision.revisionNumber,
      methodCode: revision.methodCode,
      contractVersion: revision.contractVersion,
      generatorType: revision.generatorType,
      generatorIdentity: revision.generatorIdentity,
      generationStatus: revision.generationStatus,
      usabilityJudgment: revision.usabilityJudgment,
      witness: {
        workCode: revision.witness.workCode,
        languageCode: revision.witness.languageCode,
        sourceVersion: revision.witness.sourceVersion,
        contentHash: null,
      },
      vocabulary: {
        snapshotId: revision.vocabulary.snapshotId,
        snapshotCode: revision.vocabulary.snapshotCode,
        snapshotVersion: revision.vocabulary.snapshotVersion,
      },
      steps: revision.steps.map((step) => {
        const range = parsePreparationSourceRange(step.sourceRange, SOURCE_RANGE_PROFILE);
        if (range.bookCode !== identity.bookCode || range.chapter !== identity.chapter ||
            range.endVerse > verseCount) {
          throw new P3PilotError(
            "INPUT_IDENTITY_MISMATCH",
            `Step ${step.stepId} sourceRange is outside ${identity.bookCode}.${identity.chapter}.`,
          );
        }
        return {
          stepId: step.stepId,
          stepOrder: step.stepOrder,
          sourceRange: step.sourceRange,
          summary: step.sourceSummary,
          observations: [{
            vocabularyCode: revision.vocabulary.snapshotCode,
            value: {
              actorObservation: step.actorObservation,
              actionObservation: step.actionObservation,
              targetObservation: step.targetObservation,
              resultingStateObservation: step.resultingStateObservation,
              relationOrderObservation: step.relationOrderObservation,
              uncertainty: step.uncertainty,
            },
          }],
          resolutions: step.resolutions,
        };
      }),
    })),
  }));
  return {
    identity: identityJson(identity),
    passage: {
      bookCode: identity.bookCode,
      startChapter: identity.chapter,
      startVerse: 1,
      endChapter: identity.chapter,
      endVerse: verseCount,
      canonicalLabel: `${identity.bookCode}.${identity.chapter}`,
    },
    witness: {
      workCode: firstWitness.workCode,
      languageCode: firstWitness.languageCode,
      sourceVersion: firstWitness.sourceVersion,
      contentHash: null,
    },
    artifacts,
  };
}

async function loadChapterFingerprint(
  reader: FingerprintPassageReader,
  identity: P3ChapterIdentity,
): Promise<PassageFingerprintReadModel> {
  return getFingerprintsForPassage(reader, {
    workCode: "KJV",
    passage: {
      bookCode: identity.bookCode,
      startChapter: identity.chapter,
      startVerse: 1,
      endChapter: identity.chapter,
      endVerse: Number.MAX_SAFE_INTEGER,
    },
  });
}

async function loadChapterVerses(
  repository: BibleRepository,
  identity: P3ChapterIdentity,
): Promise<readonly { readonly verseNumber: number; readonly text: string }[]> {
  const position = absoluteChapterToBookChapter(identity.absoluteChapter);
  if (!position.valid || position.value.book.osisId !== identity.bookCode ||
      position.value.chapterNumber !== identity.chapter) {
    throw new P3PilotError("INPUT_IDENTITY_MISMATCH", "Canonical chapter lookup disagrees with the manifest.");
  }
  const work = await repository.getWork("KJV");
  if (!work || work.code !== "KJV") {
    throw new P3PilotError("SCRIPTURE_TEXT_UNAVAILABLE", "The Scripture repository has no validated KJV Work.");
  }
  const chapter = await repository.getChapter("KJV", position.value.bookNumber, identity.chapter);
  if (!chapter || chapter.absoluteChapterNumber !== identity.absoluteChapter) {
    throw new P3PilotError("SCRIPTURE_TEXT_UNAVAILABLE", `KJV Chapter ${identity.bookCode}.${identity.chapter} is unavailable.`);
  }
  const verses = await repository.getVerses("KJV", position.value.bookNumber, identity.chapter);
  if (verses.length === 0 || verses.some((verse, index) =>
    verse.workCode !== "KJV" || verse.bookNumber !== position.value.bookNumber ||
    verse.chapterNumber !== identity.chapter || verse.verseNumber !== index + 1 ||
    verse.reference.osisId !== identity.bookCode)) {
    throw new P3PilotError("SCRIPTURE_TEXT_UNAVAILABLE", `KJV Verses for ${identity.bookCode}.${identity.chapter} are incomplete or mismatched.`);
  }
  return Object.freeze(verses.map(({ verseNumber, text }) => Object.freeze({ verseNumber, text })));
}

export async function buildP3InputPackage(
  manifestInput: unknown,
  dependencies: P3InputPackageDependencies,
): Promise<P3InputPackage> {
  const manifest = validateP3RunManifest(manifestInput);
  const [chapterAFingerprint, chapterBFingerprint, chapterAVerses, chapterBVerses] = await Promise.all([
    loadChapterFingerprint(dependencies.fingerprintReader, manifest.chapterA),
    loadChapterFingerprint(dependencies.fingerprintReader, manifest.chapterB),
    loadChapterVerses(dependencies.scriptureRepository, manifest.chapterA),
    loadChapterVerses(dependencies.scriptureRepository, manifest.chapterB),
  ]);
  const selectedRevisionIds = Object.freeze({
    chapterA: chooseRevision(
      chapterAFingerprint, manifest.revisionSelection.chapterARevisionId, "Ezekiel 12",
    ),
    chapterB: chooseRevision(
      chapterBFingerprint, manifest.revisionSelection.chapterBRevisionId, "2 Thessalonians 2",
    ),
  });
  const normalizedManifest = {
    ...manifest,
    selectedRevisionIds,
  };
  const payloads: Record<string, unknown> = {
    "chapter-a-fingerprint.json": fingerprintBundle(chapterAFingerprint, manifest.chapterA, chapterAVerses),
    "chapter-b-fingerprint.json": fingerprintBundle(chapterBFingerprint, manifest.chapterB, chapterBVerses),
    "chapter-a-kjv.json": {
      bookCode: manifest.chapterA.bookCode,
      chapter: manifest.chapterA.chapter,
      verses: chapterAVerses.map(({ verseNumber, text }) => ({ verse: verseNumber, text })),
    },
    "chapter-b-kjv.json": {
      bookCode: manifest.chapterB.bookCode,
      chapter: manifest.chapterB.chapter,
      verses: chapterBVerses.map(({ verseNumber, text }) => ({ verse: verseNumber, text })),
    },
    "run-manifest.normalized.json": normalizedManifest,
  };
  const files: Record<string, Uint8Array> = {};
  for (const name of INPUT_FILE_NAMES) files[name] = stableJson(payloads[name]);
  const inputHashes = INPUT_FILE_NAMES.map((fileName) => ({
    fileName,
    byteLength: files[fileName]!.byteLength,
    sha256: sha256(files[fileName]!),
  }));
  files["input-hashes.json"] = stableJson({ algorithm: "SHA-256", files: inputHashes });
  return Object.freeze({
    files: Object.freeze(files),
    selectedRevisionIds,
    fingerprints: Object.freeze({ chapterA: chapterAFingerprint, chapterB: chapterBFingerprint }),
    scripture: Object.freeze({
      chapterA: Object.freeze(chapterAVerses.map(({ verseNumber, text }) => Object.freeze({ verse: verseNumber, text }))),
      chapterB: Object.freeze(chapterBVerses.map(({ verseNumber, text }) => Object.freeze({ verse: verseNumber, text }))),
    }),
  });
}

async function readDatabaseSnapshot(path: string, displayPath: string): Promise<DatabaseSnapshot> {
  const before = await lstat(path, { bigint: true });
  if (!before.isFile() || before.isSymbolicLink()) {
    throw new P3PilotError("DATABASE_INTEGRITY_FAILURE", `${displayPath} must be a regular, non-symlink file.`);
  }
  const bytes = new Uint8Array(await readFile(path));
  const after = await lstat(path, { bigint: true });
  if (!after.isFile() || after.isSymbolicLink() || before.dev !== after.dev || before.ino !== after.ino ||
      before.size !== after.size || before.mtimeNs !== after.mtimeNs || BigInt(bytes.byteLength) !== after.size) {
    throw new P3PilotError("DATABASE_INTEGRITY_FAILURE", `${displayPath} changed while it was read.`);
  }
  return Object.freeze({
    path,
    displayPath,
    bytes,
    byteLength: bytes.byteLength,
    mtimeMs: Number(after.mtimeNs) / 1_000_000,
    sha256: sha256(bytes),
  });
}

function sameBytes(left: Uint8Array, right: Uint8Array): boolean {
  return Buffer.compare(
    Buffer.from(left.buffer, left.byteOffset, left.byteLength),
    Buffer.from(right.buffer, right.byteOffset, right.byteLength),
  ) === 0;
}

async function verifyDatabaseUnchanged(before: DatabaseSnapshot): Promise<{
  readonly fileName: string;
  readonly byteLengthBefore: number;
  readonly byteLengthAfter: number;
  readonly mtimeMsBefore: number;
  readonly mtimeMsAfter: number;
  readonly sha256Before: string;
  readonly sha256After: string;
  readonly bytesUnchanged: boolean;
  readonly hashUnchanged: boolean;
}> {
  const after = await readDatabaseSnapshot(before.path, before.displayPath);
  const bytesUnchanged = sameBytes(before.bytes, after.bytes);
  const hashUnchanged = before.sha256 === after.sha256 && before.byteLength === after.byteLength;
  if (!bytesUnchanged || !hashUnchanged) {
    throw new P3PilotError("DATABASE_INTEGRITY_FAILURE", `${before.displayPath} differs from its pre-run identity.`);
  }
  return Object.freeze({
    fileName: before.displayPath,
    byteLengthBefore: before.byteLength,
    byteLengthAfter: after.byteLength,
    mtimeMsBefore: before.mtimeMs,
    mtimeMsAfter: after.mtimeMs,
    sha256Before: before.sha256,
    sha256After: after.sha256,
    bytesUnchanged,
    hashUnchanged,
  });
}

function validateFingerprintAssetManifest(value: unknown, database: DatabaseSnapshot): void {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new P3PilotError("DATABASE_INTEGRITY_FAILURE", "KJV Fingerprint asset manifest is malformed.");
  }
  const manifest = value as Record<string, unknown>;
  if (manifest.format !== "BRMNativeFingerprintAsset" || manifest.version !== 1 ||
      manifest.workCode !== "KJV" || manifest.assetFileName !== "brm-fingerprint-kjv.sqlite" ||
      manifest.schemaVersion !== 2 || manifest.validation !== "PASS" ||
      manifest.byteLength !== database.byteLength || manifest.sha256 !== database.sha256) {
    throw new P3PilotError("DATABASE_INTEGRITY_FAILURE", "KJV Fingerprint SQLite bytes do not match its published manifest.");
  }
}

class NodeRootByteFileReader implements RawByteFileReader {
  readonly #root: string;

  constructor(root: string) {
    this.#root = resolve(root);
  }

  async readBytes(fileName: string): Promise<Uint8Array> {
    if (!fileName || isAbsolute(fileName)) {
      throw new P3PilotError("SCRIPTURE_TEXT_UNAVAILABLE", "Bible library reads require a relative path.");
    }
    const path = resolve(this.#root, fileName);
    const fromRoot = relative(this.#root, path);
    if (!fromRoot || fromRoot === ".." || fromRoot.startsWith(`..${sep}`) || isAbsolute(fromRoot)) {
      throw new P3PilotError("SCRIPTURE_TEXT_UNAVAILABLE", "Bible library path escaped its configured root.");
    }
    let current = this.#root;
    for (const part of fromRoot.split(sep)) {
      current = join(current, part);
      const info = await lstat(current);
      if (info.isSymbolicLink() || (current !== path && !info.isDirectory())) {
        throw new P3PilotError("SCRIPTURE_TEXT_UNAVAILABLE", "Bible library paths cannot traverse symbolic links.");
      }
    }
    return new Uint8Array(await readFile(path));
  }
}

class NodeSha256Provider implements Sha256Provider {
  async digest(bytes: Uint8Array): Promise<string> {
    return sha256(bytes);
  }
}

async function writeInputFiles(files: Readonly<Record<string, Uint8Array>>): Promise<void> {
  const inputDirectory = join(OUTPUT_DIRECTORY, "input");
  await mkdir(inputDirectory, { recursive: true });
  for (const name of [...INPUT_FILE_NAMES, "input-hashes.json"]) {
    await writeFile(join(inputDirectory, name), files[name]!);
  }
}

export type P3RunInputBoundaryStage = "prompt-preparation" | "result-validation";

export async function readExistingP3RunInputs(
  runRoot: string,
  stage: P3RunInputBoundaryStage,
): Promise<{
  readonly files: Readonly<Record<string, Uint8Array>>;
  readonly proof: unknown;
  readonly inputDirectoryEntries: readonly string[];
}> {
  const resolvedRunRoot = resolve(runRoot);
  const inputDirectory = join(resolvedRunRoot, "input");
  const outputEntries = await readdir(resolvedRunRoot, { withFileTypes: true });
  const allowedRootEntries = stage === "prompt-preparation"
    ? new Set(["input", "database-proof.json"])
    : new Set(["input", "database-proof.json", "slice-b-acceptance.json", "slice-c-acceptance.json", "output"]);
  const rootEntry = (name: string) => outputEntries.find((entry) => entry.name === name);
  const rootInfo = await lstat(resolvedRunRoot);
  const inputRootEntry = rootEntry("input");
  const proofRootEntry = rootEntry("database-proof.json");
  const optionalAcceptanceEntries = ["slice-b-acceptance.json", "slice-c-acceptance.json"]
    .map(rootEntry)
    .filter((entry) => entry !== undefined);
  const resultOutputEntry = rootEntry("output");
  if (!rootInfo.isDirectory() || rootInfo.isSymbolicLink() ||
      outputEntries.some((entry) => !allowedRootEntries.has(entry.name)) ||
      !inputRootEntry?.isDirectory() || inputRootEntry.isSymbolicLink() ||
      !proofRootEntry?.isFile() || proofRootEntry.isSymbolicLink() ||
      optionalAcceptanceEntries.some((entry) => !entry.isFile() || entry.isSymbolicLink()) ||
      (stage === "result-validation" &&
        (!resultOutputEntry?.isDirectory() || resultOutputEntry.isSymbolicLink()))) {
    throw new P3PilotError(
      "INPUT_BOUNDARY_CONTAMINATION",
      stage === "prompt-preparation"
        ? "Slice A output must contain only input/ and database-proof.json."
        : "Slice C run root contains an unexpected entry or a non-regular boundary path.",
    );
  }
  const inputEntries = await readdir(inputDirectory, { withFileTypes: true });
  if (inputEntries.some((entry) => !entry.isFile() || entry.isSymbolicLink())) {
    throw new P3PilotError("INPUT_BOUNDARY_CONTAMINATION", "Slice A input files must be regular files.");
  }
  const names = inputEntries.map((entry) => entry.name);
  const expectedNames = [
    ...P3_BASE_INPUT_FILES,
    P3_HASH_FILE_NAME,
    ...(stage === "result-validation" || names.includes(P3_PROMPT_FILE_NAME) ? [P3_PROMPT_FILE_NAME] : []),
  ].sort();
  if (names.length !== expectedNames.length ||
      [...names].sort().some((name, index) => name !== expectedNames[index])) {
    throw new P3PilotError(
      "INPUT_BOUNDARY_CONTAMINATION",
      "Slice A input directory has missing or unexpected files.",
    );
  }
  const files: Record<string, Uint8Array> = {};
  for (const name of expectedNames) {
    files[name] = new Uint8Array(await readFile(join(inputDirectory, name)));
  }
  const proofAtRunRoot = JSON.parse(await readFile(join(resolvedRunRoot, "database-proof.json"), "utf8")) as unknown;
  return Object.freeze({
    files: Object.freeze(files),
    proof: proofAtRunRoot,
    inputDirectoryEntries: Object.freeze(names),
  });
}

export async function resolveP3ModelResultFilePath(runRoot: string, resultPath: string): Promise<string> {
  if (!resultPath || resultPath.split(/[\\/]/u).includes("..")) {
    throw new P3PilotError("INPUT_BOUNDARY_CONTAMINATION", "Model result paths cannot use traversal segments.");
  }
  const outputDirectory = join(resolve(runRoot), "output");
  const resolvedResultPath = resolve(process.cwd(), resultPath);
  const relativeResultPath = relative(outputDirectory, resolvedResultPath);
  if (!relativeResultPath || relativeResultPath === ".." ||
      relativeResultPath.startsWith(`..${sep}`) || isAbsolute(relativeResultPath)) {
    throw new P3PilotError(
      "INPUT_BOUNDARY_CONTAMINATION",
      "Model result must be inside the Slice C output/ directory.",
    );
  }
  const outputInfo = await lstat(outputDirectory);
  if (!outputInfo.isDirectory() || outputInfo.isSymbolicLink()) {
    throw new P3PilotError("INPUT_BOUNDARY_CONTAMINATION", "Slice C output/ must be a regular directory.");
  }
  let currentPath = outputDirectory;
  const pathParts = relativeResultPath.split(sep);
  for (const [index, part] of pathParts.entries()) {
    currentPath = join(currentPath, part);
    const info = await lstat(currentPath);
    if (info.isSymbolicLink() ||
        (index < pathParts.length - 1 && !info.isDirectory()) ||
        (index === pathParts.length - 1 && !info.isFile())) {
      throw new P3PilotError(
        "INPUT_BOUNDARY_CONTAMINATION",
        "Model result must resolve through regular directories to a regular, non-symlink file.",
      );
    }
  }
  return resolvedResultPath;
}

export async function prepareP3ModelPrompt(): Promise<{
  readonly promptHash: string;
  readonly inputHashes: Readonly<Record<string, string>>;
}> {
  const existing = await readExistingP3RunInputs(OUTPUT_DIRECTORY, "prompt-preparation");
  const generated = generateP3ModelPrompt(existing.files, existing.proof, existing.inputDirectoryEntries);
  const inputDirectory = join(OUTPUT_DIRECTORY, "input");
  const promptPath = join(inputDirectory, P3_PROMPT_FILE_NAME);
  if (existing.files[P3_PROMPT_FILE_NAME]) {
    const savedPrompt = await readFile(promptPath);
    if (!Buffer.from(savedPrompt).equals(Buffer.from(generated.prompt))) {
      throw new P3PilotError("INPUT_IDENTITY_MISMATCH", "Existing model-prompt.md is not its deterministic regeneration.");
    }
  } else {
    await writeFile(promptPath, generated.prompt, { flag: "wx" });
  }
  await writeFile(join(inputDirectory, P3_HASH_FILE_NAME), generated.inputHashes);
  return Object.freeze({
    promptHash: generated.hashes[P3_PROMPT_FILE_NAME]!,
    inputHashes: generated.hashes,
  });
}

export async function validateP3ModelResultFile(resultPath: string): Promise<{
  readonly result: ReturnType<typeof parseP3ModelResult>;
  readonly inputHashes: Readonly<Record<string, string>>;
}> {
  const existing = await readExistingP3RunInputs(OUTPUT_DIRECTORY, "result-validation");
  generateP3ModelPrompt(existing.files, existing.proof, existing.inputDirectoryEntries);
  const context = extractP3ResultContext(existing.files);
  const resolvedResultPath = await resolveP3ModelResultFilePath(OUTPUT_DIRECTORY, resultPath);
  const resultText = await readFile(resolvedResultPath, "utf8");
  return Object.freeze({
    result: parseP3ModelResult(resultText, context),
    inputHashes: context.inputHashes,
  });
}

function readManifestArgument(args: readonly string[]): string {
  if (args.length !== 2 || args[0] !== "--manifest" || !args[1]) {
    throw new P3PilotError(
      "MANIFEST_INVALID",
      "Usage: npm run fingerprint:p3-db-pilot -- --manifest <manifest-path>",
    );
  }
  return resolve(process.cwd(), args[1]);
}

export async function runP3DbPilot(manifestInput: unknown): Promise<{
  readonly outputDirectory: string;
  readonly selectedRevisionIds: Readonly<{ chapterA: string; chapterB: string }>;
  readonly proof: P3DatabaseProof;
}> {
  const manifest = validateP3RunManifest(manifestInput);
  const fingerprintBefore = await readDatabaseSnapshot(
    FINGERPRINT_DATABASE, "assets/fingerprint/kjv/brm-fingerprint-kjv.sqlite",
  );
  const scriptureBefore = await readDatabaseSnapshot(
    SCRIPTURE_DATABASE, "local-input/bible/bibles.sqlite",
  );
  validateFingerprintAssetManifest(
    JSON.parse(await readFile(FINGERPRINT_ASSET_MANIFEST, "utf8")),
    fingerprintBefore,
  );
  const wasmBinary = new Uint8Array(await readFile(WASM_PATH));
  const fingerprintRepository = await SqliteFingerprintRepository.open({
    databaseBytes: fingerprintBefore.bytes,
    wasmBinary,
  });
  const scriptureSource = new SqliteAloudBiblesRepositorySource(
    new NodeRootByteFileReader(SCRIPTURE_DIRECTORY),
    { databaseFileName: "bibles.sqlite", manifestFileName: "bibles.manifest.json", library: true },
  );
  let inputPackage: P3InputPackage;
  try {
    const scriptureRepository = new AloudBiblesRepository(
      scriptureSource,
      new AloudBiblesReader(
        new DefaultLegacyContentVerifier(new NodeSha256Provider()),
        new TextDecoderLegacyTextDecoder(),
      ),
    );
    await scriptureRepository.initialize();
    const works = await scriptureRepository.getWorks();
    if (!works.some((work) => work.code === "KJV")) {
      throw new P3PilotError("SCRIPTURE_TEXT_UNAVAILABLE", "The configured Bible library has no validated KJV Work.");
    }
    inputPackage = await buildP3InputPackage(manifest, {
      fingerprintReader: fingerprintRepository,
      scriptureRepository,
    });
  } finally {
    await Promise.all([fingerprintRepository.dispose(), scriptureSource.dispose()]);
  }

  const databases = await Promise.all([
    verifyDatabaseUnchanged(fingerprintBefore),
    verifyDatabaseUnchanged(scriptureBefore),
  ]);
  const proof: P3DatabaseProof = Object.freeze({
    format: "BRMP3DatabaseReadOnlyProof",
    version: 1,
    databases: Object.freeze(databases),
    result: "PASS",
  });
  await writeInputFiles(inputPackage.files);
  await writeFile(join(OUTPUT_DIRECTORY, "database-proof.json"), stableJson(proof));
  return Object.freeze({
    outputDirectory: relative(REPOSITORY_ROOT, OUTPUT_DIRECTORY).split(sep).join("/"),
    selectedRevisionIds: inputPackage.selectedRevisionIds,
    proof,
  });
}

async function main(): Promise<void> {
  const args = process.argv.slice(2).filter((argument) => argument !== "--");
  if (args.length === 1 && args[0] === "--prepare-prompt") {
    const result = await prepareP3ModelPrompt();
    console.log(JSON.stringify({
      status: "P3_DB_PILOT_PROMPT_READY",
      modelExecuted: false,
      promptHash: result.promptHash,
      inputHashes: result.inputHashes,
    }, null, 2));
    return;
  }
  if (args.length === 2 && args[0] === "--validate-result" && args[1]) {
    const result = await validateP3ModelResultFile(args[1]);
    console.log(JSON.stringify({
      status: result.result.completion.status,
      modelExecuted: false,
      resultValidated: true,
      inputHashes: result.inputHashes,
    }, null, 2));
    return;
  }
  const manifestPath = readManifestArgument(args);
  const manifest = JSON.parse(await readFile(manifestPath, "utf8")) as unknown;
  const result = await runP3DbPilot(manifest);
  console.log(JSON.stringify({
    status: "P3_DB_PILOT_DRY_RUN_INPUTS_READY",
    modelExecuted: false,
    outputDirectory: result.outputDirectory,
    selectedRevisionIds: result.selectedRevisionIds,
    databaseProof: result.proof,
  }, null, 2));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    await main();
  } catch (error) {
    console.error(error instanceof P3PilotError ? `${error.code}: ${error.message}` : error);
    process.exitCode = 1;
  }
}
