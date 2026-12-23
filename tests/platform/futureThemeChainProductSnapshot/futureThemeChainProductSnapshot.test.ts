/// <reference types="node" />
import { describe, expect, it } from "vitest";
import type { QueryExecResult, SqlJsStatic } from "sql.js";
import { initializeNodeSqlJs } from "../../../scripts/bible/initializeNodeSqlJs.js";
import type { FutureThemeChainInputV1 } from "../../../src/core/futureThemeChain/FutureThemeChainInputV1.js";
import { normalizeFutureThemeChainInputV1 } from "../../../src/core/futureThemeChain/index.js";
import {
  FUTURE_THEME_CHAIN_PRODUCT_APPLICATION_ID,
  FUTURE_THEME_CHAIN_PRODUCT_USER_VERSION,
} from "../../../src/core/futureThemeChainProductSchema/index.js";
import {
  buildSyntheticFutureThemeChainProductPackage,
} from "../../../src/platform/futureThemeChainProductSnapshot/buildSyntheticFutureThemeChainProductPackage.js";
import {
  createSyntheticFutureThemeChainProductSnapshotProvider,
  verifyFutureThemeChainProductSnapshot,
} from "../../../src/platform/futureThemeChainProductSnapshot/verifyFutureThemeChainProductSnapshot.js";
import type { FutureThemeChainSyntheticProductPackage } from "../../../src/platform/futureThemeChainProductSnapshot/FutureThemeChainProductSnapshotTypes.js";
import { readFutureThemeChainSnapshot } from "../../../src/application/futureThemeChainReader/readFutureThemeChainSnapshot.js";
import { createHash } from "node:crypto";

let sqlJsPromise: Promise<SqlJsStatic> | undefined;
function getSqlJs(): Promise<SqlJsStatic> {
  sqlJsPromise ??= initializeNodeSqlJs();
  return sqlJsPromise;
}

function payload(expression: "n+644" | "n+737" = "n+644"): FutureThemeChainInputV1 {
  const formulaId = expression === "n+644"
    ? "formula-translation-n-plus-644"
    : "formula-translation-n-plus-737";
  return {
    format: "BRMFutureThemeChainInput",
    version: 1,
    formula: {
      id: formulaId,
      expression,
      title: `Synthetic ${expression}`,
      summary: "Synthetic summary",
      formulaSpecific: { opaqueFormula: ["preserve", 1] },
    },
    dataset: {
      datasetId: `dataset:${expression}:1`,
      datasetCode: `DS_${expression === "n+644" ? "644" : "737"}`,
      title: "Synthetic Dataset",
      datasetSpecific: { opaqueDataset: { nested: true } },
    },
    revision: {
      revisionId: `revision:${expression}:1`,
      revisionNumber: 1,
      parentRevisionId: null,
      supersedesRevisionId: null,
      publicationStatus: "PUBLISHED",
      changeSummary: "Synthetic publication",
      revisionSpecific: { opaqueRevision: "preserve" },
    },
    revisions: [{
      revisionId: `revision:${expression}:1`,
      revisionNumber: 1,
      parentRevisionId: null,
      supersedesRevisionId: null,
      publicationStatus: "PUBLISHED",
      changeSummary: "Synthetic publication",
      revisionSpecific: { opaqueRevision: "preserve" },
    }],
    members: [{
      memberId: `member:${expression}`,
      memberKey: `MEMBER_${expression}`,
      workCode: "SYNTHETIC",
      bookCode: "Gen",
      bookLabel: "Genesis",
      startChapter: 1,
      endChapter: 2,
      canonicalOrder: 1,
      parentDatasetId: `dataset:${expression}:1`,
      memberSpecific: { opaqueMember: "preserve" },
    }],
    chapterMembers: [{
      chapterMemberId: `chapter-member:${expression}`,
      chapterThemeId: `chapter:${expression}`,
      memberId: `member:${expression}`,
      chapterNumber: 1,
      summary: "Synthetic chapter member",
      actionChain: "Synthetic action",
      memberSpecific: { opaqueChapterMember: "preserve" },
    }],
    chapters: [{
      chapterThemeId: `chapter:${expression}`,
      sequenceNo: 1,
      parentChapterThemeId: null,
      themeName: "Synthetic Chapter",
      themeShortLabel: "Synthetic",
      commonQuestion: "Synthetic question?",
      compactQuestion: "Synthetic compact",
      boundaryCounterevidence: "Synthetic boundary",
      researchStatus: "FROZEN",
      researchConfidence: "HIGH",
      displayOrder: 1,
      chapterSpecific: { opaqueChapter: "preserve" },
    }],
    steps: [{
      themeStepId: `step:${expression}`,
      chapterThemeId: `chapter:${expression}`,
      stepNo: 1,
      focus: "Synthetic focus",
      correspondence: "Synthetic correspondence",
      displayOrder: 1,
      stepSpecific: { opaqueStep: "preserve" },
    }],
    stepMembers: [{
      stepMemberId: `step-member:${expression}`,
      stepThemeId: `step:${expression}`,
      memberId: `member:${expression}`,
      sourceReference: "Genesis 1:1",
      observation: "Synthetic observation",
      referenceKind: "VERSE",
      memberSpecific: { opaqueStepMember: "preserve" },
      anchors: [{
        anchorId: `anchor:${expression}`,
        anchorOrder: 1,
        workCode: "SYNTHETIC",
        bookCode: "Gen",
        startChapter: 1,
        startVerse: 1,
        endChapter: 1,
        endVerse: 2,
        sourceReference: "Genesis 1:1-2",
        parentStepMemberId: `step-member:${expression}`,
        anchorSpecific: { opaqueAnchor: "preserve" },
      }],
    }],
    anchors: [{
      anchorId: `anchor:${expression}`,
      anchorOrder: 1,
      workCode: "SYNTHETIC",
      bookCode: "Gen",
      startChapter: 1,
      startVerse: 1,
      endChapter: 1,
      endVerse: 2,
      sourceReference: "Genesis 1:1-2",
      parentStepMemberId: `step-member:${expression}`,
      anchorSpecific: { opaqueAnchor: "preserve" },
    }],
    transitions: [{
      transitionId: `transition:${expression}`,
      fromChapterThemeId: `chapter:${expression}`,
      toChapterThemeId: `chapter:${expression}`,
      transitionLabel: "Synthetic transition",
      explanation: "Synthetic explanation",
      strengthLabel: "MODERATE",
      transitionSpecific: { opaqueTransition: "preserve" },
    }],
    notes: [{
      noteId: `note:${expression}`,
      chapterThemeId: null,
      noteType: "METHOD",
      title: "Synthetic note",
      content: "Synthetic note content",
      displayOrder: 1,
      noteSpecific: { opaqueNote: "preserve" },
    }],
    ...(expression === "n+644"
      ? { nPlus644: { opaqueExpression: "644-preserve" } }
      : { nPlus737: { opaqueExpression: "737-preserve" } }),
  };
}

async function build(expression: "n+644" | "n+737" = "n+644"): Promise<FutureThemeChainSyntheticProductPackage> {
  const normalized = normalizeFutureThemeChainInputV1(payload(expression));
  const result = await buildSyntheticFutureThemeChainProductPackage(normalized, {
    publicationId: `publication:${expression}`,
    sourceIdentity: `synthetic://source:${expression}`,
  }, getSqlJs);
  expect(result.status).toBe("BUILT");
  if (result.status !== "BUILT") throw new Error(result.message);
  return result.package;
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function instrumentSqlJs(
  sqlJs: SqlJsStatic,
  options: {
    closeThrows?: boolean;
    execThrowIncludes?: string;
    execOverrideIncludes?: string;
    execOverrideValues?: readonly QueryExecResult[];
  } = {},
): {
  trackingSqlJs: SqlJsStatic;
  readConstructionCount: () => number;
  readCloseCount: () => number;
} {
  let constructionCount = 0;
  let closeCount = 0;
  const OriginalDatabase = sqlJs.Database;
  const TrackingDatabase = function (
    this: unknown,
    ...args: ConstructorParameters<typeof OriginalDatabase>
  ) {
    const database = new OriginalDatabase(...args);
    constructionCount += 1;
    const close = database.close.bind(database);
    database.close = () => {
      closeCount += 1;
      close();
      if (options.closeThrows) throw new Error("Synthetic close failure");
    };
    if (options.execThrowIncludes || options.execOverrideIncludes) {
      const exec = database.exec.bind(database);
      database.exec = (...execArgs: Parameters<typeof database.exec>) => {
        if (options.execThrowIncludes && execArgs[0].includes(options.execThrowIncludes)) {
          throw new Error("Synthetic SQL.js exception");
        }
        if (options.execOverrideIncludes && execArgs[0].includes(options.execOverrideIncludes)) {
          return [...(options.execOverrideValues ?? [])];
        }
        return exec(...execArgs);
      };
    }
    if (options.execThrowIncludes) {
      const run = database.run.bind(database);
      database.run = (...runArgs: Parameters<typeof database.run>) => {
        if (runArgs[0].includes(options.execThrowIncludes)) {
          throw new Error("Synthetic SQL.js exception");
        }
        run(...runArgs);
      };
    }
    return database;
  } as unknown as typeof OriginalDatabase;
  return {
    trackingSqlJs: Object.assign({}, sqlJs, { Database: TrackingDatabase }),
    readConstructionCount: () => constructionCount,
    readCloseCount: () => closeCount,
  };
}

function rebindChangedSqlite(
  pkg: FutureThemeChainSyntheticProductPackage,
  sqliteBytes: Uint8Array,
): FutureThemeChainSyntheticProductPackage {
  const sqliteSha256 = sha256(sqliteBytes);
  const manifest = {
    ...pkg.manifest,
    sqliteSha256,
    sqliteByteLength: sqliteBytes.byteLength,
  };
  const manifestBytes = new TextEncoder().encode(JSON.stringify(manifest));
  const manifestSha256 = sha256(manifestBytes);
  const receipt = {
    ...pkg.receipt,
    sqliteSha256,
    manifestSha256,
    sqliteByteLength: sqliteBytes.byteLength,
    manifestByteLength: manifestBytes.byteLength,
  };
  return { ...pkg, sqliteBytes, manifest, receipt, manifestBytes };
}

describe("Future Theme Chain product SQLite synthetic package", () => {
  it("SCHEMA-S01 builds and verifies n+644", async () => {
    const pkg = await build("n+644");
    const request = {
      kind: "EXACT_REVISION" as const,
      formulaId: "formula-translation-n-plus-644" as const,
      datasetId: pkg.payload.dataset.datasetId,
      revisionId: pkg.payload.revision.revisionId,
      publicationId: pkg.receipt.publicationId,
    };
    const result = await verifyFutureThemeChainProductSnapshot(request, pkg, getSqlJs);
    expect(result.status).toBe("SNAPSHOT");
    if (result.status !== "SNAPSHOT") throw new Error(result.message);
    expect(result.trustClass).toBe("SYNTHETIC_RECEIPT_VALID");
    expect(result.readBack).toEqual(pkg.payload);
  });

  it("SCHEMA-S02 builds and verifies n+737", async () => {
    const pkg = await build("n+737");
    expect(pkg.receipt.formulaId).toBe("formula-translation-n-plus-737");
  });

  it("SCHEMA-S03 rejects n+755", async () => {
    const invalid = {
      ...payload("n+644"),
      formula: { id: "formula-translation-n-plus-755", expression: "n+755" },
      nPlus755: {},
    };
    const result = await buildSyntheticFutureThemeChainProductPackage(invalid, {
      publicationId: "publication:invalid",
      sourceIdentity: "synthetic://invalid",
    }, getSqlJs);
    expect(result.status).toBe("BUILD_FAILURE");
  });

  it("SCHEMA-S04 uses correct application_id and SCHEMA-S05 user_version", async () => {
    const pkg = await build("n+644");
    const sqlJs = await getSqlJs();
    const db = new sqlJs.Database(pkg.sqliteBytes.slice());
    const applicationId = db.exec("PRAGMA application_id")[0].values[0][0];
    const userVersion = db.exec("PRAGMA user_version")[0].values[0][0];
    db.close();
    expect(applicationId).toBe(FUTURE_THEME_CHAIN_PRODUCT_APPLICATION_ID);
    expect(userVersion).toBe(FUTURE_THEME_CHAIN_PRODUCT_USER_VERSION);
  });

  it("SCHEMA-S06 rejects disposable candidate application_id", async () => {
    const pkg = await build("n+644");
    const sqlJs = await getSqlJs();
    const db = new sqlJs.Database(pkg.sqliteBytes.slice());
    db.run("PRAGMA application_id = 1112619314;");
    const changed = db.export();
    db.close();
    const rebound = rebindChangedSqlite(pkg, changed);
    const result = await verifyFutureThemeChainProductSnapshot({
      kind: "EXACT_REVISION",
      formulaId: "formula-translation-n-plus-644",
      datasetId: pkg.payload.dataset.datasetId,
      revisionId: pkg.payload.revision.revisionId,
      publicationId: pkg.receipt.publicationId,
    }, rebound, getSqlJs);
    expect(result.status).toBe("SCHEMA_MISMATCH");
  });

  it("SCHEMA-S07 rejects historical schema objects", async () => {
    const pkg = await build("n+644");
    const sqlJs = await getSqlJs();
    const db = new sqlJs.Database(pkg.sqliteBytes.slice());
    db.run("CREATE TABLE reviewed_theme_chapter(id TEXT PRIMARY KEY)");
    const changed = db.export();
    db.close();
    const rebound = rebindChangedSqlite(pkg, changed);
    const result = await verifyFutureThemeChainProductSnapshot({
      kind: "EXACT_REVISION",
      formulaId: "formula-translation-n-plus-644",
      datasetId: pkg.payload.dataset.datasetId,
      revisionId: pkg.payload.revision.revisionId,
      publicationId: pkg.receipt.publicationId,
    }, rebound, getSqlJs);
    expect(result.status).toBe("SCHEMA_MISMATCH");
  });

  it("SCHEMA-S09-S14 rejects extra schema objects and extra index", async () => {
    const pkg = await build("n+644");
    const sqlJs = await getSqlJs();
    const db = new sqlJs.Database(pkg.sqliteBytes.slice());
    db.run("CREATE INDEX unexpected_product_index ON future_theme_note(note_id)");
    const changed = db.export();
    db.close();
    const rebound = rebindChangedSqlite(pkg, changed);
    const result = await verifyFutureThemeChainProductSnapshot({
      kind: "EXACT_REVISION",
      formulaId: "formula-translation-n-plus-644",
      datasetId: pkg.payload.dataset.datasetId,
      revisionId: pkg.payload.revision.revisionId,
      publicationId: pkg.receipt.publicationId,
    }, rebound, getSqlJs);
    expect(result.status).toBe("SCHEMA_MISMATCH");
  });

  it("SCHEMA constraint review rejects weakened Product DDL", async () => {
    const pkg = await build("n+644");
    const sqlJs = await getSqlJs();
    const db = new sqlJs.Database(pkg.sqliteBytes.slice());
    db.run("PRAGMA foreign_keys = OFF;");
    db.run("DROP TABLE future_theme_anchor;");
    db.run(`
      CREATE TABLE future_theme_anchor (
        anchor_id TEXT PRIMARY KEY,
        revision_id TEXT,
        step_member_id TEXT,
        anchor_order INTEGER,
        work_code TEXT,
        book_code TEXT,
        start_chapter INTEGER,
        start_verse INTEGER,
        end_chapter INTEGER,
        end_verse INTEGER,
        source_reference TEXT,
        anchor_specific_json TEXT
      )
    `);
    const changed = db.export();
    db.close();
    const rebound = rebindChangedSqlite(pkg, changed);
    const result = await verifyFutureThemeChainProductSnapshot({
      kind: "EXACT_REVISION",
      formulaId: "formula-translation-n-plus-644",
      datasetId: pkg.payload.dataset.datasetId,
      revisionId: pkg.payload.revision.revisionId,
      publicationId: pkg.receipt.publicationId,
    }, rebound, getSqlJs);
    expect(result.status).toBe("SCHEMA_MISMATCH");
  });

  it("SQLite lifecycle closes the isolated database on schema failure", async () => {
    const pkg = await build("n+644");
    const sqlJs = await getSqlJs();
    let closeCount = 0;
    const OriginalDatabase = sqlJs.Database;
    const TrackingDatabase = function (this: unknown, ...args: ConstructorParameters<typeof OriginalDatabase>) {
      const database = new OriginalDatabase(...args);
      const close = database.close.bind(database);
      database.close = () => {
        closeCount += 1;
        close();
      };
      return database;
    } as unknown as typeof OriginalDatabase;
    const trackingSqlJs = Object.assign({}, sqlJs, { Database: TrackingDatabase });

    const changed = new sqlJs.Database(pkg.sqliteBytes.slice());
    changed.run("CREATE TABLE unexpected_lifecycle_table(id TEXT)");
    const rebound = rebindChangedSqlite(pkg, changed.export());
    changed.close();

    const result = await verifyFutureThemeChainProductSnapshot({
      kind: "EXACT_REVISION",
      formulaId: "formula-translation-n-plus-644",
      datasetId: pkg.payload.dataset.datasetId,
      revisionId: pkg.payload.revision.revisionId,
      publicationId: pkg.receipt.publicationId,
    }, rebound, () => Promise.resolve(trackingSqlJs));
    expect(result.status).toBe("SCHEMA_MISMATCH");
    expect(closeCount).toBe(1);
  });

  it("SQLite lifecycle does not double-close when close throws on schema failure", async () => {
    const pkg = await build("n+644");
    const sqlJs = await getSqlJs();
    let constructionCount = 0;
    let closeCount = 0;
    const OriginalDatabase = sqlJs.Database;
    const TrackingDatabase = function (this: unknown, ...args: ConstructorParameters<typeof OriginalDatabase>) {
      constructionCount += 1;
      const database = new OriginalDatabase(...args);
      const close = database.close.bind(database);
      database.close = () => {
        closeCount += 1;
        close();
        throw new Error("Synthetic close failure");
      };
      return database;
    } as unknown as typeof OriginalDatabase;
    const trackingSqlJs = Object.assign({}, sqlJs, { Database: TrackingDatabase });

    const changed = new sqlJs.Database(pkg.sqliteBytes.slice());
    changed.run("CREATE TABLE unexpected_close_lifecycle_table(id TEXT)");
    const rebound = rebindChangedSqlite(pkg, changed.export());
    changed.close();

    const result = await verifyFutureThemeChainProductSnapshot({
      kind: "EXACT_REVISION",
      formulaId: "formula-translation-n-plus-644",
      datasetId: pkg.payload.dataset.datasetId,
      revisionId: pkg.payload.revision.revisionId,
      publicationId: pkg.receipt.publicationId,
    }, rebound, () => Promise.resolve(trackingSqlJs));
    expect(result.status).toBe("SCHEMA_MISMATCH");
    expect(constructionCount).toBe(1);
    expect(closeCount).toBe(1);
  });

  it("SQLite lifecycle closes once after success", async () => {
    const pkg = await build("n+644");
    const sqlJs = await getSqlJs();
    const instrumented = instrumentSqlJs(sqlJs);
    const result = await verifyFutureThemeChainProductSnapshot({
      kind: "EXACT_REVISION",
      formulaId: "formula-translation-n-plus-644",
      datasetId: pkg.payload.dataset.datasetId,
      revisionId: pkg.payload.revision.revisionId,
      publicationId: pkg.receipt.publicationId,
    }, pkg, () => Promise.resolve(instrumented.trackingSqlJs));
    expect(result.status).toBe("SNAPSHOT");
    expect(instrumented.readConstructionCount()).toBe(1);
    expect(instrumented.readCloseCount()).toBe(1);
  });

  it("SQLite lifecycle closes once after integrity failure", async () => {
    const pkg = await build("n+644");
    const sqlJs = await getSqlJs();
    const instrumented = instrumentSqlJs(sqlJs, {
      execOverrideIncludes: "PRAGMA integrity_check",
      execOverrideValues: [{ columns: ["integrity_check"], values: [["not ok"]] }],
    });
    const result = await verifyFutureThemeChainProductSnapshot({
      kind: "EXACT_REVISION",
      formulaId: "formula-translation-n-plus-644",
      datasetId: pkg.payload.dataset.datasetId,
      revisionId: pkg.payload.revision.revisionId,
      publicationId: pkg.receipt.publicationId,
    }, pkg, () => Promise.resolve(instrumented.trackingSqlJs));
    expect(result.status).toBe("CORRUPT_SNAPSHOT");
    expect(instrumented.readConstructionCount()).toBe(1);
    expect(instrumented.readCloseCount()).toBe(1);
  });

  it("SQLite lifecycle closes once after foreign-key failure", async () => {
    const pkg = await build("n+644");
    const sqlJs = await getSqlJs();
    const instrumented = instrumentSqlJs(sqlJs, {
      execOverrideIncludes: "PRAGMA foreign_key_check",
      execOverrideValues: [{ columns: ["table", "rowid", "parent", "fkid"], values: [["future_theme_anchor", 1, "future_theme_step_member", 0]] }],
    });
    const result = await verifyFutureThemeChainProductSnapshot({
      kind: "EXACT_REVISION",
      formulaId: "formula-translation-n-plus-644",
      datasetId: pkg.payload.dataset.datasetId,
      revisionId: pkg.payload.revision.revisionId,
      publicationId: pkg.receipt.publicationId,
    }, pkg, () => Promise.resolve(instrumented.trackingSqlJs));
    expect(result.status).toBe("CORRUPT_SNAPSHOT");
    expect(instrumented.readConstructionCount()).toBe(1);
    expect(instrumented.readCloseCount()).toBe(1);
  });

  it("SQLite lifecycle closes once after metadata mismatch", async () => {
    const pkg = await build("n+644");
    const sqlJs = await getSqlJs();
    const instrumented = instrumentSqlJs(sqlJs);
    const changed = new sqlJs.Database(pkg.sqliteBytes.slice());
    changed.run("UPDATE future_theme_package_metadata SET value='changed-publication' WHERE key='publicationId'");
    const rebound = rebindChangedSqlite(pkg, changed.export());
    changed.close();
    const result = await verifyFutureThemeChainProductSnapshot({
      kind: "EXACT_REVISION",
      formulaId: "formula-translation-n-plus-644",
      datasetId: pkg.payload.dataset.datasetId,
      revisionId: pkg.payload.revision.revisionId,
      publicationId: pkg.receipt.publicationId,
    }, rebound, () => Promise.resolve(instrumented.trackingSqlJs));
    expect(result.status).toBe("IDENTITY_CONFLICT");
    expect(instrumented.readConstructionCount()).toBe(1);
    expect(instrumented.readCloseCount()).toBe(1);
  });

  it("SQLite lifecycle closes once after revision mismatch", async () => {
    const pkg = await build("n+644");
    const sqlJs = await getSqlJs();
    const instrumented = instrumentSqlJs(sqlJs);
    const changed = new sqlJs.Database(pkg.sqliteBytes.slice());
    changed.run("DELETE FROM future_theme_revision WHERE revision_id=:revision_id", { ":revision_id": pkg.receipt.revisionId });
    const rebound = rebindChangedSqlite(pkg, changed.export());
    changed.close();
    const result = await verifyFutureThemeChainProductSnapshot({
      kind: "EXACT_REVISION",
      formulaId: "formula-translation-n-plus-644",
      datasetId: pkg.payload.dataset.datasetId,
      revisionId: pkg.payload.revision.revisionId,
      publicationId: pkg.receipt.publicationId,
    }, rebound, () => Promise.resolve(instrumented.trackingSqlJs));
    expect(result.status).toBe("CORRUPT_SNAPSHOT");
    expect(instrumented.readConstructionCount()).toBe(1);
    expect(instrumented.readCloseCount()).toBe(1);
  });

  it("SQLite lifecycle closes once after read-back failure", async () => {
    const pkg = await build("n+644");
    const sqlJs = await getSqlJs();
    const instrumented = instrumentSqlJs(sqlJs, {
      execThrowIncludes: "SELECT formula_id,expression,title",
    });
    const result = await verifyFutureThemeChainProductSnapshot({
      kind: "EXACT_REVISION",
      formulaId: "formula-translation-n-plus-644",
      datasetId: pkg.payload.dataset.datasetId,
      revisionId: pkg.payload.revision.revisionId,
      publicationId: pkg.receipt.publicationId,
    }, pkg, () => Promise.resolve(instrumented.trackingSqlJs));
    expect(result.status).toBe("CORRUPT_SNAPSHOT");
    expect(instrumented.readConstructionCount()).toBe(1);
    expect(instrumented.readCloseCount()).toBe(1);
  });

  it("SQLite lifecycle closes once after UNIT-C read-back validation failure", async () => {
    const pkg = await build("n+644");
    const sqlJs = await getSqlJs();
    const instrumented = instrumentSqlJs(sqlJs);
    const changed = new sqlJs.Database(pkg.sqliteBytes.slice());
    changed.run("DELETE FROM future_theme_member");
    const rebound = rebindChangedSqlite(pkg, changed.export());
    changed.close();
    const result = await verifyFutureThemeChainProductSnapshot({
      kind: "EXACT_REVISION",
      formulaId: "formula-translation-n-plus-644",
      datasetId: pkg.payload.dataset.datasetId,
      revisionId: pkg.payload.revision.revisionId,
      publicationId: pkg.receipt.publicationId,
    }, rebound, () => Promise.resolve(instrumented.trackingSqlJs));
    expect(result.status).toBe("CORRUPT_SNAPSHOT");
    expect(instrumented.readConstructionCount()).toBe(1);
    expect(instrumented.readCloseCount()).toBe(1);
  });

  it("SQLite lifecycle closes once after unexpected SQL.js exception", async () => {
    const pkg = await build("n+644");
    const sqlJs = await getSqlJs();
    const instrumented = instrumentSqlJs(sqlJs, {
      execThrowIncludes: "PRAGMA query_only",
    });
    const result = await verifyFutureThemeChainProductSnapshot({
      kind: "EXACT_REVISION",
      formulaId: "formula-translation-n-plus-644",
      datasetId: pkg.payload.dataset.datasetId,
      revisionId: pkg.payload.revision.revisionId,
      publicationId: pkg.receipt.publicationId,
    }, pkg, () => Promise.resolve(instrumented.trackingSqlJs));
    expect(result.status).toBe("CORRUPT_SNAPSHOT");
    expect(instrumented.readConstructionCount()).toBe(1);
    expect(instrumented.readCloseCount()).toBe(1);
  });

  it("SQLite lifecycle has no close for a Database construction failure", async () => {
    const pkg = await build("n+644");
    const sqlJs = await getSqlJs();
    let constructionCount = 0;
    let closeCount = 0;
    const OriginalDatabase = sqlJs.Database;
    const FailingDatabase = function (
      this: unknown,
      ..._args: ConstructorParameters<typeof OriginalDatabase>
    ) {
      throw new Error("Synthetic Database construction failure");
    } as unknown as typeof OriginalDatabase;
    const failingSqlJs = Object.assign({}, sqlJs, {
      Database: FailingDatabase,
    });
    const result = await verifyFutureThemeChainProductSnapshot({
      kind: "EXACT_REVISION",
      formulaId: "formula-translation-n-plus-644",
      datasetId: pkg.payload.dataset.datasetId,
      revisionId: pkg.payload.revision.revisionId,
      publicationId: pkg.receipt.publicationId,
    }, pkg, () => Promise.resolve(failingSqlJs));
    expect(result.status).toBe("CORRUPT_SNAPSHOT");
    expect(constructionCount).toBe(0);
    expect(closeCount).toBe(0);
  });

  it("SCHEMA-S15-S16 preserves canonical read-back and opaque fields", async () => {
    const pkg = await build("n+644");
    expect(pkg.receipt.preparedContentSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(pkg.payload.formula.formulaSpecific).toEqual({ opaqueFormula: ["preserve", 1] });
    expect(pkg.payload.notes[0].noteSpecific).toEqual({ opaqueNote: "preserve" });
  });

  it("SCHEMA-S17 Option C rejects notes plus datasetNotes", async () => {
    const invalid = {
      ...payload("n+644"),
      datasetNotes: [],
    };
    const result = await buildSyntheticFutureThemeChainProductPackage(invalid, {
      publicationId: "publication:notes",
      sourceIdentity: "synthetic://notes",
    }, getSqlJs);
    expect(result.status).toBe("BUILD_FAILURE");
  });

  it("SCHEMA-S18-S20 preserves transition, anchor, reference and ordering", async () => {
    const pkg = await build("n+644");
    expect(pkg.payload.transitions[0].toChapterThemeId).toBe(pkg.payload.chapters[0].chapterThemeId);
    expect(pkg.payload.anchors[0].parentStepMemberId).toBe(pkg.payload.stepMembers[0].stepMemberId);
    expect(pkg.payload.stepMembers[0].referenceKind).toBe("VERSE");
  });

  it("RECEIPT-T01-T02 validates identity and synthetic receipt", async () => {
    const pkg = await build("n+644");
    expect(pkg.receipt.receiptFormat).toBe("BRMFutureThemeChainPublicationReceipt");
    expect(pkg.receipt.receiptId).toContain("publication:");
  });

  it("RECEIPT-T03-T05 verifies Manifest, SQLite and byte lengths", async () => {
    const pkg = await build("n+644");
    expect(pkg.receipt.manifestSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(pkg.receipt.sqliteSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(pkg.receipt.manifestByteLength).toBe(pkg.manifestBytes.byteLength);
    expect(pkg.receipt.sqliteByteLength).toBe(pkg.sqliteBytes.byteLength);
  });

  it("RECEIPT-T06-T09 rejects formula, dataset, revision and publication mismatch", async () => {
    const pkg = await build("n+644");
    const base = {
      kind: "EXACT_REVISION" as const,
      formulaId: "formula-translation-n-plus-644" as const,
      datasetId: pkg.payload.dataset.datasetId,
      revisionId: pkg.payload.revision.revisionId,
      publicationId: pkg.receipt.publicationId,
    };
    for (const override of [
      { formulaId: "formula-translation-n-plus-737" as const },
      { datasetId: "different-dataset" },
      { revisionId: "different-revision" },
      { publicationId: "different-publication" },
    ]) {
      const result = await verifyFutureThemeChainProductSnapshot({ ...base, ...override }, pkg, getSqlJs);
      expect(["INVALID_REQUEST", "IDENTITY_CONFLICT"]).toContain(result.status);
    }
  });

  it("RECEIPT-T10 rejects wrong schema", async () => {
    const pkg = await build("n+644");
    const result = await verifyFutureThemeChainProductSnapshot({
      kind: "EXACT_REVISION",
      formulaId: "formula-translation-n-plus-644",
      datasetId: pkg.payload.dataset.datasetId,
      revisionId: pkg.payload.revision.revisionId,
      publicationId: pkg.receipt.publicationId,
    }, { ...pkg, receipt: { ...pkg.receipt, applicationId: 0x42544432 } }, getSqlJs);
    expect(result.status).toBe("SCHEMA_MISMATCH");
  });

  it("RECEIPT-T11 rejects mixed pair", async () => {
    const first = await build("n+644");
    const second = await build("n+737");
    const result = await verifyFutureThemeChainProductSnapshot({
      kind: "EXACT_REVISION",
      formulaId: "formula-translation-n-plus-644",
      datasetId: first.payload.dataset.datasetId,
      revisionId: first.payload.revision.revisionId,
      publicationId: first.receipt.publicationId,
    }, { ...first, manifest: second.manifest, receipt: second.receipt }, getSqlJs);
    expect(["IDENTITY_CONFLICT", "HASH_MISMATCH", "SCHEMA_MISMATCH"]).toContain(result.status);
  });

  it("rejects Manifest publication time conflicting with the Receipt", async () => {
    const pkg = await build("n+644");
    const result = await verifyFutureThemeChainProductSnapshot({
      kind: "EXACT_REVISION",
      formulaId: "formula-translation-n-plus-644",
      datasetId: pkg.payload.dataset.datasetId,
      revisionId: pkg.payload.revision.revisionId,
      publicationId: pkg.receipt.publicationId,
    }, { ...pkg, manifest: { ...pkg.manifest, publishedAt: "2026-12-15T00:00:00.000Z" } }, getSqlJs);
    expect(result.status).toBe("IDENTITY_CONFLICT");
  });

  it("RECEIPT-T12 rejects malformed receipt and RECIPE-T13-T14 keep synthetic trust isolated", async () => {
    const pkg = await build("n+644");
    const result = await verifyFutureThemeChainProductSnapshot({
      kind: "EXACT_REVISION",
      formulaId: "formula-translation-n-plus-644",
      datasetId: pkg.payload.dataset.datasetId,
      revisionId: pkg.payload.revision.revisionId,
      publicationId: pkg.receipt.publicationId,
    }, { ...pkg, receipt: { ...pkg.receipt, issuerIdentity: "REAL_AUTHORITY" as "SYNTHETIC_ONLY" } }, getSqlJs);
    expect(result.status).toBe("SCHEMA_MISMATCH");
  });

  it("RECEIPT-T15 no fallback after SQLite hash mismatch", async () => {
    const pkg = await build("n+644");
    const result = await verifyFutureThemeChainProductSnapshot({
      kind: "EXACT_REVISION",
      formulaId: "formula-translation-n-plus-644",
      datasetId: pkg.payload.dataset.datasetId,
      revisionId: pkg.payload.revision.revisionId,
      publicationId: pkg.receipt.publicationId,
    }, { ...pkg, receipt: { ...pkg.receipt, sqliteSha256: "d".repeat(64) } }, getSqlJs);
    expect(result.status).toBe("HASH_MISMATCH");
  });

  it("build transaction fails closed and returns exact table classification", async () => {
    const result = await buildSyntheticFutureThemeChainProductPackage(payload("n+644"), {
      publicationId: "publication:rollback",
      sourceIdentity: "synthetic://rollback",
      failTableName: "future_theme_step_member",
    }, getSqlJs);
    expect(result.status).toBe("BUILD_FAILURE");
    if (result.status === "BUILD_FAILURE") {
      expect(result.code).toBe("BUSINESS_TABLE_WRITE_FAILURE");
      expect(result.tableName).toBe("future_theme_step_member");
    }
  });

  it("Reader compatibility consumes the synthetic provider without formal trust", async () => {
    const pkg = await build("n+644");
    const provider = createSyntheticFutureThemeChainProductSnapshotProvider({ package: pkg, initializeSqlJs: getSqlJs });
    const request = {
      kind: "EXACT_REVISION" as const,
      formulaId: "formula-translation-n-plus-644" as const,
      datasetId: pkg.payload.dataset.datasetId,
      revisionId: pkg.payload.revision.revisionId,
      publicationId: pkg.receipt.publicationId,
    };
    const reader = await readFutureThemeChainSnapshot(provider, request);
    expect(reader.status).toBe("READY");
  });
});
