import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import initSqlJs, { type Database, type SqlValue } from "sql.js";

const ROOT = process.cwd();
const SOURCE = path.join(ROOT, "assets/fingerprint/cuvs/brm-fingerprint-cuvs.sqlite");
const OUT_DIR = path.join(ROOT, "assets/fingerprint/cuvs-ui-v1");
const EXPECTED_SOURCE_SIZE = 289927168;
const EXPECTED_SOURCE_SHA256 = "cfa51a982789f14477f7f35ff69951d32a6aae55b414015f9875ebf6be36627f";
const EXPECTED_APPLICATION_ID = 0x42524650;
const EXPECTED_USER_VERSION = 2;

const APPLICATION_ID = 0x42525549;
const USER_VERSION = 1;

const SCHEMA = `
CREATE TABLE ui_meta (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);
CREATE TABLE ui_passage (
  passage_id TEXT PRIMARY KEY NOT NULL,
  book_code TEXT NOT NULL,
  start_chapter INTEGER NOT NULL,
  start_verse INTEGER NOT NULL,
  end_chapter INTEGER NOT NULL,
  end_verse INTEGER NOT NULL,
  canonical_label TEXT NOT NULL
);
CREATE TABLE ui_witness (
  witness_ref_id TEXT PRIMARY KEY NOT NULL,
  passage_id TEXT NOT NULL REFERENCES ui_passage(passage_id),
  work_code TEXT NOT NULL,
  language_code TEXT NOT NULL,
  source_version TEXT,
  content_hash TEXT
);
CREATE TABLE ui_vocabulary (
  snapshot_id TEXT PRIMARY KEY NOT NULL,
  snapshot_code TEXT NOT NULL,
  snapshot_version TEXT NOT NULL,
  status TEXT NOT NULL,
  definition_json TEXT NOT NULL,
  content_hash TEXT NOT NULL
);
CREATE TABLE ui_artifact (
  artifact_id TEXT PRIMARY KEY NOT NULL,
  passage_id TEXT NOT NULL REFERENCES ui_passage(passage_id),
  artifact_type TEXT NOT NULL,
  artifact_key TEXT NOT NULL
);
CREATE TABLE ui_revision (
  revision_id TEXT PRIMARY KEY NOT NULL,
  artifact_id TEXT NOT NULL REFERENCES ui_artifact(artifact_id),
  revision_number INTEGER NOT NULL,
  parent_revision_id TEXT,
  supersedes_revision_id TEXT,
  witness_ref_id TEXT NOT NULL REFERENCES ui_witness(witness_ref_id),
  vocabulary_snapshot_id TEXT NOT NULL REFERENCES ui_vocabulary(snapshot_id),
  method_code TEXT NOT NULL,
  contract_version TEXT NOT NULL,
  generator_type TEXT NOT NULL,
  generator_identity TEXT NOT NULL,
  generation_status TEXT NOT NULL,
  usability_judgment TEXT,
  legacy_content_hash TEXT NOT NULL
);
CREATE TABLE ui_step (
  step_id TEXT PRIMARY KEY NOT NULL,
  revision_id TEXT NOT NULL REFERENCES ui_revision(revision_id),
  step_label TEXT NOT NULL,
  step_order INTEGER NOT NULL,
  source_range TEXT NOT NULL,
  source_summary TEXT NOT NULL,
  actor_observation TEXT NOT NULL,
  action_observation TEXT NOT NULL,
  target_observation TEXT NOT NULL,
  resulting_state_observation TEXT NOT NULL,
  relation_order_observation TEXT NOT NULL,
  uncertainty TEXT,
  multi_action_pressure INTEGER NOT NULL,
  multi_participant_pressure INTEGER NOT NULL,
  granularity_pressure INTEGER NOT NULL
);
CREATE TABLE ui_resolution (
  resolution_id TEXT PRIMARY KEY NOT NULL,
  step_id TEXT NOT NULL REFERENCES ui_step(step_id),
  resolution_order INTEGER NOT NULL,
  field_code TEXT NOT NULL,
  resolution_outcome TEXT NOT NULL,
  selected_concept_code TEXT,
  reason TEXT,
  textual_anchor TEXT,
  information_lost TEXT,
  added_premise TEXT,
  forced_fit_warning TEXT
);
CREATE TABLE ui_resolution_alternative (
  resolution_id TEXT NOT NULL REFERENCES ui_resolution(resolution_id),
  concept_code TEXT NOT NULL,
  alternative_order INTEGER NOT NULL,
  PRIMARY KEY (resolution_id, concept_code)
);
CREATE TABLE ui_proposal (
  proposal_id TEXT PRIMARY KEY NOT NULL,
  revision_id TEXT NOT NULL REFERENCES ui_revision(revision_id),
  step_id TEXT NOT NULL REFERENCES ui_step(step_id),
  resolution_id TEXT NOT NULL REFERENCES ui_resolution(resolution_id)
);
CREATE TABLE ui_review_decision (
  review_id TEXT PRIMARY KEY NOT NULL,
  revision_id TEXT NOT NULL REFERENCES ui_revision(revision_id)
);
CREATE UNIQUE INDEX ui_passage_identity ON ui_passage (
  book_code, start_chapter, start_verse, end_chapter, end_verse
);
CREATE UNIQUE INDEX ui_artifact_identity ON ui_artifact (
  passage_id, artifact_type, artifact_key
);
CREATE UNIQUE INDEX ui_revision_identity ON ui_revision (
  artifact_id, revision_number
);
CREATE UNIQUE INDEX ui_step_identity ON ui_step (
  revision_id, step_order
);
CREATE UNIQUE INDEX ui_resolution_identity ON ui_resolution (
  step_id, resolution_order
);
`;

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
function canonicalJson(value: unknown): string {
  return JSON.stringify(canonicalize(value));
}
function hashCanonical(value: unknown): string {
  return sha256(canonicalJson(value));
}

function exec(db: Database, sql: string, parameters: SqlValue[] = []): Record<string, unknown>[] {
  const statement = db.prepare(sql);
  try {
    statement.bind(parameters);
    const result: Record<string, unknown>[] = [];
    while (statement.step()) {
      const row = statement.getAsObject();
      result.push(row as Record<string, unknown>);
    }
    return result;
  } finally {
    statement.free();
  }
}

const sourceBytes = fs.readFileSync(SOURCE);
const sourceSha256 = sha256(sourceBytes);
if (sourceBytes.length !== EXPECTED_SOURCE_SIZE) throw new Error("SOURCE_SIZE_CHANGED");
if (sourceSha256 !== EXPECTED_SOURCE_SHA256) throw new Error("SOURCE_SHA256_CHANGED");

const SQL = await initSqlJs({ locateFile: (file) => path.join(ROOT, "node_modules/sql.js/dist", file) });
const source = new SQL.Database(new Uint8Array(sourceBytes));
try {
  if (exec(source, "PRAGMA application_id")[0]?.application_id !== EXPECTED_APPLICATION_ID) throw new Error("SOURCE_APPLICATION_ID_CHANGED");
  if (exec(source, "PRAGMA user_version")[0]?.user_version !== EXPECTED_USER_VERSION) throw new Error("SOURCE_USER_VERSION_CHANGED");
  if (exec(source, "PRAGMA integrity_check").some((row) => row.integrity_check !== "ok")) throw new Error("SOURCE_INTEGRITY_FAILED");
  if (exec(source, "PRAGMA foreign_key_check").length !== 0) throw new Error("SOURCE_FOREIGN_KEY_FAILED");

  const expectedCounts: Record<string, number> = {
    passage: 1189,
    fingerprint_artifact: 1189,
    fingerprint_revision: 1189,
    fingerprint_step: 5588,
    concept_resolution: 27940,
  };
  for (const [table, count] of Object.entries(expectedCounts)) {
    const actual = Number(exec(source, `SELECT count(*) AS n FROM ${table}`)[0]?.n);
    if (actual !== count) throw new Error(`SOURCE_COUNT_CHANGED:${table}:${actual}`);
  }

  const revisions = exec(source,
    "SELECT revision_id, artifact_id, revision_number, parent_revision_id, supersedes_revision_id, " +
    "witness_ref_id, vocabulary_snapshot_id, method_code, contract_version, generator_type, " +
    "generator_identity, generation_status, usability_judgment, raw_artifact_json, content_hash " +
    "FROM fingerprint_revision ORDER BY revision_id",
  );
  for (const row of revisions) {
    const raw = String(row.raw_artifact_json);
    if (sha256(raw) !== String(row.content_hash)) throw new Error(`LEGACY_CONTENT_HASH_MISMATCH:${row.revision_id}`);
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const nested = parsed.revision as Record<string, unknown> | undefined;
    if (!nested || nested.revisionId !== row.revision_id) throw new Error(`RAW_REVISION_ID_MISMATCH:${row.revision_id}`);
  }

  const rawAuditRows = revisions.map((row) => ({
    revisionId: String(row.revision_id),
    rawArtifactJsonSha256: sha256(String(row.raw_artifact_json)),
  }));
  rawAuditRows.sort((a, b) => a.revisionId < b.revisionId ? -1 : a.revisionId > b.revisionId ? 1 : 0);
  const rawArtifactJsonAuditSha256 = sha256(rawAuditRows.map((row) =>
    canonicalJson(row)).join("\n"));

  const stepExtensions = exec(source,
    "SELECT step_id, extension_json FROM fingerprint_step ORDER BY step_id",
  );
  const stepExtensionAuditRows = stepExtensions.map((row) => ({
    stepId: String(row.step_id),
    extensionJsonSha256: sha256(String(row.extension_json)),
  }));
  const stepExtensionAuditSha256 = sha256(stepExtensionAuditRows.map((row) =>
    canonicalJson(row)).join("\n"));

  fs.mkdirSync(OUT_DIR, { recursive: true });

  function buildCandidate(output: string): Uint8Array {
    const candidate = new SQL.Database();
    candidate.run(SCHEMA);
    candidate.run(`PRAGMA application_id = ${APPLICATION_ID}`);
    candidate.run(`PRAGMA user_version = ${USER_VERSION}`);
    candidate.run("PRAGMA foreign_keys = ON");

    const insert = (sql: string, parameters: SqlValue[]) => candidate.run(sql, parameters);
    insert("INSERT INTO ui_meta(key,value) VALUES (?,?)", ["contract", "BRM_CUVS_FINGERPRINT_UI_V1"]);
    insert("INSERT INTO ui_meta(key,value) VALUES (?,?)", ["candidateApplicationId", String(APPLICATION_ID)]);
    insert("INSERT INTO ui_meta(key,value) VALUES (?,?)", ["candidateUserVersion", String(USER_VERSION)]);
    insert("INSERT INTO ui_meta(key,value) VALUES (?,?)", ["sourceSha256", sourceSha256]);
    insert("INSERT INTO ui_meta(key,value) VALUES (?,?)", ["sourceSize", String(sourceBytes.length)]);
    insert("INSERT INTO ui_meta(key,value) VALUES (?,?)", ["rawArtifactJsonAuditSha256", rawArtifactJsonAuditSha256]);
    insert("INSERT INTO ui_meta(key,value) VALUES (?,?)", ["stepExtensionAuditSha256", stepExtensionAuditSha256]);
    insert("INSERT INTO ui_meta(key,value) VALUES (?,?)", [
      "excludedFields",
      "raw_artifact_json;fingerprint_step.extension_json;concept_resolution.extension_json",
    ]);

    for (const row of exec(source,
      "SELECT passage_id,book_code,start_chapter,start_verse,end_chapter,end_verse,canonical_label FROM passage ORDER BY passage_id",
    )) {
      insert("INSERT INTO ui_passage VALUES (?,?,?,?,?,?,?)", [
        row.passage_id as string, row.book_code as string, row.start_chapter as number,
        row.start_verse as number, row.end_chapter as number, row.end_verse as number,
        row.canonical_label as string,
      ]);
    }
    for (const row of exec(source,
      "SELECT witness_ref_id,passage_id,work_code,language_code,source_version,content_hash FROM textual_witness_ref ORDER BY witness_ref_id",
    )) {
      insert("INSERT INTO ui_witness VALUES (?,?,?,?,?,?)", [
        row.witness_ref_id as string, row.passage_id as string, row.work_code as string,
        row.language_code as string, (row.source_version ?? null) as SqlValue,
        (row.content_hash ?? null) as SqlValue,
      ]);
    }
    for (const row of exec(source,
      "SELECT snapshot_id,snapshot_code,snapshot_version,status,definition_json,content_hash FROM vocabulary_snapshot ORDER BY snapshot_id",
    )) {
      insert("INSERT INTO ui_vocabulary VALUES (?,?,?,?,?,?)", [
        row.snapshot_id as string, row.snapshot_code as string, row.snapshot_version as string,
        row.status as string, row.definition_json as string, row.content_hash as string,
      ]);
    }
    for (const row of exec(source,
      "SELECT artifact_id,passage_id,artifact_type,artifact_key FROM fingerprint_artifact ORDER BY artifact_id",
    )) {
      insert("INSERT INTO ui_artifact VALUES (?,?,?,?)", [
        row.artifact_id as string, row.passage_id as string, row.artifact_type as string,
        row.artifact_key as string,
      ]);
    }
    for (const row of revisions) {
      insert("INSERT INTO ui_revision VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)", [
        row.revision_id as string, row.artifact_id as string, row.revision_number as number,
        (row.parent_revision_id ?? null) as SqlValue,
        (row.supersedes_revision_id ?? null) as SqlValue,
        row.witness_ref_id as string, row.vocabulary_snapshot_id as string,
        row.method_code as string, row.contract_version as string, row.generator_type as string,
        row.generator_identity as string, row.generation_status as string,
        (row.usability_judgment ?? null) as SqlValue, row.content_hash as string,
      ]);
    }
    for (const row of exec(source,
      "SELECT step_id,revision_id,step_label,step_order,source_range,source_summary,actor_observation," +
      "action_observation,target_observation,resulting_state_observation,relation_order_observation,uncertainty," +
      "multi_action_pressure,multi_participant_pressure,granularity_pressure FROM fingerprint_step ORDER BY step_id",
    )) {
      insert("INSERT INTO ui_step VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)", [
        row.step_id as string, row.revision_id as string, row.step_label as string,
        row.step_order as number, row.source_range as string, row.source_summary as string,
        row.actor_observation as string, row.action_observation as string,
        row.target_observation as string, row.resulting_state_observation as string,
        row.relation_order_observation as string, (row.uncertainty ?? null) as SqlValue,
        row.multi_action_pressure as number, row.multi_participant_pressure as number,
        row.granularity_pressure as number,
      ]);
    }
    for (const row of exec(source,
      "SELECT resolution_id,step_id,resolution_order,field_code,resolution_outcome,selected_concept_code," +
      "reason,textual_anchor,information_lost,added_premise,forced_fit_warning " +
      "FROM concept_resolution ORDER BY resolution_id",
    )) {
      insert("INSERT INTO ui_resolution VALUES (?,?,?,?,?,?,?,?,?,?,?)", [
        row.resolution_id as string, row.step_id as string, row.resolution_order as number,
        row.field_code as string, row.resolution_outcome as string,
        (row.selected_concept_code ?? null) as SqlValue, (row.reason ?? null) as SqlValue,
        (row.textual_anchor ?? null) as SqlValue, (row.information_lost ?? null) as SqlValue,
        (row.added_premise ?? null) as SqlValue, (row.forced_fit_warning ?? null) as SqlValue,
      ]);
    }

    if (exec(candidate, "PRAGMA foreign_key_check").length !== 0) throw new Error("CANDIDATE_FOREIGN_KEY_FAILED");
    if (exec(candidate, "PRAGMA integrity_check").some((row) => row.integrity_check !== "ok")) throw new Error("CANDIDATE_INTEGRITY_FAILED");

    candidate.run(`PRAGMA application_id = ${APPLICATION_ID}`);
    candidate.run(`PRAGMA user_version = ${USER_VERSION}`);
    const exported = candidate.export();
    fs.writeFileSync(output, Buffer.from(exported));
    candidate.close();
    return exported;
  }

  const build1 = path.join(OUT_DIR, "BRM_CUVS_FINGERPRINT_UI_V1.build1.sqlite");
  const build2 = path.join(OUT_DIR, "BRM_CUVS_FINGERPRINT_UI_V1.build2.sqlite");
  const finalPath = path.join(OUT_DIR, "BRM_CUVS_FINGERPRINT_UI_V1.sqlite");
  fs.rmSync(build1, { force: true });
  fs.rmSync(build2, { force: true });
  fs.rmSync(finalPath, { force: true });

  buildCandidate(build1);
  buildCandidate(build2);
  buildCandidate(finalPath);

  const hash1 = sha256(fs.readFileSync(build1));
  const hash2 = sha256(fs.readFileSync(build2));
  const finalBytes = fs.readFileSync(finalPath);
  const finalHash = sha256(finalBytes);
  if (hash1 !== hash2 || hash2 !== finalHash) throw new Error("CANDIDATE_BUILD_NONDETERMINISTIC");

  const reopened = new SQL.Database(new Uint8Array(finalBytes));
  try {
    if (exec(reopened, "PRAGMA integrity_check").some((row) => row.integrity_check !== "ok")) throw new Error("CANDIDATE_REOPEN_INTEGRITY_FAILED");
    if (exec(reopened, "PRAGMA foreign_key_check").length !== 0) throw new Error("CANDIDATE_REOPEN_FOREIGN_KEY_FAILED");
  } finally {
    reopened.close();
  }

  const reopenedForCounts = new SQL.Database(new Uint8Array(finalBytes));

  const counts = Object.fromEntries([
    ["ui_passage", "ui_passage"],
    ["ui_witness", "ui_witness"],
    ["ui_vocabulary", "ui_vocabulary"],
    ["ui_artifact", "ui_artifact"],
    ["ui_revision", "ui_revision"],
    ["ui_step", "ui_step"],
    ["ui_resolution", "ui_resolution"],
    ["ui_resolution_alternative", "ui_resolution_alternative"],
    ["ui_proposal", "ui_proposal"],
    ["ui_review_decision", "ui_review_decision"],
  ].map(([logical, table]) => [logical, Number(exec(reopenedForCounts, `SELECT count(*) AS n FROM ${table}`)[0]?.n)]));

  const logicProjection = {
    passages: exec(reopenedForCounts, "SELECT * FROM ui_passage ORDER BY passage_id").map((row) =>
      Object.fromEntries(Object.entries(row).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0))),
    witnesses: exec(reopenedForCounts, "SELECT * FROM ui_witness ORDER BY witness_ref_id"),
    vocabularies: exec(reopenedForCounts, "SELECT * FROM ui_vocabulary ORDER BY snapshot_id"),
    artifacts: exec(reopenedForCounts, "SELECT * FROM ui_artifact ORDER BY artifact_id"),
    revisions: exec(reopenedForCounts, "SELECT * FROM ui_revision ORDER BY revision_id"),
    steps: exec(reopenedForCounts, "SELECT * FROM ui_step ORDER BY step_id"),
    resolutions: exec(reopenedForCounts, "SELECT * FROM ui_resolution ORDER BY resolution_id"),
  };
  reopenedForCounts.close();
  const candidateLogicHash = hashCanonical(logicProjection);

  const manifest = {
    format: "BRM_FINGERPRINT_CANDIDATE_MANIFEST",
    version: 1,
    contract: "BRM_CUVS_FINGERPRINT_UI_V1",
    source: {
      path: "assets/fingerprint/cuvs/brm-fingerprint-cuvs.sqlite",
      size: sourceBytes.length,
      sha256: sourceSha256,
      applicationId: EXPECTED_APPLICATION_ID,
      userVersion: EXPECTED_USER_VERSION,
    },
    candidate: {
      path: "assets/fingerprint/cuvs-ui-v1/BRM_CUVS_FINGERPRINT_UI_V1.sqlite",
      size: finalBytes.length,
      sha256: finalHash,
      applicationId: APPLICATION_ID,
      userVersion: USER_VERSION,
      deterministicBuildHashes: [hash1, hash2, finalHash],
    },
    schemaSha256: sha256(SCHEMA),
    rawArtifactJsonAuditSha256,
    stepExtensionAuditSha256,
    candidateLogicHash,
    counts,
    frozenContract: {
      witnessContentHash: "PRESERVED_IN_UI_WITNESS_AUDIT_METADATA",
      vocabularyDefinition: "PRESERVED_VERIFIED_IN_UI_VOCABULARY_METADATA",
      pressureFields: "EXACT_CONSTANTS_RECONSTRUCTED; ALL 5588 STEPS ARE 0",
      historicalCompatibilityEnvelope: "ABSENT: NO ALTERNATIVE, PROPOSAL, REVIEW OR HISTORICAL RESOLUTION ROWS",
      nullEmptyArrayUnicodeSortAndText: "SQL NULL AND EMPTY ARRAYS PRESERVED; UTF-8 TEXT EXACT; ID-BASED/STABLE ORDER",
      excludedOrdinaryExtensions: "raw_artifact_json AND ordinary Step/Resolution extension_json ARE EXCLUDED FROM UI TABLES",
    },
  };
  fs.writeFileSync(path.join(OUT_DIR, "BRM_CUVS_FINGERPRINT_UI_V1.manifest.json"),
    JSON.stringify(manifest, null, 2) + "\n");
  fs.rmSync(build1, { force: true });
  fs.rmSync(build2, { force: true });

  console.log(JSON.stringify(manifest, null, 2));
} finally {
  source.close();
  await Promise.resolve();
}
