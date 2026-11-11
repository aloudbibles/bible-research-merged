import { readFile, mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { deterministicJson } from "../src/core/fingerprint/import/deterministicJson.js";
import { prepareFingerprintImport } from "../src/core/fingerprint/import/prepareFingerprintImport.js";
import {
  readSourceSelectionManifest,
} from "../src/core/fingerprint/import/sourceSelectionManifest.js";
import type {
  FingerprintImportSourceBytes,
  FingerprintScriptureInput,
} from "../src/core/fingerprint/import/fingerprintImportTypes.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const inputDirectory = resolve(root, "local-input/fingerprint-provisioning/fp-provisioning-01");
const manifestPath = resolve(inputDirectory, "FP-PROVISIONING-01-SOURCE-SELECTION.json");
const outputDirectory = resolve(root, "local-output/fingerprint-provisioning/fp-provisioning-01/prepared");
const outputNames = Object.freeze({
  preparedImport: "FP-PROVISIONING-01-BRM-PREPARED-IMPORT-V1.json",
  validation: "FP-PROVISIONING-01-BRM-PARSER-VALIDATION-V1.json",
  sourcePreservation: "FP-PROVISIONING-01-BRM-SOURCE-PRESERVATION-V1.json",
  summary: "FP-PROVISIONING-01-BRM-IMPORT-SUMMARY-V1.txt",
});

async function readOptional(path: string): Promise<Uint8Array | null> {
  try {
    return await readFile(path);
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT") {
      return null;
    }
    throw error;
  }
}

function decodeOptional(bytes: Uint8Array | null, label: string): string | null {
  if (bytes === null) return null;
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error(`${label} is not valid UTF-8.`);
  }
}

async function main(): Promise<void> {
  const manifestBytes = await readFile(manifestPath);
  const manifestResult = readSourceSelectionManifest(manifestBytes, manifestPath);
  if (!manifestResult.manifest) {
    console.error(deterministicJson({
      status: "REJECTED",
      errors: manifestResult.diagnostics,
    }));
    process.exitCode = 1;
    return;
  }
  const manifest = manifestResult.manifest;
  const sources: FingerprintImportSourceBytes[] = [];
  for (const source of manifest.sources) {
    const bytes = await readOptional(resolve(inputDirectory, source.path));
    sources.push(Object.freeze({ sourceId: source.sourceId, path: source.path, bytes }));
  }

  const witness = manifest.scriptureWitness;
  const [corpusBytes, shaRecordBytes, validationBytes] = await Promise.all([
    readOptional(resolve(inputDirectory, witness.corpusPath)),
    readOptional(resolve(inputDirectory, witness.sha256RecordPath)),
    readOptional(resolve(inputDirectory, witness.validationPath)),
  ]);
  const scripture: FingerprintScriptureInput = Object.freeze({
    corpusBytes,
    sha256Record: decodeOptional(shaRecordBytes, witness.sha256RecordPath),
    validationEvidence: decodeOptional(validationBytes, witness.validationPath),
  });
  const result = await prepareFingerprintImport({
    manifest,
    sources: Object.freeze(sources),
    scripture,
    sha256: (bytes) => createHash("sha256").update(bytes).digest("hex"),
  });

  await mkdir(outputDirectory, { recursive: true });
  await Promise.all([
    writeFile(resolve(outputDirectory, outputNames.preparedImport), deterministicJson(result.preparedImport), "utf8"),
    writeFile(resolve(outputDirectory, outputNames.validation), deterministicJson(result.validationReport), "utf8"),
    writeFile(resolve(outputDirectory, outputNames.sourcePreservation), deterministicJson(result.sourcePreservationReport), "utf8"),
    writeFile(resolve(outputDirectory, outputNames.summary), result.summaryText, "utf8"),
  ]);
  console.log(`Prepared import: ${result.preparedImport.status}`);
  console.log(`Output directory: ${outputDirectory}`);
  console.log(`Database writes performed: ${result.validationReport.summary.databaseWritesPerformed}`);
  if (result.preparedImport.status !== "VALID") process.exitCode = 1;
}

await main();
