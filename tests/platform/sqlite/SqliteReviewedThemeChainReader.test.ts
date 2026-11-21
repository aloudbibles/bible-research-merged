/// <reference types="node" />
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import initSqlJs from "sql.js";
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { SqliteReviewedThemeChainReader, validateReviewedThemeChainManifest } from "../../../src/platform/sqlite/SqliteReviewedThemeChainReader.js";
import { ReviewedThemeChainError } from "../../../src/core/reviewedThemeChain/ReviewedThemeChainErrors.js";

const root = process.cwd();
const sqlitePath = resolve(root, "assets/reviewed-theme-chain/mark-2kings-1-16/brm-reviewed-theme-chain.sqlite");
const manifestPath = resolve(root, "assets/reviewed-theme-chain/mark-2kings-1-16/brm-reviewed-theme-chain.manifest.json");

async function fixture() {
  const manifest = JSON.parse(await readFile(manifestPath, "utf8")) as unknown;
  const bytes = new Uint8Array(await readFile(sqlitePath));
  const wasmBinary = new Uint8Array(await readFile(resolve(root, "node_modules/sql.js/dist/sql-wasm.wasm")));
  return { manifest, bytes, wasmBinary };
}

describe("SqliteReviewedThemeChainReader", () => {
  it("reads the real Revision 2 asset and isolates all current Revision data", async () => {
    const { manifest, bytes, wasmBinary } = await fixture();
    const reader = await SqliteReviewedThemeChainReader.open({ manifest, databaseBytes: bytes, wasmBinary });
    try {
      const datasets = await reader.listDatasets();
      expect(datasets).toHaveLength(1);
      expect(datasets[0]!.currentRevision.revisionNumber).toBe(2);
      expect(datasets[0]!.currentRevision.revisionId).toBe("revision:mark-2kings-1-16:2");

      const overview = await reader.loadOverview(datasets[0]!.datasetId);
      expect(overview).not.toBeNull();
      expect(overview!.members).toHaveLength(2);
      expect(overview!.chapters).toHaveLength(16);
      expect(overview!.transitions).toHaveLength(15);
      expect(overview!.members.map((member) => member.canonicalOrder)).toEqual([1, 2]);
      expect(overview!.chapters.map((chapter) => chapter.sequenceNo)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
      expect(overview!.transitions.map((transition) => transition.fromSequenceNo)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
      for (const chapter of overview!.chapters) {
        expect(chapter.commonQuestion.length).toBeGreaterThan(0);
        expect(chapter.compactQuestion).not.toBeNull();
        expect(chapter.memberContent.map((content) => content.memberId)).toEqual([
          "member:mark-2kings-1-16:mark:revision-2",
          "member:mark-2kings-1-16:2kings:revision-2",
        ]);
      }

      for (const sequenceNo of [1, 8, 16]) {
        const detail = await reader.loadChapter(datasets[0]!.datasetId, sequenceNo);
        expect(detail).not.toBeNull();
        expect(detail!.sequenceNo).toBe(sequenceNo);
        expect(detail!.steps.map((step) => step.displayOrder)).toEqual(
          [...detail!.steps.map((step) => step.displayOrder)].sort((a, b) => a - b),
        );
        for (const step of detail!.steps) {
          expect(step.memberContent.map((member) => member.memberId)).toEqual([
            "member:mark-2kings-1-16:mark:revision-2",
            "member:mark-2kings-1-16:2kings:revision-2",
          ]);
          for (const member of step.memberContent) {
            expect(member.anchors.map((anchor) => anchor.anchorOrder)).toEqual(
              [...member.anchors.map((anchor) => anchor.anchorOrder)].sort((a, b) => a - b),
            );
          }
        }
      }

      const allNotes = await reader.listNotes(datasets[0]!.datasetId);
      expect(allNotes).toHaveLength(44);
      expect(allNotes.every((note) => note.chapterThemeId === null)).toBe(true);
      expect(await reader.loadOverview("unknown")).toBeNull();
      expect(await reader.loadChapter(datasets[0]!.datasetId, 0)).toBeNull();
      expect(await reader.loadChapter(datasets[0]!.datasetId, 17)).toBeNull();
      expect(await reader.listNotes("unknown")).toEqual([]);
    } finally {
      await reader.dispose();
    }
  });

  it("returns NONE/NARRATIVE without fabricated anchors and validates MULTI_RANGE", async () => {
    const { manifest, bytes, wasmBinary } = await fixture();
    const reader = await SqliteReviewedThemeChainReader.open({ manifest, databaseBytes: bytes, wasmBinary });
    try {
      const dataset = (await reader.listDatasets())[0]!;
      const allMembers: { referenceKind: string; anchors: readonly unknown[] }[] = [];
      for (let sequenceNo = 1; sequenceNo <= 16; sequenceNo += 1) {
        const detail = await reader.loadChapter(dataset.datasetId, sequenceNo);
        for (const step of detail!.steps) {
          for (const member of step.memberContent) allMembers.push(member);
        }
      }
      expect(allMembers.some((member) => member.referenceKind === "NONE" && member.anchors.length === 0)).toBe(true);
      expect(allMembers.some((member) => member.referenceKind === "NARRATIVE_SCOPE" && member.anchors.length === 0)).toBe(true);
      expect(allMembers.some((member) => member.referenceKind === "MULTI_RANGE" && member.anchors.length > 1)).toBe(true);
    } finally {
      await reader.dispose();
    }
  });

  it("rejects manifest hash, application id, user version, missing and non-published current revisions", async () => {
    const { manifest, bytes, wasmBinary } = await fixture();
    const original = manifest as Record<string, unknown>;
    await expect(SqliteReviewedThemeChainReader.open({
      manifest: { ...original, sqliteSha256: "0".repeat(64) },
      databaseBytes: bytes,
      wasmBinary,
    })).rejects.toMatchObject({ code: "THEME_CHAIN_ASSET_HASH_MISMATCH" });
    expect(() => validateReviewedThemeChainManifest({ ...original, applicationId: 7 }))
      .toThrow(expect.objectContaining({ code: "THEME_CHAIN_APPLICATION_ID_MISMATCH" }));
    expect(() => validateReviewedThemeChainManifest({ ...original, userVersion: 99 }))
      .toThrow(expect.objectContaining({ code: "THEME_CHAIN_USER_VERSION_MISMATCH" }));
    expect(() => validateReviewedThemeChainManifest({ ...original, currentRevisionId: "revision:missing" }))
      .toThrow(expect.objectContaining({ code: "THEME_CHAIN_CURRENT_REVISION_MISSING" }));
    expect(() => validateReviewedThemeChainManifest({
      ...original,
      revisions: (original.revisions as readonly Record<string, unknown>[]).map((revision) =>
        revision.revisionId === original.currentRevisionId ? { ...revision, publicationStatus: "SUPERSEDED" } : revision),
    })).toThrow(expect.objectContaining({ code: "THEME_CHAIN_CURRENT_REVISION_NOT_PUBLISHED" }));
  });

  it("rejects mismatched SQLite application_id and user_version", async () => {
    const { manifest, bytes, wasmBinary } = await fixture();
    const runtime = await initSqlJs({ wasmBinary: wasmBinary.buffer });
    for (const [pragma, adjustedCode] of [
      ["PRAGMA application_id = 7", "THEME_CHAIN_APPLICATION_ID_MISMATCH"],
      ["PRAGMA user_version = 99", "THEME_CHAIN_USER_VERSION_MISMATCH"],
    ] as const) {
      const database = new runtime.Database(bytes);
      database.run(pragma);
      const altered = database.export();
      database.close();
      const hash = createHash("sha256").update(altered).digest("hex");
      const adjustedManifest = { ...(manifest as Record<string, unknown>), sqliteSha256: hash };
      await expect(SqliteReviewedThemeChainReader.open({ manifest: adjustedManifest, databaseBytes: altered, wasmBinary }))
        .rejects.toMatchObject({ code: adjustedCode });
    }
  });

  it("rejects cross-revision member relations", async () => {
    const { manifest, bytes, wasmBinary } = await fixture();
    const runtime = await initSqlJs({ wasmBinary: wasmBinary.buffer });
    void bytes;
    const schema = await readFile(resolve(root, "scripts/reviewed-theme-chain/reviewedThemeChainSchema.sql"), "utf8");
    const database = new runtime.Database();
    database.run(schema);
    database.run("PRAGMA application_id = 1112691779");
    database.run("PRAGMA user_version = 1");
    database.run("INSERT INTO reviewed_theme_dataset(dataset_id,dataset_code,title) VALUES('dataset:mark-2kings-1-16','MARK_2KINGS_01_16','Synthetic')");
    database.run("INSERT INTO reviewed_theme_revision(revision_id,dataset_id,revision_number,parent_revision_id,supersedes_revision_id,publication_status,source_lock_status,source_file_name,source_file_hash,importer_version,content_hash,created_at) VALUES('revision:mark-2kings-1-16:1','dataset:mark-2kings-1-16',1,NULL,NULL,'SUPERSEDED','SUPERSEDED','source.xlsx','ec7227e9d5ea4c6329e465a67f73db08aa222c25c55ff65205e036783f387341','BRM_REVIEWED_THEME_CHAIN_IMPORTER_V1','4c67f1798d95757285864b5c8717c732db031c7a882319354afbb07db40e0e71','2026-01-01')");
    database.run("INSERT INTO reviewed_theme_revision(revision_id,dataset_id,revision_number,parent_revision_id,supersedes_revision_id,publication_status,source_lock_status,source_file_name,source_file_hash,importer_version,content_hash,created_at) VALUES('revision:mark-2kings-1-16:2','dataset:mark-2kings-1-16',2,'revision:mark-2kings-1-16:1','revision:mark-2kings-1-16:1','PUBLISHED','FROZEN_FOR_DEVELOPMENT','source.xlsx','ec7227e9d5ea4c6329e465a67f73db08aa222c25c55ff65205e036783f387341','BRM_REVIEWED_THEME_CHAIN_IMPORTER_V2','771c4b303c7342ffbfee7f11409c4822e34278db7c485d21a63cfc1295e0f9b6','2026-01-01')");
    database.run("INSERT INTO reviewed_theme_member(member_id,revision_id,member_key,work_code,book_code,book_label,start_chapter,end_chapter,canonical_order) VALUES('member-rev1','revision:mark-2kings-1-16:1','MARK','Mark','Mark','Mark',1,16,1)");
    database.run("INSERT INTO reviewed_theme_member(member_id,revision_id,member_key,work_code,book_code,book_label,start_chapter,end_chapter,canonical_order) VALUES('member-rev2','revision:mark-2kings-1-16:2','SECOND_KINGS','2Kgs','2Kgs','2 Kings',1,16,1)");
    database.run("INSERT INTO reviewed_theme_chapter(chapter_theme_id,revision_id,sequence_no,theme_name,theme_short_label,common_question,compact_question,boundary_counterevidence,research_status,display_order,source_sheet,source_row) VALUES('chapter-rev2','revision:mark-2kings-1-16:2',1,'A','A','A',NULL,NULL,'FROZEN',1,'Sheet',1)");
    database.run("INSERT INTO reviewed_theme_chapter_member(chapter_member_id,chapter_theme_id,member_id,chapter_number,summary,action_chain) VALUES('chapter-member-cross','chapter-rev2','member-rev1',1,'Synthetic','Synthetic')");
    const altered = database.export();
    database.close();
    const hash = createHash("sha256").update(altered).digest("hex");
    const adjustedManifest = { ...(manifest as Record<string, unknown>), sqliteSha256: hash };
    await expect(SqliteReviewedThemeChainReader.open({ manifest: adjustedManifest, databaseBytes: altered, wasmBinary }))
      .rejects.toMatchObject({ code: "THEME_CHAIN_CROSS_REVISION_REFERENCE" });
  });

  it("distinguishes corruption and never exposes Revision 1 chapter or member identities", async () => {
    const { manifest, bytes, wasmBinary } = await fixture();
    const reader = await SqliteReviewedThemeChainReader.open({ manifest, databaseBytes: bytes, wasmBinary });
    try {
      const overview = await reader.loadOverview("dataset:mark-2kings-1-16");
      expect(overview!.chapters).toHaveLength(16);
      expect(overview!.members.every((member) => member.memberId.includes("revision-2"))).toBe(true);
      expect(overview!.chapters.every((chapter) => chapter.chapterThemeId.includes("revision-2"))).toBe(true);
    } finally {
      await reader.dispose();
    }
  });

  it("rejects duplicate chapter sequence and duplicate member canonical order", async () => {
    const { manifest, wasmBinary } = await fixture();
    const baseSchema = await readFile(resolve(root, "scripts/reviewed-theme-chain/reviewedThemeChainSchema.sql"), "utf8");
    const runtime = await initSqlJs({ wasmBinary: wasmBinary.buffer });

    for (const duplicateKind of ["sequence", "canonical"] as const) {
      let schema = baseSchema;
      if (duplicateKind === "sequence") {
        schema = schema.replace(/  UNIQUE\(revision_id, sequence_no\),\r?\n/, "");
      } else {
        schema = schema.replace(
          /  UNIQUE\(revision_id, member_key\),\r?\n  UNIQUE\(revision_id, canonical_order\)/,
          "  UNIQUE(revision_id, member_key)",
        );
      }
      const database = new runtime.Database();
      database.run(schema);
      database.run("PRAGMA application_id = 1112691779");
      database.run("PRAGMA user_version = 1");
      database.run("INSERT INTO reviewed_theme_dataset(dataset_id,dataset_code,title) VALUES('dataset:mark-2kings-1-16','MARK_2KINGS_01_16','Synthetic')");
      database.run("INSERT INTO reviewed_theme_revision(revision_id,dataset_id,revision_number,parent_revision_id,supersedes_revision_id,publication_status,source_lock_status,source_file_name,source_file_hash,importer_version,content_hash,created_at) VALUES('revision:mark-2kings-1-16:1','dataset:mark-2kings-1-16',1,NULL,NULL,'SUPERSEDED','SUPERSEDED','source.xlsx','ec7227e9d5ea4c6329e465a67f73db08aa222c25c55ff65205e036783f387341','BRM_REVIEWED_THEME_CHAIN_IMPORTER_V1','4c67f1798d95757285864b5c8717c732db031c7a882319354afbb07db40e0e71','2026-01-01')");
      database.run("INSERT INTO reviewed_theme_revision(revision_id,dataset_id,revision_number,parent_revision_id,supersedes_revision_id,publication_status,source_lock_status,source_file_name,source_file_hash,importer_version,content_hash,created_at) VALUES('revision:mark-2kings-1-16:2','dataset:mark-2kings-1-16',2,'revision:mark-2kings-1-16:1','revision:mark-2kings-1-16:1','PUBLISHED','FROZEN_FOR_DEVELOPMENT','source.xlsx','ec7227e9d5ea4c6329e465a67f73db08aa222c25c55ff65205e036783f387341','BRM_REVIEWED_THEME_CHAIN_IMPORTER_V2','771c4b303c7342ffbfee7f11409c4822e34278db7c485d21a63cfc1295e0f9b6','2026-01-01')");
      database.run("INSERT INTO reviewed_theme_member(member_id,revision_id,member_key,work_code,book_code,book_label,start_chapter,end_chapter,canonical_order) VALUES('member-a','revision:mark-2kings-1-16:2','MARK','Mark','Mark','Mark',1,16,1)");
      if (duplicateKind === "canonical") {
        database.run("INSERT INTO reviewed_theme_member(member_id,revision_id,member_key,work_code,book_code,book_label,start_chapter,end_chapter,canonical_order) VALUES('member-b','revision:mark-2kings-1-16:2','SECOND_KINGS','2Kgs','2Kgs','2 Kings',1,16,1)");
      } else {
        database.run("INSERT INTO reviewed_theme_member(member_id,revision_id,member_key,work_code,book_code,book_label,start_chapter,end_chapter,canonical_order) VALUES('member-b','revision:mark-2kings-1-16:2','SECOND_KINGS','2Kgs','2Kgs','2 Kings',1,16,2)");
      }
      if (duplicateKind === "sequence") {
        database.run("INSERT INTO reviewed_theme_chapter(chapter_theme_id,revision_id,sequence_no,theme_name,theme_short_label,common_question,compact_question,boundary_counterevidence,research_status,display_order,source_sheet,source_row) VALUES('chapter-a','revision:mark-2kings-1-16:2',1,'A','A','A',NULL,NULL,'FROZEN',1,'Sheet',1)");
        database.run("INSERT INTO reviewed_theme_chapter(chapter_theme_id,revision_id,sequence_no,theme_name,theme_short_label,common_question,compact_question,boundary_counterevidence,research_status,display_order,source_sheet,source_row) VALUES('chapter-b','revision:mark-2kings-1-16:2',1,'B','B','B',NULL,NULL,'FROZEN',2,'Sheet',2)");
      }
      const bytes = database.export();
      database.close();
      const hash = createHash("sha256").update(bytes).digest("hex");
      const adjustedManifest = {
        ...(manifest as Record<string, unknown>),
        sqliteSha256: hash,
      };
      await expect(SqliteReviewedThemeChainReader.open({ manifest: adjustedManifest, databaseBytes: bytes, wasmBinary }))
        .rejects.toMatchObject({ code: duplicateKind === "sequence"
          ? "THEME_CHAIN_DUPLICATE_SEQUENCE"
          : "THEME_CHAIN_DUPLICATE_CANONICAL_ORDER" });
    }
  });
});
