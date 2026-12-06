/// <reference types="node" />
import { createHash } from "node:crypto";
import { readFile, stat, writeFile, mkdir, rename, unlink, open } from "node:fs/promises";
import { dirname, join, basename, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import initSqlJs from "sql.js";
import type { Database, SqlJsStatic, SqlValue } from "sql.js";
import { hashReviewedThemeBytes } from "./reviewedThemeChainCanonicalJson.js";
import { buildReviewedThemeChainManifest } from "./reviewedThemeChainManifest.js";
import type { PreparedReviewedThemeDatasetModel } from "./reviewedThemeChainPrepared.js";
import { parseReviewedThemeChainWorkbook } from "./reviewedThemeChainWorkbookParser.js";
import { fail, normalizeSourceProvider, normalizeReviewedThemeCreatedAt, validatePreparedModel, validatePreparedModelForPublication, DEFAULT_SOURCE_PROVIDER } from "./reviewedThemeChainValidation.js";
import { parseReviewedThemeChainResearchBatch } from "./reviewedThemeChainResearchBatch.js";
import { readFileSync } from "node:fs";
import { SqliteReviewedThemeChainReader, validateReviewedThemeChainManifest } from "../../src/platform/sqlite/SqliteReviewedThemeChainReader.js";

export const APPLICATION_ID = 0x42525443;
export const SCHEMA_VERSION = 2;
export const TEMPORARY_CREATED_AT = "1970-01-01T00:00:00Z";

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export function resolveReviewedThemeCreatedAt(
  model: PreparedReviewedThemeDatasetModel,
  mode: "publication" | "temporary",
): string {
  if (mode === "temporary") {
    return model.revision.createdAt ?? TEMPORARY_CREATED_AT;
  }
  if (model.revision.createdAt === null) {
    fail("PUBLICATION_CREATED_AT_REQUIRED", "Formal publication requires a pre-bound createdAt.");
  }
  return model.revision.createdAt;
}

async function initializeRuntime(): Promise<SqlJsStatic> {
  const wasmPath = resolve("node_modules/sql.js/dist/sql-wasm.wasm");
  const wasm = new Uint8Array(await readFile(wasmPath));
  return initSqlJs({ wasmBinary: wasm.buffer });
}

export function parseArguments(arguments_: readonly string[]): {
  readonly input: string;
  readonly output: string;
  readonly manifest: string;
  readonly inspection: string | undefined;
  readonly datasetCode: string;
  readonly revisionNumber: number;
  readonly sourceProvider: string;
  readonly createdAt: string | undefined;
} {
  let input: string | undefined;
  let output: string | undefined;
  let manifest: string | undefined;
  let inspection: string | undefined;
  let datasetCode = "MARK_2KINGS_01_16";
  let revisionNumber = 1;
  let sourceProvider = DEFAULT_SOURCE_PROVIDER;
  let createdAt: string | undefined;
  const positional: string[] = [];
  for (let index = 0; index < arguments_.length; index += 1) {
    const argument = arguments_[index];
    if (argument === "--") continue;
    if (!argument.startsWith("--")) {
      positional.push(argument);
      continue;
    }
    if (argument === "--input" || argument === "--output" || argument === "--manifest" || argument === "--inspection" || argument === "--dataset-code" || argument === "--revision-number" || argument === "--source-provider" || argument === "--created-at") {
      const value = arguments_[index + 1];
      if (!value || value.startsWith("--")) fail("ARGUMENT_INVALID", `${argument} requires a value.`);
      index += 1;
      if (argument === "--input") input = value;
      if (argument === "--output") output = value;
      if (argument === "--manifest") manifest = value;
      if (argument === "--inspection") inspection = resolve(value);
      if (argument === "--dataset-code") datasetCode = value;
      if (argument === "--revision-number") revisionNumber = Number(value);
      if (argument === "--source-provider") sourceProvider = normalizeSourceProvider(value);
      if (argument === "--created-at") createdAt = value;
    } else {
      fail("ARGUMENT_INVALID", "Unknown importer argument.", { argument });
    }
  }
  if (!input && positional.length >= 3) {
    input = positional[0];
    output = positional[1];
    manifest = positional[2];
    if (positional.length >= 6) {
      inspection = resolve(positional[3]);
      datasetCode = positional[4];
      revisionNumber = Number(positional[5]);
    } else if (positional.length >= 5) {
      datasetCode = positional[3];
      revisionNumber = Number(positional[4]);
    }
  }
  if (!input || !output || !manifest) fail("ARGUMENT_INVALID", "--input, --output, and --manifest are required.");
  if (!Number.isSafeInteger(revisionNumber) || revisionNumber <= 0) fail("ARGUMENT_INVALID", "revision number must be a positive integer.");
  if (datasetCode !== "MARK_2KINGS_01_16") fail("ARGUMENT_INVALID", "Only the initial dataset code is authorized.");
  return { input: resolve(input), output: resolve(output), manifest: resolve(manifest), inspection, datasetCode, revisionNumber, sourceProvider, createdAt };
}

function scalar(database: Database, sql: string): number {
  const row = database.exec(sql)[0]?.values[0]?.[0];
  if (typeof row !== "number") fail("SQLITE_INVALID_METADATA", "SQLite numeric metadata is unavailable.");
  return row;
}

function tableRows(database: Database, table: string): unknown[][] {
  return database.exec(`SELECT * FROM "${table}"`)[0]?.values ?? [];
}

async function unlinkIfExists(path: string): Promise<void> {
  try {
    await unlink(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}

function revisionRows(database: Database): Array<{
  readonly revisionId: string;
  readonly revisionNumber: number;
  readonly publicationStatus: "DRAFT" | "PUBLISHED" | "SUPERSEDED";
  readonly sourceLockStatus: "WORKING" | "FROZEN_FOR_DEVELOPMENT" | "SUPERSEDED";
  readonly parentRevisionId: string | null;
  readonly supersedesRevisionId: string | null;
  readonly sourceFileHash: string;
  readonly sourceFileName: string;
  readonly importerVersion: string;
  readonly contentHash: string;
  readonly sourceProvider: string;
}> {
  const rows = database.exec(
    "SELECT revision_id,revision_number,publication_status,source_lock_status,parent_revision_id,supersedes_revision_id,source_file_name,source_file_hash,importer_version,content_hash,source_provider FROM reviewed_theme_revision ORDER BY revision_number",
  )[0]?.values ?? [];
  return rows.map((row) => ({
    revisionId: String(row[0]),
    revisionNumber: Number(row[1]),
    publicationStatus: row[2] as "DRAFT" | "PUBLISHED" | "SUPERSEDED",
    sourceLockStatus: row[3] as "WORKING" | "FROZEN_FOR_DEVELOPMENT" | "SUPERSEDED",
    parentRevisionId: row[4] === null ? null : String(row[4]),
    supersedesRevisionId: row[5] === null ? null : String(row[5]),
    sourceFileName: String(row[6]),
    sourceFileHash: String(row[7]),
    importerVersion: String(row[8]),
    contentHash: String(row[9]),
    sourceProvider: String(row[10]),
  }));
}

export async function publishCheckedAssetPair(options: {
  readonly sqliteTemp: string;
  readonly manifestTemp: string;
  readonly sqliteTarget: string;
  readonly manifestTarget: string;
  readonly failAfterSqliteReplacement?: boolean;
  readonly expectedSqliteSha256?: string | null;
  readonly expectedManifestSha256?: string | null;
  readonly verifyAfterPublication?: () => Promise<void>;
}): Promise<void> {
  const [sqliteBytes, manifestBytes] = await Promise.all([
    readFile(options.sqliteTemp),
    readFile(options.manifestTemp),
  ]);
  let manifest: { schemaVersion?: unknown; sqliteSha256?: unknown };
  try {
    manifest = JSON.parse(manifestBytes.toString("utf8")) as { schemaVersion?: unknown; sqliteSha256?: unknown };
  } catch {
    fail("MANIFEST_INVALID", "The candidate manifest is not valid JSON.");
  }
  if (manifest.schemaVersion !== 3 || typeof manifest.sqliteSha256 !== "string") {
    fail("MANIFEST_INVALID", "The candidate manifest does not satisfy schema v3.");
  }
  if (sha256(sqliteBytes) !== manifest.sqliteSha256) {
    fail("MANIFEST_SQLITE_SHA256_MISMATCH", "Candidate SQLite SHA-256 does not match manifest.");
  }

  const pair = [
    { temp: options.sqliteTemp, target: options.sqliteTarget },
    { temp: options.manifestTemp, target: options.manifestTarget },
  ] as const;
  const originals = new Map<string, Uint8Array>();
  for (const item of pair) {
    try {
      originals.set(item.target, await readFile(item.target));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  const backups = new Map<string, string>();
  const installed = new Set<string>();
  try {
    for (const item of pair) {
      const original = originals.get(item.target);
      const expected = item.target === options.sqliteTarget ? options.expectedSqliteSha256 : options.expectedManifestSha256;
      if (expected !== undefined && (original ? sha256(original) : null) !== expected) {
        fail("ASSET_CHANGED_BEFORE_PUBLICATION", "The published asset pair changed while preparing the candidate.");
      }
      if (original) {
        const backup = `${item.target}.backup-${process.pid}`;
        try {
          await stat(backup);
          fail("PUBLICATION_BACKUP_EXISTS", "A prior publication backup requires explicit recovery.");
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
        }
        await rename(item.target, backup);
        backups.set(item.target, backup);
        if (sha256(await readFile(backup)) !== sha256(original)) {
          fail("ASSET_CHANGED_BEFORE_PUBLICATION", "The asset changed during checked replacement.");
        }
      }
    }
    await rename(options.sqliteTemp, options.sqliteTarget);
    installed.add(options.sqliteTarget);
    if (options.failAfterSqliteReplacement) {
      fail("PUBLICATION_INTERRUPTION_TEST", "Synthetic interruption after checked SQLite replacement.");
    }
    await rename(options.manifestTemp, options.manifestTarget);
    installed.add(options.manifestTarget);

    const publishedSqlite = await readFile(options.sqliteTarget);
    const publishedManifestBytes = await readFile(options.manifestTarget);
    const publishedManifest = JSON.parse(publishedManifestBytes.toString("utf8")) as { schemaVersion?: unknown; sqliteSha256?: unknown };
    if (publishedManifest.schemaVersion !== 3 ||
      typeof publishedManifest.sqliteSha256 !== "string" ||
      sha256(publishedSqlite) !== publishedManifest.sqliteSha256 ||
      sha256(publishedSqlite) !== sha256(sqliteBytes) ||
      sha256(publishedManifestBytes) !== sha256(manifestBytes)) {
      fail("POST_PUBLICATION_PAIR_MISMATCH", "Published SQLite and manifest do not verify as a pair.");
    }
    await options.verifyAfterPublication?.();
  } catch (error) {
    const recoveryErrors: unknown[] = [];
    for (const item of pair) {
      try {
        if (installed.has(item.target)) await unlinkIfExists(item.target);
        const backup = backups.get(item.target);
        if (backup) await rename(backup, item.target);
      } catch (recoveryError) {
        recoveryErrors.push(recoveryError);
      }
    }
    await unlinkIfExists(options.sqliteTemp);
    await unlinkIfExists(options.manifestTemp);
    if (recoveryErrors.length) throw new AggregateError([error, ...recoveryErrors], "PUBLICATION_RECOVERY_FAILED: preserved backups require recovery.");
    throw error;
  }
  for (const backup of backups.values()) await unlinkIfExists(backup);
}

function insertPreparedRevision(
  database: Database,
  model: PreparedReviewedThemeDatasetModel,
  includeDataset: boolean,
  mode: "publication" | "temporary" = "publication",
): readonly string[] {
  if (mode === "publication") validatePreparedModelForPublication(model);
  else validatePreparedModel(model);
  const createdAt = resolveReviewedThemeCreatedAt(model, mode);
  const deferredTransitionIds: string[] = [];
    const insert = (sql: string, values: readonly SqlValue[]) => database.run(sql, [...values]);
    if (includeDataset) {
    insert("INSERT INTO reviewed_theme_dataset (dataset_id,dataset_code,title) VALUES (?,?,?)",
      [model.dataset.datasetId, model.dataset.datasetCode, model.dataset.title]);
    }
    insert("INSERT INTO reviewed_theme_revision (revision_id,dataset_id,revision_number,parent_revision_id,supersedes_revision_id,publication_status,source_lock_status,source_file_name,source_file_hash,importer_version,content_hash,change_summary,created_at,source_provider) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
      [model.revision.revisionId, model.dataset.datasetId, model.revision.revisionNumber, model.revision.parentRevisionId, model.revision.supersedesRevisionId, model.revision.publicationStatus,
        model.revision.sourceLockStatus, model.revision.sourceFileName, model.revision.sourceFileHash, model.revision.importerVersion,
        model.revision.contentHash, model.revision.changeSummary,
        createdAt,
        model.revision.sourceProvider]);
    for (const member of model.members) {
      insert("INSERT INTO reviewed_theme_member (member_id,revision_id,member_key,work_code,book_code,book_label,start_chapter,end_chapter,canonical_order) VALUES (?,?,?,?,?,?,?,?,?)",
        [member.memberId, model.revision.revisionId, member.memberKey, member.workCode, member.bookCode, member.bookLabel,
          member.startChapter, member.endChapter, member.canonicalOrder]);
    }
    for (const chapter of model.chapters) {
      insert("INSERT INTO reviewed_theme_chapter (chapter_theme_id,revision_id,sequence_no,theme_name,theme_short_label,common_question,compact_question,boundary_counterevidence,research_status,research_confidence,research_provenance_json,display_order,source_sheet,source_row) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        [chapter.chapterThemeId, model.revision.revisionId, chapter.sequenceNo, chapter.themeName, chapter.themeShortLabel,
          chapter.commonQuestion, chapter.compactQuestion, chapter.boundaryCounterevidence, chapter.researchStatus,
          chapter.researchConfidence, chapter.researchProvenance ? JSON.stringify(chapter.researchProvenance) : null,
          chapter.displayOrder, chapter.sourceSheet, chapter.sourceRow]);
      for (const member of chapter.memberContent) {
        insert("INSERT INTO reviewed_theme_chapter_member (chapter_member_id,chapter_theme_id,member_id,chapter_number,summary,action_chain) VALUES (?,?,?,?,?,?)",
          [member.chapterMemberId, chapter.chapterThemeId, member.memberId, member.chapterNumber, member.summary, member.actionChain]);
      }
      for (const step of chapter.steps) {
        insert("INSERT INTO reviewed_theme_step (theme_step_id,chapter_theme_id,row_type,source_row_type,step_no,focus,correspondence,strength_code,strength_label,evidence_strength,support_assessment,research_provenance_json,anomaly,interpretation,display_order,source_sheet,source_row) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
          [step.themeStepId, chapter.chapterThemeId, step.rowType, step.sourceRowType, step.stepNo, step.focus,
            step.correspondence, step.strengthCode, step.strengthLabel, step.evidenceStrength, step.supportAssessment,
            step.researchProvenance ? JSON.stringify(step.researchProvenance) : null,
            step.anomaly, step.interpretation,
            step.displayOrder, step.sourceSheet, step.sourceRow]);
        for (const member of step.memberContent) {
          insert("INSERT INTO reviewed_theme_step_member (step_member_id,theme_step_id,member_id,source_reference,observation,reference_kind) VALUES (?,?,?,?,?,?)",
            [member.stepMemberId, step.themeStepId, member.memberId, member.sourceReference, member.observation, member.referenceKind]);
          for (const anchor of member.anchors) {
            insert("INSERT INTO reviewed_theme_anchor (anchor_id,step_member_id,anchor_order,work_code,book_code,start_chapter,start_verse,end_chapter,end_verse,source_reference) VALUES (?,?,?,?,?,?,?,?,?,?)",
              [anchor.anchorId, member.stepMemberId, anchor.anchorOrder, anchor.workCode, anchor.bookCode,
                anchor.startChapter, anchor.startVerse, anchor.endChapter, anchor.endVerse, anchor.sourceReference]);
          }
        }
      }
    }
    for (const transition of model.transitions) {
      const chapterIds = new Set(model.chapters.map((chapter) => chapter.chapterThemeId));
      if (!chapterIds.has(transition.fromChapterThemeId) || !chapterIds.has(transition.toChapterThemeId)) {
        if (mode === "temporary") {
          deferredTransitionIds.push(transition.transitionId);
          continue;
        }
        fail("TRANSITION_ENDPOINT_MISSING", "Formal SQLite import has a Transition with missing Chapter endpoints.", {
          transitionId: transition.transitionId,
          fromChapterThemeId: transition.fromChapterThemeId,
          toChapterThemeId: transition.toChapterThemeId,
        });
      }
      insert("INSERT INTO reviewed_theme_transition (transition_id,revision_id,from_chapter_theme_id,to_chapter_theme_id,transition_label,explanation,strength_label) VALUES (?,?,?,?,?,?,?)",
        [transition.transitionId, model.revision.revisionId, transition.fromChapterThemeId, transition.toChapterThemeId,
          transition.transitionLabel, transition.explanation, transition.strengthLabel]);
    }
    for (const note of model.notes) {
      insert("INSERT INTO reviewed_theme_note (note_id,revision_id,chapter_theme_id,note_type,title,content,display_order) VALUES (?,?,?,?,?,?,?)",
        [note.noteId, model.revision.revisionId, note.chapterThemeId, note.noteType, note.title, note.content, note.displayOrder]);
    }
    return Object.freeze(deferredTransitionIds);
}

function emptyDatabase(runtime: SqlJsStatic): Database {
  const database = new runtime.Database();
  database.run(readFileSync(fileURLToPath(new URL("./reviewedThemeChainSchema.sql", import.meta.url)), "utf8"));
  database.run(`PRAGMA application_id=${APPLICATION_ID}; PRAGMA user_version=${SCHEMA_VERSION}`);
  return database;
}

export async function createReviewedThemeChainDatabase(
  runtime: SqlJsStatic,
  model: PreparedReviewedThemeDatasetModel,
): Promise<Uint8Array> {
  const database = emptyDatabase(runtime);
  try {
    database.run("BEGIN");
    insertPreparedRevision(database, model, true);
    checkIntegrity(database);
    database.run("COMMIT");
    return database.export();
  } finally {
    database.close();
  }
}

export async function createTemporaryReviewedThemeChainDatabase(
  runtime: SqlJsStatic,
  model: PreparedReviewedThemeDatasetModel,
): Promise<{ readonly bytes: Uint8Array; readonly deferredTransitionIds: readonly string[] }> {
  const database = emptyDatabase(runtime);
  try {
    database.run("BEGIN");
    const deferredTransitionIds = insertPreparedRevision(database, model, true, "temporary");
    checkIntegrity(database);
    database.run("COMMIT");
    return { bytes: database.export(), deferredTransitionIds };
  } finally {
    database.close();
  }
}

const TABLES = [
  "reviewed_theme_dataset", "reviewed_theme_revision", "reviewed_theme_member", "reviewed_theme_chapter",
  "reviewed_theme_chapter_member", "reviewed_theme_step", "reviewed_theme_step_member", "reviewed_theme_anchor",
  "reviewed_theme_transition", "reviewed_theme_note",
] as const;

function checkIntegrity(database: Database): void {
  if (database.exec("PRAGMA foreign_key_check").length > 0) fail("FOREIGN_KEY_CHECK_FAILED", "Foreign key check is not empty.");
  if (database.exec("PRAGMA integrity_check")[0]?.values[0]?.[0] !== "ok") fail("INTEGRITY_CHECK_FAILED", "SQLite integrity check failed.");
  if (scalar(database, "PRAGMA application_id") !== APPLICATION_ID) fail("SCHEMA_APPLICATION_ID_MISMATCH", "Application ID mismatch.");
}

function verifyPreservedRows(before: Database, after: Database, supersededId?: string): void {
  for (const table of TABLES) {
    const original = before.exec(`SELECT * FROM ${table} ORDER BY 1`)[0];
    if (!original) continue;
    const retained = after.exec(`SELECT * FROM ${table} ORDER BY 1`)[0];
    if (!retained) fail("OLD_REVISION_PARITY_FAILED", "Previous records are missing.", { table });
    const retainedById = new Map(retained.values.map((row) => [row[0], row]));
    for (const originalRow of original.values) {
      const row = retainedById.get(originalRow[0]);
      if (!row) fail("OLD_REVISION_PARITY_FAILED", "A previous record is missing.", { table, id: originalRow[0] });
      for (const [index, column] of original.columns.entries()) {
        if (table === "reviewed_theme_revision" && originalRow[0] === supersededId &&
          (column === "publication_status" || column === "source_lock_status")) continue;
        if (originalRow[index] !== row[retained.columns.indexOf(column)]) {
          fail("OLD_REVISION_PARITY_FAILED", "Previous content or provenance changed.", { table, column, id: originalRow[0] });
        }
      }
    }
  }
}

export function migrateReviewedThemeChainDatabase(runtime: SqlJsStatic, bytes: Uint8Array): Uint8Array {
  const database = new runtime.Database(new Uint8Array(bytes));
  const original = new runtime.Database(new Uint8Array(bytes));
  try {
    database.run("PRAGMA foreign_keys=ON");
    checkIntegrity(database);
    const version = scalar(database, "PRAGMA user_version");
    if (version === SCHEMA_VERSION) {
      database.run("BEGIN");
      try {
        const chapterColumns = new Set((database.exec("PRAGMA table_info(reviewed_theme_chapter)")[0]?.values ?? []).map((row) => String(row[1])));
        if (!chapterColumns.has("research_confidence")) {
          database.run("ALTER TABLE reviewed_theme_chapter ADD COLUMN research_confidence TEXT NOT NULL DEFAULT 'UNCLASSIFIED'");
        }
        if (!chapterColumns.has("research_provenance_json")) {
          database.run("ALTER TABLE reviewed_theme_chapter ADD COLUMN research_provenance_json TEXT");
        }
        const stepColumns = new Set((database.exec("PRAGMA table_info(reviewed_theme_step)")[0]?.values ?? []).map((row) => String(row[1])));
        if (!stepColumns.has("evidence_strength")) {
          database.run("ALTER TABLE reviewed_theme_step ADD COLUMN evidence_strength TEXT NOT NULL DEFAULT 'UNCLASSIFIED'");
        }
        if (!stepColumns.has("support_assessment")) {
          database.run("ALTER TABLE reviewed_theme_step ADD COLUMN support_assessment TEXT NOT NULL DEFAULT 'UNCLASSIFIED'");
        }
        if (!stepColumns.has("research_provenance_json")) {
          database.run("ALTER TABLE reviewed_theme_step ADD COLUMN research_provenance_json TEXT");
        }
        for (const row of revisionRows(database)) normalizeSourceProvider(row.sourceProvider);
        verifyPreservedRows(original, database);
        checkIntegrity(database);
        database.run("COMMIT");
      } catch (error) {
        database.run("ROLLBACK");
        throw error;
      }
      return database.export();
    }
    if (version !== 1) fail("SCHEMA_USER_VERSION_MISMATCH", "Only schema 1 can migrate to schema 2.");
    database.run("BEGIN");
    try {
      database.run("ALTER TABLE reviewed_theme_revision ADD COLUMN source_provider TEXT NOT NULL DEFAULT 'AloudBibles'");
      const chapterColumns = new Set((database.exec("PRAGMA table_info(reviewed_theme_chapter)")[0]?.values ?? []).map((row) => String(row[1])));
      if (!chapterColumns.has("research_confidence")) database.run("ALTER TABLE reviewed_theme_chapter ADD COLUMN research_confidence TEXT NOT NULL DEFAULT 'UNCLASSIFIED'");
      if (!chapterColumns.has("research_provenance_json")) database.run("ALTER TABLE reviewed_theme_chapter ADD COLUMN research_provenance_json TEXT");
      const stepColumns = new Set((database.exec("PRAGMA table_info(reviewed_theme_step)")[0]?.values ?? []).map((row) => String(row[1])));
      if (!stepColumns.has("evidence_strength")) database.run("ALTER TABLE reviewed_theme_step ADD COLUMN evidence_strength TEXT NOT NULL DEFAULT 'UNCLASSIFIED'");
      if (!stepColumns.has("support_assessment")) database.run("ALTER TABLE reviewed_theme_step ADD COLUMN support_assessment TEXT NOT NULL DEFAULT 'UNCLASSIFIED'");
      if (!stepColumns.has("research_provenance_json")) database.run("ALTER TABLE reviewed_theme_step ADD COLUMN research_provenance_json TEXT");
      database.run(`PRAGMA user_version=${SCHEMA_VERSION}`);
      verifyPreservedRows(original, database);
      checkIntegrity(database);
      database.run("COMMIT");
    } catch (error) {
      database.run("ROLLBACK");
      throw error;
    }
    return database.export();
  } finally {
    original.close();
    database.close();
  }
}

export function reviewedThemeRevisionResearchRows(database: Database, revisionId: string): Record<string, unknown[][]> {
  const chapterIds = "SELECT chapter_theme_id FROM reviewed_theme_chapter WHERE revision_id=?";
  const stepIds = `SELECT theme_step_id FROM reviewed_theme_step WHERE chapter_theme_id IN (${chapterIds})`;
  const stepMemberIds = `SELECT step_member_id FROM reviewed_theme_step_member WHERE theme_step_id IN (${stepIds})`;
  const predicates: Record<string, string> = {
    reviewed_theme_member: "revision_id=?",
    reviewed_theme_chapter: "revision_id=?",
    reviewed_theme_chapter_member: `chapter_theme_id IN (${chapterIds})`,
    reviewed_theme_step: `chapter_theme_id IN (${chapterIds})`,
    reviewed_theme_step_member: `theme_step_id IN (${stepIds})`,
    reviewed_theme_anchor: `step_member_id IN (${stepMemberIds})`,
    reviewed_theme_transition: "revision_id=?",
    reviewed_theme_note: "revision_id=?",
  };
  return Object.fromEntries(Object.entries(predicates).map(([table, predicate]) =>
    [table, database.exec(`SELECT * FROM ${table} WHERE ${predicate} ORDER BY 1`, [revisionId])[0]?.values ?? []]));
}

export async function appendReviewedThemeChainRevision(
  runtime: SqlJsStatic,
  existingBytes: Uint8Array,
  model: PreparedReviewedThemeDatasetModel,
): Promise<Uint8Array> {
  const database = new runtime.Database(migrateReviewedThemeChainDatabase(runtime, existingBytes));
  const original = new runtime.Database(new Uint8Array(existingBytes));
  try {
    database.run("PRAGMA foreign_keys=ON");
    const published = revisionRows(database).filter((revision) => revision.publicationStatus === "PUBLISHED");
    const current = published[0];
    if (published.length !== 1 || !current || model.revision.revisionNumber !== current.revisionNumber + 1 ||
      model.revision.parentRevisionId !== current.revisionId || model.revision.supersedesRevisionId !== current.revisionId) {
      fail("REVISION_LINEAGE_INVALID", "Append requires the next revision with the exact published parent and supersedes identity.");
    }
    if (JSON.stringify(tableRows(database, "reviewed_theme_dataset")) !==
      JSON.stringify([[model.dataset.datasetId, model.dataset.datasetCode, model.dataset.title]])) {
      fail("DATASET_PARITY_FAILED", "The candidate must retain dataset identity and metadata.");
    }
    database.run("BEGIN");
    try {
      database.run("UPDATE reviewed_theme_revision SET publication_status='SUPERSEDED',source_lock_status='SUPERSEDED' WHERE revision_id=?", [current.revisionId]);
      insertPreparedRevision(database, model, false);
      verifyPreservedRows(original, database, current.revisionId);
      checkIntegrity(database);
      database.run("COMMIT");
    } catch (error) {
      database.run("ROLLBACK");
      throw error;
    }
    const bytes = database.export();
    await verifyReviewedThemeChainDatabase(runtime, bytes, model);
    return bytes;
  } finally {
    original.close();
    database.close();
  }
}

export async function verifyReviewedThemeChainDatabase(runtime: SqlJsStatic, bytes: Uint8Array, model: PreparedReviewedThemeDatasetModel): Promise<Record<string, number>> {
  const database = new runtime.Database(new Uint8Array(bytes));
  try {
    if (database.exec("PRAGMA foreign_key_check").length > 0) fail("FOREIGN_KEY_CHECK_FAILED", "Foreign key check is not empty.");
    if (database.exec("PRAGMA integrity_check")[0]?.values[0]?.[0] !== "ok") fail("INTEGRITY_CHECK_FAILED", "SQLite integrity check failed.");
    if (scalar(database, "PRAGMA application_id") !== APPLICATION_ID) fail("SCHEMA_APPLICATION_ID_MISMATCH", "Application ID mismatch.");
    if (scalar(database, "PRAGMA user_version") !== SCHEMA_VERSION) fail("SCHEMA_USER_VERSION_MISMATCH", "Schema version mismatch.");
    const tables = TABLES;
    const counts = Object.fromEntries(tables.map((table) => [table, scalar(database, `SELECT count(*) FROM ${table}`)]));
    const revisionCount = scalar(database, "SELECT count(*) FROM reviewed_theme_revision");
    if (counts.reviewed_theme_dataset !== 1 ||
      counts.reviewed_theme_member !== model.members.length * revisionCount ||
      counts.reviewed_theme_chapter !== model.chapters.length * revisionCount) {
      fail("DATABASE_PARITY_FAILED", "Database table counts do not match Prepared model.");
    }
    const expected = emptyDatabase(runtime);
    try {
      // This non-published projection has no ancestor rows; the real candidate is checked with foreign keys enabled.
      expected.run("PRAGMA foreign_keys=OFF");
      insertPreparedRevision(expected, model, true);
      if (JSON.stringify(reviewedThemeRevisionResearchRows(database, model.revision.revisionId)) !==
        JSON.stringify(reviewedThemeRevisionResearchRows(expected, model.revision.revisionId))) {
        fail("DATABASE_PARITY_FAILED", "Complete revision research content does not match Prepared model.");
      }
      const revision = revisionRows(database).find((row) => row.revisionId === model.revision.revisionId);
      if (!revision || revision.sourceProvider !== model.revision.sourceProvider ||
        revision.contentHash !== model.revision.contentHash || revision.sourceFileHash !== model.revision.sourceFileHash ||
        revision.importerVersion !== model.revision.importerVersion ||
        revision.parentRevisionId !== model.revision.parentRevisionId ||
        revision.supersedesRevisionId !== model.revision.supersedesRevisionId) {
        fail("DATABASE_PARITY_FAILED", "Revision provenance does not match Prepared model.");
      }
    } finally {
      expected.close();
    }
    return counts;
  } finally {
    database.close();
  }
}

export async function validateReviewedThemeChainResearchBatchTemporarily(sourceFile: string): Promise<{
  readonly model: PreparedReviewedThemeDatasetModel;
  readonly sqliteSha256: string;
  readonly deterministicRerun: boolean;
  readonly counts: Record<string, number>;
  readonly deferredTransitionIds: readonly string[];
}> {
  const sourceStat = await stat(sourceFile);
  const sourceBytes = await readFile(sourceFile);
  const sourceSha256 = sha256(sourceBytes);
  const parsed = await parseReviewedThemeChainResearchBatch(sourceFile, sourceSha256, sourceStat.size);
  const runtime = await initializeRuntime();
  const first = await createTemporaryReviewedThemeChainDatabase(runtime, parsed.model);
  const sqliteBytes = first.bytes;
  const rerun = await parseReviewedThemeChainResearchBatch(sourceFile, sourceSha256, sourceStat.size);
  const rerunResult = await createTemporaryReviewedThemeChainDatabase(runtime, rerun.model);
  const rerunSqliteBytes = rerunResult.bytes;
  const deterministicRerun = sha256(sqliteBytes) === sha256(rerunSqliteBytes) &&
    Buffer.from(sqliteBytes).equals(Buffer.from(rerunSqliteBytes));
  if (!deterministicRerun) {
    fail("RESEARCH_BATCH_DETERMINISM_FAILED", "Repeated JSON normalization and SQLite creation differ.");
  }
  const database = new runtime.Database(sqliteBytes);
  try {
    if (database.exec("PRAGMA integrity_check")[0]?.values[0]?.[0] !== "ok") {
      fail("RESEARCH_BATCH_SQLITE_INVALID", "Temporary SQLite integrity check failed.");
    }
    if (database.exec("PRAGMA foreign_key_check").length > 0) {
      fail("RESEARCH_BATCH_SQLITE_INVALID", "Temporary SQLite foreign-key check failed.");
    }
    const counts: Record<string, number> = {};
    for (const table of TABLES) {
      counts[table] = scalar(database, `SELECT count(*) FROM ${table}`);
    }
    return {
      model: parsed.model,
      sqliteSha256: sha256(sqliteBytes),
      deterministicRerun,
      counts,
      deferredTransitionIds: first.deferredTransitionIds,
    };
  } finally {
    database.close();
  }
}

export async function importReviewedThemeChainWorkbook(options: {
  readonly input: string;
  readonly output: string;
  readonly manifest: string;
  readonly inspection?: string;
  readonly revisionNumber: number;
  readonly datasetCode: string;
  readonly sourceProvider?: string;
  readonly createdAt?: string;
}): Promise<{ readonly status: "PUBLISHED" | "NO_OP"; readonly manifest: unknown; readonly sqliteSha256: string }> {
  const expectedFileName = options.revisionNumber === 3 ? "下载更新后的冻结开发版 Excel.xlsx" : "冻结开发版 Excel.xlsx";
  if (basename(options.input) !== expectedFileName) fail("SOURCE_FILE_NAME_INVALID", "The frozen source filename is required.", { filename: basename(options.input) });
  const sourceProvider = normalizeSourceProvider(options.sourceProvider);
  const createdAt = options.createdAt === undefined
    ? null
    : normalizeReviewedThemeCreatedAt(options.createdAt);
  const beforeStat = await stat(options.input);
  const sourceBytes = await readFile(options.input);
  const sourceSha256 = hashReviewedThemeBytes(sourceBytes);
  if (![1, 2, 3].includes(options.revisionNumber) || options.datasetCode !== "MARK_2KINGS_01_16") {
    fail("REVISION_NOT_AUTHORIZED", "Only the initial dataset and Revisions 1 through 3 are authorized.");
  }
  const result = await parseReviewedThemeChainWorkbook(options.input, sourceSha256, beforeStat.size, options.revisionNumber, sourceProvider, createdAt);
  if (options.inspection) {
    await mkdir(dirname(options.inspection), { recursive: true });
    await writeFile(options.inspection, `${JSON.stringify(result.inspection, null, 2)}\n`);
  }
  if (result.model.revision.contentHash.length === 0) fail("PREPARED_CONTENT_HASH_MISSING", "Prepared content hash is missing.");
  const runtime = await initializeRuntime();
  await mkdir(dirname(options.output), { recursive: true });
  await mkdir(dirname(options.manifest), { recursive: true });
  const lockPath = `${options.output}.import-lock`;
  const lock = await open(lockPath, "wx");
  const tempDatabase = `${options.output}.tmp-${process.pid}`;
  const tempManifest = `${options.manifest}.tmp-${process.pid}`;
  try {
  let existingManifestBytes: Uint8Array | null = null;
  let existingBytes: Uint8Array | null = null;
  try { existingManifestBytes = await readFile(options.manifest); } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  try { existingBytes = await readFile(options.output); } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  if ((existingManifestBytes === null) !== (existingBytes === null)) {
    fail("PARTIAL_ASSET_PUBLICATION", "SQLite and manifest must be published together.");
  }
  let sqliteBytes: Uint8Array;
  if (!existingBytes || !existingManifestBytes) {
    if (options.revisionNumber !== 1) fail("REVISION_REQUIRES_PREDECESSOR", "A later revision requires an existing published asset pair.");
    sqliteBytes = await createReviewedThemeChainDatabase(runtime, result.model);
  } else {
    const decoded: unknown = JSON.parse(Buffer.from(existingManifestBytes).toString("utf8"));
    if (typeof decoded !== "object" || decoded === null || !("sqliteSha256" in decoded) ||
      decoded.sqliteSha256 !== sha256(existingBytes)) {
      fail("EXISTING_ASSET_PAIR_MISMATCH", "The existing SQLite hash does not match its manifest.");
    }
    const migrated = migrateReviewedThemeChainDatabase(runtime, existingBytes);
    const database = new runtime.Database(migrated);
    let existingManifest;
    try {
      const entries = revisionRows(database);
      let manifestValue: unknown = decoded;
      if ("schemaVersion" in decoded && decoded.schemaVersion === 2) {
        if (!("userVersion" in decoded) || decoded.userVersion !== 1 ||
          !("revisions" in decoded) || !Array.isArray(decoded.revisions) ||
          !("currentRevisionId" in decoded)) fail("MANIFEST_INVALID", "Legacy manifest is not schema 2 / SQLite schema 1.");
        manifestValue = {
          ...decoded, schemaVersion: 3, userVersion: 2, sqliteSha256: sha256(migrated),
          sourceFileName: entries.find((entry) => entry.revisionId === decoded.currentRevisionId)?.sourceFileName,
          sourceIdentities: (() => {
            const current = entries.find((entry) => entry.revisionId === decoded.currentRevisionId);
            return current ? [{
              sourceFileName: current.sourceFileName,
              sourceFileHash: current.sourceFileHash,
            }] : [];
          })(),
          sourceProvider: entries.find((entry) => entry.revisionId === decoded.currentRevisionId)?.sourceProvider,
          revisions: decoded.revisions.map((entry: unknown) => {
            if (typeof entry !== "object" || entry === null || !("revisionId" in entry)) fail("MANIFEST_INVALID", "Legacy revision entry is invalid.");
            return { ...entry, sourceProvider: entries.find((row) => row.revisionId === entry.revisionId)?.sourceProvider };
          }),
        };
      }
      existingManifest = validateReviewedThemeChainManifest(manifestValue);
      const reader = await SqliteReviewedThemeChainReader.open({
        manifest: existingManifest, databaseBytes: migrated,
        wasmBinary: new Uint8Array(await readFile(resolve("node_modules/sql.js/dist/sql-wasm.wasm"))),
      });
      await reader.dispose();
    } finally {
      database.close();
    }
    if (existingManifest.datasetCode !== result.model.dataset.datasetCode) fail("DATASET_PARITY_FAILED", "Dataset code changed.");
    if (existingManifest.currentRevisionNumber === options.revisionNumber) {
      await verifyReviewedThemeChainDatabase(runtime, migrated, result.model);
      if (existingManifest.preparedContentSha256 !== result.model.revision.contentHash ||
        existingManifest.sourceProvider !== sourceProvider) {
        fail("REVISION_PROVENANCE_CONFLICT", "Same revision number has different content or provenance.");
      }
      if (sha256(await readFile(options.input)) !== sourceSha256) fail("SOURCE_SHA256_CHANGED", "Source changed during NO_OP verification.");
      if (sha256(migrated) === sha256(existingBytes)) {
        if (sha256(await readFile(options.output)) !== sha256(existingBytes) ||
          sha256(await readFile(options.manifest)) !== sha256(existingManifestBytes)) {
          fail("ASSET_CHANGED_DURING_NO_OP", "The asset pair changed during NO_OP verification.");
        }
        return { status: "NO_OP", manifest: existingManifest, sqliteSha256: sha256(existingBytes) };
      }
      sqliteBytes = migrated;
    } else {
      sqliteBytes = await appendReviewedThemeChainRevision(runtime, existingBytes, result.model);
    }
  }
  const sqliteSha256 = sha256(sqliteBytes);
  const temporaryDatabase = new runtime.Database(sqliteBytes);
  let manifestRevisionRows;
  try {
    manifestRevisionRows = revisionRows(temporaryDatabase);
  } finally {
    temporaryDatabase.close();
  }
  const manifest = buildReviewedThemeChainManifest(result.model, sqliteSha256, manifestRevisionRows, {
    tableRangeMismatchCount: result.tableRangeMismatchCount,
    populatedBusinessRowCount: result.populatedBusinessRowCount,
    importedBusinessRowCount: result.importedBusinessRowCount,
  }, APPLICATION_ID);

  const wasmBinary = new Uint8Array(await readFile(resolve("node_modules/sql.js/dist/sql-wasm.wasm")));
  const reader = await SqliteReviewedThemeChainReader.open({ manifest, databaseBytes: sqliteBytes, wasmBinary });
  try {
    const overview = await reader.loadOverview(result.model.dataset.datasetId);
    if (overview?.dataset.currentRevision.sourceProvider !== sourceProvider) {
      fail("SOURCE_PROVIDER_PARITY_FAILED", "Production reader provider differs from Prepared model.");
    }
  } finally {
    await reader.dispose();
  }
  await writeSyncedExclusive(tempDatabase, sqliteBytes);
  await writeSyncedExclusive(tempManifest, Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`, "utf8"));
  await verifyReviewedThemeChainDatabase(runtime, await readFile(tempDatabase), result.model);
  const postSourceBytes = await readFile(options.input);
  const postSourceSha256 = hashReviewedThemeBytes(postSourceBytes);
  if (postSourceSha256 !== sourceSha256) {
    await unlinkIfExists(tempDatabase);
    await unlinkIfExists(tempManifest);
    fail("SOURCE_SHA256_CHANGED", "The frozen source workbook changed during import.");
  }
  await publishCheckedAssetPair({
    sqliteTemp: tempDatabase,
    manifestTemp: tempManifest,
    sqliteTarget: options.output,
    manifestTarget: options.manifest,
    expectedSqliteSha256: existingBytes ? sha256(existingBytes) : null,
    expectedManifestSha256: existingManifestBytes ? sha256(existingManifestBytes) : null,
    verifyAfterPublication: async () => {
      if (sha256(await readFile(options.input)) !== sourceSha256) {
        fail("SOURCE_SHA256_CHANGED", "Source changed during publication; restoring the original pair.");
      }
    },
  });
  return { status: "PUBLISHED", manifest, sqliteSha256 };
  } finally {
    await unlinkIfExists(tempDatabase);
    await unlinkIfExists(tempManifest);
    await lock.close();
    await unlinkIfExists(lockPath);
  }
}

async function writeSyncedExclusive(path: string, bytes: Uint8Array): Promise<void> {
  const file = await open(path, "wx");
  try {
    await file.writeFile(bytes);
    await file.sync();
  } finally {
    await file.close();
  }
}

export async function runReviewedThemeChainImporterCli(root: string, arguments_: readonly string[] = process.argv.slice(2)): Promise<void> {
  const options = parseArguments(arguments_);
  const result = await importReviewedThemeChainWorkbook({ ...options, revisionNumber: options.revisionNumber });
  process.stdout.write(`${JSON.stringify({ status: result.status, sqliteSha256: result.sqliteSha256, manifest: result.manifest }, null, 2)}\n`);
}

const isDirect = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirect) {
  runReviewedThemeChainImporterCli(resolve(".")).catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  });
}
