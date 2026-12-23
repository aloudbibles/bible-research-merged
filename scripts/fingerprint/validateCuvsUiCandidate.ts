import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import initSqlJs, { type Database, type SqlValue } from "sql.js";
import { parsePreparationSourceRange } from "../../src/core/fingerprint/preparation/fingerprintSourceRange.ts";

const ROOT = process.cwd();
const SOURCE = path.join(ROOT, "assets/fingerprint/cuvs/brm-fingerprint-cuvs.sqlite");
const CANDIDATE = path.join(ROOT, "assets/fingerprint/cuvs-ui-v1/BRM_CUVS_FINGERPRINT_UI_V1.sqlite");
const MANIFEST = path.join(ROOT, "assets/fingerprint/cuvs-ui-v1/BRM_CUVS_FINGERPRINT_UI_V1.manifest.json");
const SOURCE_SHA = "cfa51a982789f14477f7f35ff69951d32a6aae55b414015f9875ebf6be36627f";
const SOURCE_SIZE = 289927168;

const sha256 = (bytes: Uint8Array | string): string => {
  const hash = crypto.createHash("sha256");
  hash.update(typeof bytes === "string" ? Buffer.from(bytes, "utf8") : Buffer.from(bytes));
  return hash.digest("hex");
};

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return Object.fromEntries(Object.keys(record).sort().map((key) => [key, canonicalize(record[key])]));
  }
  return value;
}
function canonicalJson(value: unknown): string { return JSON.stringify(canonicalize(value)); }
function hashCanonical(value: unknown): string { return sha256(canonicalJson(value)); }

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

function indexRows(rows: Record<string, unknown>[], idColumn: string): Map<string, Record<string, unknown>> {
  return new Map(rows.map((row) => [String(row[idColumn]), row]));
}

const sourceBytes = fs.readFileSync(SOURCE);
const candidateBytes = fs.readFileSync(CANDIDATE);
const sourceSha = sha256(sourceBytes);
const candidateSha = sha256(candidateBytes);
if (sourceBytes.length !== SOURCE_SIZE || sourceSha !== SOURCE_SHA) throw new Error("SOURCE_PROTECTION_FAILED");
const manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8")) as Record<string, any>;
if (manifest.candidate.sha256 !== candidateSha || manifest.candidate.size !== candidateBytes.length) throw new Error("CANDIDATE_MANIFEST_MISMATCH");

const SQL = await initSqlJs({ locateFile: (file) => path.join(ROOT, "node_modules/sql.js/dist", file) });
const source = new SQL.Database(new Uint8Array(sourceBytes));
const candidate = new SQL.Database(new Uint8Array(candidateBytes));
const differences: string[] = [];

try {
  if (exec(source, "PRAGMA integrity_check").some((row) => row.integrity_check !== "ok")) throw new Error("SOURCE_INTEGRITY_FAILED");
  if (exec(source, "PRAGMA foreign_key_check").length !== 0) throw new Error("SOURCE_FOREIGN_KEY_FAILED");
  if (exec(candidate, "PRAGMA integrity_check").some((row) => row.integrity_check !== "ok")) throw new Error("CANDIDATE_INTEGRITY_FAILED");
  if (exec(candidate, "PRAGMA foreign_key_check").length !== 0) throw new Error("CANDIDATE_FOREIGN_KEY_FAILED");

  const sourceTableCount = (table: string) => Number(exec(source, `SELECT count(*) AS n FROM ${table}`)[0]?.n);
  const candidateTableCount = (table: string) => Number(exec(candidate, `SELECT count(*) AS n FROM ${table}`)[0]?.n);

  const counts = {
    passage: [sourceTableCount("passage"), candidateTableCount("ui_passage")],
    witness: [sourceTableCount("textual_witness_ref"), candidateTableCount("ui_witness")],
    vocabulary: [sourceTableCount("vocabulary_snapshot"), candidateTableCount("ui_vocabulary")],
    artifact: [sourceTableCount("fingerprint_artifact"), candidateTableCount("ui_artifact")],
    revision: [sourceTableCount("fingerprint_revision"), candidateTableCount("ui_revision")],
    step: [sourceTableCount("fingerprint_step"), candidateTableCount("ui_step")],
    resolution: [sourceTableCount("concept_resolution"), candidateTableCount("ui_resolution")],
  };
  for (const [name, [sourceCount, candidateCount]] of Object.entries(counts)) {
    if (sourceCount !== candidateCount) differences.push(`COUNT:${name}:${sourceCount}:${candidateCount}`);
  }

  function compareTable(
    name: string,
    sourceSql: string,
    candidateSql: string,
    idColumn: string,
    candidateIdColumn: string,
    mapping: (sourceRow: Record<string, unknown>) => Record<string, unknown>,
  ): void {
    const sourceRows = exec(source, sourceSql);
    const candidateRows = exec(candidate, candidateSql);
    const sourceIndex = indexRows(sourceRows, idColumn);
    const candidateIndex = indexRows(candidateRows, candidateIdColumn);
    if (sourceIndex.size !== candidateIndex.size) differences.push(`ROWSET:${name}:${sourceIndex.size}:${candidateIndex.size}`);
    for (const [id, sourceRow] of sourceIndex) {
      const candidateRow = candidateIndex.get(id);
      if (!candidateRow) {
        differences.push(`MISSING:${name}:${id}`);
        continue;
      }
      const projected = mapping(sourceRow);
      for (const [column, expected] of Object.entries(projected)) {
        if (candidateRow[column] !== expected) {
          differences.push(`FIELD:${name}:${id}:${column}:${JSON.stringify(expected)}:${JSON.stringify(candidateRow[column])}`);
        }
      }
    }
  }

  compareTable("passage",
    "SELECT * FROM passage ORDER BY passage_id",
    "SELECT * FROM ui_passage ORDER BY passage_id",
    "passage_id", "passage_id",
    (row) => ({
      passage_id: row.passage_id, book_code: row.book_code, start_chapter: row.start_chapter,
      start_verse: row.start_verse, end_chapter: row.end_chapter, end_verse: row.end_verse,
      canonical_label: row.canonical_label,
    }));
  compareTable("witness",
    "SELECT * FROM textual_witness_ref ORDER BY witness_ref_id",
    "SELECT * FROM ui_witness ORDER BY witness_ref_id",
    "witness_ref_id", "witness_ref_id",
    (row) => ({
      witness_ref_id: row.witness_ref_id, passage_id: row.passage_id, work_code: row.work_code,
      language_code: row.language_code, source_version: row.source_version, content_hash: row.content_hash,
    }));
  compareTable("vocabulary",
    "SELECT * FROM vocabulary_snapshot ORDER BY snapshot_id",
    "SELECT * FROM ui_vocabulary ORDER BY snapshot_id",
    "snapshot_id", "snapshot_id",
    (row) => ({
      snapshot_id: row.snapshot_id, snapshot_code: row.snapshot_code, snapshot_version: row.snapshot_version,
      status: row.status, definition_json: row.definition_json, content_hash: row.content_hash,
    }));
  compareTable("artifact",
    "SELECT * FROM fingerprint_artifact ORDER BY artifact_id",
    "SELECT * FROM ui_artifact ORDER BY artifact_id",
    "artifact_id", "artifact_id",
    (row) => ({
      artifact_id: row.artifact_id, passage_id: row.passage_id, artifact_type: row.artifact_type,
      artifact_key: row.artifact_key,
    }));
  compareTable("revision",
    "SELECT * FROM fingerprint_revision ORDER BY revision_id",
    "SELECT * FROM ui_revision ORDER BY revision_id",
    "revision_id", "revision_id",
    (row) => ({
      revision_id: row.revision_id, artifact_id: row.artifact_id, revision_number: row.revision_number,
      parent_revision_id: row.parent_revision_id, supersedes_revision_id: row.supersedes_revision_id,
      witness_ref_id: row.witness_ref_id, vocabulary_snapshot_id: row.vocabulary_snapshot_id,
      method_code: row.method_code, contract_version: row.contract_version, generator_type: row.generator_type,
      generator_identity: row.generator_identity, generation_status: row.generation_status,
      usability_judgment: row.usability_judgment, legacy_content_hash: row.content_hash,
    }));
  compareTable("step",
    "SELECT * FROM fingerprint_step ORDER BY step_id",
    "SELECT * FROM ui_step ORDER BY step_id",
    "step_id", "step_id",
    (row) => ({
      step_id: row.step_id, revision_id: row.revision_id, step_label: row.step_label,
      step_order: row.step_order, source_range: row.source_range, source_summary: row.source_summary,
      actor_observation: row.actor_observation, action_observation: row.action_observation,
      target_observation: row.target_observation, resulting_state_observation: row.resulting_state_observation,
      relation_order_observation: row.relation_order_observation, uncertainty: row.uncertainty,
      multi_action_pressure: row.multi_action_pressure, multi_participant_pressure: row.multi_participant_pressure,
      granularity_pressure: row.granularity_pressure,
    }));
  compareTable("resolution",
    "SELECT * FROM concept_resolution ORDER BY resolution_id",
    "SELECT * FROM ui_resolution ORDER BY resolution_id",
    "resolution_id", "resolution_id",
    (row) => ({
      resolution_id: row.resolution_id, step_id: row.step_id, resolution_order: row.resolution_order,
      field_code: row.field_code, resolution_outcome: row.resolution_outcome,
      selected_concept_code: row.selected_concept_code, reason: row.reason,
      textual_anchor: row.textual_anchor, information_lost: row.information_lost,
      added_premise: row.added_premise, forced_fit_warning: row.forced_fit_warning,
    }));

  const revisionRows = exec(source,
    "SELECT revision_id,raw_artifact_json,content_hash FROM fingerprint_revision ORDER BY revision_id",
  );
  let rawArtifactMismatch = 0;
  let suppliedMismatch = 0;
  for (const row of revisionRows) {
    const raw = String(row.raw_artifact_json);
    if (sha256(raw) !== String(row.content_hash)) rawArtifactMismatch++;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const nested = parsed.revision as Record<string, unknown> | undefined;
    const supplied = parsed.suppliedArtifact;
    if (!nested) rawArtifactMismatch++;
    if (nested?.revisionId !== row.revision_id) rawArtifactMismatch++;
    if (!supplied || typeof supplied !== "object") suppliedMismatch++;
  }
  if (rawArtifactMismatch !== 0) differences.push(`RAW_ARTIFACT_MISMATCH:${rawArtifactMismatch}`);
  if (suppliedMismatch !== 0) differences.push(`SUPPLIED_ARTIFACT_MISSING:${suppliedMismatch}`);

  const emptySourceTables = {
    concept_resolution_alternative: sourceTableCount("concept_resolution_alternative"),
    concept_proposal: sourceTableCount("concept_proposal"),
    review_decision: sourceTableCount("review_decision"),
  };
  for (const [table, count] of Object.entries(emptySourceTables)) {
    if (count !== 0) differences.push(`HISTORICAL_SOURCE_TABLE_NONEMPTY:${table}:${count}`);
  }
  for (const table of ["ui_resolution_alternative", "ui_proposal", "ui_review_decision"]) {
    if (candidateTableCount(table) !== 0) differences.push(`HISTORICAL_CANDIDATE_TABLE_NONEMPTY:${table}`);
  }

  const pressureRows = exec(source,
    "SELECT count(*) AS n FROM fingerprint_step " +
    "WHERE multi_action_pressure<>0 OR multi_participant_pressure<>0 OR granularity_pressure<>0",
  );
  if (Number(pressureRows[0]?.n) !== 0) differences.push("PRESSURE_NOT_ALL_ZERO");

  let structureStepCount = 0;
  let structureMismatch = 0;
  const passages = exec(source,
    "SELECT p.passage_id,p.book_code,p.start_chapter,p.start_verse,p.end_chapter,p.end_verse, " +
    "r.revision_id,r.witness_ref_id FROM passage p " +
    "JOIN fingerprint_artifact a ON a.passage_id=p.passage_id " +
    "JOIN fingerprint_revision r ON r.artifact_id=a.artifact_id",
  );
  const passageIndex = new Map(passages.map((row) => [String(row.revision_id), row]));
  for (const step of exec(source,
    "SELECT s.*,r.revision_id FROM fingerprint_step s JOIN fingerprint_revision r ON r.revision_id=s.revision_id",
  )) {
    structureStepCount++;
    const passage = passageIndex.get(String(step.revision_id));
    if (!passage) { structureMismatch++; continue; }
    try {
      const range = parsePreparationSourceRange(String(step.source_range), {
        family: "V05", version: 1, ordinalMode: "CANONICAL", bookAliases: {},
      });
      if (range.bookCode !== passage.book_code ||
          range.chapter < Number(passage.start_chapter) || range.chapter > Number(passage.end_chapter) ||
          (range.chapter === Number(passage.start_chapter) && range.startVerse < Number(passage.start_verse)) ||
          (range.chapter === Number(passage.end_chapter) && range.endVerse > Number(passage.end_verse))) {
        structureMismatch++;
      }
    } catch {
      structureMismatch++;
    }
  }

  const sourceRawAuditRows = revisionRows.map((row) => ({
    revisionId: String(row.revision_id),
    rawArtifactJsonSha256: sha256(String(row.raw_artifact_json)),
  })).sort((a, b) => a.revisionId < b.revisionId ? -1 : a.revisionId > b.revisionId ? 1 : 0);
  const rawAudit = sha256(sourceRawAuditRows.map((row) => canonicalJson(row)).join("\n"));
  const stepAuditRows = exec(source, "SELECT step_id,extension_json FROM fingerprint_step ORDER BY step_id").map((row) =>
    ({ stepId: String(row.step_id), extensionJsonSha256: sha256(String(row.extension_json)) }));
  const stepAudit = sha256(stepAuditRows.map((row) => canonicalJson(row)).join("\n"));

  const candidateLogicProjection = {
    passages: exec(candidate, "SELECT * FROM ui_passage ORDER BY passage_id").map((row) =>
      Object.fromEntries(Object.entries(row).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0))),
    witnesses: exec(candidate, "SELECT * FROM ui_witness ORDER BY witness_ref_id"),
    vocabularies: exec(candidate, "SELECT * FROM ui_vocabulary ORDER BY snapshot_id"),
    artifacts: exec(candidate, "SELECT * FROM ui_artifact ORDER BY artifact_id"),
    revisions: exec(candidate, "SELECT * FROM ui_revision ORDER BY revision_id"),
    steps: exec(candidate, "SELECT * FROM ui_step ORDER BY step_id"),
    resolutions: exec(candidate, "SELECT * FROM ui_resolution ORDER BY resolution_id"),
  };
  const candidateLogicHash = hashCanonical(candidateLogicProjection);
  if (candidateLogicHash !== manifest.candidateLogicHash) {
    differences.push(`CANDIDATE_LOGIC_HASH_MISMATCH:${manifest.candidateLogicHash}:${candidateLogicHash}`);
  }

  const reopenedCandidates: number[] = [];
  for (let i = 0; i < 5; i++) {
    const started = process.hrtime.bigint();
    const reopened = new SQL.Database(new Uint8Array(candidateBytes));
    exec(reopened, "SELECT * FROM ui_passage WHERE passage_id=? LIMIT 1", ["passage:"]);
    reopenedCandidates.push(Number(process.hrtime.bigint() - started) / 1e6);
    reopened.close();
  }

  const report = {
    status: differences.length === 0 && rawArtifactMismatch === 0 && suppliedMismatch === 0 && structureMismatch === 0
      ? "FULL_EQUIVALENCE_PASS" : "FULL_EQUIVALENCE_FAIL",
    source: { size: sourceBytes.length, sha256: sourceSha },
    candidate: { size: candidateBytes.length, sha256: candidateSha, manifestSha256: manifest.candidate.sha256 },
    counts,
    differences,
    candidateLogicHash: {
      sha256: candidateLogicHash,
      manifestSha256: manifest.candidateLogicHash,
      matchesManifest: candidateLogicHash === manifest.candidateLogicHash,
    },
    rawArtifactJson: {
      rows: revisionRows.length,
      contentHashMismatches: rawArtifactMismatch,
      auditSha256: rawAudit,
      manifestAuditSha256: manifest.rawArtifactJsonAuditSha256,
    },
    stepExtensionAudit: {
      rows: stepAuditRows.length,
      auditSha256: stepAudit,
      manifestAuditSha256: manifest.stepExtensionAuditSha256,
    },
    suppliedArtifactMissingOrInvalid: suppliedMismatch,
    structure: { stepCount: structureStepCount, mismatchCount: structureMismatch },
    pressure: { nonzeroSteps: Number(pressureRows[0]?.n) },
    historicalCompatibility: emptySourceTables,
    candidateRepeatedOpenMs: reopenedCandidates,
  };
  fs.writeFileSync(path.join(ROOT, "local-output/b2-cuvs-ui-candidate/B2_FULL_EQUIVALENCE_REPORT.json"),
    JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify(report, null, 2));
  if (report.status !== "FULL_EQUIVALENCE_PASS") process.exitCode = 1;
} finally {
  source.close();
  candidate.close();
}
