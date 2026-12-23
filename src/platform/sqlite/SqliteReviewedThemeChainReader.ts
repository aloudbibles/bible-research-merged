import type { Database, SqlJsStatic, SqlValue } from "sql.js";
import { initializeSqlJs } from "./initializeSqlJs.js";
import { WebCryptoSha256Provider } from "../crypto/WebCryptoSha256Provider.js";
import { ReviewedThemeChainError } from "../../core/reviewedThemeChain/ReviewedThemeChainErrors.js";
import type { ReviewedThemeChainErrorCode } from "../../core/reviewedThemeChain/ReviewedThemeChainErrors.js";
import type { ReviewedThemeChainReader } from "../../application/reviewedThemeChain/ReviewedThemeChainReader.js";
import type {
  ReviewedChapterMemberContent,
  ReviewedChapterThemeDetail,
  ReviewedChapterThemeSummary,
  ReviewedThemeAnchor,
  ReviewedThemeChainOverview,
  ReviewedThemeDatasetSummary,
  ReviewedThemeMember,
  ReviewedThemeNote,
  ReviewedThemeRevisionSummary,
  ReviewedThemeStep,
  ReviewedThemeStepMemberContent,
  ReviewedThemeTransition,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";

export interface ReviewedThemeChainManifestRevision {
  readonly revisionId: string;
  readonly revisionNumber: number;
  readonly publicationStatus: "DRAFT" | "PUBLISHED" | "SUPERSEDED";
  readonly sourceLockStatus: "WORKING" | "FROZEN_FOR_DEVELOPMENT" | "SUPERSEDED";
  readonly parentRevisionId: string | null;
  readonly supersedesRevisionId: string | null;
  readonly sourceFileSha256: string;
  readonly sourceProvider: string;
  readonly importerVersion: string;
  readonly preparedContentSha256: string;
}

export interface ReviewedThemeChainManifest {
  readonly assetType: "BRM_REVIEWED_THEME_CHAIN";
  readonly schemaVersion: 3;
  readonly applicationId: number;
  readonly userVersion: 2;
  readonly datasetCode: string;
  readonly revisionNumber: number;
  readonly currentRevisionNumber: number;
  readonly revisionCount: number;
  readonly currentRevisionId: string;
  readonly revisions: readonly ReviewedThemeChainManifestRevision[];
  readonly publicationStatus: "PUBLISHED";
  readonly sourceLockStatus: "FROZEN_FOR_DEVELOPMENT";
  readonly sourceFileSha256: string;
  readonly sourceFileName: string;
  readonly sourceIdentities: readonly {
    readonly sourceFileName: string;
    readonly sourceFileHash: string;
  }[];
  readonly sourceProvider: string;
  readonly preparedContentSha256: string;
  readonly sqliteSha256: string;
  readonly [key: string]: unknown;
}

export interface SqliteReviewedThemeChainReaderOptions {
  readonly manifest: unknown;
  readonly databaseBytes: Uint8Array;
  readonly wasmBinary?: Uint8Array;
}

const APPLICATION_ID = 1112691779;
const USER_VERSION = 2;
const SHA256 = /^[0-9a-f]{64}$/u;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function manifestInvalid(message: string, cause?: unknown): never {
  throw new ReviewedThemeChainError("THEME_CHAIN_MANIFEST_INVALID", message, { cause });
}

function validSourceProvider(value: unknown): value is string {
  return typeof value === "string" && value.trim() === value && value.length > 0 && [...value].length <= 120;
}

function compareSourceIdentity(
  left: { readonly sourceFileName: string; readonly sourceFileHash: string },
  right: { readonly sourceFileName: string; readonly sourceFileHash: string },
): number {
  if (left.sourceFileName < right.sourceFileName) return -1;
  if (left.sourceFileName > right.sourceFileName) return 1;
  if (left.sourceFileHash < right.sourceFileHash) return -1;
  if (left.sourceFileHash > right.sourceFileHash) return 1;
  return 0;
}

function sourceIdentityError(code: ReviewedThemeChainErrorCode, message: string, details?: Record<string, unknown>): never {
  throw new ReviewedThemeChainError(code, message, details);
}

function isNormalizedSourceFileName(value: unknown): value is string {
  return typeof value === "string" &&
    value.trim().length > 0 &&
    value === value.trim() &&
    !value.includes("/") &&
    !value.includes("\\") &&
    !/^[A-Za-z]:/.test(value);
}

export function validateReviewedThemeChainSourceIdentities(
  value: unknown,
): readonly { readonly sourceFileName: string; readonly sourceFileHash: string }[] {
  if (!Array.isArray(value) || value.length === 0) {
    sourceIdentityError("MANIFEST_SOURCE_IDENTITIES_REQUIRED", "sourceIdentities must be a non-empty array.");
  }
  const hashByFileName = new Map<string, string>();
  const fileNameByHash = new Map<string, string>();
  const unique = new Map<string, { readonly sourceFileName: string; readonly sourceFileHash: string }>();
  for (const entry of value) {
    if (!isObject(entry) ||
      !isNormalizedSourceFileName(entry.sourceFileName) ||
      typeof entry.sourceFileHash !== "string" ||
      !SHA256.test(entry.sourceFileHash)) {
      sourceIdentityError("MANIFEST_SOURCE_IDENTITY_INVALID", "A source identity is invalid.");
    }
    const sourceFileName = entry.sourceFileName;
    const sourceFileHash = entry.sourceFileHash;
    const priorHash = hashByFileName.get(sourceFileName);
    if (priorHash !== undefined && priorHash !== sourceFileHash) {
      sourceIdentityError("MANIFEST_SOURCE_FILENAME_CONFLICT", "The same source filename has different hashes.", {
        sourceFileName,
        firstHash: priorHash,
        secondHash: sourceFileHash,
      });
    }
    const priorFileName = fileNameByHash.get(sourceFileHash);
    if (priorFileName !== undefined && priorFileName !== sourceFileName) {
      sourceIdentityError("MANIFEST_SOURCE_HASH_ALIAS_CONFLICT", "The same source hash has different filenames.", {
        sourceFileHash,
        firstFileName: priorFileName,
        secondFileName: sourceFileName,
      });
    }
    hashByFileName.set(sourceFileName, sourceFileHash);
    fileNameByHash.set(sourceFileHash, sourceFileName);
    unique.set(`${sourceFileName}\u0000${sourceFileHash}`, { sourceFileName, sourceFileHash });
  }
  const normalized = [...unique.values()].sort(compareSourceIdentity);
  if (normalized.length !== value.length) {
    sourceIdentityError("MANIFEST_SOURCE_IDENTITIES_NOT_CANONICAL", "sourceIdentities must not contain duplicate items.");
  }
  for (let index = 0; index < normalized.length; index += 1) {
    const current = value[index];
    if (!isObject(current) ||
      current.sourceFileName !== normalized[index].sourceFileName ||
      current.sourceFileHash !== normalized[index].sourceFileHash) {
      sourceIdentityError("MANIFEST_SOURCE_IDENTITIES_NOT_CANONICAL", "sourceIdentities must use canonical source order.");
    }
  }
  return normalized;
}

export function validateReviewedThemeChainManifest(value: unknown): ReviewedThemeChainManifest {
  if (!isObject(value)) manifestInvalid("Manifest must be a JSON object.");
  if (value.assetType !== "BRM_REVIEWED_THEME_CHAIN") manifestInvalid("assetType must be BRM_REVIEWED_THEME_CHAIN.");
  if (value.schemaVersion !== 3) manifestInvalid("schemaVersion must be 3.");
  if (value.applicationId !== APPLICATION_ID) {
    throw new ReviewedThemeChainError("THEME_CHAIN_APPLICATION_ID_MISMATCH", "Manifest applicationId must be 1112691779.");
  }
  if (value.userVersion !== USER_VERSION) {
    throw new ReviewedThemeChainError("THEME_CHAIN_USER_VERSION_MISMATCH", "Manifest userVersion must be 2.");
  }
  if (typeof value.datasetCode !== "string" || value.datasetCode.length === 0) manifestInvalid("datasetCode is invalid.");
  if (typeof value.currentRevisionId !== "string" || value.currentRevisionId.length === 0) manifestInvalid("currentRevisionId is invalid.");
  if (!Number.isSafeInteger(value.revisionCount) || (value.revisionCount as number) < 1) manifestInvalid("revisionCount is invalid.");
  if (!Number.isSafeInteger(value.currentRevisionNumber) || (value.currentRevisionNumber as number) < 1) manifestInvalid("currentRevisionNumber is invalid.");
  if (!Array.isArray(value.revisions)) manifestInvalid("revisions must be an array.");
  if (value.revisions.length !== value.revisionCount) manifestInvalid("revisionCount must equal revisions.length.");
  if (value.publicationStatus !== "PUBLISHED") manifestInvalid("publicationStatus must be PUBLISHED.");
  if (value.sourceLockStatus !== "FROZEN_FOR_DEVELOPMENT") manifestInvalid("sourceLockStatus must be FROZEN_FOR_DEVELOPMENT.");
  if (typeof value.sqliteSha256 !== "string" || !SHA256.test(value.sqliteSha256)) manifestInvalid("sqliteSha256 is invalid.");
  if (typeof value.sourceFileSha256 !== "string" || !SHA256.test(value.sourceFileSha256)) manifestInvalid("sourceFileSha256 is invalid.");
  if (!isNormalizedSourceFileName(value.sourceFileName)) {
    sourceIdentityError("MANIFEST_SOURCE_IDENTITY_INVALID", "sourceFileName must be a normalized basename.");
  }
  const sourceIdentitiesValue = Object.prototype.hasOwnProperty.call(value, "sourceIdentities")
    ? value.sourceIdentities
    : [{
      sourceFileName: value.sourceFileName,
      sourceFileHash: value.sourceFileSha256,
    }];
  const sourceIdentities = validateReviewedThemeChainSourceIdentities(sourceIdentitiesValue);
  if (sourceIdentities.length === 1) {
    if (value.sourceFileName !== sourceIdentities[0].sourceFileName) {
      sourceIdentityError("MANIFEST_SOURCE_SET_NAME_MISMATCH", "A single-source Manifest revision name must match sourceIdentities.");
    }
    if (value.sourceFileSha256 !== sourceIdentities[0].sourceFileHash) {
      sourceIdentityError("MANIFEST_SOURCE_AGGREGATE_HASH_MISMATCH", "A single-source Manifest hash must match sourceIdentities.");
    }
  } else {
    const logicalName = `${value.datasetCode}_RESEARCH_BATCH_SET_V1`;
    if (value.sourceFileName !== logicalName) {
      sourceIdentityError("MANIFEST_SOURCE_SET_NAME_MISMATCH", "A multi-source Manifest must use the logical research batch set name.");
    }
  }
  if (typeof value.preparedContentSha256 !== "string" || !SHA256.test(value.preparedContentSha256)) manifestInvalid("preparedContentSha256 is invalid.");
  if (!validSourceProvider(value.sourceProvider)) manifestInvalid("sourceProvider is invalid.");

  const revisions: ReviewedThemeChainManifestRevision[] = [];
  for (const entry of value.revisions) {
    if (!isObject(entry)) manifestInvalid("Revision entry must be an object.");
    if (typeof entry.revisionId !== "string" || !Number.isSafeInteger(entry.revisionNumber) ||
        (entry.revisionNumber as number) <= 0) manifestInvalid("Revision identity is invalid.");
    if (!["DRAFT", "PUBLISHED", "SUPERSEDED"].includes(String(entry.publicationStatus))) manifestInvalid("Revision publicationStatus is invalid.");
    if (!["WORKING", "FROZEN_FOR_DEVELOPMENT", "SUPERSEDED"].includes(String(entry.sourceLockStatus))) manifestInvalid("Revision sourceLockStatus is invalid.");
    if (typeof entry.sourceFileSha256 !== "string" || !SHA256.test(entry.sourceFileSha256)) manifestInvalid("Revision sourceFileSha256 is invalid.");
    if (typeof entry.preparedContentSha256 !== "string" || !SHA256.test(entry.preparedContentSha256)) manifestInvalid("Revision preparedContentSha256 is invalid.");
    if (typeof entry.importerVersion !== "string") manifestInvalid("Revision importerVersion is invalid.");
    if (!validSourceProvider(entry.sourceProvider)) manifestInvalid("Revision sourceProvider is invalid.");
    revisions.push(entry as unknown as ReviewedThemeChainManifestRevision);
  }
  const current = revisions.find((revision) => revision.revisionId === value.currentRevisionId);
  if (!current) throw new ReviewedThemeChainError("THEME_CHAIN_CURRENT_REVISION_MISSING", "currentRevisionId must exist in revisions.");
  if (current.sourceProvider !== value.sourceProvider) {
    throw new ReviewedThemeChainError("THEME_CHAIN_SOURCE_PROVIDER_MISMATCH", "Current revision sourceProvider does not match the manifest top level.");
  }
  if (current.revisionNumber !== value.currentRevisionNumber) manifestInvalid("currentRevisionNumber must match the current revision.");
  if (current.publicationStatus !== "PUBLISHED") throw new ReviewedThemeChainError("THEME_CHAIN_CURRENT_REVISION_NOT_PUBLISHED", "Current revision must be PUBLISHED.");
  if (current.sourceLockStatus !== "FROZEN_FOR_DEVELOPMENT") manifestInvalid("Current revision sourceLockStatus must be FROZEN_FOR_DEVELOPMENT.");
  if (typeof value.revisionNumber !== "number" || value.revisionNumber !== value.currentRevisionNumber) manifestInvalid("revisionNumber must match currentRevisionNumber.");
  return { ...value, sourceIdentities } as unknown as ReviewedThemeChainManifest;
}

export async function validateReviewedThemeChainManifestAggregateHash(
  manifest: ReviewedThemeChainManifest,
): Promise<void> {
  if (manifest.sourceIdentities.length === 1) return;
  const aggregate = {
    version: 1,
    sources: manifest.sourceIdentities.map((identity) => ({
      fileName: identity.sourceFileName,
      sha256: identity.sourceFileHash,
    })),
  };
  const hash = await new WebCryptoSha256Provider().digest(
    new TextEncoder().encode(JSON.stringify(aggregate)),
  );
  if (hash !== manifest.sourceFileSha256) {
    sourceIdentityError(
      "MANIFEST_SOURCE_AGGREGATE_HASH_MISMATCH",
      "Manifest source hash does not match sourceIdentities.",
    );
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

function text(row: Record<string, SqlValue>, field: string): string {
  const value = row[field];
  if (typeof value !== "string") throw new ReviewedThemeChainError("THEME_CHAIN_INTEGRITY_CHECK_FAILED", `Invalid persisted ${field}.`);
  return value;
}

function nullableText(row: Record<string, SqlValue>, field: string): string | null {
  const value = row[field];
  return value === null || typeof value === "string" ? value : null;
}

function integer(row: Record<string, SqlValue>, field: string): number {
  const value = row[field];
  if (typeof value !== "number" || !Number.isSafeInteger(value)) {
    throw new ReviewedThemeChainError("THEME_CHAIN_INTEGRITY_CHECK_FAILED", `Invalid persisted ${field}.`);
  }
  return value;
}

function nullableInteger(row: Record<string, SqlValue>, field: string): number | null {
  const value = row[field];
  return typeof value === "number" && Number.isSafeInteger(value) ? value : null;
}

export class SqliteReviewedThemeChainReader implements ReviewedThemeChainReader {
  readonly #database: Database;
  readonly #manifest: ReviewedThemeChainManifest;
  readonly #datasetId: string;
  readonly #currentRevisionId: string;
  #pending: Promise<void>;
  #disposed = false;

  private constructor(database: Database, manifest: ReviewedThemeChainManifest, datasetId: string) {
    this.#database = database;
    this.#manifest = manifest;
    this.#datasetId = datasetId;
    this.#currentRevisionId = manifest.currentRevisionId;
    this.#pending = Promise.resolve();
  }

  static async open(options: SqliteReviewedThemeChainReaderOptions): Promise<SqliteReviewedThemeChainReader> {
    const manifest = validateReviewedThemeChainManifest(options.manifest);
    await validateReviewedThemeChainManifestAggregateHash(manifest);
    const hash = await new WebCryptoSha256Provider().digest(options.databaseBytes);
    if (hash !== manifest.sqliteSha256) {
      throw new ReviewedThemeChainError("THEME_CHAIN_ASSET_HASH_MISMATCH", "Reviewed Theme Chain SQLite SHA-256 does not match manifest.");
    }
    let database: Database | undefined;
    try {
      const runtime = await initializeSqlJs(options.wasmBinary);
      database = new runtime.Database(options.databaseBytes);
      database.run("PRAGMA foreign_keys = ON");
      const applicationId = rows(database, "PRAGMA application_id")[0]?.application_id;
      if (applicationId !== APPLICATION_ID) throw new ReviewedThemeChainError("THEME_CHAIN_APPLICATION_ID_MISMATCH", "SQLite application_id mismatch.");
      const userVersion = rows(database, "PRAGMA user_version")[0]?.user_version;
      if (userVersion !== USER_VERSION) throw new ReviewedThemeChainError("THEME_CHAIN_USER_VERSION_MISMATCH", "SQLite user_version mismatch.");
      if (rows(database, "PRAGMA integrity_check").some((row) => row.integrity_check !== "ok")) {
        throw new ReviewedThemeChainError("THEME_CHAIN_INTEGRITY_CHECK_FAILED", "SQLite integrity_check failed.");
      }
      if (rows(database, "PRAGMA foreign_key_check").length > 0) {
        throw new ReviewedThemeChainError("THEME_CHAIN_FOREIGN_KEY_CHECK_FAILED", "SQLite foreign_key_check failed.");
      }

      const datasetRows = rows(database, "SELECT dataset_id,dataset_code FROM reviewed_theme_dataset");
      const dataset = datasetRows.find((row) => row.dataset_code === manifest.datasetCode);
      if (!dataset) throw new ReviewedThemeChainError("THEME_CHAIN_DATASET_MISSING", "Manifest dataset is missing from SQLite.");
      const datasetId = text(dataset, "dataset_id");

      const revisionRows = rows(database, "SELECT revision_id,dataset_id,revision_number,publication_status,source_lock_status,source_file_name,source_file_hash,source_provider,content_hash FROM reviewed_theme_revision");
      if (revisionRows.length !== manifest.revisionCount) {
        throw new ReviewedThemeChainError("THEME_CHAIN_REVISION_MANIFEST_MISMATCH", "SQLite revision count does not match manifest.");
      }
      for (const row of revisionRows) {
        const entry = manifest.revisions.find((revision) => revision.revisionId === row.revision_id);
        if (!entry) throw new ReviewedThemeChainError("THEME_CHAIN_REVISION_MANIFEST_MISMATCH", "SQLite revision is missing from manifest.");
        if (!validSourceProvider(row.source_provider) || row.source_provider !== entry.sourceProvider) {
          throw new ReviewedThemeChainError("THEME_CHAIN_SOURCE_PROVIDER_MISMATCH", "SQLite revision source_provider does not match manifest.");
        }
      }
      const current = revisionRows.find((row) => row.revision_id === manifest.currentRevisionId);
      if (!current) throw new ReviewedThemeChainError("THEME_CHAIN_CURRENT_REVISION_MISSING", "Current revision is missing from SQLite.");
      if (current.dataset_id !== datasetId) throw new ReviewedThemeChainError("THEME_CHAIN_REVISION_MANIFEST_MISMATCH", "Current revision is not associated with the manifest dataset.");
      if (current.publication_status !== "PUBLISHED") throw new ReviewedThemeChainError("THEME_CHAIN_CURRENT_REVISION_NOT_PUBLISHED", "Current revision is not PUBLISHED.");
      if (current.source_file_name !== manifest.sourceFileName) {
        throw new ReviewedThemeChainError("THEME_CHAIN_REVISION_MANIFEST_MISMATCH", "Current revision SQLite sourceFileName does not match manifest.");
      }
      const revisionEntry = manifest.revisions.find((revision) => revision.revisionId === manifest.currentRevisionId);
      if (!revisionEntry) throw new ReviewedThemeChainError("THEME_CHAIN_REVISION_MANIFEST_MISMATCH", "Current revision entry is missing from manifest.");
      if (Number(current.revision_number) !== revisionEntry.revisionNumber ||
          current.source_file_hash !== revisionEntry.sourceFileSha256 ||
          current.source_lock_status !== revisionEntry.sourceLockStatus ||
          current.publication_status !== revisionEntry.publicationStatus) {
        throw new ReviewedThemeChainError("THEME_CHAIN_REVISION_MANIFEST_MISMATCH", "Current revision SQLite identity does not match manifest.");
      }
      if (current.source_file_hash !== manifest.sourceFileSha256 ||
          current.content_hash !== manifest.preparedContentSha256 ||
          current.content_hash !== revisionEntry.preparedContentSha256) {
        throw new ReviewedThemeChainError("THEME_CHAIN_REVISION_MANIFEST_MISMATCH", "Current revision source or content hash does not match manifest.");
      }

      const sequenceRows = rows(database,
        "SELECT sequence_no,COUNT(*) AS row_count FROM reviewed_theme_chapter WHERE revision_id=? GROUP BY sequence_no HAVING COUNT(*)>1",
        [manifest.currentRevisionId]);
      if (sequenceRows.length) throw new ReviewedThemeChainError("THEME_CHAIN_DUPLICATE_SEQUENCE", "Duplicate current Revision chapter sequence.");
      const canonicalRows = rows(database,
        "SELECT canonical_order,COUNT(*) AS row_count FROM reviewed_theme_member WHERE revision_id=? GROUP BY canonical_order HAVING COUNT(*)>1",
        [manifest.currentRevisionId]);
      if (canonicalRows.length) throw new ReviewedThemeChainError("THEME_CHAIN_DUPLICATE_CANONICAL_ORDER", "Duplicate current Revision canonical member order.");

      if (rows(database,
        "SELECT c.chapter_theme_id FROM reviewed_theme_chapter c JOIN reviewed_theme_chapter_member cm ON cm.chapter_theme_id=c.chapter_theme_id JOIN reviewed_theme_member m ON m.member_id=cm.member_id WHERE c.revision_id=? AND c.revision_id<>m.revision_id",
        [manifest.currentRevisionId]).length) {
        throw new ReviewedThemeChainError("THEME_CHAIN_CROSS_REVISION_REFERENCE", "Chapter member references another Revision.");
      }
      if (rows(database,
        "SELECT sm.step_member_id FROM reviewed_theme_step_member sm JOIN reviewed_theme_step s ON s.theme_step_id=sm.theme_step_id JOIN reviewed_theme_chapter c ON c.chapter_theme_id=s.chapter_theme_id JOIN reviewed_theme_member m ON m.member_id=sm.member_id WHERE c.revision_id=? AND c.revision_id<>m.revision_id",
        [manifest.currentRevisionId]).length) {
        throw new ReviewedThemeChainError("THEME_CHAIN_CROSS_REVISION_REFERENCE", "Step member references another Revision.");
      }
      if (rows(database,
        "SELECT sm.step_member_id FROM reviewed_theme_step_member sm JOIN reviewed_theme_step s ON s.theme_step_id=sm.theme_step_id JOIN reviewed_theme_chapter c ON c.chapter_theme_id=s.chapter_theme_id LEFT JOIN reviewed_theme_member m ON m.member_id=sm.member_id WHERE c.revision_id=? AND m.member_id IS NULL",
        [manifest.currentRevisionId]).length) {
        throw new ReviewedThemeChainError("THEME_CHAIN_MEMBER_REFERENCE_INVALID", "Step member references an unknown member.");
      }

      if (rows(database,
        "SELECT cm.chapter_member_id FROM reviewed_theme_chapter_member cm JOIN reviewed_theme_chapter c ON c.chapter_theme_id=cm.chapter_theme_id LEFT JOIN reviewed_theme_member m ON m.member_id=cm.member_id WHERE c.revision_id=? AND m.member_id IS NULL",
        [manifest.currentRevisionId]).length) {
        throw new ReviewedThemeChainError("THEME_CHAIN_MEMBER_REFERENCE_INVALID", "Chapter member references an unknown member.");
      }

      return new SqliteReviewedThemeChainReader(database, manifest, datasetId);
    } catch (error) {
      database?.close();
      if (error instanceof ReviewedThemeChainError) throw error;
      throw new ReviewedThemeChainError("THEME_CHAIN_INTEGRITY_CHECK_FAILED", "Could not open the reviewed Theme Chain SQLite asset.", { cause: error });
    }
  }

  async #execute<T>(operation: () => T): Promise<T> {
    const result = this.#pending.then(() => {
      if (this.#disposed) throw new ReviewedThemeChainError("THEME_CHAIN_INTEGRITY_CHECK_FAILED", "Reviewed Theme Chain reader is disposed.");
      return operation();
    });
    this.#pending = result.then(() => undefined, () => undefined);
    return result;
  }

  async listDatasets(): Promise<readonly ReviewedThemeDatasetSummary[]> {
    return this.#execute(() => {
      const row = rows(this.#database,
        "SELECT dataset_id,dataset_code,title FROM reviewed_theme_dataset WHERE dataset_id=?",
        [this.#datasetId])[0];
      if (!row) return [];
      const revisionRow = rows(this.#database,
        "SELECT revision_id,revision_number,publication_status,source_lock_status,source_file_name,source_file_hash,source_provider,importer_version,content_hash,parent_revision_id,supersedes_revision_id FROM reviewed_theme_revision WHERE revision_id=?",
        [this.#currentRevisionId])[0];
      if (!revisionRow) throw new ReviewedThemeChainError("THEME_CHAIN_CURRENT_REVISION_MISSING", "Current revision is missing.");
      return [Object.freeze({
        datasetId: text(row, "dataset_id"),
        datasetCode: text(row, "dataset_code"),
        title: text(row, "title"),
        currentRevision: this.#revisionSummary(revisionRow),
      })];
    });
  }

  #revisionSummary(row: Record<string, SqlValue>): ReviewedThemeRevisionSummary {
    return Object.freeze({
      revisionId: text(row, "revision_id"),
      revisionNumber: integer(row, "revision_number"),
      publicationStatus: "PUBLISHED",
      sourceLockStatus: text(row, "source_lock_status") as ReviewedThemeRevisionSummary["sourceLockStatus"],
      sourceFileName: text(row, "source_file_name"),
      sourceFileHash: text(row, "source_file_hash"),
      sourceProvider: text(row, "source_provider"),
      importerVersion: text(row, "importer_version"),
      contentHash: text(row, "content_hash"),
      parentRevisionId: nullableText(row, "parent_revision_id"),
      supersedesRevisionId: nullableText(row, "supersedes_revision_id"),
    });
  }

  async loadOverview(datasetId: string): Promise<ReviewedThemeChainOverview | null> {
    return this.#execute(() => {
      if (datasetId !== this.#datasetId) return null;
      const datasetRows = rows(this.#database,
        "SELECT dataset_id,dataset_code,title FROM reviewed_theme_dataset WHERE dataset_id=?",
        [datasetId]);
      if (!datasetRows.length) return null;
      const memberRows = rows(this.#database,
        "SELECT member_id,member_key,work_code,book_code,book_label,start_chapter,end_chapter,canonical_order FROM reviewed_theme_member WHERE revision_id=? ORDER BY canonical_order",
        [this.#currentRevisionId]);
      const members: readonly ReviewedThemeMember[] = Object.freeze(memberRows.map((row) => Object.freeze({
        memberId: text(row, "member_id"), memberKey: text(row, "member_key"),
        workCode: nullableText(row, "work_code"), bookCode: text(row, "book_code"),
        bookLabel: text(row, "book_label"), startChapter: integer(row, "start_chapter"),
        endChapter: integer(row, "end_chapter"), canonicalOrder: integer(row, "canonical_order"),
      })));
      const chapterColumns = new Set(rows(this.#database, "PRAGMA table_info(reviewed_theme_chapter)").map((row) => String(row.name)));
      const chapterSelect = chapterColumns.has("research_confidence")
        ? "SELECT chapter_theme_id,sequence_no,theme_name,theme_short_label,common_question,compact_question,boundary_counterevidence,research_status,research_confidence FROM reviewed_theme_chapter WHERE revision_id=? ORDER BY sequence_no"
        : "SELECT chapter_theme_id,sequence_no,theme_name,theme_short_label,common_question,compact_question,boundary_counterevidence,research_status FROM reviewed_theme_chapter WHERE revision_id=? ORDER BY sequence_no";
      const chapterRows = rows(this.#database, chapterSelect, [this.#currentRevisionId]);
      const chapters: readonly ReviewedChapterThemeSummary[] = Object.freeze(chapterRows.map((row) => {
        const chapterThemeId = text(row, "chapter_theme_id");
        const contentRows = rows(this.#database,
          "SELECT cm.chapter_member_id,cm.member_id,cm.chapter_number,cm.summary,cm.action_chain,m.canonical_order FROM reviewed_theme_chapter_member cm JOIN reviewed_theme_member m ON m.member_id=cm.member_id WHERE cm.chapter_theme_id=? ORDER BY m.canonical_order",
          [chapterThemeId]);
        const memberContent: readonly ReviewedChapterMemberContent[] = Object.freeze(contentRows.map((content) => Object.freeze({
          chapterMemberId: text(content, "chapter_member_id"), memberId: text(content, "member_id"),
          chapterNumber: integer(content, "chapter_number"), summary: text(content, "summary"),
          actionChain: nullableText(content, "action_chain"),
        })));
        return Object.freeze({
          chapterThemeId, sequenceNo: integer(row, "sequence_no"), themeName: text(row, "theme_name"),
          themeShortLabel: text(row, "theme_short_label"), commonQuestion: text(row, "common_question"),
          compactQuestion: nullableText(row, "compact_question"),
          boundaryCounterevidence: nullableText(row, "boundary_counterevidence"),
          researchStatus: text(row, "research_status") as ReviewedChapterThemeSummary["researchStatus"],
          researchConfidence: chapterColumns.has("research_confidence")
            ? text(row, "research_confidence") as ReviewedChapterThemeSummary["researchConfidence"]
            : "UNCLASSIFIED",
          memberContent,
        });
      }));
      const transitionRows = rows(this.#database,
        "SELECT t.transition_id,t.from_chapter_theme_id,t.to_chapter_theme_id,t.transition_label,t.explanation,t.strength_label,fc.sequence_no AS from_sequence,to_ch.sequence_no AS to_sequence FROM reviewed_theme_transition t JOIN reviewed_theme_chapter fc ON fc.chapter_theme_id=t.from_chapter_theme_id JOIN reviewed_theme_chapter to_ch ON to_ch.chapter_theme_id=t.to_chapter_theme_id WHERE t.revision_id=? ORDER BY fc.sequence_no",
        [this.#currentRevisionId]);
      const transitions: readonly ReviewedThemeTransition[] = Object.freeze(transitionRows.map((row) => this.#transition(row)));
      const datasetRow = datasetRows[0]!;
      const revisionRow = rows(this.#database,
        "SELECT revision_id,revision_number,publication_status,source_lock_status,source_file_name,source_file_hash,source_provider,importer_version,content_hash,parent_revision_id,supersedes_revision_id FROM reviewed_theme_revision WHERE revision_id=?",
        [this.#currentRevisionId])[0]!;
      return Object.freeze({
        dataset: Object.freeze({
          datasetId: text(datasetRow, "dataset_id"), datasetCode: text(datasetRow, "dataset_code"),
          title: text(datasetRow, "title"), currentRevision: this.#revisionSummary(revisionRow),
        }),
        members, chapters, transitions,
      });
    });
  }

  #transition(row: Record<string, SqlValue>): ReviewedThemeTransition {
    return Object.freeze({
      transitionId: text(row, "transition_id"),
      fromChapterThemeId: text(row, "from_chapter_theme_id"),
      toChapterThemeId: text(row, "to_chapter_theme_id"),
      fromSequenceNo: integer(row, "from_sequence"),
      toSequenceNo: integer(row, "to_sequence"),
      transitionLabel: text(row, "transition_label"),
      explanation: nullableText(row, "explanation"),
      strengthLabel: nullableText(row, "strength_label"),
    });
  }

  async loadChapter(datasetId: string, sequenceNo: number): Promise<ReviewedChapterThemeDetail | null> {
    return this.#execute(() => {
      if (datasetId !== this.#datasetId || !Number.isSafeInteger(sequenceNo) || sequenceNo < 1 || sequenceNo > 1189) return null;
      const chapterColumns = new Set(rows(this.#database, "PRAGMA table_info(reviewed_theme_chapter)").map((row) => String(row.name)));
      const chapterSelect = chapterColumns.has("research_confidence")
        ? "SELECT chapter_theme_id,sequence_no,theme_name,theme_short_label,common_question,compact_question,boundary_counterevidence,research_status,research_confidence,display_order,source_sheet,source_row FROM reviewed_theme_chapter WHERE revision_id=? AND sequence_no=?"
        : "SELECT chapter_theme_id,sequence_no,theme_name,theme_short_label,common_question,compact_question,boundary_counterevidence,research_status,display_order,source_sheet,source_row FROM reviewed_theme_chapter WHERE revision_id=? AND sequence_no=?";
      const row = rows(this.#database, chapterSelect, [this.#currentRevisionId, sequenceNo])[0];
      if (!row) return null;
      const chapterThemeId = text(row, "chapter_theme_id");
      const contentRows = rows(this.#database,
        "SELECT cm.chapter_member_id,cm.member_id,cm.chapter_number,cm.summary,cm.action_chain,m.canonical_order FROM reviewed_theme_chapter_member cm JOIN reviewed_theme_member m ON m.member_id=cm.member_id WHERE cm.chapter_theme_id=? ORDER BY m.canonical_order",
        [chapterThemeId]);
      const memberContent: readonly ReviewedChapterMemberContent[] = Object.freeze(contentRows.map((content) => Object.freeze({
        chapterMemberId: text(content, "chapter_member_id"), memberId: text(content, "member_id"),
        chapterNumber: integer(content, "chapter_number"), summary: text(content, "summary"),
        actionChain: nullableText(content, "action_chain"),
      })));

      const stepColumns = new Set(rows(this.#database, "PRAGMA table_info(reviewed_theme_step)").map((row) => String(row.name)));
      const stepSelect = stepColumns.has("evidence_strength") && stepColumns.has("support_assessment")
        ? "SELECT theme_step_id,row_type,source_row_type,step_no,focus,correspondence,strength_code,strength_label,evidence_strength,support_assessment,anomaly,interpretation,display_order FROM reviewed_theme_step WHERE chapter_theme_id=? ORDER BY display_order"
        : "SELECT theme_step_id,row_type,source_row_type,step_no,focus,correspondence,strength_code,strength_label,anomaly,interpretation,display_order FROM reviewed_theme_step WHERE chapter_theme_id=? ORDER BY display_order";
      const stepRows = rows(this.#database, stepSelect, [chapterThemeId]);
      const steps: readonly ReviewedThemeStep[] = Object.freeze(stepRows.map((step) => {
        const themeStepId = text(step, "theme_step_id");
        const memberRows = rows(this.#database,
          "SELECT sm.step_member_id,sm.member_id,sm.source_reference,sm.observation,sm.reference_kind,m.canonical_order FROM reviewed_theme_step_member sm JOIN reviewed_theme_member m ON m.member_id=sm.member_id WHERE sm.theme_step_id=? ORDER BY m.canonical_order",
          [themeStepId]);
        const stepMemberContent: readonly ReviewedThemeStepMemberContent[] = Object.freeze(memberRows.map((member) => {
          const stepMemberId = text(member, "step_member_id");
          const anchorRows = rows(this.#database,
            "SELECT anchor_id,anchor_order,work_code,book_code,start_chapter,start_verse,end_chapter,end_verse,source_reference FROM reviewed_theme_anchor WHERE step_member_id=? ORDER BY anchor_order",
            [stepMemberId]);
          const anchors: readonly ReviewedThemeAnchor[] = Object.freeze(anchorRows.map((anchor) => Object.freeze({
            anchorId: text(anchor, "anchor_id"), anchorOrder: integer(anchor, "anchor_order"),
            workCode: nullableText(anchor, "work_code"), bookCode: text(anchor, "book_code"),
            startChapter: integer(anchor, "start_chapter"), startVerse: nullableInteger(anchor, "start_verse"),
            endChapter: integer(anchor, "end_chapter"), endVerse: nullableInteger(anchor, "end_verse"),
            sourceReference: text(anchor, "source_reference"),
          })));
          return Object.freeze({
            stepMemberId, memberId: text(member, "member_id"),
            sourceReference: nullableText(member, "source_reference"),
            observation: nullableText(member, "observation"),
            referenceKind: text(member, "reference_kind") as ReviewedThemeStepMemberContent["referenceKind"],
            anchors,
          });
        }));
        return Object.freeze({
          themeStepId, rowType: text(step, "row_type") as ReviewedThemeStep["rowType"],
          sourceRowType: text(step, "source_row_type"), stepNo: nullableInteger(step, "step_no"),
          focus: text(step, "focus"), correspondence: nullableText(step, "correspondence"),
          strengthCode: nullableText(step, "strength_code") as ReviewedThemeStep["strengthCode"],
          strengthLabel: nullableText(step, "strength_label"),
          evidenceStrength: stepColumns.has("evidence_strength")
            ? text(step, "evidence_strength") as ReviewedThemeStep["evidenceStrength"]
            : "UNCLASSIFIED",
          supportAssessment: stepColumns.has("support_assessment")
            ? text(step, "support_assessment") as ReviewedThemeStep["supportAssessment"]
            : "UNCLASSIFIED",
          anomaly: nullableText(step, "anomaly"), interpretation: nullableText(step, "interpretation"),
          displayOrder: integer(step, "display_order"), memberContent: stepMemberContent,
        });
      }));
      const notes = this.#notes(this.#currentRevisionId, chapterThemeId);
      const incoming = rows(this.#database,
        "SELECT t.transition_id,t.from_chapter_theme_id,t.to_chapter_theme_id,t.transition_label,t.explanation,t.strength_label,fc.sequence_no AS from_sequence,to_ch.sequence_no AS to_sequence FROM reviewed_theme_transition t JOIN reviewed_theme_chapter fc ON fc.chapter_theme_id=t.from_chapter_theme_id JOIN reviewed_theme_chapter to_ch ON to_ch.chapter_theme_id=t.to_chapter_theme_id WHERE t.revision_id=? AND t.to_chapter_theme_id=?",
        [this.#currentRevisionId, chapterThemeId]).map((transition) => this.#transition(transition));
      const outgoing = rows(this.#database,
        "SELECT t.transition_id,t.from_chapter_theme_id,t.to_chapter_theme_id,t.transition_label,t.explanation,t.strength_label,fc.sequence_no AS from_sequence,to_ch.sequence_no AS to_sequence FROM reviewed_theme_transition t JOIN reviewed_theme_chapter fc ON fc.chapter_theme_id=t.from_chapter_theme_id JOIN reviewed_theme_chapter to_ch ON to_ch.chapter_theme_id=t.to_chapter_theme_id WHERE t.revision_id=? AND t.from_chapter_theme_id=?",
        [this.#currentRevisionId, chapterThemeId]).map((transition) => this.#transition(transition));
      return Object.freeze({
        chapterThemeId, sequenceNo: integer(row, "sequence_no"), themeName: text(row, "theme_name"),
        themeShortLabel: text(row, "theme_short_label"), commonQuestion: text(row, "common_question"),
        compactQuestion: nullableText(row, "compact_question"),
        boundaryCounterevidence: nullableText(row, "boundary_counterevidence"),
        researchStatus: text(row, "research_status") as ReviewedChapterThemeDetail["researchStatus"],
        researchConfidence: chapterColumns.has("research_confidence")
          ? text(row, "research_confidence") as ReviewedChapterThemeDetail["researchConfidence"]
          : "UNCLASSIFIED",
        displayOrder: integer(row, "display_order"), sourceSheet: text(row, "source_sheet"),
        sourceRow: integer(row, "source_row"), memberContent, steps, notes,
        incomingTransitions: Object.freeze(incoming), outgoingTransitions: Object.freeze(outgoing),
      });
    });
  }

  #notes(revisionId: string, chapterThemeId?: string): readonly ReviewedThemeNote[] {
    const sql = chapterThemeId
      ? "SELECT note_id,chapter_theme_id,note_type,title,content,display_order FROM reviewed_theme_note WHERE revision_id=? AND (chapter_theme_id IS NULL OR chapter_theme_id=? ) ORDER BY display_order"
      : "SELECT note_id,chapter_theme_id,note_type,title,content,display_order FROM reviewed_theme_note WHERE revision_id=? ORDER BY display_order";
    const parameters: readonly SqlValue[] = chapterThemeId ? [revisionId, chapterThemeId] : [revisionId];
    return Object.freeze(rows(this.#database, sql, parameters).map((row) => Object.freeze({
      noteId: text(row, "note_id"), chapterThemeId: nullableText(row, "chapter_theme_id"),
      noteType: text(row, "note_type") as ReviewedThemeNote["noteType"],
      title: text(row, "title"), content: text(row, "content"), displayOrder: integer(row, "display_order"),
    })));
  }

  async listNotes(datasetId: string, chapterThemeId?: string): Promise<readonly ReviewedThemeNote[]> {
    return this.#execute(() => {
      if (datasetId !== this.#datasetId) return Object.freeze([]);
      return this.#notes(this.#currentRevisionId, chapterThemeId);
    });
  }

  async dispose(): Promise<void> {
    this.#disposed = true;
    await this.#pending;
    this.#database.close();
  }
}
