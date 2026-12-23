import type { Database, SqlJsStatic, SqlValue } from "sql.js";
import type { FutureThemeChainReaderRequest } from "../../application/futureThemeChainReader/FutureThemeChainReaderTypes.js";
import type {
  FutureThemeChainAnchor,
  FutureThemeChainChapter,
  FutureThemeChainChapterMember,
  FutureThemeChainInputV1,
  FutureThemeChainMember,
  FutureThemeChainNote,
  FutureThemeChainRevision,
  FutureThemeChainStep,
  FutureThemeChainStepMember,
  FutureThemeChainTransition,
} from "../../core/futureThemeChain/FutureThemeChainInputV1.js";
import {
  normalizeFutureThemeChainInputV1,
  serializeCanonicalFutureThemeChainInputV1,
  validateFutureThemeChainInputV1,
} from "../../core/futureThemeChain/index.js";
import {
  FUTURE_THEME_CHAIN_PRODUCT_APPLICATION_ID,
  FUTURE_THEME_CHAIN_PRODUCT_INDEXES,
  FUTURE_THEME_CHAIN_PRODUCT_SCHEMA_VERSION,
  FUTURE_THEME_CHAIN_PRODUCT_TABLES,
  FUTURE_THEME_CHAIN_PRODUCT_USER_VERSION,
  FUTURE_THEME_CHAIN_PRODUCT_SCHEMA_SQL,
} from "../../core/futureThemeChainProductSchema/index.js";
import {
  validateFutureThemeChainProductManifestV1,
  validateFutureThemeChainPublicationReceiptV1,
} from "../../core/futureThemeChainPublicationReceipt/index.js";
import { WebCryptoSha256Provider } from "../crypto/WebCryptoSha256Provider.js";
import type {
  FutureThemeChainProductVerificationFailure,
  FutureThemeChainProductVerificationResult,
  FutureThemeChainSyntheticProductPackage,
  FutureThemeChainProductSnapshotProviderOptions,
} from "./FutureThemeChainProductSnapshotTypes.js";

const SHA256_PATTERN = /^[a-f0-9]{64}$/;

function freezeValue<T>(value: T): T {
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return Object.freeze(value.map((item) => freezeValue(item))) as T;
  const copy: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value as object)) copy[key] = freezeValue(item);
  return Object.freeze(copy) as T;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function scalar(database: Database, sql: string): SqlValue {
  return database.exec(sql)[0]?.values[0]?.[0] ?? null;
}

function rows(database: Database, sql: string, params?: Record<string, SqlValue>): unknown[][] {
  return database.exec(sql, params)[0]?.values ?? [];
}

function firstRow(database: Database, sql: string, params?: Record<string, SqlValue>): unknown[] | null {
  const row = database.exec(sql, params)[0]?.values[0];
  return row ?? null;
}

function failure(
  status: FutureThemeChainProductVerificationFailure["status"],
  message: string,
): FutureThemeChainProductVerificationFailure {
  return freezeValue({ status, code: status, message });
}

function validateRequest(request: unknown): request is FutureThemeChainReaderRequest {
  if (!isObject(request) ||
      request.kind !== "EXACT_REVISION" ||
      !isNonEmpty(request.formulaId) ||
      !isNonEmpty(request.datasetId) ||
      !isNonEmpty(request.revisionId) ||
      !isNonEmpty(request.publicationId)) return false;
  return request.formulaId === "formula-translation-n-plus-644" ||
    request.formulaId === "formula-translation-n-plus-737";
}

function parseSpecific(value: unknown): Readonly<Record<string, unknown>> | undefined {
  if (typeof value !== "string") return undefined;
  const parsed = JSON.parse(value) as unknown;
  if (!isObject(parsed)) throw new Error("Specific field JSON must be an object.");
  return freezeValue(parsed);
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (!isObject(value)) return value;
  const copy: Record<string, unknown> = {};
  for (const key of Object.keys(value).sort()) copy[key] = canonicalize(value[key]);
  return copy;
}

function normalizeSqlDefinition(value: string): string {
  return value
    .replace(/\s+/g, "")
    .replace(/;/g, "")
    .toLowerCase();
}

function validateExactTableDefinitions(database: Database): string | null {
  const expected = new Map<string, string>();
  for (const match of FUTURE_THEME_CHAIN_PRODUCT_SCHEMA_SQL.matchAll(
    /CREATE\s+TABLE\s+([a-zA-Z0-9_]+)\s*\(([\s\S]*?)\)\s*;/g,
  )) {
    expected.set(match[1].toLowerCase(), normalizeSqlDefinition(
      `CREATE TABLE ${match[1]} (${match[2]})`,
    ));
  }

  for (const table of FUTURE_THEME_CHAIN_PRODUCT_TABLES) {
    const row = firstRow(database,
      "SELECT sql FROM sqlite_master WHERE type='table' AND name=:table",
      { ":table": table });
    if (!row || typeof row[0] !== "string") {
      return `SQLite CREATE TABLE definition is missing for ${table}.`;
    }
    const expectedDefinition = expected.get(table);
    if (!expectedDefinition ||
        normalizeSqlDefinition(row[0]) !== expectedDefinition) {
      return `SQLite CREATE TABLE definition does not match the product schema for ${table}.`;
    }
  }
  return null;
}

function validateSchema(database: Database): string | null {
  if (scalar(database, "PRAGMA application_id") !== FUTURE_THEME_CHAIN_PRODUCT_APPLICATION_ID) {
    return "SQLite application_id does not match the Future Theme Chain product schema.";
  }
  if (scalar(database, "PRAGMA user_version") !== FUTURE_THEME_CHAIN_PRODUCT_USER_VERSION) {
    return "SQLite user_version does not match the Future Theme Chain product schema.";
  }
  const tableDefinitionFailure = validateExactTableDefinitions(database);
  if (tableDefinitionFailure) return tableDefinitionFailure;

  const actualTables = rows(database,
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
    .map((row) => row[0])
    .filter((value): value is string => typeof value === "string");
  if (JSON.stringify(actualTables) !== JSON.stringify([...FUTURE_THEME_CHAIN_PRODUCT_TABLES].sort())) {
    return "SQLite table surface does not match the frozen product schema.";
  }

  const views = rows(database,
    "SELECT name FROM sqlite_master WHERE type='view' ORDER BY name");
  if (views.length !== 0) return "SQLite contains an unexpected view.";
  const triggers = rows(database,
    "SELECT name FROM sqlite_master WHERE type='trigger' ORDER BY name");
  if (triggers.length !== 0) return "SQLite contains an unexpected trigger.";

  const explicitIndexes = rows(database,
    "SELECT name FROM sqlite_master WHERE type='index' AND sql IS NOT NULL ORDER BY name")
    .map((row) => row[0])
    .filter((value): value is string => typeof value === "string");
  if (JSON.stringify(explicitIndexes) !== JSON.stringify([...FUTURE_THEME_CHAIN_PRODUCT_INDEXES].sort())) {
    return "SQLite explicit index surface does not match the frozen product schema.";
  }

  const requiredColumns: Readonly<Record<string, readonly string[]>> = {
    future_theme_formula: ["formula_id", "expression", "title", "summary", "formula_specific_json", "expression_specific_json"],
    future_theme_dataset: ["dataset_id", "formula_id", "dataset_code", "title", "dataset_specific_json"],
    future_theme_revision: ["revision_id", "dataset_id", "revision_number", "parent_revision_id", "supersedes_revision_id", "publication_status", "change_summary", "revision_specific_json"],
    future_theme_member: ["member_id", "revision_id", "parent_dataset_id", "member_key", "work_code", "book_code", "book_label", "start_chapter", "end_chapter", "canonical_order", "member_specific_json"],
    future_theme_chapter_member: ["chapter_member_id", "revision_id", "chapter_theme_id", "member_id", "chapter_number", "summary", "action_chain", "member_specific_json"],
    future_theme_chapter: ["chapter_theme_id", "revision_id", "sequence_no", "parent_chapter_theme_id", "theme_name", "theme_short_label", "common_question", "compact_question", "boundary_counterevidence", "research_status", "research_confidence", "display_order", "chapter_specific_json"],
    future_theme_step: ["theme_step_id", "revision_id", "chapter_theme_id", "step_no", "focus", "correspondence", "display_order", "step_specific_json"],
    future_theme_step_member: ["step_member_id", "revision_id", "theme_step_id", "member_id", "source_reference", "observation", "reference_kind", "member_specific_json"],
    future_theme_anchor: ["anchor_id", "revision_id", "step_member_id", "anchor_order", "work_code", "book_code", "start_chapter", "start_verse", "end_chapter", "end_verse", "source_reference", "anchor_specific_json"],
    future_theme_transition: ["transition_id", "revision_id", "from_chapter_theme_id", "to_chapter_theme_id", "transition_label", "explanation", "strength_label", "transition_specific_json"],
    future_theme_note: ["note_id", "revision_id", "chapter_theme_id", "note_type", "title", "content", "display_order", "note_specific_json"],
    future_theme_package_metadata: ["key", "value"],
  };

  for (const table of FUTURE_THEME_CHAIN_PRODUCT_TABLES) {
    const columns = rows(database, `PRAGMA table_info(${table})`)
      .map((row) => row[1])
      .filter((value): value is string => typeof value === "string");
    if (JSON.stringify(columns) !== JSON.stringify(requiredColumns[table])) {
      return `SQLite columns do not match the product schema for ${table}.`;
    }

    const tableInfo = rows(database, `PRAGMA table_info(${table})`);
    const primaryKeys = tableInfo
      .filter((row) => typeof row[5] === "number" && (row[5] as number) > 0)
      .sort((left, right) => (left[5] as number) - (right[5] as number))
      .map((row) => row[1] as string);
    const requiredPrimaryKeys: Readonly<Record<string, readonly string[]>> = {
      future_theme_formula: ["formula_id"],
      future_theme_dataset: ["dataset_id"],
      future_theme_revision: ["revision_id"],
      future_theme_member: ["member_id"],
      future_theme_chapter_member: ["chapter_member_id"],
      future_theme_chapter: ["chapter_theme_id"],
      future_theme_step: ["theme_step_id"],
      future_theme_step_member: ["step_member_id"],
      future_theme_anchor: ["anchor_id"],
      future_theme_transition: ["transition_id"],
      future_theme_note: ["note_id"],
      future_theme_package_metadata: ["key"],
    };
    if (JSON.stringify(primaryKeys) !== JSON.stringify(requiredPrimaryKeys[table])) {
      return `SQLite primary key does not match the product schema for ${table}.`;
    }

    const uniqueConstraints: string[][] = [];
    for (const indexRow of rows(database, `PRAGMA index_list(${table})`)) {
      if (typeof indexRow[1] !== "string" || indexRow[2] !== 1) continue;
      if (indexRow[3] !== "u") continue;
      const indexName = String(indexRow[1]).replace(/'/g, "''");
      const indexColumns = rows(database, `PRAGMA index_info('${indexName}')`)
        .map((row) => row[2])
        .filter((value): value is string => typeof value === "string");
      uniqueConstraints.push(indexColumns);
    }
    const canonicalUnique = (items: readonly (readonly string[])[]) =>
      items.map((item) => [...item].join("\u001f")).sort();
    const requiredUniqueColumns: Readonly<Record<string, readonly (readonly string[])[]>> = {
      future_theme_formula: [],
      future_theme_dataset: [["dataset_code"], ["dataset_id", "formula_id"]],
      future_theme_revision: [["dataset_id", "revision_number"], ["revision_id", "dataset_id"]],
      future_theme_member: [["revision_id", "member_key"], ["revision_id", "canonical_order"], ["member_id", "revision_id"]],
      future_theme_chapter_member: [["chapter_theme_id", "member_id"]],
      future_theme_chapter: [["revision_id", "sequence_no"], ["revision_id", "display_order"], ["chapter_theme_id", "revision_id"]],
      future_theme_step: [["chapter_theme_id", "display_order"], ["theme_step_id", "revision_id"]],
      future_theme_step_member: [["theme_step_id", "member_id"], ["step_member_id", "revision_id"]],
      future_theme_anchor: [["step_member_id", "anchor_order"]],
      future_theme_transition: [["revision_id", "from_chapter_theme_id", "to_chapter_theme_id"]],
      future_theme_note: [],
      future_theme_package_metadata: [],
    };
    if (JSON.stringify(canonicalUnique(uniqueConstraints)) !==
        JSON.stringify(canonicalUnique(requiredUniqueColumns[table]))) {
      return `SQLite unique constraints do not match the product schema for ${table}.`;
    }

    const foreignKeys = rows(database, `PRAGMA foreign_key_list(${table})`);
    if (foreignKeys.length === 0 && table !== "future_theme_formula" &&
        table !== "future_theme_package_metadata") {
      return `SQLite foreign-key constraints are missing for ${table}.`;
    }

    for (const row of rows(database, `PRAGMA table_info(${table})`)) {
      const columnName = row[1] as string;
      if (columnName.toLowerCase().includes("id") && row[3] === 0 &&
          columnName !== "parent_revision_id" &&
          columnName !== "supersedes_revision_id" &&
          columnName !== "parent_chapter_theme_id") {
        // Primary keys and explicit ownership IDs are checked by the complete row validators.
      }
    }
  }

  const formulaRows = rows(database,
    "SELECT formula_id,expression FROM future_theme_formula");
  if (formulaRows.length !== 1 ||
      !((formulaRows[0][0] === "formula-translation-n-plus-644" && formulaRows[0][1] === "n+644") ||
        (formulaRows[0][0] === "formula-translation-n-plus-737" && formulaRows[0][1] === "n+737"))) {
    return "SQLite Formula identity is missing or unauthorized.";
  }
  return null;
}

function readBackPayload(database: Database, revisionId: string): FutureThemeChainInputV1 {
  const formulaRow = firstRow(database,
    "SELECT formula_id,expression,title,summary,formula_specific_json,expression_specific_json FROM future_theme_formula");
  const datasetRow = firstRow(database,
    "SELECT dataset_id,dataset_code,title,dataset_specific_json FROM future_theme_dataset");
  const revisionRow = database.exec(
    "SELECT revision_id,revision_number,parent_revision_id,supersedes_revision_id,publication_status,change_summary,revision_specific_json FROM future_theme_revision WHERE revision_id=:revision_id",
    { ":revision_id": revisionId },
  )[0]?.values[0] ?? null;
  if (!formulaRow || !datasetRow || !revisionRow) throw new Error("Missing required identity row.");

  const expression = formulaRow[1] as "n+644" | "n+737";
  const formulaSpecific = typeof formulaRow[4] === "string" ? parseSpecific(formulaRow[4]) : undefined;
  const expressionSpecific = typeof formulaRow[5] === "string" ? parseSpecific(formulaRow[5]) : undefined;

  const revisions: FutureThemeChainRevision[] = rows(database,
    "SELECT revision_id,revision_number,parent_revision_id,supersedes_revision_id,publication_status,change_summary,revision_specific_json FROM future_theme_revision ORDER BY revision_number,revision_id")
    .map((row) => ({
      revisionId: row[0] as string,
      revisionNumber: row[1] as number,
      parentRevisionId: row[2] as string | null,
      supersedesRevisionId: row[3] as string | null,
      publicationStatus: row[4] as "PUBLISHED" | "SUPERSEDED",
      changeSummary: row[5] as string | null,
      revisionSpecific: typeof row[6] === "string" ? parseSpecific(row[6]) : undefined,
    }));

  const members: FutureThemeChainMember[] = rows(database,
    "SELECT member_id,parent_dataset_id,member_key,work_code,book_code,book_label,start_chapter,end_chapter,canonical_order,member_specific_json FROM future_theme_member WHERE revision_id=:revision_id ORDER BY canonical_order,member_id",
    { ":revision_id": revisionId })
    .map((row) => ({
      memberId: row[0] as string,
      memberKey: row[2] as string,
      workCode: row[3] as string,
      bookCode: row[4] as string,
      bookLabel: row[5] as string,
      startChapter: row[6] as number,
      endChapter: row[7] as number,
      canonicalOrder: row[8] as number,
      parentDatasetId: row[1] as string,
      memberSpecific: typeof row[9] === "string" ? parseSpecific(row[9]) : undefined,
    }));

  const chapterMembers: FutureThemeChainChapterMember[] = rows(database,
    "SELECT chapter_member_id,chapter_theme_id,member_id,chapter_number,summary,action_chain,member_specific_json FROM future_theme_chapter_member WHERE revision_id=:revision_id ORDER BY chapter_theme_id,member_id",
    { ":revision_id": revisionId })
    .map((row) => ({
      chapterMemberId: row[0] as string,
      chapterThemeId: row[1] as string,
      memberId: row[2] as string,
      chapterNumber: row[3] as number,
      summary: row[4] as string,
      actionChain: row[5] as string | null,
      memberSpecific: typeof row[6] === "string" ? parseSpecific(row[6]) : undefined,
    }));

  const chapters: FutureThemeChainChapter[] = rows(database,
    "SELECT chapter_theme_id,sequence_no,parent_chapter_theme_id,theme_name,theme_short_label,common_question,compact_question,boundary_counterevidence,research_status,research_confidence,display_order,chapter_specific_json FROM future_theme_chapter WHERE revision_id=:revision_id ORDER BY sequence_no,display_order,chapter_theme_id",
    { ":revision_id": revisionId })
    .map((row) => ({
      chapterThemeId: row[0] as string,
      sequenceNo: row[1] as number,
      parentChapterThemeId: row[2] as string | null,
      themeName: row[3] as string,
      themeShortLabel: row[4] as string,
      commonQuestion: row[5] as string,
      compactQuestion: row[6] as string | null,
      boundaryCounterevidence: row[7] as string | null,
      researchStatus: row[8] as FutureThemeChainChapter["researchStatus"],
      researchConfidence: row[9] as FutureThemeChainChapter["researchConfidence"],
      displayOrder: row[10] as number,
      chapterSpecific: typeof row[11] === "string" ? parseSpecific(row[11]) : undefined,
    }));

  const steps: FutureThemeChainStep[] = rows(database,
    "SELECT theme_step_id,chapter_theme_id,step_no,focus,correspondence,display_order,step_specific_json FROM future_theme_step WHERE revision_id=:revision_id ORDER BY display_order,theme_step_id",
    { ":revision_id": revisionId })
    .map((row) => ({
      themeStepId: row[0] as string,
      chapterThemeId: row[1] as string,
      stepNo: row[2] as number | null,
      focus: row[3] as string,
      correspondence: row[4] as string | null,
      displayOrder: row[5] as number,
      stepSpecific: typeof row[6] === "string" ? parseSpecific(row[6]) : undefined,
    }));

  const stepMembers: FutureThemeChainStepMember[] = rows(database,
    "SELECT step_member_id,theme_step_id,member_id,source_reference,observation,reference_kind,member_specific_json FROM future_theme_step_member WHERE revision_id=:revision_id ORDER BY theme_step_id,member_id",
    { ":revision_id": revisionId })
    .map((row) => ({
      stepMemberId: row[0] as string,
      stepThemeId: row[1] as string,
      memberId: row[2] as string,
      sourceReference: row[3] as string | null,
      observation: row[4] as string | null,
      referenceKind: row[5] as FutureThemeChainStepMember["referenceKind"],
      memberSpecific: typeof row[6] === "string" ? parseSpecific(row[6]) : undefined,
      anchors: [],
    }));

  const anchors: FutureThemeChainAnchor[] = rows(database,
    "SELECT anchor_id,step_member_id,anchor_order,work_code,book_code,start_chapter,start_verse,end_chapter,end_verse,source_reference,anchor_specific_json FROM future_theme_anchor WHERE revision_id=:revision_id ORDER BY step_member_id,anchor_order,anchor_id",
    { ":revision_id": revisionId })
    .map((row) => ({
      anchorId: row[0] as string,
      parentStepMemberId: row[1] as string,
      anchorOrder: row[2] as number,
      workCode: row[3] as string,
      bookCode: row[4] as string,
      startChapter: row[5] as number,
      startVerse: row[6] as number | null,
      endChapter: row[7] as number,
      endVerse: row[8] as number | null,
      sourceReference: row[9] as string,
      anchorSpecific: typeof row[10] === "string" ? parseSpecific(row[10]) : undefined,
    }));

  for (const stepMember of stepMembers) {
    const nested = anchors.filter((anchor) => anchor.parentStepMemberId === stepMember.stepMemberId);
    (stepMember as { anchors: readonly FutureThemeChainAnchor[] }).anchors = Object.freeze(nested);
  }

  const transitions: FutureThemeChainTransition[] = rows(database,
    "SELECT transition_id,from_chapter_theme_id,to_chapter_theme_id,transition_label,explanation,strength_label,transition_specific_json FROM future_theme_transition WHERE revision_id=:revision_id ORDER BY transition_id",
    { ":revision_id": revisionId })
    .map((row) => ({
      transitionId: row[0] as string,
      fromChapterThemeId: row[1] as string,
      toChapterThemeId: row[2] as string,
      transitionLabel: row[3] as string,
      explanation: row[4] as string | null,
      strengthLabel: row[5] as string | null,
      transitionSpecific: typeof row[6] === "string" ? parseSpecific(row[6]) : undefined,
    }));

  const notes: FutureThemeChainNote[] = rows(database,
    "SELECT note_id,chapter_theme_id,note_type,title,content,display_order,note_specific_json FROM future_theme_note WHERE revision_id=:revision_id ORDER BY display_order,note_id",
    { ":revision_id": revisionId })
    .map((row) => ({
      noteId: row[0] as string,
      chapterThemeId: row[1] as string | null,
      noteType: row[2] as FutureThemeChainNote["noteType"],
      title: row[3] as string,
      content: row[4] as string,
      displayOrder: row[5] as number,
      noteSpecific: typeof row[6] === "string" ? parseSpecific(row[6]) : undefined,
    }));

  const payload: FutureThemeChainInputV1 = {
    format: "BRMFutureThemeChainInput",
    version: 1,
    formula: {
      id: formulaRow[0] as string,
      expression,
      title: formulaRow[2] as string | undefined,
      summary: formulaRow[3] as string | undefined,
      formulaSpecific,
    },
    dataset: {
      datasetId: datasetRow[0] as string,
      datasetCode: datasetRow[1] as string,
      title: datasetRow[2] as string,
      datasetSpecific: typeof datasetRow[3] === "string" ? parseSpecific(datasetRow[3]) : undefined,
    },
    revision: {
      revisionId: revisionRow[0] as string,
      revisionNumber: revisionRow[1] as number,
      parentRevisionId: revisionRow[2] as string | null,
      supersedesRevisionId: revisionRow[3] as string | null,
      publicationStatus: revisionRow[4] as "PUBLISHED" | "SUPERSEDED",
      changeSummary: revisionRow[5] as string | null,
      revisionSpecific: typeof revisionRow[6] === "string" ? parseSpecific(revisionRow[6]) : undefined,
    },
    revisions,
    members,
    chapterMembers,
    chapters,
    steps,
    stepMembers,
    anchors,
    transitions,
    notes,
    ...(expression === "n+644"
      ? { nPlus644: expressionSpecific }
      : { nPlus737: expressionSpecific }),
  };
  return normalizeFutureThemeChainInputV1(payload);
}

function packageMetadata(database: Database): Map<string, string> {
  const result = new Map<string, string>();
  for (const row of rows(database,
    "SELECT key,value FROM future_theme_package_metadata ORDER BY key")) {
    result.set(row[0] as string, row[1] as string);
  }
  return result;
}

export async function verifyFutureThemeChainProductSnapshot(
  request: unknown,
  pkg: FutureThemeChainSyntheticProductPackage,
  initializeSqlJs: () => Promise<SqlJsStatic>,
): Promise<FutureThemeChainProductVerificationResult> {
  if (!validateRequest(request)) return failure("INVALID_REQUEST", "Exact product snapshot request is malformed.");
  if (!pkg || !pkg.manifestBytes || !pkg.sqliteBytes) return failure("NOT_FOUND", "Product snapshot bytes are missing.");

  const sha = new WebCryptoSha256Provider();
  let manifestSha256: string;
  let sqliteSha256: string;
  try {
    manifestSha256 = await sha.digest(pkg.manifestBytes);
    sqliteSha256 = await sha.digest(pkg.sqliteBytes);
  } catch {
    return failure("SOURCE_UNAVAILABLE", "SHA-256 verification is unavailable.");
  }

  if (!SHA256_PATTERN.test(manifestSha256) || !SHA256_PATTERN.test(sqliteSha256)) {
    return failure("HASH_MISMATCH", "Actual package hashes are invalid.");
  }
  if (pkg.receipt.manifestSha256 !== manifestSha256) {
    return failure("HASH_MISMATCH", "Receipt Manifest hash differs from exact Manifest bytes.");
  }
  if (pkg.receipt.sqliteSha256 !== sqliteSha256) {
    return failure("HASH_MISMATCH", "Receipt SQLite hash differs from exact SQLite bytes.");
  }
  if (pkg.receipt.manifestByteLength !== pkg.manifestBytes.byteLength ||
      pkg.receipt.sqliteByteLength !== pkg.sqliteBytes.byteLength ||
      pkg.manifest.sqliteByteLength !== pkg.sqliteBytes.byteLength) {
    return failure("BYTE_LENGTH_MISMATCH", "Receipt or Manifest byte lengths differ from exact package bytes.");
  }

  const receiptValidation = validateFutureThemeChainPublicationReceiptV1(pkg.receipt);
  if (!receiptValidation.valid) return failure("SCHEMA_MISMATCH", "Synthetic Publication Receipt is malformed.");
  const manifestValidation = validateFutureThemeChainProductManifestV1(pkg.manifest, pkg.receipt);
  if (!manifestValidation.valid) return failure("IDENTITY_CONFLICT", "Product Manifest differs from the Synthetic Receipt.");

  if (pkg.receipt.formulaId !== request.formulaId ||
      pkg.receipt.datasetId !== request.datasetId ||
      pkg.receipt.revisionId !== request.revisionId ||
      pkg.receipt.publicationId !== request.publicationId ||
      pkg.manifest.formulaId !== request.formulaId ||
      pkg.manifest.datasetId !== request.datasetId ||
      pkg.manifest.revisionId !== request.revisionId ||
      pkg.manifest.publicationId !== request.publicationId) {
    return failure("IDENTITY_CONFLICT", "Request, Receipt and Manifest identities conflict.");
  }

  let manifestUnknown: unknown;
  try {
    manifestUnknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(pkg.manifestBytes));
  } catch {
    return failure("INVALID_MANIFEST", "Exact Manifest bytes are not valid UTF-8 JSON.");
  }
  if (JSON.stringify(canonicalize(manifestUnknown)) !== JSON.stringify(canonicalize(pkg.manifest))) {
    return failure("IDENTITY_CONFLICT", "Parsed exact Manifest differs from the supplied Manifest.");
  }
  if (pkg.manifest.sqliteSha256 !== sqliteSha256 ||
      pkg.manifest.preparedContentSha256 !== pkg.receipt.preparedContentSha256) {
    return failure("HASH_MISMATCH", "Manifest and Receipt package hashes differ.");
  }

  let sqlJs: SqlJsStatic;
  let database: Database | null = null;
  try {
    sqlJs = await initializeSqlJs();
  } catch {
    return failure("SOURCE_UNAVAILABLE", "SQL.js initialization failed.");
  }
  try {
    database = new sqlJs.Database(pkg.sqliteBytes.slice());
  } catch {
    return failure("CORRUPT_SNAPSHOT", "SQLite bytes cannot be reopened in an isolated database.");
  }

  let readBack: FutureThemeChainInputV1;
  let normalizedReadBack: FutureThemeChainInputV1;
  try {
    try {
      database.run("PRAGMA query_only = ON;");
      const schemaFailure = validateSchema(database);
      if (schemaFailure) {
        return failure("SCHEMA_MISMATCH", schemaFailure);
      }
      if (scalar(database, "PRAGMA integrity_check") !== "ok") {
        return failure("CORRUPT_SNAPSHOT", "SQLite integrity_check did not return exactly ok.");
      }
      if (rows(database, "PRAGMA foreign_key_check").length !== 0) {
        return failure("CORRUPT_SNAPSHOT", "SQLite foreign_key_check returned violations.");
      }

      const metadata = packageMetadata(database);
      const requiredMetadata: Record<string, string> = {
        format: "BRMFutureThemeChainProductSQLite",
        schemaVersion: String(FUTURE_THEME_CHAIN_PRODUCT_SCHEMA_VERSION),
        applicationId: String(FUTURE_THEME_CHAIN_PRODUCT_APPLICATION_ID),
        userVersion: String(FUTURE_THEME_CHAIN_PRODUCT_USER_VERSION),
        publicationId: pkg.receipt.publicationId,
        formulaId: pkg.receipt.formulaId,
        datasetId: pkg.receipt.datasetId,
        revisionId: pkg.receipt.revisionId,
        revisionNumber: String(pkg.receipt.revisionNumber),
        sourceIdentity: pkg.receipt.sourceIdentity,
        preparedContentSha256: pkg.receipt.preparedContentSha256,
        publicationStatus: "PUBLISHED" as "PUBLISHED",
      };
      for (const [key, value] of Object.entries(requiredMetadata)) {
        if (metadata.get(key) !== value) {
          return failure("IDENTITY_CONFLICT", `SQLite package metadata differs for ${key}.`);
        }
      }
      const selectedRevisionRows = rows(database,
        "SELECT revision_id,revision_number,publication_status FROM future_theme_revision WHERE revision_id=:revision_id",
        { ":revision_id": pkg.receipt.revisionId });
      if (selectedRevisionRows.length !== 1 ||
          selectedRevisionRows[0][1] !== pkg.receipt.revisionNumber ||
          selectedRevisionRows[0][2] !== "PUBLISHED") {
        return failure("CORRUPT_SNAPSHOT", "SQLite must contain exactly one requested PUBLISHED Revision.");
      }
    } catch (caught) {
      return failure("CORRUPT_SNAPSHOT",
        caught instanceof Error ? caught.message : "SQLite product verification failed.");
    }

    try {
      readBack = readBackPayload(database, pkg.receipt.revisionId);
    } catch (caught) {
      return failure("CORRUPT_SNAPSHOT",
        caught instanceof Error ? `Complete read-back failed: ${caught.message}` : "Complete read-back failed.");
    }

    const inputValidation = validateFutureThemeChainInputV1(readBack);
    if (!inputValidation.valid) {
      return failure("CORRUPT_SNAPSHOT", "SQLite read-back fails complete UNIT-C validation.");
    }
    if (readBack.formula.id !== pkg.receipt.formulaId ||
        readBack.dataset.datasetId !== pkg.receipt.datasetId ||
        readBack.revision.revisionId !== pkg.receipt.revisionId ||
        readBack.revision.revisionNumber !== pkg.receipt.revisionNumber ||
        readBack.revision.publicationStatus !== "PUBLISHED") {
      return failure("IDENTITY_CONFLICT", "SQLite read-back identities differ from the receipt.");
    }

    normalizedReadBack = normalizeFutureThemeChainInputV1(readBack);
    let preparedReadBackSha256: string;
    try {
      preparedReadBackSha256 = await sha.digest(new TextEncoder().encode(
        serializeCanonicalFutureThemeChainInputV1(normalizedReadBack),
      ));
    } catch {
      return failure("SOURCE_UNAVAILABLE", "Prepared read-back SHA-256 unavailable.");
    }
    if (preparedReadBackSha256 !== pkg.receipt.preparedContentSha256) {
      return failure("HASH_MISMATCH", "Prepared payload hash differs from SQLite read-back.");
    }
    if (JSON.stringify(canonicalize(normalizedReadBack)) !== JSON.stringify(canonicalize(pkg.payload))) {
      return failure("CORRUPT_SNAPSHOT", "SQLite read-back differs from the original canonical UNIT-C payload.");
    }
  } finally {
    try {
      database.close();
    } catch {
      // A close failure must not escape or trigger a second close.
    }
  }

  const snapshot = freezeValue({
    sourceClass: "TEST_SYNTHETIC" as const,
    identity: {
      formulaId: pkg.receipt.formulaId,
      datasetId: pkg.receipt.datasetId,
      revisionId: pkg.receipt.revisionId,
      revisionNumber: pkg.receipt.revisionNumber,
      publicationId: pkg.receipt.publicationId,
      sourceIdentity: pkg.receipt.sourceIdentity,
      schemaVersion: pkg.receipt.schemaVersion,
      manifestSha256,
      sqliteSha256,
      publicationStatus: "PUBLISHED" as const,
    },
    manifest: {
      manifestVersion: 1 as const,
      publicationId: pkg.receipt.publicationId,
      formulaId: pkg.receipt.formulaId,
      datasetId: pkg.receipt.datasetId,
      revisionId: pkg.receipt.revisionId,
      schemaVersion: 1,
      sqliteSha256,
      sourceIdentity: pkg.receipt.sourceIdentity,
      createdAt: pkg.receipt.publishedAt,
      publicationStatus: "PUBLISHED" as "PUBLISHED",
    },
    payload: normalizedReadBack,
    manifestByteLength: pkg.manifestBytes.byteLength,
    sqliteByteLength: pkg.sqliteBytes.byteLength,
  });

  return freezeValue({
    status: "SNAPSHOT",
    snapshot,
    manifestSha256,
    sqliteSha256,
    manifestByteLength: pkg.manifestBytes.byteLength,
    sqliteByteLength: pkg.sqliteBytes.byteLength,
    readBack: normalizedReadBack,
    receipt: pkg.receipt,
    trustClass: "SYNTHETIC_RECEIPT_VALID",
  });
}

export function createSyntheticFutureThemeChainProductSnapshotProvider(
  options: FutureThemeChainProductSnapshotProviderOptions,
) {
  return Object.freeze({
    async readSnapshot(request: FutureThemeChainReaderRequest) {
      const result = await verifyFutureThemeChainProductSnapshot(
        request,
        options.package,
        options.initializeSqlJs,
      );
      if (result.status !== "SNAPSHOT") {
        if (result.status === "NOT_FOUND") return { status: "NOT_FOUND" as const };
        if (result.status === "SOURCE_UNAVAILABLE") return { status: "SOURCE_UNAVAILABLE" as const };
        return { status: "RECOVERY_REQUIRED" as const };
      }
      return { status: "SNAPSHOT" as const, snapshot: result.snapshot };
    },
  });
}
