import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import type { Database, SqlJsStatic } from "sql.js";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { FingerprintPersistenceError } from "../../../src/core/fingerprint/FingerprintPersistence.js";
import type { FingerprintRevisionDraft } from "../../../src/core/fingerprint/FingerprintPersistence.js";
import {
  canonicalFingerprintJson, validateFingerprintRevisionDraft,
} from "../../../src/core/fingerprint/fingerprintPersistenceValidation.js";
import { initializeSqlJs } from "../../../src/platform/sqlite/initializeSqlJs.js";
import {
  FINGERPRINT_SCHEMA_VERSION, SqliteFingerprintRepository,
} from "../../../src/platform/sqlite/SqliteFingerprintRepository.js";
import { fingerprintFixture, FIXTURE_TIME, REVIEW_FIXTURE } from "./fingerprintFixture.js";

let runtime: SqlJsStatic;
const repositories: SqliteFingerprintRepository[] = [];
const tables = [
  "passage", "textual_witness_ref", "vocabulary_snapshot", "fingerprint_artifact",
  "fingerprint_revision", "fingerprint_step", "concept_resolution",
  "concept_resolution_alternative", "concept_proposal", "review_decision",
];

beforeAll(async () => {
  const wasm = await readFile(new URL("../../../node_modules/sql.js/dist/sql-wasm.wasm", import.meta.url));
  runtime = await initializeSqlJs(new Uint8Array(wasm));
});

afterEach(async () => {
  await Promise.all(repositories.splice(0).map((repository) => repository.dispose()));
});

async function open(bytes?: Uint8Array): Promise<SqliteFingerprintRepository> {
  const repository = await SqliteFingerprintRepository.open({ databaseBytes: bytes });
  repositories.push(repository);
  return repository;
}

async function inspect<T>(repository: SqliteFingerprintRepository, action: (database: Database) => T): Promise<T> {
  const database = new runtime.Database(await repository.exportDatabase());
  try {
    return action(database);
  } finally {
    database.close();
  }
}

async function altered(repository: SqliteFingerprintRepository, sql: string): Promise<Uint8Array> {
  return inspect(repository, (database) => {
    database.run(sql);
    return database.export();
  });
}

function counts(database: Database): Record<string, number> {
  return Object.fromEntries(tables.map((table) => {
    const count = database.exec(`SELECT count(*) FROM ${table}`)[0].values[0][0];
    if (typeof count !== "number") throw new Error("Invalid test count.");
    return [table, count];
  }));
}

describe("Fingerprint SQLite schema and Passage identity", () => {
  it("creates the complete relational schema with the existing PRAGMA version boundary", async () => {
    const repository = await open();
    await inspect(repository, (database) => {
      expect(database.exec("PRAGMA user_version")[0].values).toEqual([[FINGERPRINT_SCHEMA_VERSION]]);
      expect(database.exec("PRAGMA application_id")[0].values).toEqual([[0x42524650]]);
      expect(Object.keys(counts(database))).toEqual(tables);
      expect(Object.values(counts(database))).toEqual(Array(10).fill(0));
      const foreignKeys: Record<string, readonly string[]> = {
        textual_witness_ref: ["passage"],
        fingerprint_artifact: ["passage"],
        fingerprint_revision: ["fingerprint_artifact", "fingerprint_revision", "textual_witness_ref", "vocabulary_snapshot"],
        fingerprint_step: ["fingerprint_revision"],
        concept_resolution: ["fingerprint_step"],
        concept_resolution_alternative: ["concept_resolution"],
        concept_proposal: ["concept_resolution", "fingerprint_revision", "fingerprint_step"],
        review_decision: ["fingerprint_revision"],
      };
      for (const table of tables.slice(1)) {
        if (table === "vocabulary_snapshot") continue;
        const targets = database.exec(`PRAGMA foreign_key_list(${table})`)[0].values.map((row) => row[2]);
        expect([...new Set(targets)].sort()).toEqual([...foreignKeys[table]].sort());
      }
      expect(database.exec("PRAGMA foreign_key_check")).toEqual([]);
      expect(database.exec("SELECT name FROM sqlite_master WHERE name LIKE '%comparison%'")).toEqual([]);
      expect(database.exec("SELECT name FROM sqlite_master WHERE name = 'schema_migrations'")).toEqual([]);
    });
  });

  it("deduplicates identical ranges while allowing overlapping and nested ranges", async () => {
    const repository = await open();
    const input = fingerprintFixture().passage;
    const first = await repository.resolvePassage(input);
    const duplicate = await repository.resolvePassage({ ...input, canonicalLabel: "Different display label" });
    expect(duplicate).toEqual(first);
    const ranges = [[11, 24], [25, 32], [17, 24]];
    const others = await Promise.all(ranges.map(([startVerse, endVerse]) =>
      repository.resolvePassage({ ...input, startVerse, endVerse }),
    ));
    expect(new Set([first, ...others].map((passage) => passage.passageId)).size).toBe(4);
    expect(await inspect(repository, counts)).toMatchObject({ passage: 4 });
    await inspect(repository, (database) => {
      for (const table of ["passage", "textual_witness_ref", "fingerprint_artifact", "fingerprint_step"]) {
        const columns = database.exec(`PRAGMA table_info(${table})`)[0].values.map((row) => row[1]);
        expect(columns).not.toContain("text");
        expect(columns).not.toContain("passage_text");
      }
    });
  });

  it("references different Works/languages through one Passage without duplicating Scripture", async () => {
    const repository = await open();
    const fixture = fingerprintFixture();
    const passage = await repository.resolvePassage(fixture.passage);
    const first = await repository.resolveWitness(passage.passageId, fixture.witness);
    expect(await repository.resolveWitness(passage.passageId, fixture.witness)).toEqual(first);
    const second = await repository.resolveWitness(passage.passageId, {
      ...fixture.witness, workCode: "SYNTHETIC_WORK_B", languageCode: "fr",
    });
    expect(second.witnessRefId).not.toBe(first.witnessRefId);
    expect(second.passageId).toBe(first.passageId);
    expect(await inspect(repository, counts)).toMatchObject({ passage: 1, textual_witness_ref: 2 });
    expect(first.contentHash).toBeNull();
  });

  it("preserves missing versus present-empty source identity values", async () => {
    const repository = await open();
    const fixture = fingerprintFixture();
    const passage = await repository.resolvePassage(fixture.passage);
    const absent = await repository.resolveWitness(passage.passageId, { ...fixture.witness, sourceVersion: null });
    const empty = await repository.resolveWitness(passage.passageId, { ...fixture.witness, sourceVersion: "" });
    expect(empty.witnessRefId).not.toBe(absent.witnessRefId);
  });

  it("accepts canonical multi-chapter ranges without needing a Bible Work", async () => {
    const repository = await open();
    const range = { ...fingerprintFixture().passage, startVerse: 30, endChapter: 16, endVerse: 1 };
    expect(await repository.resolvePassage(range)).toMatchObject(range);
  });

  it.each([
    { bookCode: "" }, { bookCode: "Unknown" }, { startChapter: 0 }, { startVerse: -1 },
    { startVerse: 1.5 }, { endChapter: 0 }, { endVerse: 0 }, { endChapter: 14 },
    { endVerse: 10 }, { endChapter: 25 }, { canonicalLabel: "" },
    { startVerse: Number.MAX_SAFE_INTEGER + 1 },
  ])("rejects invalid Passage coordinates (%j)", async (change) => {
    const repository = await open();
    await expect(repository.resolvePassage({ ...fingerprintFixture().passage, ...change }))
      .rejects.toMatchObject({ kind: "validation" });
    expect(await inspect(repository, counts)).toMatchObject({ passage: 0 });
  });

  it("deduplicates frozen vocabulary snapshots canonically, but changed definitions receive new identities", async () => {
    const repository = await open();
    const input = fingerprintFixture().vocabulary;
    const first = await repository.resolveVocabularySnapshot(input);
    const duplicate = await repository.resolveVocabularySnapshot({
      ...input, definition: { extension: { a: 1, z: 2 }, concepts: ["MOVE", "RETURN", "APPROACH"], synthetic: true },
    });
    expect(duplicate).toEqual(first);
    const changed = await repository.resolveVocabularySnapshot({ ...input, definition: { synthetic: true, concepts: ["DIFFERENT"] } });
    expect(changed.snapshotId).not.toBe(first.snapshotId);
    expect(first.contentHash).toBe(createHash("sha256").update(canonicalFingerprintJson(input.definition)).digest("hex"));
  });

  it("fails closed on foreign, unknown-version or altered schemas without rebuilding", async () => {
    const repository = await open();
    await repository.appendRevision(fingerprintFixture());
    for (const sql of [
      "PRAGMA application_id = 7", "PRAGMA user_version = 999",
      "DROP TABLE review_decision", "DROP TRIGGER revision_context",
    ]) {
      await expect(open(await altered(repository, sql))).rejects.toMatchObject({ kind: "schema-initialization" });
    }
    const foreign = new runtime.Database();
    try {
      foreign.run("CREATE TABLE unrelated(id TEXT)");
      await expect(open(foreign.export())).rejects.toMatchObject({ kind: "schema-initialization" });
    } finally {
      foreign.close();
    }
    await expect(open(new Uint8Array([1, 2, 3]))).rejects.toMatchObject({ kind: "schema-initialization" });
    expect(await inspect(repository, counts)).toMatchObject({ fingerprint_revision: 1 });
  });
});

describe("Fingerprint historical integrity and complete reopen round trip", () => {
  it("exports, disposes and reopens the complete supported object, original artifact and independent review", async () => {
    const fixture = fingerprintFixture();
    const repository = await open();
    const saved = await repository.appendRevision(fixture);
    const review = await repository.appendReviewDecision(saved.revision.revisionId, REVIEW_FIXTURE);
    expect(JSON.parse(saved.rawArtifactJson).suppliedArtifact).toEqual(fixture);
    expect(saved.contentHash).toBe(createHash("sha256").update(saved.rawArtifactJson).digest("hex"));
    expect(saved.revision.steps).toEqual(fixture.steps);
    expect(saved.revision.vocabulary.definition).toEqual(fixture.vocabulary.definition);
    const bytes = await repository.exportDatabase();
    await repository.dispose();
    const reopened = await open(bytes);
    const loaded = await reopened.loadRevision(saved.revision.revisionId);
    expect(loaded).toEqual(saved);
    expect(await reopened.listReviewDecisions(saved.revision.revisionId)).toEqual([review]);
    expect(await reopened.listRevisions(saved.revision.artifact.artifactId)).toEqual([saved.revision]);
    expect(Object.isFrozen(loaded?.revision.steps[0].resolutions[1].extension)).toBe(true);
    expect(Object.isFrozen(loaded?.revision.steps)).toBe(true);
    expect(await inspect(reopened, counts)).toMatchObject({
      passage: 1, textual_witness_ref: 1, vocabulary_snapshot: 1, fingerprint_artifact: 1,
      fingerprint_revision: 1, fingerprint_step: 3, concept_resolution: 6,
      concept_resolution_alternative: 2, concept_proposal: 1, review_decision: 1,
    });
    const again = await open(await reopened.exportDatabase());
    expect(await again.loadRevision(saved.revision.revisionId)).toEqual(saved);
  });

  it("appends revisions with lineage, changed witnesses/vocabulary, and no historical rewrite", async () => {
    const repository = await open();
    const first = await repository.appendRevision(fingerprintFixture());
    await repository.appendReviewDecision(first.revision.revisionId, REVIEW_FIXTURE);
    const next = fingerprintFixture("two");
    const second = await repository.appendRevision({
      ...next, parentRevisionId: first.revision.revisionId, supersedesRevisionId: first.revision.revisionId,
      witness: { ...next.witness, workCode: "SYNTHETIC_WORK_B" },
      vocabulary: { ...next.vocabulary, definition: { synthetic: true, concepts: ["CHANGED"] } },
      generatorType: "HUMAN", generatorIdentity: "synthetic-editor", generationStatus: "REGENERATED",
    });
    expect(second.revision.artifact).toEqual(first.revision.artifact);
    expect(second.revision.revisionNumber).toBe(2);
    expect(second.revision.parentRevisionId).toBe(first.revision.revisionId);
    expect(second.revision.supersedesRevisionId).toBe(first.revision.revisionId);
    expect(await repository.loadRevision(first.revision.revisionId)).toEqual(first);
    expect(first.revision.generationStatus).toBe("GENERATED");
    expect((await repository.listReviewDecisions(first.revision.revisionId))[0].decision).toBe("ACCEPTED_WITH_FINDINGS");
    const reopened = await open(await repository.exportDatabase());
    expect(await reopened.listRevisions(first.revision.artifact.artifactId)).toEqual([first.revision, second.revision]);
    expect(await reopened.loadRevision(first.revision.revisionId)).toEqual(first);
    expect(Object.getOwnPropertyNames(SqliteFingerprintRepository.prototype)).not.toContain("updateRevisionContent");
  });

  it("serializes concurrent operations without overlapping SQL transactions or reused revision numbers", async () => {
    const repository = await open();
    const saved = await Promise.all(["a", "b", "c"].map((suffix) =>
      repository.appendRevision(fingerprintFixture(suffix)),
    ));
    expect(saved.map((value) => value.revision.revisionNumber)).toEqual([1, 2, 3]);
    expect((await repository.listRevisions(saved[0].revision.artifact.artifactId)).map((r) => r.revisionNumber)).toEqual([1, 2, 3]);
  });

  it("loads Steps by explicit order and alternatives/reviews by deterministic local order", async () => {
    const repository = await open();
    const fixture = fingerprintFixture();
    const saved = await repository.appendRevision({ ...fixture, steps: [...fixture.steps].reverse() });
    expect(saved.revision.steps.map((s) => s.stepOrder)).toEqual([1, 2, 3]);
    expect(JSON.parse(saved.rawArtifactJson).suppliedArtifact.steps.map((s: { stepOrder: number }) => s.stepOrder)).toEqual([3, 2, 1]);
    const late = await repository.appendReviewDecision(saved.revision.revisionId, { ...REVIEW_FIXTURE, createdAt: "2026-11-10T00:00:00.000Z" });
    const early = await repository.appendReviewDecision(saved.revision.revisionId, REVIEW_FIXTURE);
    const tied = await repository.appendReviewDecision(saved.revision.revisionId, REVIEW_FIXTURE);
    const reopened = await open(await repository.exportDatabase());
    expect((await reopened.loadRevision(saved.revision.revisionId))?.revision.steps).toEqual(fixture.steps);
    expect(await reopened.listReviewDecisions(saved.revision.revisionId))
      .toEqual([...([early, tied].sort((a, b) => a.reviewId < b.reviewId ? -1 : 1)), late]);
  });

  it("preserves the complete supplied artifact when canonical entity resolution returns existing metadata", async () => {
    const repository = await open();
    const fixture = fingerprintFixture();
    await repository.resolvePassage({ ...fixture.passage, canonicalLabel: "Earlier display label", createdAt: "earlier" });
    const saved = await repository.appendRevision(fixture);
    expect(saved.revision.passage.canonicalLabel).toBe("Earlier display label");
    expect(JSON.parse(saved.rawArtifactJson).suppliedArtifact.passage).toEqual(fixture.passage);
    expect(await (await open(await repository.exportDatabase())).loadRevision(saved.revision.revisionId)).toEqual(saved);
  });

  it("keeps foreign-key enforcement after repeated sql.js exports and subsequent writes", async () => {
    const repository = await open();
    await repository.exportDatabase();
    await repository.exportDatabase();
    const fixture = fingerprintFixture();
    await expect(repository.resolveWitness("missing", fixture.witness)).rejects.toMatchObject({ kind: "missing-reference" });
    const bytes = await altered(repository, `CREATE TRIGGER enforce_fk BEFORE INSERT ON passage BEGIN
      INSERT INTO fingerprint_artifact(artifact_id, passage_id, artifact_type, created_at)
      VALUES ('invalid', 'missing', 'PASSAGE_FINGERPRINT', 'synthetic'); END`);
    const triggered = await open(bytes);
    await triggered.exportDatabase();
    await expect(triggered.resolvePassage(fixture.passage)).rejects.toMatchObject({ kind: "missing-reference" });
    expect(await inspect(triggered, counts)).toMatchObject({ passage: 0, fingerprint_artifact: 0 });
  });

  it("has explicit missing, validation and disposed outcomes", async () => {
    const repository = await open();
    expect(await repository.loadRevision("missing")).toBeNull();
    await expect(repository.listRevisions("missing")).rejects.toMatchObject({ kind: "missing-reference" });
    await expect(repository.appendReviewDecision("missing", REVIEW_FIXTURE)).rejects.toMatchObject({ kind: "missing-reference" });
    await expect(repository.loadRevision("")).rejects.toBeInstanceOf(FingerprintPersistenceError);
    await repository.dispose();
    await expect(repository.exportDatabase()).rejects.toMatchObject({ kind: "disposed" });
  });

  it("finishes admitted writes before disposal and rejects newly admitted operations", async () => {
    const repository = await open();
    const save = repository.appendRevision(fingerprintFixture());
    const disposing = repository.dispose();
    await expect(repository.appendRevision(fingerprintFixture("late"))).rejects.toMatchObject({ kind: "disposed" });
    expect((await save).revision.revisionNumber).toBe(1);
    await disposing;
    await expect(repository.loadRevision("missing")).rejects.toMatchObject({ kind: "disposed" });
  });

  it("does not expose private SQL/row helpers as runtime product operations", async () => {
    const repository = await open();
    expect(Object.getOwnPropertyNames(Object.getPrototypeOf(repository)).sort()).toEqual([
      "constructor", "resolvePassage", "resolveWitness", "resolveVocabularySnapshot", "resolveArtifact",
      "appendRevision", "loadRevision", "listRevisions", "appendReviewDecision", "listReviewDecisions",
      "exportDatabase", "dispose",
    ].sort());
    expect(Object.keys(repository)).toEqual([]);
  });
});

describe("Fingerprint rollback, validation and corrupt data", () => {
  it("rolls back all tables on a late proposal insertion failure, preserving pre-existing data", async () => {
    const repository = await open();
    const first = await repository.appendRevision(fingerprintFixture());
    const before = await inspect(repository, counts);
    const bytes = await altered(repository, `CREATE TRIGGER controlled_failure BEFORE INSERT ON concept_proposal
      BEGIN SELECT RAISE(ABORT, 'Synthetic late insertion failure'); END`);
    const failing = await open(bytes);
    const next = fingerprintFixture("failure");
    await expect(failing.appendRevision({
      ...next, passage: { ...next.passage, startVerse: 17, endVerse: 24 },
      witness: { ...next.witness, workCode: "SYNTHETIC_FAILURE" },
      vocabulary: { ...next.vocabulary, definition: { synthetic: "failure" } },
    })).rejects.toMatchObject({ kind: "transaction" });
    expect(await inspect(failing, counts)).toEqual(before);
    expect(await failing.loadRevision(first.revision.revisionId)).toEqual(first);
    expect(await (await open(await failing.exportDatabase())).loadRevision(first.revision.revisionId)).toEqual(first);
  });

  it("rejects conflicting row identities atomically, then permits a valid append", async () => {
    const repository = await open();
    const first = await repository.appendRevision(fingerprintFixture());
    await expect(repository.appendRevision(fingerprintFixture())).rejects.toMatchObject({ kind: "conflict" });
    expect(await inspect(repository, counts)).toMatchObject({ fingerprint_revision: 1, fingerprint_step: 3 });
    const second = await repository.appendRevision(fingerprintFixture("two"));
    expect(second.revision.revisionNumber).toBe(2);
    expect(await repository.loadRevision(first.revision.revisionId)).toEqual(first);
  });

  it("rejects missing or cross-artifact lineage and preserves existing revisions", async () => {
    const repository = await open();
    const first = await repository.appendRevision(fingerprintFixture());
    await expect(repository.appendRevision({ ...fingerprintFixture("two"), parentRevisionId: "missing" }))
      .rejects.toMatchObject({ kind: "missing-reference" });
    const next = fingerprintFixture("other");
    await expect(repository.appendRevision({
      ...next, passage: { ...next.passage, startVerse: 17, endVerse: 24 }, parentRevisionId: first.revision.revisionId,
    })).rejects.toMatchObject({ kind: "conflict" });
    expect(await inspect(repository, counts)).toMatchObject({ passage: 1, fingerprint_revision: 1 });
  });

  it.each([
    "existing-without-selected", "not-applicable-with-selected", "duplicate-field",
    "duplicate-step-order", "duplicate-step-label", "missing-step-order", "duplicate-alternative",
    "ambiguous-without-alternatives", "proposal-without-proposal",
  ])("rejects invalid resolution/ordering: %s", async (invalidCase) => {
    const repository = await open();
    const fixture = fingerprintFixture();
    const firstStep = fixture.steps[0];
    const existing = firstStep.resolutions[0];
    const ambiguous = firstStep.resolutions[1];
    let value: FingerprintRevisionDraft = fixture;
    if (invalidCase === "existing-without-selected") {
      value = { ...fixture, steps: [{ ...firstStep, resolutions: [{ ...existing, selectedConceptCode: null }] }, ...fixture.steps.slice(1)] };
    } else if (invalidCase === "not-applicable-with-selected") {
      value = { ...fixture, steps: [{ ...firstStep, resolutions: [{ ...existing, resolutionOutcome: "NOT_APPLICABLE" }] }, ...fixture.steps.slice(1)] };
    } else if (invalidCase === "duplicate-field") {
      value = { ...fixture, steps: [{ ...firstStep, resolutions: [existing, { ...existing, resolutionId: "resolution:different" }] }, ...fixture.steps.slice(1)] };
    } else if (invalidCase === "duplicate-step-order") {
      value = { ...fixture, steps: [firstStep, { ...fixture.steps[1], stepOrder: 1 }, fixture.steps[2]] };
    } else if (invalidCase === "duplicate-step-label") {
      value = { ...fixture, steps: [firstStep, { ...fixture.steps[1], stepLabel: firstStep.stepLabel }, fixture.steps[2]] };
    } else if (invalidCase === "missing-step-order") {
      value = { ...fixture, steps: [firstStep, fixture.steps[1], { ...fixture.steps[2], stepOrder: 4 }] };
    } else if (invalidCase === "duplicate-alternative" || invalidCase === "ambiguous-without-alternatives") {
      value = { ...fixture, steps: [{ ...firstStep, resolutions: [{
        ...ambiguous, alternatives: invalidCase === "duplicate-alternative" ? ["RETURN", "RETURN"] : [],
      }] }, ...fixture.steps.slice(1)] };
    } else {
      value = { ...fixture, steps: [{ ...firstStep, resolutions: [{
        ...existing, resolutionOutcome: "NEW_CONCEPT_PROPOSAL", selectedConceptCode: null,
      }] }, ...fixture.steps.slice(1)] };
    }
    await expect(repository.appendRevision(value)).rejects.toMatchObject({ kind: "validation" });
    expect(Object.values(await inspect(repository, counts))).toEqual(Array(10).fill(0));
  });

  it("enforces relational uniqueness and resolution constraints in SQLite, not just validators", async () => {
    const repository = await open();
    await repository.appendRevision(fingerprintFixture());
    await inspect(repository, (database) => {
      database.run("PRAGMA foreign_keys = ON");
      expect(() => database.run("UPDATE concept_resolution SET selected_concept_code = NULL WHERE resolution_outcome = 'EXISTING_CONCEPT'")).toThrow("CHECK constraint failed");
      expect(() => database.run("UPDATE concept_resolution SET selected_concept_code = 'MOVE' WHERE resolution_outcome = 'NOT_APPLICABLE'")).toThrow("CHECK constraint failed");
      expect(() => database.run("UPDATE fingerprint_step SET step_order = 1 WHERE step_order = 2")).toThrow("UNIQUE constraint failed");
      expect(() => database.run("UPDATE concept_resolution SET field_code = 'ACTION' WHERE field_code = 'TARGET_ROLE'")).toThrow("UNIQUE constraint failed");
      expect(() => database.run("INSERT INTO concept_resolution_alternative SELECT resolution_id, concept_code, 3 FROM concept_resolution_alternative LIMIT 1")).toThrow("UNIQUE constraint failed");
      expect(() => database.run("UPDATE concept_proposal SET proposal_status = 'ADOPTED'")).toThrow("CHECK constraint failed");
    });
  });

  it("rejects a revision whose witness belongs to a different Passage at the database boundary", async () => {
    const repository = await open();
    await repository.appendRevision(fingerprintFixture());
    const fixture = fingerprintFixture();
    const other = await repository.resolvePassage({ ...fixture.passage, startVerse: 17, endVerse: 24 });
    const witness = await repository.resolveWitness(other.passageId, fixture.witness);
    await inspect(repository, (database) => {
      database.run("PRAGMA foreign_keys = ON");
      expect(() => database.run(`INSERT INTO fingerprint_revision
        SELECT 'revision:invalid', artifact_id, 2, NULL, NULL, ?, vocabulary_snapshot_id,
          method_code, contract_version, generator_type, generator_identity, generation_status,
          usability_judgment, raw_artifact_json, content_hash, created_at
        FROM fingerprint_revision LIMIT 1`, [witness.witnessRefId]))
        .toThrow("Revision witness Passage mismatch");
      expect(counts(database).fingerprint_revision).toBe(1);
    });
  });

  it.each([
    "UPDATE fingerprint_step SET step_order = 9 WHERE step_order = 3",
    "DELETE FROM concept_resolution_alternative WHERE alternative_order = 1",
    "UPDATE fingerprint_step SET actor_observation = 'changed relational evidence' WHERE step_order = 1",
    "UPDATE fingerprint_revision SET content_hash = 'invalid'",
    "UPDATE vocabulary_snapshot SET definition_json = '{}'",
    "DELETE FROM concept_proposal",
    "UPDATE review_decision SET reviewer_identity = ''",
  ])("fails closed on corrupt persisted content or ordering: %s", async (sql) => {
    const repository = await open();
    const saved = await repository.appendRevision(fingerprintFixture());
    await repository.appendReviewDecision(saved.revision.revisionId, REVIEW_FIXTURE);
    const damaged = await open(await altered(repository, sql));
    if (sql.startsWith("UPDATE review_decision")) {
      await expect(damaged.listReviewDecisions(saved.revision.revisionId)).rejects.toMatchObject({ kind: "corrupt-data" });
    } else {
      await expect(damaged.loadRevision(saved.revision.revisionId)).rejects.toMatchObject({ kind: "corrupt-data" });
    }
  });

  it("classifies corrupted persisted entities as corruption, not invalid caller input", async () => {
    const repository = await open();
    const fixture = fingerprintFixture();
    const passage = await repository.resolvePassage(fixture.passage);
    const damaged = await open(await altered(repository, "UPDATE passage SET created_at = ''"));
    await expect(damaged.resolvePassage(fixture.passage)).rejects.toMatchObject({ kind: "corrupt-data" });
    await expect(damaged.resolveWitness(passage.passageId, fixture.witness)).rejects.toMatchObject({ kind: "corrupt-data" });
  });

  it("rejects unsupported supplied fields and non-JSON extensions instead of silently dropping them", () => {
    const fixture = fingerprintFixture();
    expect(() => validateFingerprintRevisionDraft({ ...fixture, unsupported: "must not disappear" })).toThrow();
    for (const extension of [undefined, Number.NaN, new Date(), { value: undefined }]) {
      expect(() => validateFingerprintRevisionDraft({
        ...fixture, steps: [{ ...fixture.steps[0], extension }, ...fixture.steps.slice(1)],
      })).toThrow();
    }
    expect(() => validateFingerprintRevisionDraft({
      ...fixture, steps: [{ ...fixture.steps[0], stepId: "S01" }, ...fixture.steps.slice(1)],
    })).toThrow("namespace");
    const accessed: unknown[] = [1];
    Object.defineProperty(accessed, "0", { enumerable: true, get() { throw new Error("Accessor invoked"); } });
    expect(() => canonicalFingerprintJson(accessed)).toThrow("array accessors");
    expect(canonicalFingerprintJson({ z: 1, a: { d: 2, c: 3 } }))
      .toBe(canonicalFingerprintJson({ a: { c: 3, d: 2 }, z: 1 }));
    expect(fingerprintFixture().passage.createdAt).toBe(FIXTURE_TIME);
  });

  it("rejects sparse structural arrays as typed validation failures", async () => {
    const repository = await open();
    const fixture = fingerprintFixture();
    const steps = [...fixture.steps];
    delete steps[1];
    await expect(repository.appendRevision({ ...fixture, steps })).rejects.toMatchObject({ kind: "validation" });
    const resolutions = [...fixture.steps[0].resolutions];
    delete resolutions[0];
    await expect(repository.appendRevision({
      ...fixture, steps: [{ ...fixture.steps[0], resolutions }, ...fixture.steps.slice(1)],
    })).rejects.toMatchObject({ kind: "validation" });
    expect(Object.values(await inspect(repository, counts))).toEqual(Array(10).fill(0));
  });
});
