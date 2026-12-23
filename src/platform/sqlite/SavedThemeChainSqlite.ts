import type { Database, SqlJsStatic } from "sql.js";
import type { CandidateDataset } from "../../application/themeChainExcel/FormulaImportCapability.js";
import {
  SqliteThemeChainImportStaging,
  type ThemeChainImportStaging,
} from "./SqliteThemeChainImportStaging.js";
import { initializeSqlJs } from "./initializeSqlJs.js";

export const SAVED_THEME_CHAIN_FORMAT_ID = "BRM_THEME_CHAIN_SAVED_SQLITE";
export const SAVED_THEME_CHAIN_SCHEMA_VERSION = 1;

export type SavedThemeChainSqliteErrorCode =
  | "INVALID_SQLITE_FILE"
  | "UNSUPPORTED_SCHEMA_VERSION"
  | "MISSING_REQUIRED_TABLE"
  | "INVALID_SAVED_METADATA"
  | "INVALID_DATASET_IDENTITY"
  | "FOREIGN_KEY_VIOLATION"
  | "COUNT_MISMATCH"
  | "INCOMPLETE_CANDIDATE_DATA";

export class SavedThemeChainSqliteError extends Error {
  readonly code: SavedThemeChainSqliteErrorCode;

  constructor(code: SavedThemeChainSqliteErrorCode, message: string, options?: { readonly cause?: unknown }) {
    super(message, options);
    this.name = "SavedThemeChainSqliteError";
    this.code = code;
  }
}

export interface SavedThemeChainMetadata {
    readonly formatId: string;
    readonly schemaVersion: number;
    readonly formulaId: string;
    readonly datasetId: string;
    readonly sourceFileName?: string | null;
    readonly sourceHash: string;
    readonly chapterCount: number;
    readonly candidateCount: number;
    readonly formalStepCount: number;
}

export async function readSavedThemeChainMetadata(
  bytes: Uint8Array,
  options?: { readonly wasmBinary?: Uint8Array },
): Promise<SavedThemeChainMetadata> {
    if (!isSqliteHeader(bytes)) {
      throw new SavedThemeChainSqliteError("INVALID_SQLITE_FILE", "The provided bytes are not a SQLite database.");
    }

    const sql = await initializeSqlJs(options?.wasmBinary);
    let database: Database;
    try {
      database = new sql.Database(bytes.slice());
    } catch (error) {
      throw new SavedThemeChainSqliteError("INVALID_SQLITE_FILE", "Cannot open the saved SQLite file.", { cause: error });
    }

    try {
      requireColumns(database, "saved_theme_chain_metadata", [
        "format_id", "schema_version", "formula_id", "dataset_id", "source_hash",
        "chapter_count", "candidate_count", "formal_step_count",
      ]);
      const metadataColumns = tableColumns(database, "saved_theme_chain_metadata");
      const hasSourceFileName = metadataColumns.has("source_file_name");
      const result = database.exec(
        hasSourceFileName
          ? `SELECT format_id, schema_version, formula_id, dataset_id, source_file_name, source_hash,
                    chapter_count, candidate_count, formal_step_count
             FROM saved_theme_chain_metadata;`
          : `SELECT format_id, schema_version, formula_id, dataset_id, source_hash,
                    chapter_count, candidate_count, formal_step_count
             FROM saved_theme_chain_metadata;`,
      );
      if (result.length === 0 || result[0]!.values.length !== 1) {
        throw new SavedThemeChainSqliteError("INVALID_SAVED_METADATA", "Saved metadata must contain exactly one row.");
      }
      const row = result[0]!.values[0]!;
      let sourceFileName: string | null = null;
      let sourceHashIndex = 4;
      if (hasSourceFileName) {
        sourceFileName = typeof row[4] === "string" && row[4].length > 0 ? String(row[4]) : null;
        sourceHashIndex = 5;
      }
      if (sourceFileName === null) {
        const sessionColumns = tableColumns(database, "import_session");
        if (sessionColumns.has("source_file_name")) {
          const sessionResult = database.exec(
            "SELECT source_file_name FROM import_session;",
          );
          if (sessionResult.length > 0 && sessionResult[0]!.values.length === 1) {
            const sessionName = sessionResult[0]!.values[0]![0];
            if (typeof sessionName === "string" && sessionName.length > 0) {
              sourceFileName = sessionName;
            }
          }
        }
      }
      return {
        formatId: String(row[0]),
        schemaVersion: Number(row[1]),
        formulaId: String(row[2]),
        datasetId: String(row[3]),
        sourceFileName,
        sourceHash: String(row[sourceHashIndex]),
        chapterCount: Number(row[sourceHashIndex + 1]),
        candidateCount: Number(row[sourceHashIndex + 2]),
        formalStepCount: Number(row[sourceHashIndex + 3]),
      };
    } finally {
      try {
        database.close();
      } catch {
        // It is already closed.
      }
    }
}

function text(value: unknown, name: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new SavedThemeChainSqliteError("INCOMPLETE_CANDIDATE_DATA", `Invalid ${name}: expected a non-empty string.`);
  }
  return value;
}

function isSqliteHeader(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 16) return false;
  const header = String.fromCharCode(...bytes.slice(0, 16));
  return header === "SQLite format 3\u0000";
}

function tableColumns(database: Database, tableName: string): Set<string> {
  let result;
  try {
    result = database.exec(`PRAGMA table_info("${tableName}");`);
  } catch (error) {
    throw new SavedThemeChainSqliteError("INVALID_SQLITE_FILE", `Cannot inspect SQLite table ${tableName}.`, { cause: error });
  }
  if (result.length === 0) return new Set();
  return new Set(result[0]!.values.map((row) => String(row[1])));
}

function requireColumns(database: Database, tableName: string, required: readonly string[]): void {
  const columns = tableColumns(database, tableName);
  if (columns.size === 0) {
    throw new SavedThemeChainSqliteError("MISSING_REQUIRED_TABLE", `Missing required table: ${tableName}`);
  }
  for (const column of required) {
    if (!columns.has(column)) {
      throw new SavedThemeChainSqliteError("MISSING_REQUIRED_TABLE", `Missing required column ${tableName}.${column}`);
    }
  }
}

function validateCandidateDataset(dataset: CandidateDataset): void {
  text(dataset.formulaId, "formulaId");
  text(dataset.datasetId, "datasetId");
  if (!Number.isSafeInteger(dataset.formalStepCount) || dataset.formalStepCount < 0) {
    throw new SavedThemeChainSqliteError("INCOMPLETE_CANDIDATE_DATA", "Invalid formalStepCount.");
  }

  const chapterIds = new Set<string>();
  for (const chapter of dataset.chapters) {
    text(chapter.chapterThemeId, "chapterThemeId");
    text(chapter.themeName, "themeName");
    text(chapter.commonQuestion, "commonQuestion");
    if (!Number.isSafeInteger(chapter.sequenceNo) || chapter.sequenceNo < 1) {
      throw new SavedThemeChainSqliteError("INCOMPLETE_CANDIDATE_DATA", "Invalid chapter sequence.");
    }
    if (chapterIds.has(chapter.chapterThemeId)) {
      throw new SavedThemeChainSqliteError("INCOMPLETE_CANDIDATE_DATA", "Duplicate chapterThemeId.");
    }
    chapterIds.add(chapter.chapterThemeId);
  }

  const candidateIds = new Set<string>();
  for (const candidate of dataset.candidates) {
    text(candidate.id, "candidate.id");
    text(candidate.candidateNumber, "candidate.candidateNumber");
    text(candidate.chapterThemeId, "candidate.chapterThemeId");
    text(candidate.status, "candidate.status");
    text(candidate.candidateClass, "candidate.candidateClass");
    text(candidate.formalStepClass, "candidate.formalStepClass");
    if (!chapterIds.has(candidate.chapterThemeId)) {
      throw new SavedThemeChainSqliteError("INCOMPLETE_CANDIDATE_DATA", `Candidate ${candidate.id} references an unknown chapter.`);
    }
    if (!Array.isArray(candidate.scriptureGroups) ||
        !Array.isArray(candidate.observations) ||
        !Array.isArray(candidate.counterevidence) ||
        !Array.isArray(candidate.limitations) ||
        candidate.provenance === undefined ||
        candidateIds.has(candidate.id)) {
      throw new SavedThemeChainSqliteError("INCOMPLETE_CANDIDATE_DATA", `Incomplete candidate ${candidate.id}.`);
    }
    candidateIds.add(candidate.id);
  }
}

export async function exportSavedThemeChainSqlite(
  staging: ThemeChainImportStaging,
  sessionId: string,
  options?: { readonly wasmBinary?: Uint8Array },
): Promise<Uint8Array> {
  let metadata;
  let dataset;
  try {
    metadata = await staging.readSessionMetadata(sessionId);
    dataset = await staging.readCandidateDataset(sessionId);
  } catch (error) {
    if (error instanceof Error && /Unknown staging session/u.test(error.message)) throw error;
    throw error;
  }
  validateCandidateDataset(dataset);
  if (dataset.formulaId !== metadata.formulaId || dataset.datasetId !== metadata.datasetId) {
    throw new SavedThemeChainSqliteError("INVALID_DATASET_IDENTITY", "Candidate Dataset identity does not match the staging session.");
  }

  const independent = await SqliteThemeChainImportStaging.open({ wasmBinary: options?.wasmBinary });
  try {
    const created = await independent.createSession({
      sessionId: "saved-theme-chain:session",
      formulaId: metadata.formulaId,
      datasetId: metadata.datasetId,
      sourceFileName: metadata.sourceFileName,
      sourceHash: metadata.sourceHash,
    });
    await independent.writeCandidateDataset(created.sessionId, dataset);
    await independent.writeSavedThemeChainMetadata({
      formatId: SAVED_THEME_CHAIN_FORMAT_ID,
      schemaVersion: SAVED_THEME_CHAIN_SCHEMA_VERSION,
      formulaId: metadata.formulaId,
      datasetId: metadata.datasetId,
      sourceFileName: metadata.sourceFileName,
      sourceHash: metadata.sourceHash,
      chapterCount: dataset.chapters.length,
      candidateCount: dataset.candidates.length,
      formalStepCount: dataset.formalStepCount,
    });
    return await independent.exportDatabase();
  } finally {
    await independent.close();
  }
}

export async function openSavedThemeChainSqlite(
  bytes: Uint8Array,
  options?: { readonly wasmBinary?: Uint8Array },
): Promise<CandidateDataset> {
  if (!isSqliteHeader(bytes)) {
    throw new SavedThemeChainSqliteError("INVALID_SQLITE_FILE", "The provided bytes are not a SQLite database.");
  }

  let sql: SqlJsStatic;
  try {
    sql = await initializeSqlJs(options?.wasmBinary);
  } catch (error) {
    throw new SavedThemeChainSqliteError("INVALID_SQLITE_FILE", "Cannot initialize SQLite.", { cause: error });
  }

  let database: Database;
  try {
    database = new sql.Database(bytes.slice());
  } catch (error) {
    throw new SavedThemeChainSqliteError("INVALID_SQLITE_FILE", "Cannot open the saved SQLite file.", { cause: error });
  }

  try {
    database.run("PRAGMA foreign_keys = ON;");
    requireColumns(database, "saved_theme_chain_metadata", [
      "format_id", "schema_version", "formula_id", "dataset_id", "source_hash",
      "chapter_count", "candidate_count", "formal_step_count",
    ]);
    requireColumns(database, "import_session", ["session_id", "formula_id", "dataset_id", "source_file_name", "source_hash", "status"]);
    requireColumns(database, "import_chapter", ["session_id", "chapter_theme_id", "sequence_no", "theme_name", "common_question"]);
    requireColumns(database, "import_candidate", [
      "session_id", "candidate_id", "chapter_theme_id", "candidate_number", "status",
      "candidate_class", "formal_step_class", "evidence_strength", "source_reference",
      "scripture_json", "provenance_json", "extension_json",
    ]);
    requireColumns(database, "import_candidate_detail", [
      "session_id", "detail_id", "candidate_id", "detail_type", "detail_order", "content",
    ]);

    const sessionCount = database.exec("SELECT COUNT(*) FROM import_session;");
    if (sessionCount.length === 0 || Number(sessionCount[0]!.values[0]![0]) !== 1) {
      throw new SavedThemeChainSqliteError("INVALID_SAVED_METADATA", "Saved SQLite must contain exactly one import Session.");
    }

    const metadataColumns = tableColumns(database, "saved_theme_chain_metadata");
    const hasSavedSourceFileName = metadataColumns.has("source_file_name");
    const metadataResult = database.exec(
      hasSavedSourceFileName
        ? `SELECT format_id, schema_version, formula_id, dataset_id, source_file_name, source_hash,
                  chapter_count, candidate_count, formal_step_count
           FROM saved_theme_chain_metadata;`
        : `SELECT format_id, schema_version, formula_id, dataset_id, source_hash,
                  chapter_count, candidate_count, formal_step_count
           FROM saved_theme_chain_metadata;`,
    );
    if (metadataResult.length === 0 || metadataResult[0]!.values.length !== 1) {
      throw new SavedThemeChainSqliteError("INVALID_SAVED_METADATA", "Saved metadata must contain exactly one row.");
    }
    const row = metadataResult[0]!.values[0]!;
    if (String(row[0]) !== SAVED_THEME_CHAIN_FORMAT_ID) {
      throw new SavedThemeChainSqliteError("INVALID_SAVED_METADATA", "Invalid saved Theme Chain format ID.");
    }
    if (Number(row[1]) !== SAVED_THEME_CHAIN_SCHEMA_VERSION) {
      throw new SavedThemeChainSqliteError("UNSUPPORTED_SCHEMA_VERSION", `Unsupported schema version: ${String(row[1])}`);
    }
    const sourceHashIndex = hasSavedSourceFileName ? 5 : 4;
    const countIndex = hasSavedSourceFileName ? 6 : 5;
    for (const value of [row[2], row[3], row[sourceHashIndex]]) {
      if (typeof value !== "string" || value.length === 0) {
        throw new SavedThemeChainSqliteError("INVALID_SAVED_METADATA", "Saved metadata contains an invalid identity or source hash.");
      }
    }
    if (!/^[a-f0-9]{64}$/u.test(String(row[sourceHashIndex]))) {
      throw new SavedThemeChainSqliteError("INVALID_SAVED_METADATA", "Saved sourceHash is not a SHA-256.");
    }
    if (!Number.isSafeInteger(Number(row[countIndex])) || Number(row[countIndex]) < 0 ||
        !Number.isSafeInteger(Number(row[countIndex + 1])) || Number(row[countIndex + 1]) < 0 ||
        !Number.isSafeInteger(Number(row[countIndex + 2])) || Number(row[countIndex + 2]) < 0) {
      throw new SavedThemeChainSqliteError("INVALID_SAVED_METADATA", "Saved counts must be non-negative safe integers.");
    }

    const foreignKeys = database.exec("PRAGMA foreign_key_check;");
    if (foreignKeys.length > 0 && foreignKeys[0]!.values.length > 0) {
      throw new SavedThemeChainSqliteError("FOREIGN_KEY_VIOLATION", "Saved SQLite contains a foreign-key violation.");
    }

    const sessionRow = database.exec(
      "SELECT session_id, formula_id, dataset_id, source_file_name, source_hash FROM import_session;",
    );
    if (sessionRow.length === 0 || sessionRow[0]!.values.length !== 1) {
      throw new SavedThemeChainSqliteError("INVALID_SAVED_METADATA", "Saved SQLite has no unique Session.");
    }
    const storedSession = sessionRow[0]!.values[0]!;
    if (String(storedSession[1]) !== String(row[2]) ||
        String(storedSession[2]) !== String(row[3]) ||
        String(storedSession[4]) !== String(row[sourceHashIndex])) {
      throw new SavedThemeChainSqliteError("INVALID_DATASET_IDENTITY", "Saved metadata does not match the import Session.");
    }
    if (hasSavedSourceFileName) {
      const savedSourceFileName = row[4];
      if (savedSourceFileName !== null &&
          (typeof savedSourceFileName !== "string" ||
           String(savedSourceFileName).length === 0 ||
           String(savedSourceFileName) !== String(storedSession[3]))) {
        throw new SavedThemeChainSqliteError("INVALID_SAVED_METADATA", "Saved sourceFileName does not match the import Session.");
      }
    }

    const chapterCount = Number(database.exec("SELECT COUNT(*) FROM import_chapter;")[0]!.values[0]![0]);
    const candidateCount = Number(database.exec("SELECT COUNT(*) FROM import_candidate;")[0]!.values[0]![0]);
    const detailCount = Number(database.exec("SELECT COUNT(*) FROM import_candidate_detail;")[0]!.values[0]![0]);
    if (chapterCount !== Number(row[countIndex]) || candidateCount !== Number(row[countIndex + 1]) || !Number.isSafeInteger(detailCount)) {
      throw new SavedThemeChainSqliteError("COUNT_MISMATCH", "Saved chapter or candidate counts do not match metadata.");
    }

    database.close();
    let staging: SqliteThemeChainImportStaging;
    try {
      staging = await SqliteThemeChainImportStaging.openExisting(bytes, { wasmBinary: options?.wasmBinary });
    } catch (error) {
      if (error instanceof SavedThemeChainSqliteError) throw error;
      throw new SavedThemeChainSqliteError("INVALID_SQLITE_FILE", "Cannot reopen saved SQLite.", { cause: error });
    }
    try {
      const dataset = await staging.readCandidateDataset(String(storedSession[0]));
      validateCandidateDataset(dataset);
      if (dataset.formulaId !== String(row[2]) ||
          dataset.datasetId !== String(row[3]) ||
          dataset.chapters.length !== Number(row[countIndex]) ||
          dataset.candidates.length !== Number(row[countIndex + 1]) ||
          dataset.formalStepCount !== Number(row[countIndex + 2])) {
        throw new SavedThemeChainSqliteError("COUNT_MISMATCH", "Restored Candidate Dataset does not match saved metadata.");
      }
      return dataset;
    } finally {
      await staging.close();
    }
  } finally {
    // The database is usually closed above before reopening through Staging.
    // Close defensively if validation threw before that point.
    try {
      database.close();
    } catch {
      // It is already closed.
    }
  }
}
