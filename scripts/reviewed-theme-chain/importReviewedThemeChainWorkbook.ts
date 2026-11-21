/// <reference types="node" />
import { createHash } from "node:crypto";
import { readFile, stat, writeFile, mkdir, rename, copyFile, unlink, open } from "node:fs/promises";
import { dirname, join, basename, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import initSqlJs from "sql.js";
import type { Database, SqlJsStatic } from "sql.js";
import { hashReviewedThemeBytes } from "./reviewedThemeChainCanonicalJson.js";
import { buildReviewedThemeChainManifest } from "./reviewedThemeChainManifest.js";
import type { PreparedReviewedThemeDatasetModel } from "./reviewedThemeChainPrepared.js";
import { parseReviewedThemeChainWorkbook } from "./reviewedThemeChainWorkbookParser.js";
import { fail } from "./reviewedThemeChainValidation.js";
import { readFileSync } from "node:fs";

export const APPLICATION_ID = 0x42525443;
export const SCHEMA_VERSION = 1;

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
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
} {
  let input: string | undefined;
  let output: string | undefined;
  let manifest: string | undefined;
  let inspection: string | undefined;
  let datasetCode = "MARK_2KINGS_01_16";
  let revisionNumber = 1;
  const positional: string[] = [];
  for (let index = 0; index < arguments_.length; index += 1) {
    const argument = arguments_[index];
    if (argument === "--") continue;
    if (!argument.startsWith("--")) {
      positional.push(argument);
      continue;
    }
    if (argument === "--input" || argument === "--output" || argument === "--manifest" || argument === "--inspection" || argument === "--dataset-code" || argument === "--revision-number") {
      const value = arguments_[index + 1];
      if (!value || value.startsWith("--")) fail("ARGUMENT_INVALID", `${argument} requires a value.`);
      index += 1;
      if (argument === "--input") input = value;
      if (argument === "--output") output = value;
      if (argument === "--manifest") manifest = value;
      if (argument === "--inspection") inspection = resolve(value);
      if (argument === "--dataset-code") datasetCode = value;
      if (argument === "--revision-number") revisionNumber = Number(value);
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
  return { input: resolve(input), output: resolve(output), manifest: resolve(manifest), inspection, datasetCode, revisionNumber };
}

function scalar(database: Database, sql: string): number {
  const row = database.exec(sql)[0]?.values[0]?.[0];
  if (typeof row !== "number") fail("SQLITE_INVALID_METADATA", "SQLite numeric metadata is unavailable.");
  return row;
}

function tableRows(database: Database, table: string): unknown[][] {
  return database.exec(`SELECT * FROM "${table}"`)[0]?.values ?? [];
}

export async function createReviewedThemeChainDatabase(
  runtime: SqlJsStatic,
  model: PreparedReviewedThemeDatasetModel,
): Promise<Uint8Array> {
  const database = new runtime.Database();
  try {
    database.run("PRAGMA foreign_keys = ON;");
    database.run(`PRAGMA application_id = ${APPLICATION_ID};`);
    database.run(`PRAGMA user_version = ${SCHEMA_VERSION};`);
    const schemaPath = fileURLToPath(new URL("./reviewedThemeChainSchema.sql", import.meta.url));
    database.run(readFileSync(schemaPath, "utf8"));
    database.run("BEGIN;");
    const insert = (sql: string, values: readonly unknown[]) => database.run(sql, [...values]);
    insert("INSERT INTO reviewed_theme_dataset (dataset_id,dataset_code,title) VALUES (?,?,?)",
      [model.dataset.datasetId, model.dataset.datasetCode, model.dataset.title]);
    insert("INSERT INTO reviewed_theme_revision (revision_id,dataset_id,revision_number,parent_revision_id,supersedes_revision_id,publication_status,source_lock_status,source_file_name,source_file_hash,importer_version,content_hash,change_summary,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
      [model.revision.revisionId, model.dataset.datasetId, model.revision.revisionNumber, null, null, model.revision.publicationStatus,
        model.revision.sourceLockStatus, model.revision.sourceFileName, model.revision.sourceFileHash, model.revision.importerVersion,
        model.revision.contentHash, null, "2026-11-21T00:00:00Z"]);
    for (const member of model.members) {
      insert("INSERT INTO reviewed_theme_member (member_id,revision_id,member_key,work_code,book_code,book_label,start_chapter,end_chapter,canonical_order) VALUES (?,?,?,?,?,?,?,?,?)",
        [member.memberId, model.revision.revisionId, member.memberKey, member.workCode, member.bookCode, member.bookLabel,
          member.startChapter, member.endChapter, member.canonicalOrder]);
    }
    for (const chapter of model.chapters) {
      insert("INSERT INTO reviewed_theme_chapter (chapter_theme_id,revision_id,sequence_no,theme_name,theme_short_label,common_question,compact_question,boundary_counterevidence,research_status,display_order,source_sheet,source_row) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
        [chapter.chapterThemeId, model.revision.revisionId, chapter.sequenceNo, chapter.themeName, chapter.themeShortLabel,
          chapter.commonQuestion, chapter.compactQuestion, chapter.boundaryCounterevidence, chapter.researchStatus,
          chapter.displayOrder, chapter.sourceSheet, chapter.sourceRow]);
      for (const member of chapter.memberContent) {
        insert("INSERT INTO reviewed_theme_chapter_member (chapter_member_id,chapter_theme_id,member_id,chapter_number,summary,action_chain) VALUES (?,?,?,?,?,?)",
          [member.chapterMemberId, chapter.chapterThemeId, member.memberId, member.chapterNumber, member.summary, member.actionChain]);
      }
      for (const step of chapter.steps) {
        insert("INSERT INTO reviewed_theme_step (theme_step_id,chapter_theme_id,row_type,source_row_type,step_no,focus,correspondence,strength_code,strength_label,anomaly,interpretation,display_order,source_sheet,source_row) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
          [step.themeStepId, chapter.chapterThemeId, step.rowType, step.sourceRowType, step.stepNo, step.focus,
            step.correspondence, step.strengthCode, step.strengthLabel, step.anomaly, step.interpretation,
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
      insert("INSERT INTO reviewed_theme_transition (transition_id,revision_id,from_chapter_theme_id,to_chapter_theme_id,transition_label,explanation,strength_label) VALUES (?,?,?,?,?,?,?)",
        [transition.transitionId, model.revision.revisionId, transition.fromChapterThemeId, transition.toChapterThemeId,
          transition.transitionLabel, transition.explanation, transition.strengthLabel]);
    }
    for (const note of model.notes) {
      insert("INSERT INTO reviewed_theme_note (note_id,revision_id,chapter_theme_id,note_type,title,content,display_order) VALUES (?,?,?,?,?,?,?)",
        [note.noteId, model.revision.revisionId, note.chapterThemeId, note.noteType, note.title, note.content, note.displayOrder]);
    }
    database.run("COMMIT;");
    if (database.exec("PRAGMA foreign_key_check").length > 0) fail("FOREIGN_KEY_CHECK_FAILED", "Foreign key check is not empty.");
    if (database.exec("PRAGMA integrity_check")[0]?.values[0]?.[0] !== "ok") fail("INTEGRITY_CHECK_FAILED", "SQLite integrity check failed.");
    if (scalar(database, "PRAGMA application_id") !== APPLICATION_ID) fail("SCHEMA_APPLICATION_ID_MISMATCH", "Application ID mismatch.");
    if (scalar(database, "PRAGMA user_version") !== SCHEMA_VERSION) fail("SCHEMA_USER_VERSION_MISMATCH", "Schema version mismatch.");
    return database.export();
  } finally {
    database.close();
  }
}

export async function verifyReviewedThemeChainDatabase(runtime: SqlJsStatic, bytes: Uint8Array, model: PreparedReviewedThemeDatasetModel): Promise<Record<string, number>> {
  const database = new runtime.Database(bytes);
  try {
    if (database.exec("PRAGMA foreign_key_check").length > 0) fail("FOREIGN_KEY_CHECK_FAILED", "Foreign key check is not empty.");
    if (database.exec("PRAGMA integrity_check")[0]?.values[0]?.[0] !== "ok") fail("INTEGRITY_CHECK_FAILED", "SQLite integrity check failed.");
    if (scalar(database, "PRAGMA application_id") !== APPLICATION_ID) fail("SCHEMA_APPLICATION_ID_MISMATCH", "Application ID mismatch.");
    if (scalar(database, "PRAGMA user_version") !== SCHEMA_VERSION) fail("SCHEMA_USER_VERSION_MISMATCH", "Schema version mismatch.");
    const tables = [
      "reviewed_theme_dataset", "reviewed_theme_revision", "reviewed_theme_member", "reviewed_theme_chapter",
      "reviewed_theme_chapter_member", "reviewed_theme_step", "reviewed_theme_step_member", "reviewed_theme_anchor",
      "reviewed_theme_transition", "reviewed_theme_note",
    ];
    const counts = Object.fromEntries(tables.map((table) => [table, scalar(database, `SELECT count(*) FROM ${table}`)]));
    if (counts.reviewed_theme_dataset !== 1 || counts.reviewed_theme_revision !== 1 ||
      counts.reviewed_theme_member !== model.members.length || counts.reviewed_theme_chapter !== model.chapters.length) {
      fail("DATABASE_PARITY_FAILED", "Database table counts do not match Prepared model.");
    }
    return counts;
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
}): Promise<{ readonly status: "PUBLISHED" | "NO_OP"; readonly manifest: unknown; readonly sqliteSha256: string }> {
  if (basename(options.input) !== "冻结开发版 Excel.xlsx") fail("SOURCE_FILE_NAME_INVALID", "The frozen source filename is required.", { filename: basename(options.input) });
  const beforeStat = await stat(options.input);
  const sourceBytes = await readFile(options.input);
  const sourceSha256 = hashReviewedThemeBytes(sourceBytes);
  const result = await parseReviewedThemeChainWorkbook(options.input, sourceSha256, beforeStat.size);
  if (options.inspection) {
    await mkdir(dirname(options.inspection), { recursive: true });
    await writeFile(options.inspection, `${JSON.stringify(result.inspection, null, 2)}\n`);
  }
  if (options.revisionNumber !== 1) {
    fail("REVISION_MODEL_BLOCKER", "The current Prepared model and importer do not preserve Revision 1 while publishing an independently identified Revision 2.");
  }
  if (result.model.revision.contentHash.length === 0) fail("PREPARED_CONTENT_HASH_MISSING", "Prepared content hash is missing.");
  const runtime = await initializeRuntime();
  const sqliteBytes = await createReviewedThemeChainDatabase(runtime, result.model);
  const sqliteSha256 = sha256(sqliteBytes);
  const manifest = buildReviewedThemeChainManifest(result.model, sqliteSha256, {
    tableRangeMismatchCount: result.tableRangeMismatchCount,
    populatedBusinessRowCount: result.populatedBusinessRowCount,
    importedBusinessRowCount: result.importedBusinessRowCount,
  }, APPLICATION_ID);
  await mkdir(dirname(options.output), { recursive: true });
  await mkdir(dirname(options.manifest), { recursive: true });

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
  if (existingManifestBytes && existingBytes) {
    const existingManifest = JSON.parse(existingManifestBytes.toString("utf8")) as {
      datasetCode?: string;
      revisionNumber?: number;
      sourceFileSha256?: string;
      preparedContentSha256?: string;
      importerVersion?: string;
    };
    if (existingManifest.datasetCode === result.model.dataset.datasetCode &&
      existingManifest.revisionNumber === 1 &&
      existingManifest.sourceFileSha256 === sourceSha256 &&
      existingManifest.preparedContentSha256 === result.model.revision.contentHash &&
      sha256(existingBytes) === sqliteSha256) {
      return { status: "NO_OP", manifest: existingManifest, sqliteSha256 };
    }
    if (existingManifest.datasetCode === result.model.dataset.datasetCode &&
      existingManifest.revisionNumber === 1 &&
      existingManifest.sourceFileSha256 === sourceSha256 &&
      existingManifest.importerVersion === result.model.revision.importerVersion) {
      fail("REVISION_MODEL_BLOCKER", "The corrected semantic model requires Revision 2, but the current Revision model cannot preserve Revision 1 and publish Revision 2.");
    } else {
      fail("REVISION_1_CONTENT_CONFLICT", "Revision 1 would be overwritten with different content.");
    }
  }

  const tempDatabase = `${options.output}.tmp-${process.pid}`;
  const tempManifest = `${options.manifest}.tmp-${process.pid}`;
  await writeFile(tempDatabase, sqliteBytes);
  await writeFile(tempManifest, `${JSON.stringify(manifest, null, 2)}\n`);
  await verifyReviewedThemeChainDatabase(runtime, await readFile(tempDatabase), result.model);
  const postSourceBytes = await readFile(options.input);
  const postSourceSha256 = hashReviewedThemeBytes(postSourceBytes);
  if (postSourceSha256 !== sourceSha256) {
    await unlink(tempDatabase).catch(() => undefined);
    await unlink(tempManifest).catch(() => undefined);
    fail("SOURCE_SHA256_CHANGED", "The frozen source workbook changed during import.");
  }
  try {
    await rename(tempDatabase, options.output);
  } catch {
    await copyFile(tempDatabase, options.output);
    await unlink(tempDatabase).catch(() => undefined);
  }
  try {
    await rename(tempManifest, options.manifest);
  } catch {
    await copyFile(tempManifest, options.manifest);
    await unlink(tempManifest).catch(() => undefined);
  }
  return { status: "PUBLISHED", manifest, sqliteSha256 };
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
