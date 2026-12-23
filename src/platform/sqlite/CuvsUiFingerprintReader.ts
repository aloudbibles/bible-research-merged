import initSqlJs, { type Database, type SqlValue } from "sql.js";
import { FingerprintPersistenceError } from "../../core/fingerprint/FingerprintPersistence.js";
import type {
  ConceptResolution,
  FingerprintArtifact,
  FingerprintPassageQuery,
  FingerprintPassageReader,
  FingerprintPersistenceStep,
  FingerprintRevision,
  Passage,
  TextualWitnessReference,
  VocabularySnapshot,
} from "../../core/fingerprint/FingerprintPersistence.js";
import { validateFingerprintPassageQuery } from "../../core/fingerprint/fingerprintPersistenceValidation.js";
import { WebCryptoSha256Provider } from "../crypto/WebCryptoSha256Provider.js";
import { initializeSqlJs } from "./initializeSqlJs.js";

export interface CuvsUiFingerprintReaderOptions {
  readonly databaseBytes: Uint8Array;
  readonly wasmBinary?: Uint8Array;
  readonly expectedSha256: string;
  readonly expectedSize: number;
  readonly expectedApplicationId: number;
  readonly expectedUserVersion: number;
  readonly expectedContract: string;
  readonly expectedCounts?: Readonly<Record<string, number>>;
}

const REQUIRED_TABLE_COLUMNS: Readonly<Record<string, readonly string[]>> = Object.freeze({
  ui_meta: ["key", "value"],
  ui_passage: ["passage_id", "book_code", "start_chapter", "start_verse", "end_chapter", "end_verse", "canonical_label"],
  ui_witness: ["witness_ref_id", "passage_id", "work_code", "language_code", "source_version", "content_hash"],
  ui_vocabulary: ["snapshot_id", "snapshot_code", "snapshot_version", "status", "definition_json", "content_hash"],
  ui_artifact: ["artifact_id", "passage_id", "artifact_type", "artifact_key"],
  ui_revision: ["revision_id", "artifact_id", "revision_number", "parent_revision_id", "supersedes_revision_id",
    "witness_ref_id", "vocabulary_snapshot_id", "method_code", "contract_version", "generator_type",
    "generator_identity", "generation_status", "usability_judgment", "legacy_content_hash"],
  ui_step: ["step_id", "revision_id", "step_label", "step_order", "source_range", "source_summary",
    "actor_observation", "action_observation", "target_observation", "resulting_state_observation",
    "relation_order_observation", "uncertainty", "multi_action_pressure", "multi_participant_pressure", "granularity_pressure"],
  ui_resolution: ["resolution_id", "step_id", "resolution_order", "field_code", "resolution_outcome",
    "selected_concept_code", "reason", "textual_anchor", "information_lost", "added_premise", "forced_fit_warning"],
  ui_resolution_alternative: ["resolution_id", "concept_code", "alternative_order"],
  ui_proposal: ["proposal_id", "revision_id", "step_id", "resolution_id"],
  ui_review_decision: ["review_id", "revision_id"],
});

function corruption(message: string): never {
  throw new FingerprintPersistenceError("corrupt-data", message);
}

function nonempty(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim().length === 0) corruption(`Invalid candidate ${field}.`);
  return value;
}

function integer(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0) {
    corruption(`Invalid candidate ${field}.`);
  }
  return value;
}

export class CuvsUiFingerprintReader implements FingerprintPassageReader {
  #pending: Promise<void> = Promise.resolve();
  #closing = false;
  #disposed = false;
  #disposePromise: Promise<void> | null = null;
  readonly #database: Database;
  readonly #sha256 = new WebCryptoSha256Provider();

  private constructor(database: Database) {
    this.#database = database;
  }

  static async open(options: CuvsUiFingerprintReaderOptions): Promise<CuvsUiFingerprintReader> {
    if (!options.databaseBytes || options.databaseBytes.byteLength !== options.expectedSize) {
      throw new FingerprintPersistenceError("schema-initialization", "Candidate asset size mismatch.");
    }
    const copy = new Uint8Array(options.databaseBytes);
    const sha256 = await new WebCryptoSha256Provider().digest(copy);
    if (sha256 !== options.expectedSha256) {
      throw new FingerprintPersistenceError("schema-initialization", "Candidate asset SHA-256 mismatch.");
    }

    let database: Database | undefined;
    try {
      const runtime = options.wasmBinary
        ? await initSqlJs({ wasmBinary: options.wasmBinary.slice().buffer })
        : await initializeSqlJs();
      database = new runtime.Database(copy);
      database.run("PRAGMA foreign_keys = ON");
      if (rows(database, "PRAGMA foreign_keys")[0]?.foreign_keys !== 1) {
        throw new FingerprintPersistenceError("schema-initialization", "Candidate foreign-key enforcement is unavailable.");
      }
      const applicationId = Number(rows(database, "PRAGMA application_id")[0]?.application_id);
      const userVersion = Number(rows(database, "PRAGMA user_version")[0]?.user_version);
      if (applicationId !== options.expectedApplicationId) {
        throw new FingerprintPersistenceError("schema-initialization", "Candidate application_id mismatch.");
      }
      if (userVersion !== options.expectedUserVersion) {
        throw new FingerprintPersistenceError("schema-initialization", "Candidate user_version mismatch.");
      }
      if (rows(database, "PRAGMA integrity_check").some((row) => row.integrity_check !== "ok") ||
          rows(database, "PRAGMA foreign_key_check").length !== 0) {
        throw new FingerprintPersistenceError("corrupt-data", "Candidate SQLite integrity or foreign-key validation failed.");
      }
      validateCandidateSchema(database, options);
      return new CuvsUiFingerprintReader(database);
    } catch (error) {
      database?.close();
      if (error instanceof FingerprintPersistenceError) throw error;
      throw new FingerprintPersistenceError("schema-initialization", "Could not initialize candidate Fingerprint database.", {
        cause: error,
      });
    }
  }

  #execute<T>(operation: () => T | Promise<T>): Promise<T> {
    if (this.#closing) return Promise.reject(new FingerprintPersistenceError("disposed", "Candidate Fingerprint reader is disposing."));
    const result = this.#pending.then(() => {
      if (this.#disposed) throw new FingerprintPersistenceError("disposed", "Candidate Fingerprint reader is disposed.");
      this.#database.run("PRAGMA foreign_keys = ON");
      return operation();
    });
    this.#pending = result.then(() => undefined, () => undefined);
    return result;
  }

  async dispose(): Promise<void> {
    if (!this.#disposePromise) {
      this.#disposePromise = (async () => {
        if (this.#disposed) return;
        this.#closing = true;
        await this.#pending;
        if (!this.#disposed) {
          this.#disposed = true;
          this.#database.close();
        }
      })();
    }
    await this.#disposePromise;
  }

  async listRevisionsForPassage(query: FingerprintPassageQuery): Promise<readonly FingerprintRevision[]> {
    const validated = validateFingerprintPassageQuery(query);
    if (validated.workCode !== "CUVS") return Object.freeze([]);
    return this.#execute(async () => {
      const selected = rows(this.#database, `SELECT r.revision_id FROM ui_revision r
        JOIN ui_artifact a ON a.artifact_id = r.artifact_id
        JOIN ui_passage p ON p.passage_id = a.passage_id
        JOIN ui_witness w ON w.witness_ref_id = r.witness_ref_id
        WHERE w.work_code = 'CUVS' AND p.book_code = ?
          AND (p.start_chapter < ? OR (p.start_chapter = ? AND p.start_verse <= ?))
          AND (p.end_chapter > ? OR (p.end_chapter = ? AND p.end_verse >= ?))
        ORDER BY p.start_chapter, p.start_verse, p.end_chapter, p.end_verse,
          a.artifact_key COLLATE BINARY, a.artifact_id COLLATE BINARY, r.revision_number`,
      [validated.passage.bookCode,
        validated.passage.endChapter, validated.passage.endChapter, validated.passage.endVerse,
        validated.passage.startChapter, validated.passage.startChapter, validated.passage.startVerse]);
      const result: FingerprintRevision[] = [];
      for (const entry of selected) {
        result.push(await this.#loadRevision(nonempty(entry.revision_id, "revisionId")));
      }
      return Object.freeze(result);
    });
  }

  async #loadRevision(revisionId: string): Promise<FingerprintRevision> {
    const revisionRow = requiredRow(this.#database, "ui_revision", "revision_id", revisionId);
    const artifactId = nonempty(revisionRow.artifact_id, "artifactId");
    const witnessRefId = nonempty(revisionRow.witness_ref_id, "witnessRefId");
    const vocabularyId = nonempty(revisionRow.vocabulary_snapshot_id, "vocabularySnapshotId");

    const artifactRow = requiredRow(this.#database, "ui_artifact", "artifact_id", artifactId);
    const passageId = nonempty(artifactRow.passage_id, "passageId");
    if (artifactRow.passage_id !== passageId) corruption("Candidate artifact passage mismatch.");
    if (artifactRow.artifact_type !== "PASSAGE_FINGERPRINT") corruption("Candidate artifact type mismatch.");
    const passageRow = requiredRow(this.#database, "ui_passage", "passage_id", String(passageId));

    const witnessRow = requiredRow(this.#database, "ui_witness", "witness_ref_id", witnessRefId);
    if (witnessRow.passage_id !== passageId) corruption("Candidate witness passage mismatch.");
    const vocabularyRow = requiredRow(this.#database, "ui_vocabulary", "snapshot_id", vocabularyId);

    const passage: Passage = Object.freeze({
      passageId: String(passageId),
      bookCode: nonempty(passageRow.book_code, "passage bookCode"),
      startChapter: integer(passageRow.start_chapter, "passage startChapter"),
      startVerse: integer(passageRow.start_verse, "passage startVerse"),
      endChapter: integer(passageRow.end_chapter, "passage endChapter"),
      endVerse: integer(passageRow.end_verse, "passage endVerse"),
      canonicalLabel: nonempty(passageRow.canonical_label, "passage canonicalLabel"),
      createdAt: "candidate-read-only",
    });
    const artifact: FingerprintArtifact = Object.freeze({
      artifactId, passageId: String(passageId), artifactType: "PASSAGE_FINGERPRINT",
      artifactKey: nonempty(artifactRow.artifact_key, "artifactKey"), createdAt: "candidate-read-only",
    });
    const witness: TextualWitnessReference = Object.freeze({
      witnessRefId, passageId: String(passageId), workCode: nonempty(witnessRow.work_code, "witness workCode"),
      languageCode: nonempty(witnessRow.language_code, "witness languageCode"),
      sourceVersion: typeof witnessRow.source_version === "string" ? witnessRow.source_version : null,
      contentHash: typeof witnessRow.content_hash === "string" ? witnessRow.content_hash : null,
      createdAt: "candidate-read-only",
    });
    const definitionText = typeof vocabularyRow.definition_json === "string" ? vocabularyRow.definition_json : null;
    if (!definitionText) corruption("Candidate vocabulary definition is invalid.");
    let definition: unknown;
    try { definition = JSON.parse(definitionText); } catch (error) {
      throw new FingerprintPersistenceError("corrupt-data", "Candidate vocabulary JSON is invalid.", { cause: error });
    }
    const definitionCanonical = canonicalJson(definition);
    const definitionHash = await this.#sha256.digest(new TextEncoder().encode(definitionCanonical));
    if (vocabularyRow.content_hash !== definitionHash) corruption("Candidate vocabulary content hash mismatch.");
    const vocabulary: VocabularySnapshot = Object.freeze({
      snapshotId: vocabularyId,
      snapshotCode: nonempty(vocabularyRow.snapshot_code, "vocabulary snapshotCode"),
      snapshotVersion: nonempty(vocabularyRow.snapshot_version, "vocabulary snapshotVersion"),
      status: "FROZEN",
      definition: fingerprintJsonValue(definition),
      contentHash: String(vocabularyRow.content_hash),
      createdAt: "candidate-read-only",
    });

    const stepRows = rows(this.#database,
      "SELECT * FROM ui_step WHERE revision_id=? ORDER BY step_order, step_id COLLATE BINARY",
      [revisionId]);
    const steps: FingerprintPersistenceStep[] = [];
    for (const stepRow of stepRows) {
      const stepId = nonempty(stepRow.step_id, "stepId");
      const resolutionRows = rows(this.#database,
        "SELECT * FROM ui_resolution WHERE step_id=? ORDER BY resolution_order, resolution_id COLLATE BINARY",
        [stepId]);
      const resolutions: ConceptResolution[] = [];
      for (const resolutionRow of resolutionRows) {
        const resolutionId = nonempty(resolutionRow.resolution_id, "resolutionId");
        const alternatives = rows(this.#database,
          "SELECT concept_code FROM ui_resolution_alternative WHERE resolution_id=? ORDER BY alternative_order, concept_code COLLATE BINARY",
          [resolutionId]).map((row) => String(row.concept_code));
        resolutions.push(Object.freeze({
          resolutionId,
          fieldCode: resolutionRow.field_code as ConceptResolution["fieldCode"],
          resolutionOutcome: resolutionRow.resolution_outcome as ConceptResolution["resolutionOutcome"],
          selectedConceptCode: typeof resolutionRow.selected_concept_code === "string"
            ? resolutionRow.selected_concept_code : null,
          alternatives: Object.freeze([...alternatives]),
          reason: typeof resolutionRow.reason === "string" ? resolutionRow.reason : null,
          textualAnchor: typeof resolutionRow.textual_anchor === "string" ? resolutionRow.textual_anchor : null,
          informationLost: typeof resolutionRow.information_lost === "string" ? resolutionRow.information_lost : null,
          addedPremise: typeof resolutionRow.added_premise === "string" ? resolutionRow.added_premise : null,
          forcedFitWarning: typeof resolutionRow.forced_fit_warning === "string" ? resolutionRow.forced_fit_warning : null,
          extension: Object.freeze({}),
          proposal: null,
        }));
      }
      steps.push(Object.freeze({
        stepId,
        stepLabel: nonempty(stepRow.step_label, "stepLabel"),
        stepOrder: integer(stepRow.step_order, "stepOrder"),
        sourceRange: nonempty(stepRow.source_range, "sourceRange"),
        sourceSummary: nonempty(stepRow.source_summary, "sourceSummary"),
        actorObservation: nonempty(stepRow.actor_observation, "actorObservation"),
        actionObservation: nonempty(stepRow.action_observation, "actionObservation"),
        targetObservation: nonempty(stepRow.target_observation, "targetObservation"),
        resultingStateObservation: nonempty(stepRow.resulting_state_observation, "resultingStateObservation"),
        relationOrderObservation: nonempty(stepRow.relation_order_observation, "relationOrderObservation"),
        uncertainty: typeof stepRow.uncertainty === "string" ? stepRow.uncertainty : null,
        multiActionPressure: stepRow.multi_action_pressure === 1,
        multiParticipantPressure: stepRow.multi_participant_pressure === 1,
        granularityPressure: stepRow.granularity_pressure === 1,
        extension: Object.freeze({}),
        resolutions: Object.freeze(resolutions),
      }));
    }

    return Object.freeze({
      revisionId,
      revisionNumber: integer(revisionRow.revision_number, "revisionNumber"),
      artifact,
      passage,
      witness,
      vocabulary,
      parentRevisionId: typeof revisionRow.parent_revision_id === "string" ? revisionRow.parent_revision_id : null,
      supersedesRevisionId: typeof revisionRow.supersedes_revision_id === "string" ? revisionRow.supersedes_revision_id : null,
      methodCode: nonempty(revisionRow.method_code, "methodCode"),
      contractVersion: nonempty(revisionRow.contract_version, "contractVersion"),
      generatorType: revisionRow.generator_type as FingerprintRevision["generatorType"],
      generatorIdentity: nonempty(revisionRow.generator_identity, "generatorIdentity"),
      generationStatus: nonempty(revisionRow.generation_status, "generationStatus"),
      usabilityJudgment: typeof revisionRow.usability_judgment === "string" ? revisionRow.usability_judgment : null,
      createdAt: "candidate-read-only",
      steps: Object.freeze(steps),
    });
  }
}

function rows(database: Database, sql: string, parameters: readonly SqlValue[] = []): Record<string, SqlValue>[] {
  const statement = database.prepare(sql);
  try {
    statement.bind([...parameters]);
    const result: Record<string, SqlValue>[] = [];
    while (statement.step()) result.push(statement.getAsObject());
    return result;
  } finally {
    statement.free();
  }
}

function requiredRow(database: Database, table: string, idColumn: string, id: string): Record<string, SqlValue> {
  const found = rows(database, `SELECT * FROM ${table} WHERE ${idColumn}=?`, [id]);
  if (found.length !== 1) corruption(`Candidate ${table} reference is missing or duplicated.`);
  return found[0];
}

function validateCandidateSchema(database: Database, options: CuvsUiFingerprintReaderOptions): void {
  const meta = new Map(rows(database, "SELECT key,value FROM ui_meta").map((row) =>
    [String(row.key), String(row.value)]));
  if (meta.get("contract") !== options.expectedContract) corruption("Candidate contract mismatch.");
  if (meta.get("candidateApplicationId") !== String(options.expectedApplicationId)) {
    corruption("Candidate application_id metadata mismatch.");
  }
  if (meta.get("candidateUserVersion") !== String(options.expectedUserVersion)) {
    corruption("Candidate user_version metadata mismatch.");
  }
  for (const [table, expectedColumns] of Object.entries(REQUIRED_TABLE_COLUMNS)) {
    const found = rows(database, `PRAGMA table_info(${table})`);
    const actual = found.map((row) => String(row.name));
    if (actual.length !== expectedColumns.length || expectedColumns.some((column) => !actual.includes(column))) {
      corruption(`Candidate schema mismatch in ${table}.`);
    }
  }
  if (options.expectedCounts) {
    for (const [table, expected] of Object.entries(options.expectedCounts)) {
      const count = Number(rows(database, `SELECT count(*) AS n FROM ${table}`)[0]?.n);
      if (count !== expected) corruption(`Candidate count mismatch in ${table}.`);
    }
  }
  if (rows(database, "SELECT * FROM ui_proposal").length !== 0 ||
      rows(database, "SELECT * FROM ui_review_decision").length !== 0 ||
      rows(database, "SELECT * FROM ui_resolution_alternative").length !== 0) {
    corruption("Candidate historical/proposal/alternative envelope is not empty.");
  }
}

function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record).sort().map((key) =>
      `${JSON.stringify(key)}:${canonicalJson(record[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

function fingerprintJsonValue(value: unknown): import("../../core/fingerprint/FingerprintPersistence.js").FingerprintJson {
  if (value === null || typeof value === "boolean" || typeof value === "number" || typeof value === "string") return value;
  if (Array.isArray(value)) return Object.freeze(value.map(fingerprintJsonValue));
  if (typeof value === "object") {
    return Object.freeze(Object.fromEntries(Object.entries(value as Record<string, unknown>)
      .map(([key, item]) => [key, fingerprintJsonValue(item)])));
  }
  corruption("Candidate JSON value is invalid.");
}
