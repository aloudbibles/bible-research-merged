import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import type { Database, SqlJsStatic } from "sql.js";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { FingerprintPersistenceError } from "../../../src/core/fingerprint/FingerprintPersistence.js";
import type {
  FingerprintPersistence, FingerprintRevisionDraft,
  PreparedHistoricalAmbiguityCompatibilityWrite,
} from "../../../src/core/fingerprint/FingerprintPersistence.js";
import {
  canonicalFingerprintJson, fingerprintJson, isHistoricalAmbiguityCompatibilityResolution, validateFingerprintRevisionDraft,
  verifyPreparedHistoricalAmbiguityCompatibilityWrite,
} from "../../../src/core/fingerprint/fingerprintPersistenceValidation.js";
import { initializeSqlJs } from "../../../src/platform/sqlite/initializeSqlJs.js";
import {
  FINGERPRINT_SCHEMA_VERSION, SqliteFingerprintRepository,
} from "../../../src/platform/sqlite/SqliteFingerprintRepository.js";
import {
  fingerprintFixture, historicalAmbiguityFixture, historicalPassageBFixture, FIXTURE_TIME, REVIEW_FIXTURE,
} from "./fingerprintFixture.js";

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

describe("Passage-oriented Fingerprint reads", () => {
  const passage = { bookCode: "Gen", startChapter: 1, startVerse: 10, endChapter: 2, endVerse: 5 };
  it.each([
    [1, 1, 1, 9, false],
    [1, 10, 1, 10, true],
    [1, 9, 1, 10, true],
    [2, 5, 2, 5, true],
    [2, 6, 2, 10, false],
    [1, 20, 2, 2, true],
    [1, 1, 3, 1, true],
    [1, 2, 1, 3, false],
  ] as const)("intersects numeric inclusive range %i:%i-%i:%i (match %s)", async (
    startChapter, startVerse, endChapter, endVerse, matches,
  ) => {
    const repository = await open();
    const fixture = fingerprintFixture();
    const saved = await repository.appendRevision({
      ...fixture, passage: { ...fixture.passage, ...passage },
    });
    const result = await repository.listRevisionsForPassage({
      workCode: fixture.witness.workCode,
      passage: { bookCode: "Gen", startChapter, startVerse, endChapter, endVerse },
    });
    expect(result).toEqual(matches ? [saved.revision] : []);
    expect(await repository.listRevisionsForPassage({
      workCode: fixture.witness.workCode, passage: { ...passage, bookCode: "Num" },
    })).toEqual([]);
  });

  it("does not treat two-digit chapter numbers as lexicographic ranges", async () => {
    const repository = await open();
    const fixture = fingerprintFixture();
    const saved = await repository.appendRevision({
      ...fixture, passage: { ...fixture.passage, bookCode: "Gen", startChapter: 9, endChapter: 10 },
    });
    expect(await repository.listRevisionsForPassage({
      workCode: fixture.witness.workCode,
      passage: { bookCode: "Gen", startChapter: 9, startVerse: 12, endChapter: 9, endVerse: 12 },
    })).toEqual([saved.revision]);
  });

  it("reuses complete relational/snapshot verification and never salvages corrupt matches as empty", async () => {
    const repository = await open();
    const fixture = fingerprintFixture();
    await repository.appendRevision(fixture);
    const damaged = await open(await altered(repository, "UPDATE fingerprint_step SET source_summary = 'corrupt'"));
    await expect(damaged.listRevisionsForPassage({
      workCode: fixture.witness.workCode,
      passage: {
        bookCode: "Luke", startChapter: 15, startVerse: 11, endChapter: 15, endVerse: 11,
      },
    })).rejects.toMatchObject({ kind: "corrupt-data" });
  });
});

describe("Initial batch typed failure causes", () => {
  it.each([
    ["SQL", "SELECT RAISE(ABORT, 'BATCH_SQL_PROBE');", "transaction"],
    ["SQL validation", "UPDATE fingerprint_step SET multi_action_pressure = 2 WHERE step_id = NEW.step_id;", "validation"],
    ["persisted validation", "UPDATE fingerprint_step SET step_label = ' ' WHERE step_id = NEW.step_id;", "corrupt-data"],
    ["read-back mismatch", "UPDATE fingerprint_step SET source_summary = 'changed' WHERE step_id = NEW.step_id;", "corrupt-data"],
  ] as const)("preserves the original typed %s cause and rolls back every business table", async (_label, action, kind) => {
    const seed = await open();
    const bytes = await altered(seed, `CREATE TRIGGER batch_failure_probe AFTER INSERT ON fingerprint_step
      WHEN NEW.step_order = 1 BEGIN ${action} END`);
    const repository = await open(bytes);
    const state = (database: Database) => tables.map((table) =>
      database.exec(`SELECT * FROM ${table}`)[0]?.values ?? []);
    const before = await inspect(repository, state);
    const error: unknown = await repository.appendInitialRevisionsAtomically([fingerprintFixture("batch-cause")])
      .then(() => null, (failure: unknown) => failure);
    expect(error).toBeInstanceOf(FingerprintPersistenceError);
    if (!(error instanceof FingerprintPersistenceError)) throw new Error("Missing typed batch failure.");
    expect(error).toMatchObject({ kind: "transaction", message: expect.stringContaining("BATCH_TRANSACTION_FAILED") });
    expect(error.cause).toBeInstanceOf(FingerprintPersistenceError);
    expect(error.cause).toMatchObject({ kind });
    if (_label === "persisted validation") {
      expect(error.cause).toHaveProperty("cause", expect.objectContaining({ kind: "validation" }));
    }
    if (_label === "read-back mismatch") {
      expect(error.cause).toHaveProperty("message", "Relational Fingerprint does not match its complete canonical snapshot.");
    }
    expect(await inspect(repository, state)).toEqual(before);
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
      INSERT INTO fingerprint_artifact(artifact_id, passage_id, artifact_type, artifact_key, created_at)
      VALUES ('invalid', 'missing', 'PASSAGE_FINGERPRINT', 'synthetic-key', 'synthetic'); END`);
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
      "appendRevision", "loadRevision", "listRevisions", "listRevisionsForPassage", "appendReviewDecision", "listReviewDecisions",
      "appendInitialRevisionsAtomically", "inspectInitialTargets",
      "appendHistoricalAmbiguityCompatibilityRevision",
      "appendHistoricalSingleAlternativeAmbiguityCompatibilityRevision", "exportDatabase", "dispose",
    ].sort());
    expect(Object.keys(repository)).toEqual([]);
  });

  describe("D2 Passage B single-alternative historical compatibility", () => {
    it("preserves exact B1 relational diagnostics and complete export/reopen equality", async () => {
      const fixture = historicalPassageBFixture("b-relational");
      const repository = await open();
      const before = structuredClone(fixture.draft);
      const stored = await repository.appendHistoricalSingleAlternativeAmbiguityCompatibilityRevision(
        fixture.prepared, fixture.draft,
      );
      expect(stored.revision.revisionNumber).toBe(1);
      expect(stored.revision.parentRevisionId).toBeNull();
      expect(stored.revision.supersedesRevisionId).toBeNull();
      expect(fixture.draft).toEqual(before);
      const bytes = await repository.exportDatabase();
      await inspect(repository, (db) => {
        expect(db.exec(`SELECT field_code, resolution_outcome, selected_concept_code, reason, textual_anchor,
          information_lost, added_premise, forced_fit_warning FROM concept_resolution`)[0].values).toEqual([[
          "ACTION", "AMBIGUOUS", null, fixture.command.resolution.reason, fixture.command.resolution.textualAnchor,
          fixture.command.resolution.informationLost, fixture.command.resolution.addedPremise,
          fixture.command.resolution.forcedFitWarning,
        ]]);
        expect(db.exec("SELECT alternative_order, concept_code FROM concept_resolution_alternative ORDER BY alternative_order")[0].values)
          .toEqual([[1, "ACT_ATTACK"]]);
        expect(db.exec("SELECT * FROM concept_proposal")).toEqual([]);
        expect(db.exec("PRAGMA user_version")[0].values).toEqual([[2]]);
        const envelope = db.exec("SELECT extension_json FROM concept_resolution")[0].values[0][0];
        expect(JSON.parse(String(envelope))).toEqual({
          kind: "HISTORICAL_AMBIGUITY_COMPATIBILITY_STORAGE", resolution: stored.revision.steps[0].resolutions[0],
        });
        const snapshot = JSON.parse(String(db.exec("SELECT raw_artifact_json FROM fingerprint_revision")[0].values[0][0]));
        expect(snapshot.suppliedArtifact.artifactKey).toBe(fixture.draft.artifactKey);
        expect(snapshot.revision.steps[0].resolutions[0]).toEqual(stored.revision.steps[0].resolutions[0]);
      });
      expect(await repository.loadRevision(stored.revision.revisionId)).toEqual(stored);
      await repository.dispose();
      const reopened = await open(bytes);
      expect(await reopened.loadRevision(stored.revision.revisionId)).toEqual(stored);
      expect(await reopened.listRevisions(stored.revision.artifact.artifactId)).toEqual([stored.revision]);
      await reopened.dispose();
    });

    it("keeps GROK B1 and MY multi-alternative/proposed records on the ordinary port", async () => {
      const b = historicalPassageBFixture("b-ordinary");
      const ordinary = fingerprintFixture("b-ordinary");
      const repository = await open();
      const draft = {
        ...b.draft, artifactKey: "ordinary-grok-and-my-regression",
        generatorIdentity: "GROK", generatorType: "SYSTEM" as const,
        steps: [{
          ...b.draft.steps[0], resolutions: [
            { ...ordinary.steps[0].resolutions[0], fieldCode: "ACTION" as const, selectedConceptCode: "ACT_ATTACK" },
            { ...ordinary.steps[0].resolutions[1], fieldCode: "RESULTING_STATE" as const,
              alternatives: ["STATE_CONFLICT", "STATE_RECONCILED", "STATE_PEACE"] },
            { ...ordinary.steps[2].resolutions[0], fieldCode: "SEMANTIC_RELATION" as const },
          ],
        }],
      };
      const stored = await repository.appendRevision(draft);
      expect(stored.revision.steps[0].resolutions).toEqual(draft.steps[0].resolutions);
      expect(stored.revision.steps[0].resolutions[1]).toMatchObject({
        resolutionOutcome: "AMBIGUOUS", selectedConceptCode: null,
        alternatives: ["STATE_CONFLICT", "STATE_RECONCILED", "STATE_PEACE"],
      });
      expect(await repository.loadRevision(stored.revision.revisionId)).toEqual(stored);
      expect(stored.revision.vocabulary).toMatchObject(b.draft.vocabulary);
      await repository.dispose();
    });

    it("retains ACT_REQUEST and ACT_PROMISE as proposals, not Active Seed concepts", async () => {
      const fixture = historicalPassageBFixture("b-proposals");
      const ordinary = fingerprintFixture("b-proposals");
      const template = ordinary.steps[2].resolutions[0];
      if (!template.proposal) throw new Error("Expected the synthetic proposal scaffold.");
      const proposal = template.proposal;
      const repository = await open();
      const definition = structuredClone(fixture.draft.vocabulary.definition);
      const draft = {
        ...fixture.draft, artifactKey: "test-only-b-proposals",
        steps: ["ACT_REQUEST", "ACT_PROMISE"].map((code, index) => ({
          ...ordinary.steps[index], stepId: `step:b-proposal:${index}`, stepLabel: `B${index + 4}`,
          stepOrder: index + 1, resolutions: [{
            ...template, fieldCode: "ACTION" as const, resolutionId: `resolution:b-proposal:${index}`,
            proposal: {
              ...proposal, proposalId: `proposal:b:${index}`, fieldDomain: "ACTION",
              proposedCanonicalCode: code, proposalStatus: "PROPOSED" as const,
            },
          }],
        })),
      };
      const stored = await repository.appendRevision(draft);
      expect(stored.revision.vocabulary.definition).toEqual(definition);
      expect(await repository.loadRevision(stored.revision.revisionId)).toEqual(stored);
      await inspect(repository, (db) => {
        expect(db.exec("SELECT proposed_canonical_code, proposal_status FROM concept_proposal ORDER BY proposal_id")[0].values)
          .toEqual([["ACT_REQUEST", "PROPOSED"], ["ACT_PROMISE", "PROPOSED"]]);
      });
      await repository.dispose();
    });

    it("rejects a used Artifact, non-initial lineage, or receipts replayed across Artifacts", async () => {
      const fixture = historicalPassageBFixture("b-initial");
      const repository = await open();
      const stored = await repository.appendHistoricalSingleAlternativeAmbiguityCompatibilityRevision(
        fixture.prepared, fixture.draft,
      );
      const committed = await repository.exportDatabase();
      await expect(repository.appendHistoricalSingleAlternativeAmbiguityCompatibilityRevision(
        fixture.prepared, fixture.draft,
      )).rejects.toMatchObject({ kind: "conflict" });
      for (const change of [
        { parentRevisionId: stored.revision.revisionId }, { supersedesRevisionId: stored.revision.revisionId },
        { artifactKey: "another-artifact" }, { generatorIdentity: "GROK" },
      ]) await expect(repository.appendHistoricalSingleAlternativeAmbiguityCompatibilityRevision(
        fixture.prepared, { ...fixture.draft, ...change },
      )).rejects.toMatchObject({ kind: "validation" });
      expect(await repository.exportDatabase()).toEqual(committed);
      await repository.dispose();
    });

    it("rolls back every B compatibility row on a relational insertion failure", async () => {
      const fixture = historicalPassageBFixture("b-rollback");
      const empty = await open();
      const bytes = await altered(empty, `CREATE TRIGGER fail_b_alternative BEFORE INSERT ON concept_resolution_alternative
        BEGIN SELECT RAISE(ABORT, 'controlled B alternative failure'); END`);
      await empty.dispose();
      const repository = await open(bytes);
      await expect(repository.appendHistoricalSingleAlternativeAmbiguityCompatibilityRevision(
        fixture.prepared, fixture.draft,
      )).rejects.toMatchObject({ kind: "transaction" });
      await inspect(repository, (db) => {
        for (const count of Object.values(counts(db))) expect(count).toBe(0);
      });
      await repository.dispose();
    });

    it.each([
      "source", "observation", "diagnostics", "envelope", "snapshot", "suppliedArtifact", "unmarked", "selection", "alternatives",
    ])("fails closed on B corruption: %s", async (kind) => {
      const fixture = historicalPassageBFixture(`b-corruption-${kind}`);
      const repository = await open();
      const stored = await repository.appendHistoricalSingleAlternativeAmbiguityCompatibilityRevision(
        fixture.prepared, fixture.draft,
      );
      const corrupted = await inspect(repository, (db) => {
        const snapshot = JSON.parse(stored.rawArtifactJson);
        const payload = snapshot.revision.steps[0].resolutions[0];
        let updateSnapshot = false;
        if (kind === "source") {
          payload.source.historicalContractId = "UNAPPROVED";
          db.run("UPDATE concept_resolution SET extension_json = ?", [canonicalFingerprintJson({
            kind: "HISTORICAL_AMBIGUITY_COMPATIBILITY_STORAGE", resolution: payload,
          })]);
          updateSnapshot = true;
        } else if (kind === "observation") {
          snapshot.revision.steps[0].actionObservation = "changed observation";
          db.run("UPDATE fingerprint_step SET action_observation = 'changed observation'");
          updateSnapshot = true;
        } else if (kind === "diagnostics") {
          payload.reason = "substituted arbitration reason";
          db.run("UPDATE concept_resolution SET reason = ?, extension_json = ?", [
            payload.reason, canonicalFingerprintJson({ kind: "HISTORICAL_AMBIGUITY_COMPATIBILITY_STORAGE", resolution: payload }),
          ]);
          updateSnapshot = true;
        } else if (kind === "envelope") {
          db.run("UPDATE concept_resolution SET extension_json = '{}'");
        } else if (kind === "snapshot") {
          payload.historicalAlternatives = ["ACT_RESIST"];
          updateSnapshot = true;
        } else if (kind === "suppliedArtifact") {
          snapshot.suppliedArtifact.artifactKey = "another";
          updateSnapshot = true;
        } else if (kind === "unmarked") {
          const { kind: discriminator, compatibilityClassification, source, historicalOutcome,
            historicalSelectedConcept, historicalAlternatives, ...resolution } = payload;
          snapshot.revision.steps[0].resolutions[0] = {
            ...resolution, resolutionOutcome: historicalOutcome, selectedConceptCode: null,
            alternatives: historicalAlternatives, extension: null,
          };
          db.run("UPDATE concept_resolution SET extension_json = '{}'");
          updateSnapshot = true;
        } else if (kind === "selection") {
          db.run("PRAGMA ignore_check_constraints = ON");
          db.run("UPDATE concept_resolution SET selected_concept_code = 'ACT_ATTACK'");
        } else {
          db.run("UPDATE concept_resolution_alternative SET concept_code = 'ACT_RESIST'");
        }
        if (updateSnapshot) {
          const json = canonicalFingerprintJson(snapshot);
          db.run("UPDATE fingerprint_revision SET raw_artifact_json = ?, content_hash = ?", [
            json, createHash("sha256").update(json).digest("hex"),
          ]);
        }
        return db.export();
      });
      if (kind === "selection") await expect(open(corrupted)).rejects.toMatchObject({ kind: "corrupt-data" });
      else {
        const reopened = await open(corrupted);
        await expect(reopened.loadRevision(stored.revision.revisionId)).rejects.toMatchObject({ kind: "corrupt-data" });
      }
    });

    it("retains the D1 A envelope/discriminator without read-time byte rewriting", async () => {
      const fixture = historicalAmbiguityFixture("d1-read");
      const repository = await open();
      const stored = await repository.appendHistoricalAmbiguityCompatibilityRevision(fixture.prepared, fixture.draft);
      const before = await repository.exportDatabase();
      await repository.dispose();
      const reopened = await open(before);
      expect(await reopened.loadRevision(stored.revision.revisionId)).toEqual(stored);
      const after = await reopened.exportDatabase();
      await inspect(reopened, (db) => {
        expect(JSON.parse(String(db.exec(`SELECT extension_json FROM concept_resolution
          WHERE resolution_id = '${fixture.command.resolution.resolutionId}'`)[0].values[0][0])))
          .toEqual({ kind: "HISTORICAL_AMBIGUITY_COMPATIBILITY_STORAGE", resolution: stored.revision.steps[5].resolutions[0] });
      });
      expect(after).toEqual(before);
      await reopened.dispose();
    });
  });

  describe("Slice 2 bounded historical ambiguity SQLite symmetry", () => {
    it("persists, loads, exports, disposes and reopens the explicit S06 variant with an independent review", async () => {
      const { prepared, draft, command } = historicalAmbiguityFixture();
      expect(verifyPreparedHistoricalAmbiguityCompatibilityWrite(prepared)).toBe(prepared);
      expect(() => validateFingerprintRevisionDraft(draft)).toThrow(FingerprintPersistenceError);
      const repository = await open();
      await repository.resolvePassage({ ...draft.passage, canonicalLabel: "Earlier metadata", createdAt: "earlier" });
      const artifact = await repository.resolveArtifact(
        (await repository.resolvePassage(draft.passage)).passageId, draft.artifactKey, "earlier",
      );
      const saved = await repository.appendHistoricalAmbiguityCompatibilityRevision(
        prepared, { ...draft, steps: [...draft.steps].reverse() },
      );
      expect(saved.revision.artifact).toEqual(artifact);
      expect(saved.revision).toMatchObject({ revisionNumber: 1, parentRevisionId: null, supersedesRevisionId: null });
      const resolved = saved.revision.steps[5].resolutions[0];
      expect(isHistoricalAmbiguityCompatibilityResolution(resolved)).toBe(true);
      expect(resolved).toEqual(draft.steps[5].resolutions[0]);
      expect(resolved).toMatchObject(command.resolution);
      expect(resolved).not.toHaveProperty("resolutionOutcome");
      expect(resolved).not.toHaveProperty("selectedConceptCode");
      const snapshot = JSON.parse(saved.rawArtifactJson);
      expect(snapshot.suppliedArtifact).toEqual({ ...draft, steps: [...draft.steps].reverse() });
      expect(snapshot.revision.steps[5].resolutions[0]).toEqual(resolved);
      expect(snapshot.suppliedArtifact.passage.canonicalLabel).not.toBe(saved.revision.passage.canonicalLabel);
      expect(saved.rawArtifactJson).toBe(canonicalFingerprintJson(snapshot));
      expect(saved.contentHash).toBe(createHash("sha256").update(saved.rawArtifactJson).digest("hex"));
      expect(saved.rawArtifactJson).not.toContain("MY_S06_TARGET_ROLE_ONLY");
      await inspect(repository, (database) => {
        const row = database.exec(`SELECT resolution_outcome, selected_concept_code, reason, textual_anchor,
          information_lost, added_premise, forced_fit_warning, extension_json
          FROM concept_resolution WHERE resolution_id = '${command.resolution.resolutionId}'`)[0].values[0];
        expect(row.slice(0, 7)).toEqual([
          "AMBIGUOUS", null, command.resolution.reason, null,
          command.resolution.informationLost, "NONE", "NO",
        ]);
        expect(JSON.parse(String(row[7]))).toEqual({
          kind: "HISTORICAL_AMBIGUITY_COMPATIBILITY_STORAGE", resolution: resolved,
        });
        expect(database.exec(`SELECT concept_code, alternative_order FROM concept_resolution_alternative
          WHERE resolution_id = '${command.resolution.resolutionId}'`)[0].values).toEqual([["ROLE_CHILD", 1]]);
      });
      expect(await repository.loadRevision(saved.revision.revisionId)).toEqual(saved);
      const review = await repository.appendReviewDecision(saved.revision.revisionId, {
        ...REVIEW_FIXTURE, reviewType: "METHOD_ESCALATION_REVIEW", decision: "HOLD",
      });
      const bytes = await repository.exportDatabase();
      await repository.dispose();
      const reopened = await open(bytes);
      const loaded = await reopened.loadRevision(saved.revision.revisionId);
      expect(loaded).toEqual(saved);
      expect(await reopened.listRevisions(artifact.artifactId)).toEqual([saved.revision]);
      expect(await reopened.listReviewDecisions(saved.revision.revisionId)).toEqual([review]);
      for (const value of [
        loaded?.revision, loaded?.revision.steps, loaded?.revision.steps[5].resolutions,
        loaded?.revision.steps[5].resolutions[0],
      ]) expect(Object.isFrozen(value)).toBe(true);
      if (!loaded) throw new Error("Expected reopened revision.");
      const historical = loaded.revision.steps[5].resolutions[0];
      if (!isHistoricalAmbiguityCompatibilityResolution(historical)) throw new Error("Expected explicit historical variant.");
      for (const value of [historical.source, historical.source.passage, historical.historicalAlternatives, historical.extension]) {
        expect(Object.isFrozen(value)).toBe(true);
      }
      expect(await inspect(reopened, counts)).toMatchObject({
        fingerprint_artifact: 1, fingerprint_revision: 1, fingerprint_step: 6,
        concept_resolution: 7, concept_resolution_alternative: 3, review_decision: 1,
      });
    });

    it("rejects forged receipts and plain commands before any write", async () => {
      const repository = await open();
      const { prepared, command, draft } = historicalAmbiguityFixture();
      // @ts-expect-error Copying visible fields does not copy prepared authority.
      const copied: PreparedHistoricalAmbiguityCompatibilityWrite = { scope: prepared.scope, command };
      await expect(repository.appendHistoricalAmbiguityCompatibilityRevision(copied, draft))
        .rejects.toMatchObject({ kind: "validation" });
      // @ts-expect-error The ordinary command is not a prepared receipt.
      await expect(repository.appendHistoricalAmbiguityCompatibilityRevision(command, draft))
        .rejects.toMatchObject({ kind: "validation" });
      expect(Object.values(await inspect(repository, counts))).toEqual(Array(10).fill(0));
    });

    it.each([
      "artifactKey", "passage", "methodCode", "stepId", "stepLabel", "stepOrder", "sourceRange",
      "resolutionId", "fieldCode", "historicalOutcome", "historicalSelectedConcept", "historicalAlternatives",
      "reason", "textualAnchor", "informationLost", "addedPremise", "forcedFitWarning", "source",
      "parentRevisionId", "supersedesRevisionId", "missing-historical", "extra-historical",
    ])("rejects receipt/actual-draft mismatch: %s without persistence", async (field) => {
      const repository = await open();
      const { prepared, draft } = historicalAmbiguityFixture();
      const step = draft.steps[5];
      const resolution = step.resolutions[0];
      if (field === "passage") Reflect.set(draft.passage, "startVerse", 12);
      else if (field === "missing-historical") Reflect.set(step, "resolutions", []);
      else if (field === "extra-historical") Reflect.set(draft.steps[4], "resolutions", [resolution]);
      else if (field === "stepOrder") {
        Reflect.set(step, "stepOrder", 5);
        Reflect.set(draft.steps[4], "stepOrder", 6);
      } else if (["stepId", "stepLabel", "sourceRange"].includes(field)) {
        Reflect.set(step, field, field === "stepId" ? "step:different-valid-identity" : "changed");
      }
      else if (["artifactKey", "methodCode", "parentRevisionId", "supersedesRevisionId"].includes(field)) {
        Reflect.set(draft, field, "changed");
      } else {
        Reflect.set(resolution, field, field === "historicalAlternatives" ? ["ROLE_PARENT"]
          : field === "resolutionId" ? "resolution:different-valid-identity" : "changed");
      }
      await expect(repository.appendHistoricalAmbiguityCompatibilityRevision(prepared, draft))
        .rejects.toMatchObject({ kind: "validation" });
      expect(Object.values(await inspect(repository, counts))).toEqual(Array(10).fill(0));
    });

    it("keeps ordinary AMBIGUOUS strict and a complete envelope-looking extension opaque", async () => {
      const repository = await open();
      const historical = historicalAmbiguityFixture();
      const fixture = fingerprintFixture("ordinary-envelope");
      const extension = {
        kind: "HISTORICAL_AMBIGUITY_COMPATIBILITY_STORAGE",
        resolution: historical.draft.steps[5].resolutions[0],
      };
      const makeDraft = (alternatives: readonly string[]): FingerprintRevisionDraft => ({
        ...fixture, steps: [{
          ...fixture.steps[0], resolutions: [{
            ...fixture.steps[0].resolutions[1], alternatives, extension: fingerprintJson(extension),
          }],
        }, ...fixture.steps.slice(1)],
      });
      await expect(repository.appendRevision(makeDraft(["ROLE_CHILD"]))).rejects.toMatchObject({ kind: "validation" });
      expect(Object.values(await inspect(repository, counts))).toEqual(Array(10).fill(0));
      const saved = await repository.appendRevision(makeDraft(["ROLE_CHILD", "ROLE_PARENT"]));
      const reopened = await open(await repository.exportDatabase());
      expect(await reopened.loadRevision(saved.revision.revisionId)).toEqual(saved);
      const normal = saved.revision.steps[0].resolutions[0];
      expect(isHistoricalAmbiguityCompatibilityResolution(normal)).toBe(false);
      expect(normal.extension).toEqual(extension);
      expect(normal).toMatchObject({ resolutionOutcome: "AMBIGUOUS", alternatives: ["ROLE_CHILD", "ROLE_PARENT"] });
      const unmarked = await open(await altered(repository, "DELETE FROM concept_resolution_alternative WHERE alternative_order = 2"));
      await expect(unmarked.loadRevision(saved.revision.revisionId)).rejects.toMatchObject({ kind: "corrupt-data" });
    });

    it.each(["ordinary-history", "historical-history", "concurrent-initial"])(
      "cannot silently create compatibility Revision 2: %s", async (history) => {
        const repository = await open();
        const { prepared, draft } = historicalAmbiguityFixture();
        if (history === "ordinary-history") {
          await repository.appendRevision({ ...fingerprintFixture("prior"), artifactKey: draft.artifactKey });
        } else if (history === "historical-history") {
          await repository.appendHistoricalAmbiguityCompatibilityRevision(prepared, draft);
        } else {
          const results = await Promise.allSettled([
            repository.appendHistoricalAmbiguityCompatibilityRevision(prepared, draft),
            repository.appendHistoricalAmbiguityCompatibilityRevision(prepared, draft),
          ]);
          expect(results[0].status).toBe("fulfilled");
          expect(results[1]).toMatchObject({ status: "rejected", reason: { kind: "conflict" } });
        }
        const before = await inspect(repository, counts);
        await expect(repository.appendHistoricalAmbiguityCompatibilityRevision(prepared, draft))
          .rejects.toMatchObject({ kind: "conflict" });
        expect(await inspect(repository, counts)).toEqual(before);
        const artifact = await repository.resolveArtifact(
          (await repository.resolvePassage(draft.passage)).passageId, draft.artifactKey, FIXTURE_TIME,
        );
        expect((await repository.listRevisions(artifact.artifactId)).map((revision) => revision.revisionNumber)).toEqual([1]);
      },
    );

    it("rolls back a late compatibility alternative failure with no partial rows or snapshots", async () => {
      const repository = await open();
      const prior = await repository.appendRevision(fingerprintFixture("unrelated"));
      const before = await inspect(repository, counts);
      const failing = await open(await altered(repository, `CREATE TRIGGER controlled_compatibility_failure
        AFTER INSERT ON concept_resolution_alternative WHEN NEW.concept_code = 'ROLE_CHILD'
        BEGIN SELECT RAISE(ABORT, 'Synthetic late compatibility failure'); END`));
      const { prepared, draft } = historicalAmbiguityFixture("rollback");
      const input = {
        ...draft, witness: { ...draft.witness, workCode: "SYNTHETIC_ROLLBACK" },
        vocabulary: { ...draft.vocabulary, definition: { syntheticRollback: true } },
      };
      await expect(failing.appendHistoricalAmbiguityCompatibilityRevision(prepared, input))
        .rejects.toMatchObject({ kind: "transaction" });
      expect(await inspect(failing, counts)).toEqual(before);
      expect(await failing.loadRevision(prior.revision.revisionId)).toEqual(prior);
      const reopened = await open(await altered(failing, "DROP TRIGGER controlled_compatibility_failure"));
      expect(await reopened.loadRevision(prior.revision.revisionId)).toEqual(prior);
      expect((await reopened.appendHistoricalAmbiguityCompatibilityRevision(prepared, input)).revision.revisionNumber).toBe(1);
    });

    it.each([
      ["CORRUPT-01", "unmarked-single"],
      ["CORRUPT-02", "envelope-removed"],
      ["CORRUPT-03", "classification"],
      ["CORRUPT-04", "envelope-outcome"],
      ["CORRUPT-05", "envelope-alternative"],
      ["CORRUPT-06", "selected-concept"],
      ["CORRUPT-07", "diagnostics"],
      ["CORRUPT-08", "source-contract"],
      ["CORRUPT-09", "snapshot-projection"],
      ["CORRUPT-10", "snapshot-hash"],
      ["supplied-only", "supplied-only"],
      ["source-even-with-matching-hash", "coherent-source-change"],
      ["later-revision", "later-revision"],
    ])("%s: fails closed after reopen for %s", async (_, corruption) => {
      const repository = await open();
      const { prepared, draft, command } = historicalAmbiguityFixture();
      const saved = await repository.appendHistoricalAmbiguityCompatibilityRevision(prepared, draft);
      const bytes = await inspect(repository, (database) => {
        const snapshot = JSON.parse(saved.rawArtifactJson);
        const resolved = snapshot.revision.steps[5].resolutions[0];
        const supplied = snapshot.suppliedArtifact.steps[5].resolutions[0];
        const envelope = { kind: "HISTORICAL_AMBIGUITY_COMPATIBILITY_STORAGE", resolution: { ...resolved } };
        const id = command.resolution.resolutionId;
        if (corruption === "unmarked-single") {
          for (const step of [snapshot.revision.steps[5], snapshot.suppliedArtifact.steps[5]]) {
            step.resolutions = [{
              resolutionId: id, fieldCode: "TARGET_ROLE", resolutionOutcome: "AMBIGUOUS",
              selectedConceptCode: null, alternatives: ["ROLE_CHILD"],
              reason: resolved.reason, textualAnchor: null, informationLost: resolved.informationLost,
              addedPremise: "NONE", forcedFitWarning: "NO", proposal: null, extension: {},
            }];
          }
          database.run("UPDATE concept_resolution SET extension_json = '{}' WHERE resolution_id = ?", [id]);
        } else if (corruption === "envelope-removed") {
          database.run("UPDATE concept_resolution SET extension_json = '{}' WHERE resolution_id = ?", [id]);
        } else if (corruption === "selected-concept") {
          database.run("PRAGMA ignore_check_constraints = ON");
          database.run("UPDATE concept_resolution SET selected_concept_code = 'ROLE_CHILD' WHERE resolution_id = ?", [id]);
        } else if (corruption === "diagnostics") {
          database.run("UPDATE concept_resolution SET reason = 'changed', added_premise = NULL WHERE resolution_id = ?", [id]);
        } else if (corruption === "snapshot-projection" || corruption === "snapshot-hash") {
          resolved.extension = { changed: true };
        } else if (corruption === "supplied-only") {
          supplied.compatibilityClassification = "OTHER";
        } else if (corruption === "later-revision") {
          database.run(`INSERT INTO fingerprint_revision SELECT 'revision:unmarked-initial', artifact_id, 2,
            NULL, NULL, witness_ref_id, vocabulary_snapshot_id, method_code, contract_version,
            generator_type, generator_identity, generation_status, usability_judgment,
            raw_artifact_json, content_hash, created_at FROM fingerprint_revision`);
          database.run("UPDATE fingerprint_revision SET revision_number = 3 WHERE revision_id = ?", [saved.revision.revisionId]);
          database.run("UPDATE fingerprint_revision SET revision_number = 1 WHERE revision_id = 'revision:unmarked-initial'");
          database.run("UPDATE fingerprint_revision SET revision_number = 2 WHERE revision_id = ?", [saved.revision.revisionId]);
          snapshot.revision.revisionNumber = 2;
        } else {
          if (corruption === "classification") envelope.resolution.compatibilityClassification = "OTHER";
          if (corruption === "envelope-outcome") envelope.resolution.historicalOutcome = "NOT_APPLICABLE";
          if (corruption === "envelope-alternative") envelope.resolution.historicalAlternatives = ["ROLE_PARENT"];
          if (corruption === "source-contract" || corruption === "coherent-source-change") {
            envelope.resolution.source = { ...resolved.source, historicalContractId: "OTHER", sourceEvidenceId: "OTHER" };
          }
          if (corruption === "coherent-source-change") {
            resolved.source = envelope.resolution.source;
            supplied.source = envelope.resolution.source;
          }
          database.run("UPDATE concept_resolution SET extension_json = ? WHERE resolution_id = ?",
            [canonicalFingerprintJson(envelope), id]);
        }
        const raw = canonicalFingerprintJson(snapshot);
        database.run("UPDATE fingerprint_revision SET raw_artifact_json = ?, content_hash = ? WHERE revision_id = ?", [
          raw, corruption === "snapshot-hash" ? saved.contentHash : createHash("sha256").update(raw).digest("hex"),
          saved.revision.revisionId,
        ]);
        return database.export();
      });
      if (corruption === "selected-concept") {
        await expect(open(bytes)).rejects.toMatchObject({ kind: "corrupt-data" });
      } else {
        const damaged = await open(bytes);
        await expect(damaged.loadRevision(saved.revision.revisionId)).rejects.toMatchObject({ kind: "corrupt-data" });
        await expect(damaged.listRevisions(saved.revision.artifact.artifactId)).rejects.toMatchObject({ kind: "corrupt-data" });
        await expect(damaged.appendReviewDecision(saved.revision.revisionId, REVIEW_FIXTURE))
          .rejects.toMatchObject({ kind: "corrupt-data" });
      }
      expect(await repository.loadRevision(saved.revision.revisionId)).toEqual(saved);
    });
  });
});

describe("F-1 explicit independent Artifact identity", () => {
  function independentFixture(analyst: "GROK" | "MY", suffix: string = analyst): FingerprintRevisionDraft {
    const fixture = fingerprintFixture(suffix);
    const stepCount = analyst === "GROK" ? 7 : 8;
    return {
      ...fixture, artifactKey: analyst === "GROK" ? "opaque-key-A" : "opaque-key-B",
      generatorType: "HUMAN", generatorIdentity: `synthetic-${analyst}`,
      steps: [
        ...fixture.steps,
        ...Array.from({ length: stepCount - fixture.steps.length }, (_, index) => {
          const order = fixture.steps.length + index + 1;
          return {
            ...fixture.steps[2], stepId: `step:synthetic:${suffix}:${order}`,
            stepLabel: `S0${order}`, stepOrder: order, sourceRange: `Luke 15:${10 + order}`,
            sourceSummary: `Synthetic structural summary ${order}; not Scripture text`, resolutions: [],
          };
        }),
      ],
    };
  }

  async function parallelHistory(repository: SqliteFingerprintRepository) {
    const grok = await repository.appendRevision(independentFixture("GROK"));
    const my = await repository.appendRevision(independentFixture("MY"));
    const correction = await repository.appendRevision({
      ...independentFixture("GROK", "GROK-correction"),
      parentRevisionId: grok.revision.revisionId, supersedesRevisionId: grok.revision.revisionId,
    });
    return { grok, my, correction };
  }

  it("F1-01: same Passage and key resolves the same Artifact without rewriting metadata", async () => {
    const repository = await open();
    const passage = await repository.resolvePassage(fingerprintFixture().passage);
    const first = await repository.resolveArtifact(passage.passageId, "opaque-key-A", FIXTURE_TIME);
    const again = await repository.resolveArtifact(passage.passageId, "opaque-key-A", "different incidental timestamp");
    expect(again).toEqual(first);
    expect(first.artifactId).toMatch(/^artifact:/);
    expect(first.artifactKey).toBe("opaque-key-A");
    expect(Object.isFrozen(first)).toBe(true);
    expect(await inspect(repository, counts)).toMatchObject({ passage: 1, fingerprint_artifact: 1 });
  });

  it("F1-02: different opaque keys resolve different Artifacts of the same Passage and type", async () => {
    const repository = await open();
    const passage = await repository.resolvePassage(fingerprintFixture().passage);
    const keys = ["opaque-key-A", "opaque-key-B", " opaque-key-A ", "OPAQUE-KEY-A", "key:'?;:[]"];
    const artifacts = await Promise.all(keys.map((key) =>
      repository.resolveArtifact(passage.passageId, key, FIXTURE_TIME),
    ));
    expect(new Set(artifacts.map((artifact) => artifact.artifactId)).size).toBe(keys.length);
    expect(artifacts.map((artifact) => artifact.artifactKey)).toEqual(keys);
    expect(artifacts.every((artifact) =>
      artifact.passageId === passage.passageId && artifact.artifactType === "PASSAGE_FINGERPRINT",
    )).toBe(true);
  });

  it("F1-03: independent 7-Step and 8-Step outputs can both be revision 1", async () => {
    const repository = await open();
    const [grok, my] = await Promise.all([
      repository.appendRevision(independentFixture("GROK")),
      repository.appendRevision(independentFixture("MY")),
    ]);
    expect([grok.revision.revisionNumber, my.revision.revisionNumber]).toEqual([1, 1]);
    expect(grok.revision.passage).toEqual(my.revision.passage);
    expect(grok.revision.passage.canonicalLabel).toBe("Luke 15:11-32");
    expect(grok.revision.artifact.artifactId).not.toBe(my.revision.artifact.artifactId);
    expect(grok.revision.witness).toEqual(my.revision.witness);
    expect(grok.revision.vocabulary).toEqual(my.revision.vocabulary);
    expect(grok.revision.methodCode).toBe(my.revision.methodCode);
    expect([grok.revision.steps.length, my.revision.steps.length]).toEqual([7, 8]);
    for (const { revision } of [grok, my]) {
      expect(revision.parentRevisionId).toBeNull();
      expect(revision.supersedesRevisionId).toBeNull();
    }
  });

  it.each([
    { id: "F1-04", order: ["GROK", "MY"] as const },
    { id: "F1-05", order: ["MY", "GROK"] as const },
  ])("$id: insertion order $order does not join independent histories", async ({ order }) => {
    const repository = await open();
    for (const analyst of order) await repository.appendRevision(independentFixture(analyst));
    const passage = await repository.resolvePassage(fingerprintFixture().passage);
    for (const analyst of order) {
      const fixture = independentFixture(analyst);
      const artifact = await repository.resolveArtifact(passage.passageId, fixture.artifactKey, FIXTURE_TIME);
      const revisions = await repository.listRevisions(artifact.artifactId);
      expect(revisions).toHaveLength(1);
      expect(revisions[0]).toMatchObject({
        revisionNumber: 1, generatorIdentity: fixture.generatorIdentity,
        parentRevisionId: null, supersedesRevisionId: null,
      });
    }
    expect(await inspect(repository, counts)).toMatchObject({ passage: 1, fingerprint_artifact: 2, fingerprint_revision: 2 });
  });

  it("F1-06: a GROK correction appends revision 2 to only its explicit Artifact", async () => {
    const repository = await open();
    const { grok, correction } = await parallelHistory(repository);
    expect(correction.revision).toMatchObject({
      revisionNumber: 2, artifact: grok.revision.artifact,
      parentRevisionId: grok.revision.revisionId, supersedesRevisionId: grok.revision.revisionId,
    });
    expect(await repository.loadRevision(grok.revision.revisionId)).toEqual(grok);
  });

  it("F1-07: MY stays revision 1 after a GROK correction", async () => {
    const repository = await open();
    const { my } = await parallelHistory(repository);
    expect(await repository.loadRevision(my.revision.revisionId)).toEqual(my);
    expect((await repository.listRevisions(my.revision.artifact.artifactId)).map((r) => r.revisionNumber)).toEqual([1]);
  });

  it.each([
    { id: "F1-08", relationship: "parentRevisionId" as const },
    { id: "F1-09", relationship: "supersedesRevisionId" as const },
  ])("$id: rejects same-Passage cross-Artifact $relationship at API and SQL boundaries", async ({ relationship }) => {
    const repository = await open();
    const { grok, my, correction } = await parallelHistory(repository);
    const before = await inspect(repository, counts);
    await expect(repository.appendRevision({
      ...independentFixture("MY", "MY-invalid"), [relationship]: grok.revision.revisionId,
    })).rejects.toMatchObject({ kind: "conflict" });
    await inspect(repository, (database) => {
      database.run("PRAGMA foreign_keys = ON");
      const column = relationship === "parentRevisionId" ? "parent_revision_id" : "supersedes_revision_id";
      expect(() => database.run(`UPDATE fingerprint_revision SET ${column} = ? WHERE revision_id = ?`,
        [grok.revision.revisionId, my.revision.revisionId])).toThrow("FOREIGN KEY constraint failed");
    });
    expect(await inspect(repository, counts)).toEqual(before);
    for (const saved of [grok, my, correction]) expect(await repository.loadRevision(saved.revision.revisionId)).toEqual(saved);
  });

  it("F1-10: lists only GROK revisions for the GROK Artifact", async () => {
    const repository = await open();
    const { grok, correction } = await parallelHistory(repository);
    expect(await repository.listRevisions(grok.revision.artifact.artifactId)).toEqual([grok.revision, correction.revision]);
  });

  it("F1-11: lists only MY revisions for the MY Artifact", async () => {
    const repository = await open();
    const { my } = await parallelHistory(repository);
    expect(await repository.listRevisions(my.revision.artifact.artifactId)).toEqual([my.revision]);
  });

  it("F1-12: export, dispose and reopen preserves independent identity, snapshots, histories and reviews", async () => {
    const repository = await open();
    const { grok, my, correction } = await parallelHistory(repository);
    const review = await repository.appendReviewDecision(my.revision.revisionId, REVIEW_FIXTURE);
    const bytes = await repository.exportDatabase();
    await repository.dispose();
    const reopened = await open(bytes);
    for (const saved of [grok, my, correction]) {
      expect(await reopened.loadRevision(saved.revision.revisionId)).toEqual(saved);
      const snapshot = JSON.parse(saved.rawArtifactJson);
      expect(snapshot.suppliedArtifact.artifactKey).toBe(saved.revision.artifact.artifactKey);
      expect(snapshot.revision.artifact).toEqual(saved.revision.artifact);
      expect(saved.contentHash).toBe(createHash("sha256").update(saved.rawArtifactJson).digest("hex"));
      expect(await reopened.resolveArtifact(saved.revision.passage.passageId, saved.revision.artifact.artifactKey, "later"))
        .toEqual(saved.revision.artifact);
    }
    expect(await reopened.listRevisions(grok.revision.artifact.artifactId)).toEqual([grok.revision, correction.revision]);
    expect(await reopened.listRevisions(my.revision.artifact.artifactId)).toEqual([my.revision]);
    expect(await reopened.listReviewDecisions(my.revision.revisionId)).toEqual([review]);
    expect(await reopened.listReviewDecisions(grok.revision.revisionId)).toEqual([]);
    await inspect(reopened, (database) => {
      expect(database.exec("SELECT artifact_key FROM fingerprint_artifact ORDER BY artifact_key")[0].values)
        .toEqual([["opaque-key-A"], ["opaque-key-B"]]);
    });
  });

  it("F1-13: late rollback with parallel Artifacts preserves all histories and the next local number", async () => {
    const repository = await open();
    const { grok, my, correction } = await parallelHistory(repository);
    const before = await inspect(repository, counts);
    const failing = await open(await altered(repository, `CREATE TRIGGER controlled_failure BEFORE INSERT ON concept_proposal
      BEGIN SELECT RAISE(ABORT, 'Synthetic late insertion failure'); END`));
    for (const artifactKey of [grok.revision.artifact.artifactKey, "new-independent-key"]) {
      const fixture = fingerprintFixture(`failure-${artifactKey}`);
      await expect(failing.appendRevision({
        ...fixture, artifactKey, witness: { ...fixture.witness, workCode: "SYNTHETIC_FAILURE" },
        vocabulary: { ...fixture.vocabulary, definition: { synthetic: "failure" } },
      })).rejects.toMatchObject({ kind: "transaction" });
      expect(await inspect(failing, counts)).toEqual(before);
    }
    const bytes = await altered(failing, "DROP TRIGGER controlled_failure");
    await failing.dispose();
    const reopened = await open(bytes);
    for (const saved of [grok, my, correction]) expect(await reopened.loadRevision(saved.revision.revisionId)).toEqual(saved);
    const next = await reopened.appendRevision({
      ...independentFixture("GROK", "GROK-after-rollback"), parentRevisionId: correction.revision.revisionId,
    });
    expect(next.revision.revisionNumber).toBe(3);
    expect(await reopened.listRevisions(my.revision.artifact.artifactId)).toEqual([my.revision]);
  });

  it("F1-14: an explicit single Artifact retains existing revision behavior across changed metadata", async () => {
    const repository = await open();
    const first = await repository.appendRevision(fingerprintFixture());
    const next = fingerprintFixture("single-correction");
    const second = await repository.appendRevision({
      ...next, parentRevisionId: first.revision.revisionId, supersedesRevisionId: first.revision.revisionId,
      methodCode: "DIFFERENT_METHOD", generatorIdentity: "different-generator", createdAt: "later",
      witness: { ...next.witness, workCode: "SYNTHETIC_OTHER" },
      vocabulary: { ...next.vocabulary, definition: { synthetic: "changed" } },
    });
    expect(second.revision.artifact).toEqual(first.revision.artifact);
    expect(second.revision.revisionNumber).toBe(2);
    const reopened = await open(await repository.exportDatabase());
    expect(await reopened.listRevisions(first.revision.artifact.artifactId)).toEqual([first.revision, second.revision]);
    expect(await reopened.loadRevision(first.revision.revisionId)).toEqual(first);
  });

  it("does not infer Artifact identity from identical generator, method, vocabulary, witness or content", async () => {
    const repository = await open();
    const firstFixture = fingerprintFixture("identical-A");
    const secondFixture = fingerprintFixture("identical-B");
    const first = await repository.appendRevision({ ...firstFixture, artifactKey: "independent-A" });
    const second = await repository.appendRevision({ ...secondFixture, artifactKey: "independent-B" });
    expect(second.revision.artifact.artifactId).not.toBe(first.revision.artifact.artifactId);
    expect([first.revision.revisionNumber, second.revision.revisionNumber]).toEqual([1, 1]);
    expect(second.revision.generatorIdentity).toBe(first.revision.generatorIdentity);
    expect(second.revision.methodCode).toBe(first.revision.methodCode);
    expect(second.revision.witness).toEqual(first.revision.witness);
    expect(second.revision.vocabulary).toEqual(first.revision.vocabulary);
    expect(second.revision.steps.map((s) => s.sourceSummary)).toEqual(first.revision.steps.map((s) => s.sourceSummary));
  });

  it.each(["", " ", "\t\n"])("rejects empty artifactKey %j without writes or implicit Artifact selection", async (artifactKey) => {
    const repository = await open();
    const fixture = fingerprintFixture();
    expect(() => validateFingerprintRevisionDraft({ ...fixture, artifactKey })).toThrow("artifactKey");
    await expect(repository.appendRevision({ ...fixture, artifactKey })).rejects.toMatchObject({ kind: "validation" });
    expect(Object.values(await inspect(repository, counts))).toEqual(Array(10).fill(0));
    const passage = await repository.resolvePassage(fixture.passage);
    await expect(repository.resolveArtifact(passage.passageId, artifactKey, FIXTURE_TIME)).rejects.toMatchObject({ kind: "validation" });
    expect(await inspect(repository, counts)).toMatchObject({ passage: 1, fingerprint_artifact: 0 });
  });

  it("requires an explicit text artifactKey in the typed port and structural draft", () => {
    const fixture = fingerprintFixture();
    const { artifactKey: unusedKey, ...missingKey } = fixture;
    for (const invalid of [missingKey, { ...fixture, artifactKey: null }, { ...fixture, artifactKey: 1 }]) {
      expect(() => validateFingerprintRevisionDraft(invalid)).toThrow();
    }
    // @ts-expect-error Artifact identity is required on a revision draft.
    const missing: FingerprintRevisionDraft = missingKey;
    void missing;
    function explicitPort(repository: FingerprintPersistence) {
      // @ts-expect-error Passage and timestamp alone cannot select an Artifact.
      void repository.resolveArtifact("passage:synthetic", FIXTURE_TIME);
    }
    void explicitPort;
  });

  it("enforces Artifact key constraints and scoped uniqueness in SQLite", async () => {
    const repository = await open();
    const fixture = fingerprintFixture();
    const passage = await repository.resolvePassage(fixture.passage);
    const other = await repository.resolvePassage({ ...fixture.passage, startVerse: 17, endVerse: 24 });
    const a = await repository.resolveArtifact(passage.passageId, "shared-key", FIXTURE_TIME);
    const b = await repository.resolveArtifact(other.passageId, "shared-key", FIXTURE_TIME);
    expect(a.artifactId).not.toBe(b.artifactId);
    await inspect(repository, (database) => {
      const insert = `INSERT INTO fingerprint_artifact
        (artifact_id, passage_id, artifact_type, artifact_key, created_at)
        VALUES ('artifact:invalid', ?, 'PASSAGE_FINGERPRINT', ?, ?)`;
      expect(() => database.run(insert, [passage.passageId, "shared-key", FIXTURE_TIME])).toThrow("UNIQUE constraint failed");
      expect(() => database.run(insert, [passage.passageId, null, FIXTURE_TIME])).toThrow("NOT NULL constraint failed");
      expect(() => database.run(insert, [passage.passageId, "", FIXTURE_TIME])).toThrow("CHECK constraint failed");
    });
  });

  it("rejects the previous schema/version instead of migrating or silently relabeling it", async () => {
    const repository = await open();
    expect(FINGERPRINT_SCHEMA_VERSION).toBe(2);
    const previous = await altered(repository, `PRAGMA user_version = 1;
      DROP TABLE fingerprint_artifact;
      CREATE TABLE fingerprint_artifact (
        artifact_id TEXT PRIMARY KEY NOT NULL,
        passage_id TEXT NOT NULL REFERENCES passage(passage_id),
        artifact_type TEXT NOT NULL CHECK(artifact_type = 'PASSAGE_FINGERPRINT'),
        created_at TEXT NOT NULL, UNIQUE(passage_id, artifact_type)
      );`);
    const original = new Uint8Array(previous);
    await expect(open(previous)).rejects.toMatchObject({ kind: "schema-initialization" });
    expect(previous).toEqual(original);
    const falselyRelabeled = new runtime.Database(previous);
    try {
      falselyRelabeled.run("PRAGMA user_version = 2");
      await expect(open(falselyRelabeled.export())).rejects.toMatchObject({ kind: "schema-initialization" });
    } finally {
      falselyRelabeled.close();
    }
  });

  it("detects relational key corruption and supplied-key mismatch even with a recomputed snapshot hash", async () => {
    const repository = await open();
    const saved = await repository.appendRevision(fingerprintFixture());
    const damaged = await open(await altered(repository, "UPDATE fingerprint_artifact SET artifact_key = 'changed-key'"));
    await expect(damaged.loadRevision(saved.revision.revisionId)).rejects.toMatchObject({ kind: "corrupt-data" });
    const mismatched = await inspect(repository, (database) => {
      const snapshot = JSON.parse(saved.rawArtifactJson);
      snapshot.suppliedArtifact.artifactKey = "different-supplied-key";
      const raw = canonicalFingerprintJson(snapshot);
      database.run("UPDATE fingerprint_revision SET raw_artifact_json = ?, content_hash = ? WHERE revision_id = ?",
        [raw, createHash("sha256").update(raw).digest("hex"), saved.revision.revisionId]);
      return database.export();
    });
    const inconsistent = await open(mismatched);
    await expect(inconsistent.loadRevision(saved.revision.revisionId)).rejects.toMatchObject({ kind: "corrupt-data" });
    await expect(open(await altered(repository,
      "PRAGMA ignore_check_constraints = ON; UPDATE fingerprint_artifact SET artifact_key = ''",
    ))).rejects.toMatchObject({ kind: "corrupt-data" });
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
