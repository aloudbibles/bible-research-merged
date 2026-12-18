import type { Database, SqlJsStatic } from "sql.js";
import type { ThemeChainResearchCandidatePresentation } from "../../application/themeChainPresentation/ThemeChainPresentationModel.js";
import { initializeSqlJs } from "./initializeSqlJs.js";

export interface ThemeChainImportChapter {
  readonly chapterThemeId: string;
  readonly sequenceNo: number;
  readonly themeName: string;
  readonly commonQuestion: string;
  readonly extensionJson?: unknown;
}

export interface CandidateDataset {
  readonly formulaId: string;
  readonly datasetId: string;
  readonly chapters: readonly ThemeChainImportChapter[];
  readonly candidates: readonly ThemeChainResearchCandidatePresentation[];
  readonly formalStepCount: number;
  readonly extensionJson?: unknown;
}

export interface ImportSessionInput {
  readonly sessionId?: string;
  readonly formulaId: string;
  readonly datasetId: string;
  readonly sourceFileName: string;
  readonly sourceHash: string;
}

export interface ImportSessionResult {
  readonly status: "CREATED" | "ALREADY_STAGED";
  readonly sessionId: string;
}

export interface ThemeChainImportStaging {
  createSession(input: ImportSessionInput): Promise<ImportSessionResult>;
  writeCandidateDataset(sessionId: string, dataset: CandidateDataset): Promise<void>;
  readCandidateDataset(sessionId: string): Promise<CandidateDataset>;
  readSessionMetadata(sessionId: string): Promise<ImportSessionMetadata>;
  compareCandidateDataset(expected: CandidateDataset, actual: CandidateDataset): StructuredCandidateComparison;
  deleteSession(sessionId: string): Promise<void>;
  close(): Promise<void>;
}

export interface ImportSessionMetadata {
  readonly sessionId: string;
  readonly formulaId: string;
  readonly datasetId: string;
  readonly sourceFileName: string;
  readonly sourceHash: string;
  readonly status: string;
}

export interface SavedThemeChainMetadataInput {
  readonly formatId: string;
  readonly schemaVersion: number;
  readonly formulaId: string;
  readonly datasetId: string;
  readonly sourceFileName?: string;
  readonly sourceHash: string;
  readonly chapterCount: number;
  readonly candidateCount: number;
  readonly formalStepCount: number;
}

export interface StructuredCandidateMismatch {
  readonly path: string;
  readonly expected: unknown;
  readonly actual: unknown;
}

export interface StructuredCandidateComparison {
  readonly equal: boolean;
  readonly mismatches: readonly StructuredCandidateMismatch[];
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS import_session (
  session_id TEXT PRIMARY KEY,
  formula_id TEXT NOT NULL,
  dataset_id TEXT NOT NULL,
  source_file_name TEXT NOT NULL,
  source_hash TEXT NOT NULL,
  status TEXT NOT NULL,
  extension_json TEXT,
  UNIQUE (formula_id, dataset_id, source_hash)
);

CREATE TABLE IF NOT EXISTS import_chapter (
  session_id TEXT NOT NULL,
  chapter_theme_id TEXT NOT NULL,
  sequence_no INTEGER NOT NULL,
  theme_name TEXT NOT NULL,
  common_question TEXT NOT NULL,
  extension_json TEXT,
  PRIMARY KEY (session_id, chapter_theme_id),
  UNIQUE (session_id, sequence_no),
  FOREIGN KEY (session_id) REFERENCES import_session(session_id)
    ON UPDATE NO ACTION ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS import_candidate (
  session_id TEXT NOT NULL,
  candidate_id TEXT NOT NULL,
  chapter_theme_id TEXT NOT NULL,
  candidate_number TEXT NOT NULL,
  status TEXT NOT NULL,
  candidate_class TEXT NOT NULL,
  formal_step_class TEXT NOT NULL,
  evidence_strength TEXT,
  source_reference TEXT,
  scripture_json TEXT NOT NULL,
  provenance_json TEXT NOT NULL,
  extension_json TEXT NOT NULL,
  PRIMARY KEY (session_id, candidate_id),
  UNIQUE (session_id, chapter_theme_id, candidate_number),
  FOREIGN KEY (session_id, chapter_theme_id)
    REFERENCES import_chapter(session_id, chapter_theme_id)
    ON UPDATE NO ACTION ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS import_candidate_detail (
  session_id TEXT NOT NULL,
  detail_id TEXT NOT NULL,
  candidate_id TEXT NOT NULL,
  detail_type TEXT NOT NULL,
  detail_order INTEGER NOT NULL,
  content TEXT NOT NULL,
  PRIMARY KEY (session_id, detail_id),
  FOREIGN KEY (session_id, candidate_id)
    REFERENCES import_candidate(session_id, candidate_id)
    ON UPDATE NO ACTION ON DELETE CASCADE
);
`;

function text(value: unknown, name: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`Invalid ${name}: expected a non-empty string.`);
  }
  return value;
}

function nullableText(value: unknown, name: string): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") throw new Error(`Invalid ${name}: expected string or null.`);
  return value;
}

function jsonString(value: unknown, name: string): string {
  try {
    const serialized = JSON.stringify(value);
    if (serialized === undefined) {
      throw new Error("value is not a JSON value.");
    }
    return serialized;
  } catch (error) {
    throw new Error(`Invalid ${name}: value is not JSON serializable.`, { cause: error });
  }
}

function parseJson(value: unknown, name: string): unknown {
  if (typeof value !== "string") throw new Error(`Invalid ${name}: expected serialized JSON.`);
  return JSON.parse(value);
}

function randomSessionId(): string {
  const uuid = globalThis.crypto?.randomUUID?.();
  return `theme-chain-import:${uuid ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`}`;
}

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((item) => canonical(item));
  if (value !== null && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      result[key] = canonical((value as Record<string, unknown>)[key]);
    }
    return result;
  }
  return value;
}

export function compareCandidateDataset(expected: CandidateDataset, actual: CandidateDataset): StructuredCandidateComparison {
  const mismatches: StructuredCandidateMismatch[] = [];

  function visit(expectedValue: unknown, actualValue: unknown, path: string): void {
    const expectedCanonical = canonical(expectedValue);
    const actualCanonical = canonical(actualValue);
    if (Object.is(expectedCanonical, actualCanonical)) return;
    if (expectedCanonical !== null && actualCanonical !== null &&
        typeof expectedCanonical === "object" && typeof actualCanonical === "object" &&
        !Array.isArray(expectedCanonical) && !Array.isArray(actualCanonical)) {
      const keys = new Set([
        ...Object.keys(expectedCanonical as Record<string, unknown>),
        ...Object.keys(actualCanonical as Record<string, unknown>),
      ]);
      for (const key of [...keys].sort()) {
        const nextPath = path ? `${path}.${key}` : key;
        if (!Object.prototype.hasOwnProperty.call(expectedCanonical, key)) {
          mismatches.push({ path: nextPath, expected: undefined, actual: (actualCanonical as Record<string, unknown>)[key] });
        } else if (!Object.prototype.hasOwnProperty.call(actualCanonical, key)) {
          mismatches.push({ path: nextPath, expected: (expectedCanonical as Record<string, unknown>)[key], actual: undefined });
        } else {
          visit(
            (expectedCanonical as Record<string, unknown>)[key],
            (actualCanonical as Record<string, unknown>)[key],
            nextPath,
          );
        }
      }
      return;
    }
    if (Array.isArray(expectedCanonical) && Array.isArray(actualCanonical)) {
      const length = Math.max(expectedCanonical.length, actualCanonical.length);
      for (let index = 0; index < length; index += 1) {
        if (index >= expectedCanonical.length) {
          mismatches.push({ path: `${path}[${index}]`, expected: undefined, actual: actualCanonical[index] });
        } else if (index >= actualCanonical.length) {
          mismatches.push({ path: `${path}[${index}]`, expected: expectedCanonical[index], actual: undefined });
        } else {
          visit(expectedCanonical[index], actualCanonical[index], `${path}[${index}]`);
        }
      }
      return;
    }
    mismatches.push({ path: path || "$", expected: expectedCanonical, actual: actualCanonical });
  }

  visit(canonical(expected), canonical(actual), "$");
  return { equal: mismatches.length === 0, mismatches };
}

export class SqliteThemeChainImportStaging implements ThemeChainImportStaging {
  private database: Database | null;
  private readonly sql: SqlJsStatic;

  private constructor(sql: SqlJsStatic, database?: Database) {
    this.sql = sql;
    this.database = database ?? new sql.Database();
  }

  static async open(options?: { readonly wasmBinary?: Uint8Array }): Promise<SqliteThemeChainImportStaging> {
    const sql = await initializeSqlJs(options?.wasmBinary);
    const staging = new SqliteThemeChainImportStaging(sql);
    staging.database!.run("PRAGMA foreign_keys = ON;");
    for (const statement of SCHEMA.split(";").map((value) => value.trim()).filter((value) => value.length > 0)) {
      try {
        staging.database!.run(`${statement};`);
      } catch (error) {
        throw new Error(`Failed to create staging schema: ${statement.slice(0, 80)}\n${String(error)}`, { cause: error });
      }
    }
    return staging;
  }

  static async openExisting(
    bytes: Uint8Array,
    options?: { readonly wasmBinary?: Uint8Array },
  ): Promise<SqliteThemeChainImportStaging> {
    const sql = await initializeSqlJs(options?.wasmBinary);
    let database: Database;
    try {
      database = new sql.Database(bytes.slice());
    } catch (error) {
      throw new Error(`Invalid SQLite file: ${String(error)}`, { cause: error });
    }
    const staging = new SqliteThemeChainImportStaging(sql, database);
    staging.requireDatabase().run("PRAGMA foreign_keys = ON;");
    return staging;
  }

  private requireDatabase(): Database {
    if (!this.database) throw new Error("Theme Chain import staging is closed.");
    return this.database;
  }

  async createSession(input: ImportSessionInput): Promise<ImportSessionResult> {
    const database = this.requireDatabase();
    const formulaId = text(input.formulaId, "formulaId");
    const datasetId = text(input.datasetId, "datasetId");
    const sourceFileName = text(input.sourceFileName, "sourceFileName");
    const sourceHash = text(input.sourceHash, "sourceHash");
    if (!/^[a-f0-9]{64}$/u.test(sourceHash)) {
      throw new Error("Invalid sourceHash: expected a lowercase 64-character SHA-256.");
    }

    const duplicate = database.exec(
      "SELECT session_id FROM import_session WHERE formula_id = ? AND dataset_id = ? AND source_hash = ?;",
      [formulaId, datasetId, sourceHash],
    );
    if (duplicate.length > 0 && duplicate[0]!.values.length > 0) {
      return { status: "ALREADY_STAGED", sessionId: String(duplicate[0]!.values[0]![0]) };
    }

    const sessionId = input.sessionId ? text(input.sessionId, "sessionId") : randomSessionId();
    try {
      database.run(
        `INSERT INTO import_session
          (session_id, formula_id, dataset_id, source_file_name, source_hash, status)
         VALUES (?, ?, ?, ?, ?, 'STAGED');`,
        [sessionId, formulaId, datasetId, sourceFileName, sourceHash],
      );
      return { status: "CREATED", sessionId };
    } catch (error) {
      if (/UNIQUE constraint failed/u.test(String(error))) {
        throw new Error("A session with the same identity or source already exists.");
      }
      throw error;
    }
  }

  async writeCandidateDataset(sessionIdValue: string, dataset: CandidateDataset): Promise<void> {
    const database = this.requireDatabase();
    const sessionId = text(sessionIdValue, "sessionId");
    const formulaId = text(dataset.formulaId, "dataset.formulaId");
    const datasetId = text(dataset.datasetId, "dataset.datasetId");
    if (!Number.isSafeInteger(dataset.formalStepCount) || dataset.formalStepCount !== 0) {
      throw new Error("Candidate staging requires formalStepCount to be 0.");
    }

    const session = database.exec(
      "SELECT formula_id, dataset_id FROM import_session WHERE session_id = ?;",
      [sessionId],
    );
    if (session.length === 0 || session[0]!.values.length === 0) {
      throw new Error(`Unknown staging session: ${sessionId}`);
    }
    if (String(session[0]!.values[0]![0]) !== formulaId ||
        String(session[0]!.values[0]![1]) !== datasetId) {
      throw new Error("Candidate Dataset identity does not match the staging session.");
    }

    const chapterIds = new Set<string>();
    for (const chapter of dataset.chapters) {
      text(chapter.chapterThemeId, "chapterThemeId");
      if (!Number.isSafeInteger(chapter.sequenceNo) || chapter.sequenceNo < 1) {
        throw new Error(`Invalid chapter sequence: ${chapter.sequenceNo}`);
      }
      if (chapterIds.has(chapter.chapterThemeId)) throw new Error(`Duplicate Chapter Theme ID: ${chapter.chapterThemeId}`);
      chapterIds.add(chapter.chapterThemeId);
    }

    const candidateIds = new Set<string>();
    for (const candidate of dataset.candidates) {
      text(candidate.id, "candidate.id");
      text(candidate.chapterThemeId, "candidate.chapterThemeId");
      text(candidate.candidateNumber, "candidate.candidateNumber");
      text(candidate.status, "candidate.status");
      text(candidate.candidateClass, "candidate.candidateClass");
      text(candidate.formalStepClass, "candidate.formalStepClass");
      if (candidateIds.has(candidate.id)) throw new Error(`Duplicate Candidate ID: ${candidate.id}`);
      candidateIds.add(candidate.id);
      if (!chapterIds.has(candidate.chapterThemeId)) {
        throw new Error(`Candidate ${candidate.id} references unknown Chapter Theme ${candidate.chapterThemeId}.`);
      }
    }

    const existing = database.exec(
      "SELECT COUNT(*) FROM import_chapter WHERE session_id = ?;",
      [sessionId],
    );
    if (existing.length > 0 && Number(existing[0]!.values[0]![0]) > 0) {
      throw new Error("The staging session already contains Candidate Dataset data.");
    }

    const extensionJson = dataset.extensionJson === undefined
      ? null
      : jsonString(dataset.extensionJson, "Candidate Dataset extensionJson");

    database.run("BEGIN TRANSACTION;");
    try {
      database.run(
        "UPDATE import_session SET extension_json = ? WHERE session_id = ?;",
        [extensionJson, sessionId],
      );

      for (const chapter of dataset.chapters) {
        database.run(
          `INSERT INTO import_chapter
            (session_id, chapter_theme_id, sequence_no, theme_name, common_question, extension_json)
           VALUES (?, ?, ?, ?, ?, ?);`,
          [
            sessionId,
            chapter.chapterThemeId,
            chapter.sequenceNo,
            chapter.themeName,
            chapter.commonQuestion,
            chapter.extensionJson === undefined ? null : jsonString(chapter.extensionJson, "chapter extensionJson"),
          ],
        );
      }

      for (const candidate of dataset.candidates) {
        database.run(
          `INSERT INTO import_candidate
            (session_id, candidate_id, chapter_theme_id, candidate_number, status,
             candidate_class, formal_step_class, evidence_strength, source_reference,
             scripture_json, provenance_json, extension_json)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
          [
            sessionId,
            candidate.id,
            candidate.chapterThemeId,
            candidate.candidateNumber,
            candidate.status,
            candidate.candidateClass,
            candidate.formalStepClass,
            nullableText(candidate.evidenceStrength, "candidate.evidenceStrength"),
            candidate.sourceReference,
            jsonString(candidate.scriptureGroups, "candidate.scriptureGroups"),
            jsonString(candidate.provenance, "candidate.provenance"),
            jsonString(candidate, "candidate"),
          ],
        );

        const detailGroups = [
          ["OBSERVATION", candidate.observations],
          ["COUNTEREVIDENCE", candidate.counterevidence],
          ["LIMITATION", candidate.limitations],
        ] as const;
        for (const [detailType, values] of detailGroups) {
          values.forEach((content, index) => {
            if (typeof content !== "string") throw new Error(`Invalid candidate detail at ${candidate.id}.`);
            const detailId = `${candidate.id}:${detailType}:${String(index + 1).padStart(4, "0")}`;
            database.run(
              `INSERT INTO import_candidate_detail
                (session_id, detail_id, candidate_id, detail_type, detail_order, content)
               VALUES (?, ?, ?, ?, ?, ?);`,
              [sessionId, detailId, candidate.id, detailType, index + 1, content],
            );
          });
        }
      }
      database.run("COMMIT;");
    } catch (error) {
      database.run("ROLLBACK;");
      throw error;
    }
  }

  async readCandidateDataset(sessionIdValue: string): Promise<CandidateDataset> {
    const database = this.requireDatabase();
    const sessionId = text(sessionIdValue, "sessionId");
    const session = database.exec(
      "SELECT formula_id, dataset_id, extension_json FROM import_session WHERE session_id = ?;",
      [sessionId],
    );
    if (session.length === 0 || session[0]!.values.length === 0) {
      throw new Error(`Unknown staging session: ${sessionId}`);
    }
    const formulaId = String(session[0]!.values[0]![0]);
    const datasetId = String(session[0]!.values[0]![1]);
    const extensionJson = session[0]!.values[0]![2] === null
      ? undefined
      : parseJson(session[0]!.values[0]![2], "Candidate Dataset extensionJson");

    const chapterResult = database.exec(
      `SELECT chapter_theme_id, sequence_no, theme_name, common_question, extension_json
       FROM import_chapter WHERE session_id = ? ORDER BY sequence_no, chapter_theme_id;`,
      [sessionId],
    );
    const chapters: ThemeChainImportChapter[] = [];
    if (chapterResult.length > 0) {
      for (const row of chapterResult[0]!.values) {
        const extensionJson = row[4] === null ? undefined : parseJson(row[4], "chapter extensionJson");
        chapters.push({
          chapterThemeId: String(row[0]),
          sequenceNo: Number(row[1]),
          themeName: String(row[2]),
          commonQuestion: String(row[3]),
          ...(extensionJson === undefined ? {} : { extensionJson }),
        });
      }
    }

    const candidateResult = database.exec(
      `SELECT candidate_id, chapter_theme_id, candidate_number, status, candidate_class,
              formal_step_class, evidence_strength, source_reference, scripture_json,
              provenance_json, extension_json
       FROM import_candidate WHERE session_id = ? ORDER BY chapter_theme_id, candidate_number, candidate_id;`,
      [sessionId],
    );
    const candidates: ThemeChainResearchCandidatePresentation[] = [];
    if (candidateResult.length > 0) {
      for (const row of candidateResult[0]!.values) {
        const candidateId = String(row[0]);
        const observations = this.readDetails(database, sessionId, candidateId, "OBSERVATION");
        const counterevidence = this.readDetails(database, sessionId, candidateId, "COUNTEREVIDENCE");
        const limitations = this.readDetails(database, sessionId, candidateId, "LIMITATION");
        const stored = parseJson(row[10], "candidate") as Record<string, unknown>;
        const candidate: ThemeChainResearchCandidatePresentation = {
          ...(stored as unknown as ThemeChainResearchCandidatePresentation),
          id: candidateId,
          chapterThemeId: String(row[1]),
          candidateNumber: String(row[2]),
          status: String(row[3]),
          candidateClass: String(row[4]),
          formalStepClass: String(row[5]),
          evidenceStrength: row[6] === null ? null : String(row[6]),
          sourceReference: row[7] === null ? null : String(row[7]),
          scriptureGroups: parseJson(row[8], "candidate scriptureGroups") as ThemeChainResearchCandidatePresentation["scriptureGroups"],
          provenance: parseJson(row[9], "candidate provenance") as ThemeChainResearchCandidatePresentation["provenance"],
          observations,
          counterevidence,
          limitations,
        };
        candidates.push(candidate);
      }
    }

    return {
      formulaId,
      datasetId,
      chapters,
      candidates,
      formalStepCount: 0,
      ...(extensionJson === undefined ? {} : { extensionJson }),
    };
  }

  async readSessionMetadata(sessionIdValue: string): Promise<ImportSessionMetadata> {
    const database = this.requireDatabase();
    const sessionId = text(sessionIdValue, "sessionId");
    const result = database.exec(
      `SELECT session_id, formula_id, dataset_id, source_file_name, source_hash, status
       FROM import_session WHERE session_id = ?;`,
      [sessionId],
    );
    if (result.length === 0 || result[0]!.values.length === 0) {
      throw new Error(`Unknown staging session: ${sessionId}`);
    }
    const row = result[0]!.values[0]!;
    return {
      sessionId: String(row[0]),
      formulaId: String(row[1]),
      datasetId: String(row[2]),
      sourceFileName: String(row[3]),
      sourceHash: String(row[4]),
      status: String(row[5]),
    };
  }

  async exportDatabase(): Promise<Uint8Array> {
    const database = this.requireDatabase();
    return new Uint8Array(database.export());
  }

  async writeSavedThemeChainMetadata(metadata: SavedThemeChainMetadataInput): Promise<void> {
    const database = this.requireDatabase();
    database.run(`
      CREATE TABLE saved_theme_chain_metadata (
        format_id TEXT NOT NULL,
        schema_version INTEGER NOT NULL,
        formula_id TEXT NOT NULL,
        dataset_id TEXT NOT NULL,
        source_file_name TEXT,
        source_hash TEXT NOT NULL,
        chapter_count INTEGER NOT NULL,
        candidate_count INTEGER NOT NULL,
        formal_step_count INTEGER NOT NULL
      );
    `);
    database.run(
      `INSERT INTO saved_theme_chain_metadata
       (format_id, schema_version, formula_id, dataset_id, source_file_name, source_hash,
        chapter_count, candidate_count, formal_step_count)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        metadata.formatId,
        metadata.schemaVersion,
        metadata.formulaId,
        metadata.datasetId,
        metadata.sourceFileName ?? null,
        metadata.sourceHash,
        metadata.chapterCount,
        metadata.candidateCount,
        metadata.formalStepCount,
      ],
    );
  }

  private readDetails(database: Database, sessionId: string, candidateId: string, detailType: string): string[] {
    const result = database.exec(
      `SELECT content FROM import_candidate_detail
       WHERE session_id = ? AND candidate_id = ? AND detail_type = ?
       ORDER BY detail_order, detail_id;`,
      [sessionId, candidateId, detailType],
    );
    if (result.length === 0) return [];
    return result[0]!.values.map((row) => String(row[0]));
  }

  compareCandidateDataset(expected: CandidateDataset, actual: CandidateDataset): StructuredCandidateComparison {
    return compareCandidateDataset(expected, actual);
  }

  async deleteSession(sessionIdValue: string): Promise<void> {
    const database = this.requireDatabase();
    const sessionId = text(sessionIdValue, "sessionId");
    database.run("BEGIN TRANSACTION;");
    try {
      database.run("DELETE FROM import_session WHERE session_id = ?;", [sessionId]);
      database.run("COMMIT;");
    } catch (error) {
      database.run("ROLLBACK;");
      throw error;
    }
  }

  async close(): Promise<void> {
    if (!this.database) return;
    this.database.close();
    this.database = null;
  }
}
