import type { Database, SqlJsStatic, SqlValue } from "sql.js";
import { WebCryptoSha256Provider } from "../crypto/WebCryptoSha256Provider.js";
import { initializeSqlJs } from "./initializeSqlJs.js";
import schema from "./fingerprintSchema.sql?raw";
import { FingerprintPersistenceError } from "../../core/fingerprint/FingerprintPersistence.js";
import type {
  ConceptResolution, FingerprintArtifact, FingerprintPassageQuery, FingerprintPassageReader,
  FingerprintPersistence, FingerprintPersistenceDraft, FingerprintRevision,
  FingerprintRevisionDraft, Passage, PassageInput, ReviewDecision,
  PersistedHistoricalAmbiguityCompatibilityResolution, PreparedHistoricalAmbiguityCompatibilityWrite,
  ReviewDecisionInput, StoredFingerprintRevision, TextualWitnessInput,
  TextualWitnessReference, VocabularySnapshot, VocabularySnapshotInput,
} from "../../core/fingerprint/FingerprintPersistence.js";
import {
  canonicalFingerprintJson, fingerprintJson, fingerprintText, isHistoricalAmbiguityCompatibilityResolution,
  validateFingerprintPassageQuery, validateFingerprintPersistenceDraft, validateFingerprintRevisionDraft,
  validateHistoricalAmbiguityCompatibilityWriteDraft, validatePassage, validateReviewDecision,
  validateVocabulary, validateWitness,
} from "../../core/fingerprint/fingerprintPersistenceValidation.js";

const APPLICATION_ID = 0x42524650;
export const FINGERPRINT_SCHEMA_VERSION = 2;
const JSON_FIELDS = new Set(["definition", "extension", "findings", "nearestExistingConcepts"]);
const FLAG_FIELDS = new Set(["multiActionPressure", "multiParticipantPressure", "granularityPressure"]);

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

function corrupt(message: string): never {
  throw new FingerprintPersistenceError("corrupt-data", message);
}

function historicalRelationalResolution(
  resolution: PersistedHistoricalAmbiguityCompatibilityResolution,
): ConceptResolution {
  return {
    resolutionId: resolution.resolutionId, fieldCode: resolution.fieldCode,
    resolutionOutcome: resolution.historicalOutcome, selectedConceptCode: null,
    alternatives: resolution.historicalAlternatives,
    reason: resolution.reason, textualAnchor: resolution.textualAnchor,
    informationLost: resolution.informationLost, addedPremise: resolution.addedPremise,
    forcedFitWarning: resolution.forcedFitWarning, proposal: null,
    extension: fingerprintJson({
      kind: "HISTORICAL_AMBIGUITY_COMPATIBILITY_STORAGE",
      resolution,
    }),
  };
}

function persisted<T>(decode: () => T): T {
  try {
    return decode();
  } catch (error) {
    if (error instanceof FingerprintPersistenceError && error.kind === "corrupt-data") throw error;
    throw new FingerprintPersistenceError("corrupt-data", "Invalid persisted Fingerprint entity.", { cause: error });
  }
}

function string(value: unknown, field: string): string {
  if (typeof value !== "string" || !/\S/u.test(value)) corrupt(`Invalid persisted ${field}.`);
  return value;
}

function integer(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0) {
    corrupt(`Invalid persisted ${field}.`);
  }
  return value;
}

function decoded(row: Record<string, SqlValue>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [column, value] of Object.entries(row)) {
    let key = column.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());
    if (key.endsWith("Json") && JSON_FIELDS.has(key.slice(0, -4))) {
      key = key.slice(0, -4);
      if (typeof value !== "string") corrupt(`Invalid persisted ${column}.`);
      const parsed: unknown = JSON.parse(value);
      result[key] = fingerprintJson(parsed);
    } else if (FLAG_FIELDS.has(key)) {
      if (value !== 0 && value !== 1) corrupt(`Invalid persisted ${column}.`);
      result[key] = value === 1;
    } else {
      result[key] = value;
    }
  }
  return result;
}

function newId(kind: string): string {
  return `${kind}:${globalThis.crypto.randomUUID()}`;
}

function enableForeignKeys(database: Database): void {
  database.run("PRAGMA foreign_keys = ON");
  if (rows(database, "PRAGMA foreign_keys")[0]?.foreign_keys !== 1) {
    throw new FingerprintPersistenceError("schema-initialization", "SQLite foreign-key enforcement is unavailable.");
  }
}

function schemaObjects(database: Database): Record<string, SqlValue>[] {
  return rows(database, "SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY type, name");
}

function initializeSchema(database: Database, runtime: SqlJsStatic): void {
  enableForeignKeys(database);
  const version = rows(database, "PRAGMA user_version")[0]?.user_version;
  const applicationId = rows(database, "PRAGMA application_id")[0]?.application_id;
  if (version === 0 && applicationId === 0 && schemaObjects(database).length === 0) {
    database.run("BEGIN IMMEDIATE");
    try {
      database.run(schema);
      database.run(`PRAGMA application_id = ${APPLICATION_ID}; PRAGMA user_version = ${FINGERPRINT_SCHEMA_VERSION}`);
      database.run("COMMIT");
    } catch (error) {
      try {
        database.run("ROLLBACK");
      } catch (rollbackError) {
        throw new FingerprintPersistenceError("schema-initialization", "Schema initialization and rollback failed.", {
          cause: new AggregateError([error, rollbackError]),
        });
      }
      throw error;
    }
  } else if (applicationId !== APPLICATION_ID) {
    throw new FingerprintPersistenceError("schema-initialization", "SCHEMA_APPLICATION_ID_MISMATCH: Foreign Fingerprint database.");
  } else if (version !== FINGERPRINT_SCHEMA_VERSION) {
    throw new FingerprintPersistenceError("schema-initialization", "SCHEMA_USER_VERSION_MISMATCH: Unsupported Fingerprint database version.");
  }
  const expected = new runtime.Database();
  try {
    expected.run(schema);
    const actual = schemaObjects(database);
    for (const object of schemaObjects(expected)) {
      if (!actual.some((entry) =>
        entry.type === object.type && entry.name === object.name && entry.sql === object.sql,
      )) throw new FingerprintPersistenceError("schema-initialization", "Fingerprint schema is missing or altered.");
    }
  } finally {
    expected.close();
  }
  if (rows(database, "PRAGMA quick_check").some((row) => row.quick_check !== "ok") ||
      rows(database, "PRAGMA foreign_key_check").length !== 0) {
    corrupt("SQLite integrity or foreign-key validation failed.");
  }
}

export interface SqliteFingerprintRepositoryOptions {
  readonly databaseBytes?: Uint8Array;
  readonly wasmBinary?: Uint8Array;
}

export type InitialFingerprintBatchResult =
  | { readonly status: "APPENDED"; readonly revisions: readonly StoredFingerprintRevision[] }
  | {
    readonly status: "TARGET_HISTORY_EXISTS";
    readonly existing: readonly {
      readonly inputIndex: number;
      readonly revisions: readonly StoredFingerprintRevision[];
      readonly witnessConflict: boolean;
    }[];
  };

export class SqliteFingerprintRepository implements FingerprintPersistence, FingerprintPassageReader {
  #pending: Promise<void> = Promise.resolve();
  #closing = false;
  #disposed = false;
  readonly #sha256 = new WebCryptoSha256Provider();
  readonly #database: Database;

  private constructor(database: Database) {
    this.#database = database;
  }

  static async open(options: SqliteFingerprintRepositoryOptions = {}): Promise<SqliteFingerprintRepository> {
    let database: Database | undefined;
    const bytes = options.databaseBytes ? new Uint8Array(options.databaseBytes) : undefined;
    try {
      const runtime = await initializeSqlJs(options.wasmBinary);
      database = new runtime.Database(bytes);
      initializeSchema(database, runtime);
      return new SqliteFingerprintRepository(database);
    } catch (error) {
      database?.close();
      if (error instanceof FingerprintPersistenceError) throw error;
      throw new FingerprintPersistenceError("schema-initialization", "Could not initialize the Fingerprint database.", { cause: error });
    }
  }

  #execute<T>(operation: () => T | Promise<T>): Promise<T> {
    if (this.#closing) {
      return Promise.reject(new FingerprintPersistenceError("disposed", "Fingerprint repository is disposing or disposed."));
    }
    const result = this.#pending.then(() => {
      if (this.#disposed) throw new FingerprintPersistenceError("disposed", "Fingerprint repository has been disposed.");
      enableForeignKeys(this.#database);
      return operation();
    });
    this.#pending = result.then(() => undefined, () => undefined);
    return result;
  }

  async #transaction<T>(operation: () => T | Promise<T>): Promise<T> {
    let began = false;
    try {
      this.#database.run("BEGIN IMMEDIATE");
      began = true;
      const result = await operation();
      this.#database.run("COMMIT");
      return result;
    } catch (error) {
      if (began) {
        try {
          this.#database.run("ROLLBACK");
        } catch (rollbackError) {
          throw new FingerprintPersistenceError("transaction", "Fingerprint transaction and rollback failed.", {
            cause: new AggregateError([error, rollbackError]),
          });
        }
      }
      if (error instanceof FingerprintPersistenceError) throw error;
      const message = error instanceof Error ? error.message : "";
      const kind = message.includes("UNIQUE constraint failed") ? "conflict"
        : message.includes("FOREIGN KEY constraint failed") ? "missing-reference"
        : message.includes("CHECK constraint failed") ? "validation" : "transaction";
      throw new FingerprintPersistenceError(kind, "Fingerprint transaction failed; no write was committed.", { cause: error });
    }
  }

  async #read<T>(operation: () => T | Promise<T>): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      if (error instanceof FingerprintPersistenceError &&
          (error.kind === "corrupt-data" || error.kind === "missing-reference")) throw error;
      throw new FingerprintPersistenceError("corrupt-data", "Persisted Fingerprint data is invalid.", { cause: error });
    }
  }

  #insert(table: string, record: Record<string, unknown>): void {
    const columns: string[] = [];
    const values: SqlValue[] = [];
    for (const [key, value] of Object.entries(record)) {
      const column = key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
      columns.push(JSON_FIELDS.has(key) ? `${column}_json` : column);
      if (JSON_FIELDS.has(key)) values.push(canonicalFingerprintJson(value));
      else if (typeof value === "boolean") values.push(value ? 1 : 0);
      else if (value === null || typeof value === "string" || typeof value === "number") values.push(value);
      else throw new FingerprintPersistenceError("validation", "Unsupported persistence field.");
    }
    this.#database.run(
      `INSERT INTO ${table} (${columns.join(",")}) VALUES (${values.map(() => "?").join(",")})`, values,
    );
  }

  #required(table: string, column: string, id: string): Record<string, SqlValue> {
    const found = rows(this.#database, `SELECT * FROM ${table} WHERE ${column} = ?`, [id]);
    if (found.length !== 1) {
      throw new FingerprintPersistenceError("missing-reference", `Referenced ${table} entity does not exist.`);
    }
    return found[0];
  }

  #passage(row: Record<string, SqlValue>): Passage {
    const { passageId, ...input } = decoded(row);
    return Object.freeze({ ...persisted(() => validatePassage(input)), passageId: string(passageId, "passageId") });
  }

  #witness(row: Record<string, SqlValue>): TextualWitnessReference {
    const { witnessRefId, passageId, ...input } = decoded(row);
    return Object.freeze({
      ...persisted(() => validateWitness(input)), witnessRefId: string(witnessRefId, "witnessRefId"),
      passageId: string(passageId, "passageId"),
    });
  }

  async #vocabulary(row: Record<string, SqlValue>): Promise<VocabularySnapshot> {
    const { snapshotId, contentHash, ...input } = decoded(row);
    const value = persisted(() => validateVocabulary(input));
    const hash = await this.#sha256.digest(new TextEncoder().encode(canonicalFingerprintJson(value.definition)));
    if (contentHash !== hash) corrupt("Vocabulary snapshot content hash mismatch.");
    return Object.freeze({ ...value, snapshotId: string(snapshotId, "snapshotId"), contentHash: hash });
  }

  #artifact(row: Record<string, SqlValue>): FingerprintArtifact {
    const r = decoded(row);
    if (Object.keys(r).length !== 5 || r.artifactType !== "PASSAGE_FINGERPRINT") corrupt("Invalid Fingerprint artifact.");
    return Object.freeze({
      artifactId: string(r.artifactId, "artifactId"), passageId: string(r.passageId, "passageId"),
      artifactType: "PASSAGE_FINGERPRINT", artifactKey: string(r.artifactKey, "artifactKey"),
      createdAt: string(r.createdAt, "createdAt"),
    });
  }

  #resolvePassageInTransaction(input: PassageInput): Passage {
    const found = rows(this.#database, `SELECT * FROM passage WHERE book_code = ? AND
      start_chapter = ? AND start_verse = ? AND end_chapter = ? AND end_verse = ?`, [
      input.bookCode, input.startChapter, input.startVerse, input.endChapter, input.endVerse,
    ]);
    if (found.length) return this.#passage(found[0]);
    const value = Object.freeze({ ...input, passageId: newId("passage") });
    this.#insert("passage", { ...value });
    return value;
  }

  #resolveWitnessInTransaction(passageId: string, input: TextualWitnessInput): TextualWitnessReference {
    this.#passage(this.#required("passage", "passage_id", passageId));
    const found = rows(this.#database, `SELECT * FROM textual_witness_ref WHERE
      passage_id = ? AND work_code = ? AND language_code = ? AND source_version IS ? AND content_hash IS ?`,
      [passageId, input.workCode, input.languageCode, input.sourceVersion, input.contentHash]);
    if (found.length) return this.#witness(found[0]);
    const value = Object.freeze({ ...input, passageId, witnessRefId: newId("witness") });
    this.#insert("textual_witness_ref", { ...value });
    return value;
  }

  async #resolveVocabularyInTransaction(input: VocabularySnapshotInput): Promise<VocabularySnapshot> {
    const contentHash = await this.#sha256.digest(new TextEncoder().encode(canonicalFingerprintJson(input.definition)));
    const found = rows(this.#database, `SELECT * FROM vocabulary_snapshot WHERE
      snapshot_code = ? AND snapshot_version = ? AND content_hash = ?`,
      [input.snapshotCode, input.snapshotVersion, contentHash]);
    if (found.length) {
      const value = await this.#vocabulary(found[0]);
      if (canonicalFingerprintJson(value.definition) !== canonicalFingerprintJson(input.definition)) {
        corrupt("Vocabulary snapshot identity collision.");
      }
      return value;
    }
    const value = Object.freeze({ ...input, contentHash, snapshotId: newId("vocabulary") });
    this.#insert("vocabulary_snapshot", { ...value });
    return value;
  }

  #resolveArtifactInTransaction(passageId: string, artifactKey: string, createdAt: string): FingerprintArtifact {
    this.#passage(this.#required("passage", "passage_id", passageId));
    const found = rows(this.#database, `SELECT * FROM fingerprint_artifact WHERE
      passage_id = ? AND artifact_type = 'PASSAGE_FINGERPRINT' AND artifact_key = ?`, [passageId, artifactKey]);
    if (found.length) return this.#artifact(found[0]);
    const value: FingerprintArtifact = Object.freeze({
      artifactId: newId("artifact"), passageId, artifactType: "PASSAGE_FINGERPRINT", artifactKey, createdAt,
    });
    this.#insert("fingerprint_artifact", { ...value });
    return value;
  }

  async resolvePassage(input: PassageInput): Promise<Passage> {
    const value = validatePassage(input);
    return this.#execute(() => this.#transaction(() => this.#resolvePassageInTransaction(value)));
  }

  async resolveWitness(passageId: string, input: TextualWitnessInput): Promise<TextualWitnessReference> {
    fingerprintText(passageId, "passageId");
    const value = validateWitness(input);
    return this.#execute(() => this.#transaction(() => this.#resolveWitnessInTransaction(passageId, value)));
  }

  async resolveVocabularySnapshot(input: VocabularySnapshotInput): Promise<VocabularySnapshot> {
    const value = validateVocabulary(input);
    return this.#execute(() => this.#transaction(() => this.#resolveVocabularyInTransaction(value)));
  }

  async resolveArtifact(passageId: string, artifactKey: string, createdAt: string): Promise<FingerprintArtifact> {
    fingerprintText(passageId, "passageId");
    fingerprintText(artifactKey, "artifactKey");
    fingerprintText(createdAt, "createdAt");
    return this.#execute(() => this.#transaction(() => this.#resolveArtifactInTransaction(passageId, artifactKey, createdAt)));
  }

  #revisionNumbers(artifactId: string): readonly number[] {
    const numbers = rows(this.#database,
      "SELECT revision_number FROM fingerprint_revision WHERE artifact_id = ? ORDER BY revision_number", [artifactId],
    ).map((row) => integer(row.revision_number, "revisionNumber"));
    if (numbers.some((number, index) => number !== index + 1)) corrupt("Revision ordering is incomplete or corrupt.");
    return numbers;
  }

  #checkLineage(draft: FingerprintPersistenceDraft, artifactId: string, number: number): void {
    for (const id of [draft.parentRevisionId, draft.supersedesRevisionId]) {
      if (id === null) continue;
      const prior = this.#required("fingerprint_revision", "revision_id", id);
      if (prior.artifact_id !== artifactId || integer(prior.revision_number, "revisionNumber") >= number) {
        throw new FingerprintPersistenceError("conflict", "Revision lineage must reference an earlier revision of the same artifact.");
      }
    }
  }

  async appendRevision(input: FingerprintRevisionDraft): Promise<StoredFingerprintRevision> {
    const draft = validateFingerprintRevisionDraft(input);
    const suppliedArtifact = fingerprintJson(input);
    return this.#appendRevision(draft, suppliedArtifact, false);
  }

  async inspectInitialTargets(inputs: readonly FingerprintRevisionDraft[]) {
    const drafts = inputs.map((input) => validateFingerprintRevisionDraft(input));
    return this.#execute(() => this.#read(() => this.#inspectInitialTargets(drafts)));
  }

  async #inspectInitialTargets(drafts: readonly FingerprintRevisionDraft[]) {
    const existing: {
      inputIndex: number; revisions: readonly StoredFingerprintRevision[]; witnessConflict: boolean;
    }[] = [];
    for (const [inputIndex, draft] of drafts.entries()) {
      const p = draft.passage;
      const passages = rows(this.#database, `SELECT * FROM passage WHERE
        book_code = ? AND start_chapter = ? AND start_verse = ? AND end_chapter = ? AND end_verse = ?`,
      [p.bookCode, p.startChapter, p.startVerse, p.endChapter, p.endVerse]);
      if (!passages.length) continue;
      const passage = this.#passage(passages[0]);
      const w = draft.witness;
      const witnessConflict = rows(this.#database, `SELECT witness_ref_id FROM textual_witness_ref
        WHERE passage_id = ? AND work_code = ? AND language_code = ?
        AND (source_version IS NOT ? OR content_hash IS NOT ?)`,
      [passage.passageId, w.workCode, w.languageCode, w.sourceVersion, w.contentHash]).length !== 0;
      const artifacts = rows(this.#database, `SELECT * FROM fingerprint_artifact
        WHERE passage_id = ? AND artifact_type = 'PASSAGE_FINGERPRINT' AND artifact_key = ?`,
      [passage.passageId, draft.artifactKey]);
      const revisions: StoredFingerprintRevision[] = [];
      if (artifacts.length) {
        const artifact = this.#artifact(artifacts[0]);
        this.#revisionNumbers(artifact.artifactId);
        for (const entry of rows(this.#database, `SELECT revision_id FROM fingerprint_revision
          WHERE artifact_id = ? ORDER BY revision_number`, [artifact.artifactId])) {
          const loaded = await this.#read(() => this.#loadRevisionInternal(string(entry.revision_id, "revisionId")));
          if (!loaded) corrupt("Initial batch target history is missing.");
          revisions.push(loaded);
        }
      }
      if (revisions.length || witnessConflict) {
        existing.push(Object.freeze({ inputIndex, revisions: Object.freeze(revisions), witnessConflict }));
      }
    }
    return Object.freeze(existing);
  }

  async appendInitialRevisionsAtomically(
    inputs: readonly FingerprintRevisionDraft[],
  ): Promise<InitialFingerprintBatchResult> {
    if (!Array.isArray(inputs) || inputs.length === 0) {
      throw new FingerprintPersistenceError("validation", "Initial batch requires at least one draft.");
    }
    const values = inputs.map((input) => ({
      draft: validateFingerprintRevisionDraft(input), suppliedArtifact: fingerprintJson(input),
    }));
    const targets = new Set<string>();
    const identities = new Set<string>();
    for (const { draft } of values) {
      if (draft.parentRevisionId !== null || draft.supersedesRevisionId !== null) {
        throw new FingerprintPersistenceError("validation", "Initial batch requires null lineage.");
      }
      const p = draft.passage;
      const key = canonicalFingerprintJson([
        p.bookCode, p.startChapter, p.startVerse, p.endChapter, p.endVerse, draft.artifactKey,
      ]);
      if (targets.has(key)) throw new FingerprintPersistenceError("validation", "Duplicate initial batch target.");
      targets.add(key);
      for (const id of draft.steps.flatMap((step) => [
        step.stepId, ...step.resolutions.flatMap((resolution) => [
          resolution.resolutionId, ...(resolution.proposal ? [resolution.proposal.proposalId] : []),
        ]),
      ])) {
        if (identities.has(id)) throw new FingerprintPersistenceError("validation", "Duplicate initial batch row identity.");
        identities.add(id);
      }
    }
    return this.#execute(async () => {
      try {
        return await this.#transaction(async (): Promise<InitialFingerprintBatchResult> => {
          const existing = await this.#inspectInitialTargets(values.map(({ draft }) => draft));
          if (existing.length) return Object.freeze({ status: "TARGET_HISTORY_EXISTS", existing: Object.freeze(existing) });
          const written: StoredFingerprintRevision[] = [];
          for (const { draft, suppliedArtifact } of values) {
            written.push(await this.#insertRevisionInTransaction(draft, suppliedArtifact, true));
          }
          const verified: StoredFingerprintRevision[] = [];
          for (const stored of written) {
            const loaded = await this.#read(() => this.#loadRevisionInternal(stored.revision.revisionId));
            if (!loaded || canonicalFingerprintJson(loaded) !== canonicalFingerprintJson(stored)) {
              corrupt("Initial batch read-back differs from the inserted revision.");
            }
            verified.push(loaded);
          }
          return Object.freeze({ status: "APPENDED", revisions: Object.freeze(verified) });
        });
      } catch (error) {
        const rollbackFailed = error instanceof Error && error.message.includes("rollback failed");
        throw new FingerprintPersistenceError("transaction",
          rollbackFailed ? "BATCH_ROLLBACK_FAILED: Initial batch rollback failed."
            : "BATCH_TRANSACTION_FAILED: Initial batch was not committed.", { cause: error });
      }
    });
  }

  async appendHistoricalAmbiguityCompatibilityRevision(
    prepared: PreparedHistoricalAmbiguityCompatibilityWrite, input: FingerprintPersistenceDraft,
  ): Promise<StoredFingerprintRevision> {
    return this.appendHistoricalSingleAlternativeAmbiguityCompatibilityRevision(prepared, input);
  }

  async appendHistoricalSingleAlternativeAmbiguityCompatibilityRevision(
    prepared: PreparedHistoricalAmbiguityCompatibilityWrite, input: FingerprintPersistenceDraft,
  ): Promise<StoredFingerprintRevision> {
    const draft = validateHistoricalAmbiguityCompatibilityWriteDraft(prepared, input);
    const suppliedArtifact = fingerprintJson(input);
    return this.#appendRevision(draft, suppliedArtifact, true);
  }

  #appendRevision(
    draft: FingerprintPersistenceDraft, suppliedArtifact: ReturnType<typeof fingerprintJson>,
    historicalInitial: boolean,
  ): Promise<StoredFingerprintRevision> {
    return this.#execute(() => this.#transaction(() =>
      this.#insertRevisionInTransaction(draft, suppliedArtifact, historicalInitial)));
  }

  async #insertRevisionInTransaction(
    draft: FingerprintPersistenceDraft, suppliedArtifact: ReturnType<typeof fingerprintJson>,
    historicalInitial: boolean,
  ): Promise<StoredFingerprintRevision> {
      const passage = this.#resolvePassageInTransaction(draft.passage);
      const witness = this.#resolveWitnessInTransaction(passage.passageId, draft.witness);
      const vocabulary = await this.#resolveVocabularyInTransaction(draft.vocabulary);
      const artifact = this.#resolveArtifactInTransaction(passage.passageId, draft.artifactKey, draft.createdAt);
      const revisionNumber = this.#revisionNumbers(artifact.artifactId).length + 1;
      if (historicalInitial && revisionNumber !== 1) {
        throw new FingerprintPersistenceError("conflict", "Historical compatibility requires an Artifact with no prior revisions.");
      }
      this.#checkLineage(draft, artifact.artifactId, revisionNumber);
      const {
        artifactKey: unusedArtifactKey, passage: unusedPassage, witness: unusedWitness,
        vocabulary: unusedVocabulary, steps, ...metadata
      } = draft;
      const revision: FingerprintRevision = Object.freeze({
        ...metadata, steps, passage, witness, vocabulary, artifact,
        revisionId: newId("revision"), revisionNumber,
      });
      const rawArtifactJson = canonicalFingerprintJson({ suppliedArtifact, revision });
      const contentHash = await this.#sha256.digest(new TextEncoder().encode(rawArtifactJson));
      this.#insert("fingerprint_revision", {
        ...metadata, revisionId: revision.revisionId, artifactId: artifact.artifactId, revisionNumber,
        witnessRefId: witness.witnessRefId, vocabularySnapshotId: vocabulary.snapshotId,
        rawArtifactJson, contentHash,
      });
      for (const step of steps) {
        const { resolutions, ...observations } = step;
        this.#insert("fingerprint_step", { ...observations, revisionId: revision.revisionId });
        for (const [index, value] of resolutions.entries()) {
          const resolution = isHistoricalAmbiguityCompatibilityResolution(value)
            ? historicalRelationalResolution(value) : value;
          const { alternatives, proposal, ...resolved } = resolution;
          this.#insert("concept_resolution", { ...resolved, stepId: step.stepId, resolutionOrder: index + 1 });
          for (const [order, conceptCode] of alternatives.entries()) {
            this.#insert("concept_resolution_alternative", {
              resolutionId: resolution.resolutionId, conceptCode, alternativeOrder: order + 1,
            });
          }
          if (proposal) this.#insert("concept_proposal", {
            ...proposal, revisionId: revision.revisionId, stepId: step.stepId, resolutionId: resolution.resolutionId,
          });
        }
      }
      return Object.freeze({ revision, rawArtifactJson, contentHash });
  }

  #stepRecords(
    revisionId: string, snapshotDraft: FingerprintPersistenceDraft,
  ): readonly Record<string, unknown>[] {
    const historical = new Map(snapshotDraft.steps.flatMap((step) =>
      step.resolutions.filter(isHistoricalAmbiguityCompatibilityResolution)
        .map((resolution) => [resolution.resolutionId, resolution] as const),
    ));
    return rows(this.#database, "SELECT * FROM fingerprint_step WHERE revision_id = ? ORDER BY step_order", [revisionId])
      .map((row) => {
        const { revisionId: storedRevisionId, ...step } = decoded(row);
        if (storedRevisionId !== revisionId) corrupt("Step revision mismatch.");
        const stepId = string(step.stepId, "stepId");
        const resolutions = rows(this.#database,
          "SELECT * FROM concept_resolution WHERE step_id = ? ORDER BY resolution_order", [stepId],
        ).map((r, index) => {
          const { stepId: storedStepId, resolutionOrder, ...resolution } = decoded(r);
          if (storedStepId !== stepId || resolutionOrder !== index + 1) corrupt("Resolution ordering or Step mismatch.");
          const resolutionId = string(resolution.resolutionId, "resolutionId");
          const alternatives = rows(this.#database, `SELECT * FROM concept_resolution_alternative
            WHERE resolution_id = ? ORDER BY alternative_order`, [resolutionId],
          ).map((a, order) => {
            if (a.alternative_order !== order + 1) corrupt("Alternative ordering is incomplete or corrupt.");
            return string(a.concept_code, "conceptCode");
          });
          const proposals = rows(this.#database, "SELECT * FROM concept_proposal WHERE resolution_id = ?", [resolutionId]);
          let proposal: Record<string, unknown> | null = null;
          if (proposals.length > 1) corrupt("Duplicate resolution proposal.");
          if (proposals.length) {
            const { revisionId: proposalRevision, stepId: proposalStep, resolutionId: proposalResolution, ...content } = decoded(proposals[0]);
            if (proposalRevision !== revisionId || proposalStep !== stepId || proposalResolution !== resolutionId) {
              corrupt("Proposal ownership mismatch.");
            }
            proposal = content;
          }
          const relational = { ...resolution, alternatives, proposal };
          const expected = historical.get(resolutionId);
          if (!expected) return relational;
          // The explicit snapshot variant selects the contract, never ordinary extension keys.
          if (canonicalFingerprintJson(relational) !== canonicalFingerprintJson(historicalRelationalResolution(expected))) {
            corrupt("Historical compatibility envelope, relational projection and snapshot disagree.");
          }
          const envelope = resolution.extension;
          if (typeof envelope !== "object" || envelope === null || !("resolution" in envelope)) {
            corrupt("Missing historical compatibility storage envelope.");
          }
          return envelope.resolution;
        });
        return { ...step, resolutions };
      });
  }

  async #loadRevisionInternal(revisionId: string): Promise<StoredFingerprintRevision | null> {
    const found = rows(this.#database, "SELECT * FROM fingerprint_revision WHERE revision_id = ?", [revisionId]);
    if (found.length === 0) return null;
    const {
      revisionId: storedId, revisionNumber: storedNumber, artifactId, witnessRefId,
      vocabularySnapshotId, rawArtifactJson: raw, contentHash: hash, ...metadata
    } = decoded(found[0]);
    const number = integer(storedNumber, "revisionNumber");
    if (storedId !== revisionId) corrupt("Revision identity mismatch.");
    const artifact = this.#artifact(this.#required("fingerprint_artifact", "artifact_id", string(artifactId, "artifactId")));
    this.#revisionNumbers(artifact.artifactId);
    const passage = this.#passage(this.#required("passage", "passage_id", artifact.passageId));
    const witness = this.#witness(this.#required("textual_witness_ref", "witness_ref_id", string(witnessRefId, "witnessRefId")));
    const vocabulary = await this.#vocabulary(this.#required("vocabulary_snapshot", "snapshot_id", string(vocabularySnapshotId, "vocabularySnapshotId")));
    if (witness.passageId !== passage.passageId) corrupt("Revision witness Passage mismatch.");
    const { passageId: unusedPassageId, ...passageInput } = passage;
    const { witnessRefId: unusedWitnessId, passageId: unusedWitnessPassage, ...witnessInput } = witness;
    const { snapshotId: unusedSnapshotId, contentHash: unusedSnapshotHash, ...vocabularyInput } = vocabulary;
    const rawArtifactJson = string(raw, "rawArtifactJson");
    const contentHash = string(hash, "contentHash");
    const actualHash = await this.#sha256.digest(new TextEncoder().encode(rawArtifactJson));
    if (contentHash !== actualHash) corrupt("Fingerprint snapshot content hash mismatch.");
    const snapshot: unknown = JSON.parse(rawArtifactJson);
    if (
      typeof snapshot !== "object" || snapshot === null || Array.isArray(snapshot) ||
      Object.keys(snapshot).length !== 2 || !("revision" in snapshot) || !("suppliedArtifact" in snapshot) ||
      canonicalFingerprintJson(snapshot) !== rawArtifactJson ||
      typeof snapshot.revision !== "object" || snapshot.revision === null || !("steps" in snapshot.revision)
    ) corrupt("Invalid complete canonical Fingerprint snapshot.");
    const draftInput = {
      ...metadata, artifactKey: artifact.artifactKey,
      passage: passageInput, witness: witnessInput, vocabulary: vocabularyInput,
    };
    const snapshotDraft = validateFingerprintPersistenceDraft({ ...draftInput, steps: snapshot.revision.steps });
    if (number !== 1 && snapshotDraft.steps.some((step) =>
      step.resolutions.some(isHistoricalAmbiguityCompatibilityResolution),
    )) corrupt("Historical compatibility cannot be a later revision.");
    const draft = validateFingerprintPersistenceDraft({
      ...draftInput, steps: this.#stepRecords(revisionId, snapshotDraft),
    });
    this.#checkLineage(draft, artifact.artifactId, number);
    const { artifactKey: unusedArtifactKey, ...revisionContent } = draft;
    const revision: FingerprintRevision = Object.freeze({
      ...revisionContent, revisionId, revisionNumber: number, artifact, passage, witness, vocabulary,
    });
    if (canonicalFingerprintJson(snapshot.revision) !== canonicalFingerprintJson(revision)) {
      corrupt("Relational Fingerprint does not match its complete canonical snapshot.");
    }
    const supplied = validateFingerprintPersistenceDraft(snapshot.suppliedArtifact);
    const suppliedPassage = supplied.passage;
    if (
      suppliedPassage.bookCode !== passage.bookCode ||
      suppliedPassage.startChapter !== passage.startChapter || suppliedPassage.startVerse !== passage.startVerse ||
      suppliedPassage.endChapter !== passage.endChapter || suppliedPassage.endVerse !== passage.endVerse ||
      canonicalFingerprintJson({ ...supplied.witness, createdAt: witness.createdAt }) !== canonicalFingerprintJson(witnessInput) ||
      canonicalFingerprintJson({ ...supplied.vocabulary, createdAt: vocabulary.createdAt }) !== canonicalFingerprintJson(vocabularyInput) ||
      canonicalFingerprintJson({ ...supplied, passage: passageInput, witness: witnessInput, vocabulary: vocabularyInput }) !== canonicalFingerprintJson(draft)
    ) corrupt("Supplied artifact and relational projection are inconsistent.");
    return Object.freeze({ revision, rawArtifactJson, contentHash });
  }

  async loadRevision(revisionId: string): Promise<StoredFingerprintRevision | null> {
    fingerprintText(revisionId, "revisionId");
    return this.#execute(() => this.#read(() => this.#loadRevisionInternal(revisionId)));
  }

  async listRevisions(artifactId: string): Promise<readonly FingerprintRevision[]> {
    fingerprintText(artifactId, "artifactId");
    return this.#execute(() => this.#read(async () => {
      this.#artifact(this.#required("fingerprint_artifact", "artifact_id", artifactId));
      this.#revisionNumbers(artifactId);
      const result: FingerprintRevision[] = [];
      for (const row of rows(this.#database, "SELECT revision_id FROM fingerprint_revision WHERE artifact_id = ? ORDER BY revision_number", [artifactId])) {
        const value = await this.#loadRevisionInternal(string(row.revision_id, "revisionId"));
        if (!value) corrupt("Listed Fingerprint revision is missing.");
        result.push(value.revision);
      }
      return Object.freeze(result);
    }));
  }

  async listRevisionsForPassage(query: FingerprintPassageQuery): Promise<readonly FingerprintRevision[]> {
    const { workCode, passage } = validateFingerprintPassageQuery(query);
    return this.#execute(() => this.#read(async () => {
      const selected = rows(this.#database, `SELECT r.revision_id FROM fingerprint_revision r
        JOIN fingerprint_artifact a ON a.artifact_id = r.artifact_id
        JOIN passage p ON p.passage_id = a.passage_id
        JOIN textual_witness_ref w ON w.witness_ref_id = r.witness_ref_id
        WHERE w.work_code = ? AND p.book_code = ?
          AND (p.start_chapter < ? OR (p.start_chapter = ? AND p.start_verse <= ?))
          AND (p.end_chapter > ? OR (p.end_chapter = ? AND p.end_verse >= ?))
        ORDER BY p.start_chapter, p.start_verse, p.end_chapter, p.end_verse,
          a.artifact_key COLLATE BINARY, a.artifact_id COLLATE BINARY, r.revision_number`, [
        workCode, passage.bookCode,
        passage.endChapter, passage.endChapter, passage.endVerse,
        passage.startChapter, passage.startChapter, passage.startVerse,
      ]);
      const result: FingerprintRevision[] = [];
      for (const row of selected) {
        const value = await this.#loadRevisionInternal(string(row.revision_id, "revisionId"));
        if (!value) corrupt("Listed Fingerprint revision is missing.");
        result.push(value.revision);
      }
      return Object.freeze(result);
    }));
  }

  async appendReviewDecision(revisionId: string, input: ReviewDecisionInput): Promise<ReviewDecision> {
    fingerprintText(revisionId, "revisionId");
    const value = validateReviewDecision(input);
    return this.#execute(() => this.#transaction(async () => {
      const revision = await this.#read(() => this.#loadRevisionInternal(revisionId));
      if (!revision) throw new FingerprintPersistenceError("missing-reference", "Review revision does not exist.");
      const review = Object.freeze({ ...value, reviewId: newId("review"), revisionId });
      this.#insert("review_decision", { ...review });
      return review;
    }));
  }

  async listReviewDecisions(revisionId: string): Promise<readonly ReviewDecision[]> {
    fingerprintText(revisionId, "revisionId");
    return this.#execute(() => this.#read(async () => {
      if (!await this.#loadRevisionInternal(revisionId)) {
        throw new FingerprintPersistenceError("missing-reference", "Review revision does not exist.");
      }
      return Object.freeze(rows(this.#database, `SELECT * FROM review_decision
        WHERE revision_id = ? ORDER BY created_at, review_id`, [revisionId]).map((row) => {
        const { reviewId, revisionId: storedRevisionId, ...input } = decoded(row);
        if (storedRevisionId !== revisionId) corrupt("Review revision mismatch.");
        return Object.freeze({ ...validateReviewDecision(input), reviewId: string(reviewId, "reviewId"), revisionId });
      }));
    }));
  }

  async exportDatabase(): Promise<Uint8Array> {
    return this.#execute(() => this.#read(() => {
      try {
        return new Uint8Array(this.#database.export());
      } finally {
        // sql.js export closes/reopens SQLite internally and resets connection PRAGMAs.
        enableForeignKeys(this.#database);
      }
    }));
  }

  async dispose(): Promise<void> {
    this.#closing = true;
    await this.#pending;
    if (!this.#disposed) {
      this.#disposed = true;
      this.#database.close();
    }
  }
}
