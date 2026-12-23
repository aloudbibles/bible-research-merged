import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import initSqlJs, { type Database, type SqlValue } from "sql.js";

const ROOT = process.cwd();
const SOURCE = path.join(ROOT, "assets/fingerprint/cuvs/brm-fingerprint-cuvs.sqlite");
const CANDIDATE = path.join(ROOT, "assets/fingerprint/cuvs-ui-v1/BRM_CUVS_FINGERPRINT_UI_V1.sqlite");
const sha256 = (bytes: Uint8Array) =>
  crypto.createHash("sha256").update(Buffer.from(bytes)).digest("hex");

function exec(db: Database, sql: string, parameters: SqlValue[] = []): Record<string, unknown>[] {
  const statement = db.prepare(sql);
  try {
    statement.bind(parameters);
    const result: Record<string, unknown>[] = [];
    while (statement.step()) result.push(statement.getAsObject() as Record<string, unknown>);
    return result;
  } finally {
    statement.free();
  }
}

const sourceBytes = fs.readFileSync(SOURCE);
const candidateBytes = fs.readFileSync(CANDIDATE);
const sourceSha = sha256(sourceBytes);
const candidateSha = sha256(candidateBytes);
if (sourceSha !== "cfa51a982789f14477f7f35ff69951d32a6aae55b414015f9875ebf6be36627f") throw new Error("SOURCE_HASH_CHANGED");

const SQL = await initSqlJs({ locateFile: (file) => path.join(ROOT, "node_modules/sql.js/dist", file) });

function pageStats(db: Database): Record<string, unknown> {
  const pageSize = Number(exec(db, "PRAGMA page_size")[0]?.page_size);
  const pageCount = Number(exec(db, "PRAGMA page_count")[0]?.page_count);
  const freelist = Number(exec(db, "PRAGMA freelist_count")[0]?.freelist_count);
  let dbstatAvailable = "NOT_TESTED";
  try {
    exec(db, "SELECT name,path,pageno,pagetype,ncell,payload,unused,mx_payload FROM dbstat LIMIT 1");
    dbstatAvailable = "AVAILABLE";
  } catch {
    dbstatAvailable = "UNAVAILABLE";
  }
  return { pageSize, pageCount, freelistPages: freelist, dbstat: dbstatAvailable };
}

function timedOpen(bytes: Uint8Array, query: (db: Database) => unknown, runs: number) {
  const timings: number[] = [];
  let rssBefore = process.memoryUsage().rss;
  let maxRssDelta = 0;
  for (let i = 0; i < runs; i++) {
    const start = process.hrtime.bigint();
    const db = new SQL.Database(new Uint8Array(bytes));
    const elapsed = Number(process.hrtime.bigint() - start) / 1e6;
    timings.push(elapsed);
    query(db);
    db.close();
    maxRssDelta = Math.max(maxRssDelta, process.memoryUsage().rss - rssBefore);
  }
  return {
    runs,
    openMs: timings,
    openMsAverage: timings.reduce((sum, value) => sum + value, 0) / timings.length,
    processRssDeltaMaxBytes: maxRssDelta,
  };
}

const sourcePassageQuery = (db: Database) => {
  exec(db,
    "SELECT r.revision_id,a.artifact_id,a.artifact_key,p.book_code,p.start_chapter,p.start_verse,p.end_chapter,p.end_verse," +
    "w.work_code,w.language_code,w.source_version,w.content_hash,v.snapshot_id,v.snapshot_code,v.snapshot_version " +
    "FROM fingerprint_revision r JOIN fingerprint_artifact a ON a.artifact_id=r.artifact_id " +
    "JOIN passage p ON p.passage_id=a.passage_id JOIN textual_witness_ref w ON w.witness_ref_id=r.witness_ref_id " +
    "JOIN vocabulary_snapshot v ON v.snapshot_id=r.vocabulary_snapshot_id WHERE p.book_code=? AND p.start_chapter=?",
    ["Gen", 1]);
  exec(db,
    "SELECT s.* FROM fingerprint_step s JOIN fingerprint_revision r ON r.revision_id=s.revision_id " +
    "JOIN fingerprint_artifact a ON a.artifact_id=r.artifact_id JOIN passage p ON p.passage_id=a.passage_id " +
    "WHERE p.book_code=? AND p.start_chapter=? ORDER BY s.step_order",
    ["Gen", 1]);
};
const candidatePassageQuery = (db: Database) => {
  exec(db,
    "SELECT r.revision_id,a.artifact_id,a.artifact_key,p.book_code,p.start_chapter,p.start_verse,p.end_chapter,p.end_verse," +
    "w.work_code,w.language_code,w.source_version,w.content_hash,v.snapshot_id,v.snapshot_code,v.snapshot_version " +
    "FROM ui_revision r JOIN ui_artifact a ON a.artifact_id=r.artifact_id " +
    "JOIN ui_passage p ON p.passage_id=a.passage_id JOIN ui_witness w ON w.witness_ref_id=r.witness_ref_id " +
    "JOIN ui_vocabulary v ON v.snapshot_id=r.vocabulary_snapshot_id WHERE p.book_code=? AND p.start_chapter=?",
    ["Gen", 1]);
  exec(db,
    "SELECT s.* FROM ui_step s JOIN ui_revision r ON r.revision_id=s.revision_id " +
    "JOIN ui_artifact a ON a.artifact_id=r.artifact_id JOIN ui_passage p ON p.passage_id=a.passage_id " +
    "WHERE p.book_code=? AND p.start_chapter=? ORDER BY s.step_order",
    ["Gen", 1]);
};

const sourceDb = new SQL.Database(new Uint8Array(sourceBytes));
const candidateDb = new SQL.Database(new Uint8Array(candidateBytes));
const sourceStats = pageStats(sourceDb);
const candidateStats = pageStats(candidateDb);
sourceDb.close();
candidateDb.close();

const sourceMeasure = timedOpen(sourceBytes, sourcePassageQuery, 3);
const candidateMeasure = timedOpen(candidateBytes, candidatePassageQuery, 10);

const exactReductionBytes = sourceBytes.length - candidateBytes.length;
const reductionRatio = exactReductionBytes / sourceBytes.length;
const candidateRatio = candidateBytes.length / sourceBytes.length;

const report = {
  environment: {
    platform: process.platform,
    node: process.version,
    sqlJs: "1.15.2",
    runs: { source: sourceMeasure.runs, candidate: candidateMeasure.runs },
    timingMethod: "process.hrtime.bigint around isolated sql.js Database open and one Genesis 1 revision/step pair query",
  },
  original: {
    size: sourceBytes.length,
    sha256: sourceSha,
    sqlite: sourceStats,
  },
  candidate: {
    size: candidateBytes.length,
    sha256: candidateSha,
    sqlite: candidateStats,
  },
  volume: {
    exactReductionBytes,
    reductionRatio,
    candidateToOriginalRatio: candidateRatio,
  },
  sourceOpeningAndPassage: sourceMeasure,
  candidateOpeningAndPassage: candidateMeasure,
  browserLoaded: false,
};
fs.writeFileSync(path.join(ROOT, "local-output/b2-cuvs-ui-candidate/B2_PERFORMANCE_REPORT.json"),
  JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
