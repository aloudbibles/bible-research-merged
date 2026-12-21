import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import initSqlJs, { type Database, type SqlValue } from "sql.js";
import { SqliteFingerprintRepository } from "../../src/platform/sqlite/SqliteFingerprintRepository.ts";
import { CuvsUiFingerprintReader } from "../../src/platform/sqlite/CuvsUiFingerprintReader.ts";
import { getFingerprintsForPassage } from "../../src/application/fingerprint/getFingerprintsForPassage.ts";
import { projectPassageFingerprintStructure } from "../../src/application/fingerprint/projectPassageFingerprintStructure.ts";
import type { FingerprintPassageQuery } from "../../src/core/fingerprint/FingerprintPersistence.ts";

const ROOT = process.cwd();
const SOURCE = path.join(ROOT, "assets/fingerprint/cuvs/brm-fingerprint-cuvs.sqlite");
const CANDIDATE = path.join(ROOT, "local-output/b2-cuvs-ui-candidate/BRM_CUVS_FINGERPRINT_UI_V1.sqlite");
const OUTPUT = path.join(ROOT, "local-output/b3-cuvs-ui-adapter/B3_FULL_EQUIVALENCE_REPORT.json");
const SOURCE_SIZE = 289927168;
const SOURCE_SHA = "cfa51a982789f14477f7f35ff69951d32a6aae55b414015f9875ebf6be36627f";
const CANDIDATE_SIZE = 17506304;
const CANDIDATE_SHA = "29698e86d86fc23ea3da722c235d4b8ea92b0a9e1b8739db87420411f28b9d15";

function sha256(bytes: Uint8Array): string {
  return crypto.createHash("sha256").update(Buffer.from(bytes)).digest("hex");
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return Object.fromEntries(Object.keys(record).sort().map((key) => [key, canonicalize(record[key])]));
  }
  return value;
}

function canonicalJson(value: unknown): string {
  return JSON.stringify(canonicalize(value));
}

function exec(database: Database, sql: string, parameters: readonly SqlValue[] = []): Record<string, unknown>[] {
  const statement = database.prepare(sql);
  try {
    statement.bind([...parameters]);
    const result: Record<string, unknown>[] = [];
    while (statement.step()) result.push(statement.getAsObject());
    return result;
  } finally {
    statement.free();
  }
}

const sourceBytes = new Uint8Array(fs.readFileSync(SOURCE));
const candidateBytes = new Uint8Array(fs.readFileSync(CANDIDATE));
const wasm = new Uint8Array(fs.readFileSync(path.join(ROOT, "node_modules/sql.js/dist/sql-wasm.wasm")));
if (sourceBytes.byteLength !== SOURCE_SIZE || sha256(sourceBytes) !== SOURCE_SHA) {
  throw new Error("SOURCE_PROTECTION_FAILED");
}
if (candidateBytes.byteLength !== CANDIDATE_SIZE || sha256(candidateBytes) !== CANDIDATE_SHA) {
  throw new Error("CANDIDATE_IDENTITY_FAILED");
}

const sqlRuntime = await initSqlJs({ wasmBinary: wasm.slice().buffer });
const candidateIndex = new sqlRuntime.Database(candidateBytes);
const sourceReader = await SqliteFingerprintRepository.open({
  databaseBytes: sourceBytes,
  wasmBinary: wasm,
});
const candidateReader = await CuvsUiFingerprintReader.open({
  databaseBytes: candidateBytes,
  wasmBinary: wasm,
  expectedSha256: CANDIDATE_SHA,
  expectedSize: CANDIDATE_SIZE,
  expectedApplicationId: 1112692041,
  expectedUserVersion: 1,
  expectedContract: "BRM_CUVS_FINGERPRINT_UI_V1",
  expectedCounts: {
    ui_passage: 1189,
    ui_witness: 1189,
    ui_vocabulary: 1,
    ui_artifact: 1189,
    ui_revision: 1189,
    ui_step: 5588,
    ui_resolution: 27940,
    ui_resolution_alternative: 0,
    ui_proposal: 0,
    ui_review_decision: 0,
  },
});

const differences: Array<{ readonly type: string; readonly bookCode: string; readonly chapter: number;
  readonly detail?: string }> = [];
let comparedPassages = 0;
let comparedStructures = 0;
let comparedSteps = 0;

try {
  if (exec(candidateIndex, "PRAGMA integrity_check").some((row) => row.integrity_check !== "ok") ||
      exec(candidateIndex, "PRAGMA foreign_key_check").length !== 0) {
    throw new Error("CANDIDATE_INTEGRITY_FAILED");
  }
  const passages = exec(candidateIndex,
    "SELECT passage_id,book_code,start_chapter,start_verse,end_chapter,end_verse,canonical_label " +
    "FROM ui_passage ORDER BY start_chapter,start_verse,end_chapter,end_verse,passage_id");
  if (passages.length !== 1189) throw new Error(`CANDIDATE_PASSAGE_COUNT_FAILED:${passages.length}`);

  for (const passage of passages) {
    const query: FingerprintPassageQuery = {
      workCode: "CUVS",
      passage: {
        bookCode: String(passage.book_code),
        startChapter: Number(passage.start_chapter),
        startVerse: Number(passage.start_verse),
        endChapter: Number(passage.end_chapter),
        endVerse: Number(passage.end_verse),
      },
    };
    let sourceModel: Awaited<ReturnType<typeof getFingerprintsForPassage>>;
    let candidateModel: Awaited<ReturnType<typeof getFingerprintsForPassage>>;
    try {
      sourceModel = await getFingerprintsForPassage(sourceReader, query);
      candidateModel = await getFingerprintsForPassage(candidateReader, query);
    } catch (error) {
      differences.push({
        type: "READ_ERROR",
        bookCode: query.passage.bookCode,
        chapter: query.passage.startChapter,
        detail: error instanceof Error ? error.message : String(error),
      });
      continue;
    }
    comparedPassages++;
    if (canonicalJson(sourceModel) !== canonicalJson(candidateModel)) {
      differences.push({
        type: "READ_MODEL_MISMATCH",
        bookCode: query.passage.bookCode,
        chapter: query.passage.startChapter,
      });
    }
    let sourceStructure: ReturnType<typeof projectPassageFingerprintStructure>;
    let candidateStructure: ReturnType<typeof projectPassageFingerprintStructure>;
    try {
      sourceStructure = projectPassageFingerprintStructure(sourceModel);
      candidateStructure = projectPassageFingerprintStructure(candidateModel);
      comparedStructures++;
    } catch (error) {
      differences.push({
        type: "STRUCTURE_ERROR",
        bookCode: query.passage.bookCode,
        chapter: query.passage.startChapter,
        detail: error instanceof Error ? error.message : String(error),
      });
      continue;
    }
    if (canonicalJson(sourceStructure) !== canonicalJson(candidateStructure)) {
      differences.push({
        type: "STRUCTURE_MISMATCH",
        bookCode: query.passage.bookCode,
        chapter: query.passage.startChapter,
      });
    }
    comparedSteps += candidateStructure.length;
  }

  const noMatchQueries: FingerprintPassageQuery[] = [
    { workCode: "OTHER", passage: { bookCode: "Gen", startChapter: 1, startVerse: 1, endChapter: 1, endVerse: 31 } },
    { workCode: "JND", passage: { bookCode: "John", startChapter: 1, startVerse: 1, endChapter: 1, endVerse: 52 } },
  ];
  for (const query of noMatchQueries) {
    const source = await getFingerprintsForPassage(sourceReader, query);
    const candidate = await getFingerprintsForPassage(candidateReader, query);
    if (source.fingerprints.length !== 0 || candidate.fingerprints.length !== 0 ||
        canonicalJson(source) !== canonicalJson(candidate)) {
      differences.push({
        type: "NO_MATCH_MISMATCH",
        bookCode: query.passage.bookCode,
        chapter: query.passage.startChapter,
      });
    }
  }

  const report = {
    status: differences.length === 0 ? "B3_FULL_EQUIVALENCE_PASS" : "B3_FULL_EQUIVALENCE_FAIL",
    source: { size: sourceBytes.byteLength, sha256: sha256(sourceBytes) },
    candidate: { size: candidateBytes.byteLength, sha256: sha256(candidateBytes) },
    comparedPassages,
    comparedStructures,
    comparedSteps,
    noMatchQueries: noMatchQueries.length,
    differences,
  };
  fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
  fs.writeFileSync(OUTPUT, JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify(report, null, 2));
  if (report.status !== "B3_FULL_EQUIVALENCE_PASS") process.exitCode = 1;
} finally {
  await candidateReader.dispose();
  await sourceReader.dispose();
  candidateIndex.close();
}
