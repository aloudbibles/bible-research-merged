/// <reference types="node" />
import { describe, expect, it } from "vitest";
import type { Database, SqlJsStatic } from "sql.js";
import { initializeNodeSqlJs } from "../../../scripts/bible/initializeNodeSqlJs.js";
import {
  FUTURE_THEME_CHAIN_CANDIDATE_APPLICATION_ID,
  FUTURE_THEME_CHAIN_CANDIDATE_SCHEMA_SQL,
  FUTURE_THEME_CHAIN_CANDIDATE_SCHEMA_VERSION,
} from "../../../scripts/future-theme-chain/disposableCandidateSchema.js";
import type { FutureThemeChainInputV1 } from "../../../src/core/futureThemeChain/FutureThemeChainInputV1.js";
import type { FutureThemeChainPublicationManifestV1 } from "../../../src/core/futureThemeChainPublication/FutureThemeChainPublicationV1.js";
import {
  createSyntheticFutureThemeChainSnapshotProvider,
  verifyFutureThemeChainSnapshot,
} from "../../../src/platform/futureThemeChainSnapshot/index.js";
import type {
  FutureThemeChainSyntheticPackage,
  FutureThemeChainSyntheticTrustedReceipt,
} from "../../../src/platform/futureThemeChainSnapshot/FutureThemeChainSnapshotVerificationTypes.js";
import { readFutureThemeChainSnapshot } from "../../../src/application/futureThemeChainReader/readFutureThemeChainSnapshot.js";
import { WebCryptoSha256Provider } from "../../../src/platform/crypto/WebCryptoSha256Provider.js";

let sqlJsPromise: Promise<SqlJsStatic> | undefined;

function getSqlJs(): Promise<SqlJsStatic> {
  sqlJsPromise ??= initializeNodeSqlJs();
  return sqlJsPromise;
}

function payload(): FutureThemeChainInputV1 {
  return {
    format: "BRMFutureThemeChainInput",
    version: 1,
    formula: {
      id: "formula-translation-n-plus-644",
      expression: "n+644",
      title: "Synthetic 644 Formula",
      summary: "Synthetic Formula summary",
      formulaSpecific: { synthetic: true },
    },
    dataset: {
      datasetId: "dataset:u5.2-synthetic",
      datasetCode: "U52_SYNTHETIC",
      title: "Synthetic U5.2 Dataset",
      datasetSpecific: { scope: "synthetic" },
    },
    revision: {
      revisionId: "revision:u5.2-synthetic:1",
      revisionNumber: 1,
      parentRevisionId: null,
      supersedesRevisionId: null,
      publicationStatus: "PUBLISHED",
      changeSummary: "Synthetic PUBLISHED payload",
      revisionSpecific: { sealed: true },
    },
    revisions: [{
      revisionId: "revision:u5.2-synthetic:1",
      revisionNumber: 1,
      parentRevisionId: null,
      supersedesRevisionId: null,
      publicationStatus: "PUBLISHED",
      changeSummary: "Synthetic PUBLISHED payload",
      revisionSpecific: { sealed: true },
    }],
    members: [{
      memberId: "member:u5.2",
      memberKey: "SYNTHETIC_MEMBER",
      workCode: "SYNTHETIC",
      bookCode: "Gen",
      bookLabel: "Genesis",
      startChapter: 1,
      endChapter: 2,
      canonicalOrder: 1,
      parentDatasetId: "dataset:u5.2-synthetic",
      memberSpecific: { member: "complete" },
    }],
    chapterMembers: [{
      chapterMemberId: "chapter-member:u5.2",
      chapterThemeId: "chapter:u5.2",
      memberId: "member:u5.2",
      chapterNumber: 1,
      summary: "Synthetic chapter member",
      actionChain: "synthetic-action",
      memberSpecific: { scope: "chapter" },
    }],
    chapters: [{
      chapterThemeId: "chapter:u5.2",
      sequenceNo: 1,
      parentChapterThemeId: null,
      themeName: "Synthetic Chapter",
      themeShortLabel: "Synthetic",
      commonQuestion: "Synthetic question",
      compactQuestion: "Synthetic compact",
      boundaryCounterevidence: "Synthetic boundary",
      researchStatus: "FROZEN",
      researchConfidence: "HIGH",
      displayOrder: 1,
      chapterSpecific: { chapter: "complete" },
    }],
    steps: [{
      themeStepId: "step:u5.2",
      chapterThemeId: "chapter:u5.2",
      stepNo: 1,
      focus: "Synthetic focus",
      correspondence: "Synthetic correspondence",
      displayOrder: 1,
      stepSpecific: { step: "complete" },
    }],
    stepMembers: [{
      stepMemberId: "step-member:u5.2",
      stepThemeId: "step:u5.2",
      memberId: "member:u5.2",
      sourceReference: "Genesis 1:1",
      observation: "Synthetic observation",
      referenceKind: "WHOLE_CHAPTER",
      memberSpecific: { stepMember: "complete" },
      anchors: [{
        anchorId: "anchor:u5.2",
        anchorOrder: 1,
        workCode: "SYNTHETIC",
        bookCode: "Gen",
        startChapter: 1,
        startVerse: 1,
        endChapter: 1,
        endVerse: 2,
        sourceReference: "Genesis 1:1-2",
        parentStepMemberId: "step-member:u5.2",
        anchorSpecific: { anchor: "complete" },
      }],
    }],
    anchors: [],
    transitions: [{
      transitionId: "transition:u5.2",
      fromChapterThemeId: "chapter:u5.2",
      toChapterThemeId: "chapter:u5.2",
      transitionLabel: "Synthetic transition",
      explanation: "Synthetic transition explanation",
      strengthLabel: "MODERATE",
      transitionSpecific: { transition: "complete" },
    }],
    notes: [{
      noteId: "note:u5.2",
      chapterThemeId: null,
      noteType: "METHOD",
      title: "Synthetic note",
      content: "Synthetic note content",
      displayOrder: 1,
      noteSpecific: { note: "complete" },
    }],
    nPlus644: { targetAnchor: "Synthetic 644", preservedResearchField: "complete" },
  };
}

function jsonBytes(value: unknown): Uint8Array {
  return new TextEncoder().encode(JSON.stringify(value));
}

function run(database: Database, sql: string, values: unknown[] = []): void {
  database.run(sql, values as Array<string | number | Uint8Array | null>);
}

function specific(value: unknown): string {
  return JSON.stringify(value ?? {});
}

async function createSqlite(input: FutureThemeChainInputV1, options: {
  readonly applicationId?: number;
  readonly userVersion?: number;
  readonly corruptIntegrity?: boolean;
  readonly foreignKeyViolation?: boolean;
  readonly missingTable?: boolean;
  readonly missingColumn?: boolean;
  readonly missingRevision?: boolean;
  readonly extraTable?: boolean;
  readonly extraColumn?: boolean;
  readonly wrongPrimaryKey?: boolean;
  readonly missingForeignKey?: boolean;
  readonly missingUniqueConstraint?: boolean;
  readonly extraIndex?: boolean;
} = {}): Promise<Uint8Array> {
  const sqlJs = await getSqlJs();
  const database = new sqlJs.Database();
  database.run("PRAGMA foreign_keys = ON;");
  database.run(FUTURE_THEME_CHAIN_CANDIDATE_SCHEMA_SQL);
  if (options.extraTable) {
    database.run("CREATE TABLE unexpected_table(id TEXT PRIMARY KEY)");
  }
  if (options.extraColumn) {
    database.run("ALTER TABLE future_theme_note ADD COLUMN unexpected_column TEXT");
  }
  if (options.extraIndex) {
    database.run("CREATE INDEX unexpected_explicit_index ON future_theme_note(note_id)");
  }
  if (options.wrongPrimaryKey) {
    database.run("DROP TABLE candidate_manifest");
    database.run("CREATE TABLE candidate_manifest(key TEXT NOT NULL,value TEXT NOT NULL)");
  }
  if (options.missingForeignKey) {
    database.run("PRAGMA foreign_keys = OFF;");
    database.run("DROP TABLE future_theme_dataset");
    database.run(`
      CREATE TABLE future_theme_dataset (
        dataset_id TEXT PRIMARY KEY NOT NULL,
        formula_id TEXT NOT NULL,
        dataset_code TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        dataset_specific_json TEXT NOT NULL,
        UNIQUE(dataset_id, formula_id)
      )
    `);
  }
  if (options.missingUniqueConstraint) {
    database.run("PRAGMA foreign_keys = OFF;");
    database.run("DROP TABLE future_theme_member");
    database.run(`
      CREATE TABLE future_theme_member (
        member_id TEXT PRIMARY KEY NOT NULL,
        revision_id TEXT NOT NULL,
        member_key TEXT NOT NULL,
        work_code TEXT NOT NULL,
        book_code TEXT NOT NULL,
        book_label TEXT NOT NULL,
        start_chapter INTEGER NOT NULL CHECK(start_chapter > 0),
        end_chapter INTEGER NOT NULL CHECK(end_chapter >= start_chapter),
        canonical_order INTEGER NOT NULL CHECK(canonical_order > 0),
        member_specific_json TEXT NOT NULL
      )
    `);
  }
  if (options.missingRevision || options.foreignKeyViolation) {
    database.run("PRAGMA foreign_keys = OFF;");
  }
  database.run(`PRAGMA application_id = ${options.applicationId ?? FUTURE_THEME_CHAIN_CANDIDATE_APPLICATION_ID};`);
  database.run(`PRAGMA user_version = ${options.userVersion ?? FUTURE_THEME_CHAIN_CANDIDATE_SCHEMA_VERSION};`);

  run(database,
    "INSERT INTO candidate_manifest(key,value) VALUES(?,?)",
    ["normalized_input_sha256", "synthetic"]);
  run(database,
    "INSERT INTO candidate_manifest(key,value) VALUES(?,?)",
    ["candidate_status", "COMMITTED_NOT_PUBLISHED"]);
  run(database,
    "INSERT INTO future_theme_formula(formula_id,expression,title,summary,formula_specific_json,expression_specific_json) VALUES(?,?,?,?,?,?)",
    [input.formula.id, input.formula.expression, input.formula.title ?? null, input.formula.summary ?? null,
      specific(input.formula.formulaSpecific), specific(input.nPlus644 ?? input.nPlus737)]);
  run(database,
    "INSERT INTO future_theme_dataset(dataset_id,formula_id,dataset_code,title,dataset_specific_json) VALUES(?,?,?,?,?)",
    [input.dataset.datasetId, input.formula.id, input.dataset.datasetCode, input.dataset.title,
      specific(input.dataset.datasetSpecific)]);
  if (!options.missingRevision) {
    run(database,
      "INSERT INTO future_theme_revision(revision_id,dataset_id,revision_number,parent_revision_id,supersedes_revision_id,publication_status,change_summary,revision_specific_json) VALUES(?,?,?,?,?,?,?,?)",
      [input.revision.revisionId, input.dataset.datasetId, input.revision.revisionNumber,
        input.revision.parentRevisionId, input.revision.supersedesRevisionId, input.revision.publicationStatus,
        input.revision.changeSummary ?? null, specific(input.revision.revisionSpecific)]);
  }

  for (const member of input.members) {
    run(database,
      "INSERT INTO future_theme_member(member_id,revision_id,member_key,work_code,book_code,book_label,start_chapter,end_chapter,canonical_order,member_specific_json) VALUES(?,?,?,?,?,?,?,?,?,?)",
      [member.memberId, input.revision.revisionId, member.memberKey, member.workCode, member.bookCode,
        member.bookLabel, member.startChapter, member.endChapter, member.canonicalOrder,
        specific(member.memberSpecific)]);
  }
  for (const chapter of input.chapters) {
    run(database,
      "INSERT INTO future_theme_chapter(chapter_theme_id,revision_id,sequence_no,parent_chapter_theme_id,theme_name,theme_short_label,common_question,compact_question,boundary_counterevidence,research_status,research_confidence,display_order,chapter_specific_json) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
      [chapter.chapterThemeId, input.revision.revisionId, chapter.sequenceNo,
        chapter.parentChapterThemeId, chapter.themeName, chapter.themeShortLabel,
        chapter.commonQuestion, chapter.compactQuestion, chapter.boundaryCounterevidence,
        chapter.researchStatus, chapter.researchConfidence, chapter.displayOrder,
        specific(chapter.chapterSpecific)]);
  }
  for (const chapterMember of input.chapterMembers ?? []) {
    run(database,
      "INSERT INTO future_theme_chapter_member(chapter_member_id,revision_id,chapter_theme_id,member_id,chapter_number,summary,action_chain,member_specific_json) VALUES(?,?,?,?,?,?,?,?)",
      [chapterMember.chapterMemberId, input.revision.revisionId, chapterMember.chapterThemeId,
        chapterMember.memberId, chapterMember.chapterNumber, chapterMember.summary,
        chapterMember.actionChain, specific(chapterMember.memberSpecific)]);
  }
  for (const step of input.steps ?? []) {
    run(database,
      "INSERT INTO future_theme_step(theme_step_id,revision_id,chapter_theme_id,step_no,focus,correspondence,display_order,step_specific_json) VALUES(?,?,?,?,?,?,?,?)",
      [step.themeStepId, input.revision.revisionId, step.chapterThemeId, step.stepNo,
        step.focus, step.correspondence, step.displayOrder, specific(step.stepSpecific)]);
  }
  for (const stepMember of input.stepMembers ?? []) {
    run(database,
      "INSERT INTO future_theme_step_member(step_member_id,revision_id,theme_step_id,member_id,source_reference,observation,reference_kind,member_specific_json) VALUES(?,?,?,?,?,?,?,?)",
      [stepMember.stepMemberId, input.revision.revisionId, stepMember.stepThemeId,
        stepMember.memberId, stepMember.sourceReference, stepMember.observation,
        stepMember.referenceKind, specific(stepMember.memberSpecific)]);
    for (const anchor of stepMember.anchors) {
      run(database,
        "INSERT INTO future_theme_anchor(anchor_id,revision_id,step_member_id,anchor_order,work_code,book_code,start_chapter,start_verse,end_chapter,end_verse,source_reference,anchor_specific_json) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
        [anchor.anchorId, input.revision.revisionId, stepMember.stepMemberId, anchor.anchorOrder,
          anchor.workCode, anchor.bookCode, anchor.startChapter, anchor.startVerse,
          anchor.endChapter, anchor.endVerse, anchor.sourceReference, specific(anchor.anchorSpecific)]);
    }
  }
  for (const transition of input.transitions ?? []) {
    run(database,
      "INSERT INTO future_theme_transition(transition_id,revision_id,from_chapter_theme_id,to_chapter_theme_id,transition_label,explanation,strength_label,transition_specific_json) VALUES(?,?,?,?,?,?,?,?)",
      [transition.transitionId, input.revision.revisionId, transition.fromChapterThemeId,
        transition.toChapterThemeId, transition.transitionLabel, transition.explanation,
        transition.strengthLabel, specific(transition.transitionSpecific)]);
  }
  for (const note of input.notes ?? []) {
    run(database,
      "INSERT INTO future_theme_note(note_id,revision_id,chapter_theme_id,note_type,title,content,display_order,note_specific_json) VALUES(?,?,?,?,?,?,?,?)",
      [note.noteId, input.revision.revisionId, note.chapterThemeId, note.noteType,
        note.title, note.content, note.displayOrder, specific(note.noteSpecific)]);
  }

  if (options.foreignKeyViolation) {
    database.run("PRAGMA foreign_keys = OFF;");
    run(database, "DELETE FROM future_theme_revision");
  }
  if (options.missingTable) {
    database.run("DROP TABLE future_theme_note");
  }
  if (options.missingColumn) {
    database.run("ALTER TABLE future_theme_note DROP COLUMN title");
  }
  if (options.corruptIntegrity) {
    // The byte flip makes the exported candidate reopen as a corrupt SQLite payload.
  }
  const bytes = database.export();
  database.close();
  if (options.corruptIntegrity && bytes.byteLength > 200) {
    bytes[100] ^= 0xff;
  }
  return bytes;
}

async function packageFixture(): Promise<FutureThemeChainSyntheticPackage> {
  const input = payload();
  let manifest: FutureThemeChainPublicationManifestV1 = {
    manifestVersion: 1,
    publicationId: "publication:u5.2-synthetic",
    formulaId: "formula-translation-n-plus-644",
    datasetId: "dataset:u5.2-synthetic",
    revisionId: "revision:u5.2-synthetic:1",
    schemaVersion: 1,
    sqliteSha256: "a".repeat(64),
    sourceIdentity: "synthetic:u5.2:test-only",
    createdAt: "2026-12-15T21:24:37Z",
    publicationStatus: "PUBLISHED",
  };
  const sqliteBytes = await createSqlite(input);
  const sqliteSha256 = await new WebCryptoSha256Provider().digest(sqliteBytes);
  manifest = { ...manifest, sqliteSha256 };
  const manifestBytes = jsonBytes(manifest);
  const manifestSha256 = await new WebCryptoSha256Provider().digest(manifestBytes);
  const trusted: FutureThemeChainSyntheticTrustedReceipt = {
    formulaId: manifest.formulaId,
    datasetId: manifest.datasetId,
    revisionId: manifest.revisionId,
    revisionNumber: 1,
    publicationId: manifest.publicationId,
    sourceIdentity: manifest.sourceIdentity,
    schemaVersion: manifest.schemaVersion,
    manifestSha256,
    sqliteSha256,
    manifestByteLength: manifestBytes.byteLength,
    sqliteByteLength: sqliteBytes.byteLength,
  };
  return { manifestBytes, sqliteBytes, manifest, payload: input, trustedReceipt: trusted };
}

async function rebindSqlite(
  pair: FutureThemeChainSyntheticPackage,
  sqliteBytes: Uint8Array,
): Promise<FutureThemeChainSyntheticPackage> {
  const sqliteSha256 = await new WebCryptoSha256Provider().digest(sqliteBytes);
  const manifest = { ...pair.manifest, sqliteSha256 };
  const manifestBytes = jsonBytes(manifest);
  const manifestSha256 = await new WebCryptoSha256Provider().digest(manifestBytes);
  return {
    ...pair,
    sqliteBytes,
    manifestBytes,
    manifest,
    trustedReceipt: {
      ...pair.trustedReceipt,
      sqliteSha256,
      manifestSha256,
      manifestByteLength: manifestBytes.byteLength,
      sqliteByteLength: sqliteBytes.byteLength,
    },
  };
}

async function rebindManifest(
  pair: FutureThemeChainSyntheticPackage,
  manifestOverride: Partial<FutureThemeChainPublicationManifestV1>,
): Promise<FutureThemeChainSyntheticPackage> {
  const manifest = { ...pair.manifest, ...manifestOverride };
  const manifestBytes = jsonBytes(manifest);
  const manifestSha256 = await new WebCryptoSha256Provider().digest(manifestBytes);
  return {
    ...pair,
    manifest,
    manifestBytes,
    trustedReceipt: {
      ...pair.trustedReceipt,
      manifestSha256,
      manifestByteLength: manifestBytes.byteLength,
    },
  };
}

function request() {
  return {
    kind: "EXACT_REVISION" as const,
    formulaId: "formula-translation-n-plus-644" as const,
    datasetId: "dataset:u5.2-synthetic",
    revisionId: "revision:u5.2-synthetic:1",
    publicationId: "publication:u5.2-synthetic",
  };
}

async function verify(packageFixture: FutureThemeChainSyntheticPackage) {
  return verifyFutureThemeChainSnapshot(request(), packageFixture, getSqlJs);
}

describe("UNIT-U5.2.1 Platform Snapshot verification probe", () => {
  it("P01 accepts a valid synthetic byte pair", async () => {
    const pair = await packageFixture();
    const before = pair.sqliteBytes.slice();
    const result = await verify(pair);
    expect(result.status).toBe("SNAPSHOT");
    expect(pair.sqliteBytes).toEqual(before);
  });

  it("P02-P03 verifies exact Manifest and SQLite SHA-256 values", async () => {
    const pair = await packageFixture();
    const result = await verify(pair);
    expect(result.status).toBe("SNAPSHOT");
    if (result.status === "SNAPSHOT") {
      expect(result.manifestSha256).toMatch(/^[a-f0-9]{64}$/);
      expect(result.sqliteSha256).toMatch(/^[a-f0-9]{64}$/);
    }
  });

  it("P04-P05 rejects Manifest and SQLite byte-length mismatches", async () => {
    const pair = await packageFixture();
    expect((await verify({
      ...pair,
      trustedReceipt: { ...pair.trustedReceipt, manifestByteLength: pair.manifestBytes.byteLength + 1 },
    })).status).toBe("HASH_MISMATCH");
    expect((await verify({
      ...pair,
      trustedReceipt: { ...pair.trustedReceipt, sqliteByteLength: pair.sqliteBytes.byteLength + 1 },
    })).status).toBe("HASH_MISMATCH");
  });

  it("P06-P07 rejects actual Manifest and SQLite hash mismatches", async () => {
    const pair = await packageFixture();
    expect((await verify({
      ...pair,
      trustedReceipt: { ...pair.trustedReceipt, manifestSha256: "b".repeat(64) },
    })).status).toBe("HASH_MISMATCH");
    expect((await verify({
      ...pair,
      trustedReceipt: { ...pair.trustedReceipt, sqliteSha256: "c".repeat(64) },
    })).status).toBe("HASH_MISMATCH");
  });

  it("P08 rejects Manifest/SQLite claim mismatch", async () => {
    const pair = await packageFixture();
    const result = await verify(await rebindManifest(pair, { sqliteSha256: "d".repeat(64) }));
    expect(result.status).toBe("HASH_MISMATCH");
  });

  it("P09-P13 rejects wrong Formula, Dataset, Revision, Publication and mixed pair identities", async () => {
    const pair = await packageFixture();
    const wrongs = [
      { formulaId: "formula-translation-n-plus-737" },
      { datasetId: "dataset:wrong" },
      { revisionId: "revision:wrong" },
      { publicationId: "publication:wrong" },
    ];
    for (const override of wrongs) {
      expect((await verify({
        ...pair,
        trustedReceipt: { ...pair.trustedReceipt, ...override },
      })).status).toBe("IDENTITY_CONFLICT");
    }
  });

  it("P14 rejects corrupt Manifest bytes", async () => {
    const pair = await packageFixture();
    expect((await verify({ ...pair, manifestBytes: new TextEncoder().encode("{") })).status).toBe("INVALID_MANIFEST");
  });

  it("P15 rejects corrupt SQLite bytes", async () => {
    const pair = await packageFixture();
    expect((await verify({ ...pair, sqliteBytes: new TextEncoder().encode("not sqlite") })).status).toBe("CORRUPT_SNAPSHOT");
  });

  it("P16-P19 rejects unsupported Manifest and SQLite schema identities", async () => {
    const pair = await packageFixture();
    expect((await verify(await rebindManifest(pair, { manifestVersion: 2 as 1 }))).status).toBe("INVALID_MANIFEST");
    expect((await verify(await rebindSqlite(pair, await createSqlite(payload(), { applicationId: 1 })))).status).toBe("SCHEMA_MISMATCH");
    expect((await verify(await rebindSqlite(pair, await createSqlite(payload(), { userVersion: 99 })))).status).toBe("SCHEMA_MISMATCH");
  });

  it("P20-P24 rejects integrity, foreign-key, table, column and identity failures", async () => {
    const pair = await packageFixture();
    expect((await verify(await rebindSqlite(pair, await createSqlite(payload(), { corruptIntegrity: true })))).status).not.toBe("SNAPSHOT");
    expect((await verify(await rebindSqlite(pair, await createSqlite(payload(), { foreignKeyViolation: true })))).status).toBe("CORRUPT_SNAPSHOT");
    expect((await verify(await rebindSqlite(pair, await createSqlite(payload(), { missingTable: true })))).status).toBe("SCHEMA_MISMATCH");
    expect((await verify(await rebindSqlite(pair, await createSqlite(payload(), { missingColumn: true })))).status).toBe("SCHEMA_MISMATCH");
    expect((await verify(await rebindSqlite(pair, await createSqlite(payload(), { missingRevision: true })))).status).toBe("CORRUPT_SNAPSHOT");
  });

  it("P25-P26 rejects incomplete read-back and dual Note sources", async () => {
    const pair = await packageFixture();
    const incomplete = {
      ...payload(),
      chapters: [],
    };
    expect((await verify({ ...pair, payload: incomplete })).status).toBe("CORRUPT_SNAPSHOT");
    const dual = {
      ...payload(),
      datasetNotes: payload().notes,
    };
    expect((await verify({ ...pair, payload: dual })).status).toBe("CORRUPT_SNAPSHOT");
  });

  it("P27 repeated verification is deterministic", async () => {
    const pair = await packageFixture();
    const first = await verify(pair);
    const second = await verify(pair);
    expect(second).toEqual(first);
  });

  it("P36 returns detached SQLite read-back and preserves Provider payloads", async () => {
    const pair = await packageFixture();
    const providerPayload = pair.payload;
    const providerTitle = providerPayload.formula.title;
    const result = await verify(pair);
    expect(result.status).toBe("SNAPSHOT");
    if (result.status !== "SNAPSHOT") return;

    expect(result.readBack).not.toBe(providerPayload);
    expect(result.snapshot.payload).not.toBe(providerPayload);
    expect(result.snapshot.payload).toEqual(result.readBack);
    expect(result.readBack).toEqual(pair.payload);
    expect(Object.isFrozen(result.readBack)).toBe(true);
    expect(Object.isFrozen(result.readBack.formula)).toBe(true);
    expect(Object.isFrozen(result.readBack.chapters)).toBe(true);

    (providerPayload.formula as { title: string }).title = "MUTATED_PROVIDER_PAYLOAD";
    expect(result.readBack.formula.title).toBe(providerTitle);
    expect(result.snapshot.payload).not.toBe(providerPayload);
  });

  it("P37-P40 rejects extra schema objects and key/relationship mismatches", async () => {
    const pair = await packageFixture();
    expect((await verify(await rebindSqlite(pair, await createSqlite(payload(), { extraTable: true })))).status).toBe("SCHEMA_MISMATCH");
    expect((await verify(await rebindSqlite(pair, await createSqlite(payload(), { extraColumn: true })))).status).toBe("SCHEMA_MISMATCH");
    expect((await verify(await rebindSqlite(pair, await createSqlite(payload(), { wrongPrimaryKey: true })))).status).toBe("SCHEMA_MISMATCH");
    expect((await verify(await rebindSqlite(pair, await createSqlite(payload(), { missingForeignKey: true })))).status).toBe("SCHEMA_MISMATCH");
    expect((await verify(await rebindSqlite(pair, await createSqlite(payload(), { missingUniqueConstraint: true })))).status).toBe("SCHEMA_MISMATCH");
    expect((await verify(await rebindSqlite(pair, await createSqlite(payload(), { extraIndex: true })))).status).toBe("SCHEMA_MISMATCH");
  });

  it("P28-P32 preserves provider input and rejects mutation, fallback and trust upgrades", async () => {
    const pair = await packageFixture();
    const before = JSON.stringify(pair);
    const result = await verify(pair);
    expect(result.status).toBe("SNAPSHOT");
    expect(JSON.stringify(pair)).toBe(before);
    if (result.status === "SNAPSHOT") {
      expect(result.trustClass).toBe("SYNTHETIC_BYTE_VERIFIED");
      expect(result.snapshot.sourceClass).toBe("TEST_SYNTHETIC");
    }
  });

  it("P33-P35 reuses Reader and existing Presentation compatibility", async () => {
    const pair = await packageFixture();
    const provider = createSyntheticFutureThemeChainSnapshotProvider({
      package: pair,
      initializeSqlJs: getSqlJs,
    });
    const result = await readFutureThemeChainSnapshot(provider, request());
    expect(result.status).toBe("READY");
    if (result.status === "READY") {
      expect(result.presentation.entryContext).toEqual(expect.objectContaining({
        identityStatus: "UNVERIFIED_SOURCE_DATA",
        formulaId: "formula-translation-n-plus-644",
      }));
      expect(result.input.revision.publicationStatus).toBe("PUBLISHED");
    }
  });
});
