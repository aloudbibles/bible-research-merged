import fs from "node:fs";
import crypto from "node:crypto";
import initSqlJs from "sql.js";

const source = "assets/fingerprint/cuvs/brm-fingerprint-cuvs.sqlite";
const bytes = fs.readFileSync(source);
const sha256 = crypto.createHash("sha256").update(bytes).digest("hex");
const SQL = await initSqlJs({
  locateFile: (file) => `node_modules/sql.js/dist/${file}`,
});
const db = new SQL.Database(new Uint8Array(bytes));

function exec(sql: string): unknown[] {
  return db.exec(sql).flatMap((result) =>
    result.values.map((row) => Object.fromEntries(result.columns.map((column, index) => [column, row[index]]))),
  );
}

const tables = [
  "passage",
  "textual_witness_ref",
  "vocabulary_snapshot",
  "fingerprint_artifact",
  "fingerprint_revision",
  "fingerprint_step",
  "concept_resolution",
  "concept_resolution_alternative",
  "concept_proposal",
  "review_decision",
] as const;

const counts: Record<string, number> = {};
for (const table of tables) {
  counts[table] = Number(exec(`SELECT count(*) AS n FROM ${table}`)[0]?.n);
}

const report = {
  source,
  size: bytes.length,
  sha256,
  pragmas: {
    applicationId: exec("PRAGMA application_id")[0]?.application_id,
    userVersion: exec("PRAGMA user_version")[0]?.user_version,
  },
  integrity: exec("PRAGMA integrity_check").map((row) => (row as Record<string, unknown>).integrity_check),
  foreignKeyCheck: exec("PRAGMA foreign_key_check"),
  counts,
  revisionJson: exec(
    "SELECT count(*) AS rows, count(DISTINCT raw_artifact_json) AS distinctRaw, " +
    "count(DISTINCT content_hash) AS distinctHash, min(length(raw_artifact_json)) AS minRawBytes, " +
    "max(length(raw_artifact_json)) AS maxRawBytes FROM fingerprint_revision",
  ),
  stepExtensions: exec(
    "SELECT count(*) AS rows, count(DISTINCT extension_json) AS distinctJson, " +
    "sum(CASE WHEN extension_json='{}' THEN 1 ELSE 0 END) AS emptyObjects, " +
    "min(length(extension_json)) AS minBytes, max(length(extension_json)) AS maxBytes FROM fingerprint_step",
  ),
  resolutionExtensions: exec(
    "SELECT count(*) AS rows, count(DISTINCT extension_json) AS distinctJson, " +
    "sum(CASE WHEN extension_json='{}' THEN 1 ELSE 0 END) AS emptyObjects, " +
    "min(length(extension_json)) AS minBytes, max(length(extension_json)) AS maxBytes FROM concept_resolution",
  ),
  pressures: exec(
    "SELECT multi_action_pressure, multi_participant_pressure, granularity_pressure, count(*) AS n " +
    "FROM fingerprint_step GROUP BY 1,2,3 ORDER BY 1,2,3",
  ),
  resolutionOutcomes: exec(
    "SELECT resolution_outcome, count(*) AS n FROM concept_resolution GROUP BY resolution_outcome ORDER BY resolution_outcome",
  ),
  witnessDistinct: exec(
    "SELECT work_code,language_code,source_version,content_hash,count(*) AS n " +
    "FROM textual_witness_ref GROUP BY work_code,language_code,source_version,content_hash ORDER BY 1,2,3,4",
  ),
  vocabulary: exec(
    "SELECT snapshot_id,snapshot_code,snapshot_version,status,length(definition_json) AS definitionBytes,content_hash " +
    "FROM vocabulary_snapshot ORDER BY snapshot_id",
  ),
  stepExtensionSample: exec(
    "SELECT substr(extension_json,1,1200) AS prefix FROM fingerprint_step ORDER BY step_id LIMIT 1",
  ),
  rawRevisionSample: exec(
    "SELECT substr(raw_artifact_json,1,1200) AS prefix FROM fingerprint_revision ORDER BY revision_id LIMIT 1",
  ),
  nullAndEmptyCounts: exec(
    "SELECT " +
    "sum(CASE WHEN usability_judgment IS NULL THEN 1 ELSE 0 END) AS usabilityNull, " +
    "sum(CASE WHEN uncertainty IS NULL THEN 1 ELSE 0 END) AS uncertaintyNull, " +
    "sum(CASE WHEN parent_revision_id IS NULL THEN 1 ELSE 0 END) AS parentNull, " +
    "sum(CASE WHEN supersedes_revision_id IS NULL THEN 1 ELSE 0 END) AS supersedesNull " +
    "FROM fingerprint_revision JOIN fingerprint_step ON fingerprint_step.revision_id=fingerprint_revision.revision_id",
  ),
};

console.log(JSON.stringify(report, null, 2));
db.close();
