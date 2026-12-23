import type { Database, SqlJsStatic, SqlValue } from "sql.js";
import type { FutureThemeChainInputV1 } from "../../core/futureThemeChain/FutureThemeChainInputV1.js";
import {
  normalizeFutureThemeChainInputV1,
  validateFutureThemeChainInputV1,
  serializeCanonicalFutureThemeChainInputV1,
} from "../../core/futureThemeChain/index.js";
import {
  FUTURE_THEME_CHAIN_PRODUCT_APPLICATION_ID,
  FUTURE_THEME_CHAIN_PRODUCT_SCHEMA_SQL,
  FUTURE_THEME_CHAIN_PRODUCT_SCHEMA_VERSION,
  FUTURE_THEME_CHAIN_PRODUCT_USER_VERSION,
} from "../../core/futureThemeChainProductSchema/index.js";
import {
  FUTURE_THEME_CHAIN_SYNTHETIC_EVIDENCE_METHOD_V1,
  FUTURE_THEME_CHAIN_SYNTHETIC_ISSUER_IDENTITY,
  type FutureThemeChainProductManifestV1,
  type FutureThemeChainPublicationReceiptV1,
} from "../../core/futureThemeChainPublicationReceipt/index.js";
import { validateFutureThemeChainPublicationReceiptV1 } from "../../core/futureThemeChainPublicationReceipt/index.js";
import { WebCryptoSha256Provider } from "../crypto/WebCryptoSha256Provider.js";
import type {
  FutureThemeChainProductBuildOptions,
  FutureThemeChainProductBuildResult,
  FutureThemeChainSyntheticProductPackage,
} from "./FutureThemeChainProductSnapshotTypes.js";

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (!isObject(value)) return value;
  const copy: Record<string, unknown> = {};
  for (const key of Object.keys(value).sort()) copy[key] = canonicalize(value[key]);
  return copy;
}

function jsonText(value: unknown): string {
  return JSON.stringify(canonicalize(value));
}

function specific(value: unknown): string | null {
  if (!isObject(value)) return null;
  return JSON.stringify(canonicalize(value));
}

function run(database: Database, sql: string, values: readonly SqlValue[] = []): void {
  database.run(sql, [...values]);
}

function failTable(options: FutureThemeChainProductBuildOptions, tableName: string): void {
  if (options.failTableName === tableName) {
    throw new Error(`SIMULATED_BUSINESS_TABLE_WRITE_FAILURE:${tableName}`);
  }
}

export async function buildSyntheticFutureThemeChainProductPackage(
  input: unknown,
  options: FutureThemeChainProductBuildOptions,
  initializeSqlJs: () => Promise<SqlJsStatic>,
): Promise<FutureThemeChainProductBuildResult> {
  if (!isNonEmpty(options.publicationId) || !isNonEmpty(options.sourceIdentity)) {
    return { status: "BUILD_FAILURE", code: "INVALID_INPUT", message: "publicationId and sourceIdentity must be non-empty." };
  }

  const validation = validateFutureThemeChainInputV1(input);
  if (!validation.valid) {
    return { status: "BUILD_FAILURE", code: "INVALID_INPUT", message: "UNIT-C input validation failed." };
  }

  let normalized: FutureThemeChainInputV1;
  try {
    normalized = normalizeFutureThemeChainInputV1(input);
  } catch (caught) {
    return {
      status: "BUILD_FAILURE",
      code: "INVALID_INPUT",
      message: caught instanceof Error ? caught.message : "UNIT-C normalization failed.",
    };
  }

  if (normalized.revision.publicationStatus !== "PUBLISHED") {
    return { status: "BUILD_FAILURE", code: "INVALID_INPUT", message: "Synthetic product input must be PUBLISHED." };
  }

  const expression = normalized.formula.expression;
  const formulaId = expression === "n+644"
    ? "formula-translation-n-plus-644" as const
    : "formula-translation-n-plus-737" as const;
  if ((expression === "n+644" && formulaId !== "formula-translation-n-plus-644") ||
      (expression === "n+737" && formulaId !== "formula-translation-n-plus-737")) {
    return { status: "BUILD_FAILURE", code: "INVALID_INPUT", message: "Formula expression and identity conflict." };
  }

  const sha = new WebCryptoSha256Provider();
  let preparedContentSha256: string;
  try {
    preparedContentSha256 = await sha.digest(new TextEncoder().encode(
      serializeCanonicalFutureThemeChainInputV1(normalized),
    ));
  } catch {
    return { status: "BUILD_FAILURE", code: "SQLITE_BUILD_FAILURE", message: "Prepared content SHA-256 unavailable." };
  }

  let sqlJs: SqlJsStatic;
  try {
    sqlJs = await initializeSqlJs();
  } catch {
    return { status: "BUILD_FAILURE", code: "SQLITE_BUILD_FAILURE", message: "SQL.js initialization failed." };
  }

  const database = new sqlJs.Database();
  let sqliteBytes: Uint8Array;
  try {
    database.run("PRAGMA foreign_keys = ON;");
    database.run(FUTURE_THEME_CHAIN_PRODUCT_SCHEMA_SQL);
    database.run(`PRAGMA application_id = ${FUTURE_THEME_CHAIN_PRODUCT_APPLICATION_ID};`);
    database.run(`PRAGMA user_version = ${FUTURE_THEME_CHAIN_PRODUCT_USER_VERSION};`);
    database.run("BEGIN;");

    failTable(options, "future_theme_formula");
    run(database,
      "INSERT INTO future_theme_formula(formula_id,expression,title,summary,formula_specific_json,expression_specific_json) VALUES(?,?,?,?,?,?)",
      [
        formulaId,
        expression,
        normalized.formula.title ?? null,
        normalized.formula.summary ?? null,
        specific(normalized.formula.formulaSpecific),
        specific(expression === "n+644" ? normalized.nPlus644 : normalized.nPlus737),
      ]);

    failTable(options, "future_theme_dataset");
    run(database,
      "INSERT INTO future_theme_dataset(dataset_id,formula_id,dataset_code,title,dataset_specific_json) VALUES(?,?,?,?,?)",
      [
        normalized.dataset.datasetId,
        formulaId,
        normalized.dataset.datasetCode,
        normalized.dataset.title,
        specific(normalized.dataset.datasetSpecific),
      ]);

    failTable(options, "future_theme_revision");
    for (const revision of normalized.revisions ?? [normalized.revision]) {
      run(database,
        "INSERT INTO future_theme_revision(revision_id,dataset_id,revision_number,parent_revision_id,supersedes_revision_id,publication_status,change_summary,revision_specific_json) VALUES(?,?,?,?,?,?,?,?)",
        [
          revision.revisionId,
          normalized.dataset.datasetId,
          revision.revisionNumber,
          revision.parentRevisionId,
          revision.supersedesRevisionId,
          revision.publicationStatus ?? "PUBLISHED",
          revision.changeSummary ?? null,
          specific(revision.revisionSpecific),
        ]);
    }

    failTable(options, "future_theme_member");
    for (const member of normalized.members) {
      run(database,
        "INSERT INTO future_theme_member(member_id,revision_id,parent_dataset_id,member_key,work_code,book_code,book_label,start_chapter,end_chapter,canonical_order,member_specific_json) VALUES(?,?,?,?,?,?,?,?,?,?,?)",
        [
          member.memberId,
          normalized.revision.revisionId,
          member.parentDatasetId,
          member.memberKey,
          member.workCode,
          member.bookCode,
          member.bookLabel,
          member.startChapter,
          member.endChapter,
          member.canonicalOrder,
          specific(member.memberSpecific),
        ]);
    }

    failTable(options, "future_theme_chapter");
    for (const chapter of normalized.chapters) {
      run(database,
        "INSERT INTO future_theme_chapter(chapter_theme_id,revision_id,sequence_no,parent_chapter_theme_id,theme_name,theme_short_label,common_question,compact_question,boundary_counterevidence,research_status,research_confidence,display_order,chapter_specific_json) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
        [
          chapter.chapterThemeId,
          normalized.revision.revisionId,
          chapter.sequenceNo,
          chapter.parentChapterThemeId,
          chapter.themeName,
          chapter.themeShortLabel,
          chapter.commonQuestion,
          chapter.compactQuestion,
          chapter.boundaryCounterevidence,
          chapter.researchStatus,
          chapter.researchConfidence,
          chapter.displayOrder,
          specific(chapter.chapterSpecific),
        ]);
    }

    failTable(options, "future_theme_chapter_member");
    for (const chapterMember of normalized.chapterMembers ?? []) {
      run(database,
        "INSERT INTO future_theme_chapter_member(chapter_member_id,revision_id,chapter_theme_id,member_id,chapter_number,summary,action_chain,member_specific_json) VALUES(?,?,?,?,?,?,?,?)",
        [
          chapterMember.chapterMemberId,
          normalized.revision.revisionId,
          chapterMember.chapterThemeId,
          chapterMember.memberId,
          chapterMember.chapterNumber,
          chapterMember.summary,
          chapterMember.actionChain,
          specific(chapterMember.memberSpecific),
        ]);
    }

    failTable(options, "future_theme_step");
    for (const step of normalized.steps ?? []) {
      run(database,
        "INSERT INTO future_theme_step(theme_step_id,revision_id,chapter_theme_id,step_no,focus,correspondence,display_order,step_specific_json) VALUES(?,?,?,?,?,?,?,?)",
        [
          step.themeStepId,
          normalized.revision.revisionId,
          step.chapterThemeId,
          step.stepNo,
          step.focus,
          step.correspondence,
          step.displayOrder,
          specific(step.stepSpecific),
        ]);
    }

    failTable(options, "future_theme_step_member");
    for (const stepMember of normalized.stepMembers ?? []) {
      run(database,
        "INSERT INTO future_theme_step_member(step_member_id,revision_id,theme_step_id,member_id,source_reference,observation,reference_kind,member_specific_json) VALUES(?,?,?,?,?,?,?,?)",
        [
          stepMember.stepMemberId,
          normalized.revision.revisionId,
          stepMember.stepThemeId,
          stepMember.memberId,
          stepMember.sourceReference,
          stepMember.observation,
          stepMember.referenceKind,
          specific(stepMember.memberSpecific),
        ]);
    }

    failTable(options, "future_theme_anchor");
    for (const anchor of normalized.anchors ?? []) {
      run(database,
        "INSERT INTO future_theme_anchor(anchor_id,revision_id,step_member_id,anchor_order,work_code,book_code,start_chapter,start_verse,end_chapter,end_verse,source_reference,anchor_specific_json) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
        [
          anchor.anchorId,
          normalized.revision.revisionId,
          anchor.parentStepMemberId,
          anchor.anchorOrder,
          anchor.workCode,
          anchor.bookCode,
          anchor.startChapter,
          anchor.startVerse,
          anchor.endChapter,
          anchor.endVerse,
          anchor.sourceReference,
          specific(anchor.anchorSpecific),
        ]);
    }
    if ((normalized.anchors ?? []).length === 0) {
      for (const stepMember of normalized.stepMembers ?? []) {
        for (const anchor of stepMember.anchors ?? []) {
          run(database,
            "INSERT INTO future_theme_anchor(anchor_id,revision_id,step_member_id,anchor_order,work_code,book_code,start_chapter,start_verse,end_chapter,end_verse,source_reference,anchor_specific_json) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
            [
              anchor.anchorId,
              normalized.revision.revisionId,
              anchor.parentStepMemberId,
              anchor.anchorOrder,
              anchor.workCode,
              anchor.bookCode,
              anchor.startChapter,
              anchor.startVerse,
              anchor.endChapter,
              anchor.endVerse,
              anchor.sourceReference,
              specific(anchor.anchorSpecific),
            ]);
        }
      }
    }

    failTable(options, "future_theme_transition");
    for (const transition of normalized.transitions ?? []) {
      run(database,
        "INSERT INTO future_theme_transition(transition_id,revision_id,from_chapter_theme_id,to_chapter_theme_id,transition_label,explanation,strength_label,transition_specific_json) VALUES(?,?,?,?,?,?,?,?)",
        [
          transition.transitionId,
          normalized.revision.revisionId,
          transition.fromChapterThemeId,
          transition.toChapterThemeId,
          transition.transitionLabel,
          transition.explanation,
          transition.strengthLabel,
          specific(transition.transitionSpecific),
        ]);
    }

    failTable(options, "future_theme_note");
    for (const note of normalized.notes ?? []) {
      run(database,
        "INSERT INTO future_theme_note(note_id,revision_id,chapter_theme_id,note_type,title,content,display_order,note_specific_json) VALUES(?,?,?,?,?,?,?,?)",
        [
          note.noteId,
          normalized.revision.revisionId,
          note.chapterThemeId,
          note.noteType,
          note.title,
          note.content,
          note.displayOrder,
          specific(note.noteSpecific),
        ]);
    }

    failTable(options, "future_theme_package_metadata");
    const metadata: ReadonlyArray<readonly [string, string]> = [
      ["format", "BRMFutureThemeChainProductSQLite"],
      ["schemaVersion", String(FUTURE_THEME_CHAIN_PRODUCT_SCHEMA_VERSION)],
      ["applicationId", String(FUTURE_THEME_CHAIN_PRODUCT_APPLICATION_ID)],
      ["userVersion", String(FUTURE_THEME_CHAIN_PRODUCT_USER_VERSION)],
      ["publicationId", options.publicationId],
      ["formulaId", formulaId],
      ["datasetId", normalized.dataset.datasetId],
      ["revisionId", normalized.revision.revisionId],
      ["revisionNumber", String(normalized.revision.revisionNumber)],
      ["sourceIdentity", options.sourceIdentity],
      ["preparedContentSha256", preparedContentSha256],
      ["publicationStatus", "PUBLISHED"],
    ];
    for (const [key, value] of metadata) {
      run(database, "INSERT INTO future_theme_package_metadata(key,value) VALUES(?,?)", [key, value]);
    }

    database.run("COMMIT;");
    sqliteBytes = database.export();
  } catch (caught) {
    try {
      database.run("ROLLBACK;");
    } catch {
      // The SQL.js database remains disposable; no partial package escapes.
    }
    database.close();
    if (options.failTableName) {
      const match = /^SIMULATED_BUSINESS_TABLE_WRITE_FAILURE:(.+)$/.exec(
        caught instanceof Error ? caught.message : "",
      );
      if (match) {
        return {
          status: "BUILD_FAILURE",
          code: "BUSINESS_TABLE_WRITE_FAILURE",
          message: `Synthetic package write failed at ${match[1]}.`,
          tableName: match[1],
        };
      }
    }
    return {
      status: "BUILD_FAILURE",
      code: "SQLITE_BUILD_FAILURE",
      message: caught instanceof Error ? caught.message : "SQLite package build failed.",
    };
  }

  database.close();

  let sqliteSha256: string;
  try {
    sqliteSha256 = await sha.digest(sqliteBytes);
  } catch {
    return { status: "BUILD_FAILURE", code: "SQLITE_BUILD_FAILURE", message: "SQLite SHA-256 unavailable." };
  }

  const publishedAt = options.publishedAt ?? "1970-01-01T00:00:00.000Z";
  const manifest: FutureThemeChainProductManifestV1 = Object.freeze({
    manifestFormat: "BRMFutureThemeChainProductManifest",
    manifestVersion: 1,
    publicationId: options.publicationId,
    formulaId,
    datasetId: normalized.dataset.datasetId,
    revisionId: normalized.revision.revisionId,
    revisionNumber: normalized.revision.revisionNumber,
    parentRevisionId: normalized.revision.parentRevisionId,
    supersedesRevisionId: normalized.revision.supersedesRevisionId,
    sourceIdentity: options.sourceIdentity,
    preparedContentSha256,
    sqliteSha256,
    sqliteByteLength: sqliteBytes.byteLength,
    schemaVersion: FUTURE_THEME_CHAIN_PRODUCT_SCHEMA_VERSION,
    applicationId: FUTURE_THEME_CHAIN_PRODUCT_APPLICATION_ID,
    userVersion: FUTURE_THEME_CHAIN_PRODUCT_USER_VERSION,
    publicationStatus: "PUBLISHED",
    publishedAt,
  });

  const manifestBytes = new TextEncoder().encode(jsonText(manifest));
  let manifestSha256: string;
  try {
    manifestSha256 = await sha.digest(manifestBytes);
  } catch {
    return { status: "BUILD_FAILURE", code: "SQLITE_BUILD_FAILURE", message: "Manifest SHA-256 unavailable." };
  }

  const receipt: FutureThemeChainPublicationReceiptV1 = Object.freeze({
    receiptFormat: "BRMFutureThemeChainPublicationReceipt",
    receiptVersion: 1,
    receiptId: options.receiptId ?? `receipt:synthetic:${options.publicationId}`,
    issuerIdentity: FUTURE_THEME_CHAIN_SYNTHETIC_ISSUER_IDENTITY,
    publicationId: options.publicationId,
    formulaId,
    datasetId: normalized.dataset.datasetId,
    revisionId: normalized.revision.revisionId,
    revisionNumber: normalized.revision.revisionNumber,
    parentRevisionId: normalized.revision.parentRevisionId,
    supersedesRevisionId: normalized.revision.supersedesRevisionId,
    sourceIdentity: options.sourceIdentity,
    preparedContentSha256,
    manifestSha256,
    sqliteSha256,
    manifestByteLength: manifestBytes.byteLength,
    sqliteByteLength: sqliteBytes.byteLength,
    schemaVersion: FUTURE_THEME_CHAIN_PRODUCT_SCHEMA_VERSION,
    applicationId: FUTURE_THEME_CHAIN_PRODUCT_APPLICATION_ID,
    userVersion: FUTURE_THEME_CHAIN_PRODUCT_USER_VERSION,
    publicationStatus: "PUBLISHED",
    publicationEvidenceMethod: FUTURE_THEME_CHAIN_SYNTHETIC_EVIDENCE_METHOD_V1,
    publishedAt,
  });

  const receiptValidation = validateFutureThemeChainPublicationReceiptV1(receipt);
  if (!receiptValidation.valid) {
    return { status: "BUILD_FAILURE", code: "RECEIPT_VALIDATION_FAILED", message: "Synthetic Receipt validation failed." };
  }

  const pkg: FutureThemeChainSyntheticProductPackage = Object.freeze({
    manifestBytes,
    sqliteBytes,
    manifest,
    receipt,
    payload: normalized,
  });
  return { status: "BUILT", package: pkg };
}
