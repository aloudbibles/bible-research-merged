import type { Database, SqlJsStatic, SqlValue } from "sql.js";
import type {
  FutureThemeChainReaderRequest,
  FutureThemeChainSnapshotProvider,
  FutureThemeChainSnapshotProviderOutcome,
  FutureThemeChainSnapshotReceipt,
} from "../../application/futureThemeChainReader/FutureThemeChainReaderTypes.js";
import {
  normalizeFutureThemeChainInputV1,
  validateFutureThemeChainInputV1,
  type FutureThemeChainAnchor,
  type FutureThemeChainChapter,
  type FutureThemeChainChapterMember,
  type FutureThemeChainInputV1,
  type FutureThemeChainMember,
  type FutureThemeChainNote,
  type FutureThemeChainStep,
  type FutureThemeChainStepMember,
  type FutureThemeChainTransition,
  type FutureThemeChainRevision,
} from "../../core/futureThemeChain/index.js";
import {
  validateFutureThemeChainPublicationIdentityV1,
  validateFutureThemeChainPublicationManifestV1,
} from "../../core/futureThemeChainPublication/index.js";
import type { FutureThemeChainPublicationIdentityV1 } from "../../core/futureThemeChainPublication/FutureThemeChainPublicationV1.js";
import { initializeSqlJs } from "../sqlite/initializeSqlJs.js";
import { WebCryptoSha256Provider } from "../crypto/WebCryptoSha256Provider.js";
import type {
  FutureThemeChainSnapshotVerificationProviderOptions,
  FutureThemeChainSyntheticPackage,
  FutureThemeChainSyntheticVerificationFailure,
  FutureThemeChainSyntheticVerificationResult,
} from "./FutureThemeChainSnapshotVerificationTypes.js";

const SHA256_PATTERN = /^[a-f0-9]{64}$/;
const CANDIDATE_APPLICATION_ID = 0x42544432;
const CANDIDATE_SCHEMA_VERSION = 1;

const REQUIRED_TABLES = [
  "candidate_manifest",
  "future_theme_formula",
  "future_theme_dataset",
  "future_theme_revision",
  "future_theme_member",
  "future_theme_chapter",
  "future_theme_chapter_member",
  "future_theme_step",
  "future_theme_step_member",
  "future_theme_anchor",
  "future_theme_transition",
  "future_theme_note",
  "future_theme_research_metadata",
] as const;

const REQUIRED_COLUMNS: Readonly<Record<(typeof REQUIRED_TABLES)[number], readonly string[]>> = {
  candidate_manifest: ["key", "value"],
  future_theme_formula: ["formula_id", "expression", "title", "summary", "formula_specific_json", "expression_specific_json"],
  future_theme_dataset: ["dataset_id", "formula_id", "dataset_code", "title", "dataset_specific_json"],
  future_theme_revision: ["revision_id", "dataset_id", "revision_number", "parent_revision_id", "supersedes_revision_id", "publication_status", "change_summary", "revision_specific_json"],
  future_theme_member: ["member_id", "revision_id", "member_key", "work_code", "book_code", "book_label", "start_chapter", "end_chapter", "canonical_order", "member_specific_json"],
  future_theme_chapter: ["chapter_theme_id", "revision_id", "sequence_no", "parent_chapter_theme_id", "theme_name", "theme_short_label", "common_question", "compact_question", "boundary_counterevidence", "research_status", "research_confidence", "display_order", "chapter_specific_json"],
  future_theme_chapter_member: ["chapter_member_id", "revision_id", "chapter_theme_id", "member_id", "chapter_number", "summary", "action_chain", "member_specific_json"],
  future_theme_step: ["theme_step_id", "revision_id", "chapter_theme_id", "step_no", "focus", "correspondence", "display_order", "step_specific_json"],
  future_theme_step_member: ["step_member_id", "revision_id", "theme_step_id", "member_id", "source_reference", "observation", "reference_kind", "member_specific_json"],
  future_theme_anchor: ["anchor_id", "revision_id", "step_member_id", "anchor_order", "work_code", "book_code", "start_chapter", "start_verse", "end_chapter", "end_verse", "source_reference", "anchor_specific_json"],
  future_theme_transition: ["transition_id", "revision_id", "from_chapter_theme_id", "to_chapter_theme_id", "transition_label", "explanation", "strength_label", "transition_specific_json"],
  future_theme_note: ["note_id", "revision_id", "chapter_theme_id", "note_type", "title", "content", "display_order", "note_specific_json"],
  future_theme_research_metadata: ["scope", "entity_id", "revision_id", "metadata_json"],
};

const REQUIRED_PRIMARY_KEYS: Readonly<Record<(typeof REQUIRED_TABLES)[number], readonly string[]>> = {
  candidate_manifest: ["key"],
  future_theme_formula: ["formula_id"],
  future_theme_dataset: ["dataset_id"],
  future_theme_revision: ["revision_id"],
  future_theme_member: ["member_id"],
  future_theme_chapter: ["chapter_theme_id"],
  future_theme_chapter_member: ["chapter_member_id"],
  future_theme_step: ["theme_step_id"],
  future_theme_step_member: ["step_member_id"],
  future_theme_anchor: ["anchor_id"],
  future_theme_transition: ["transition_id"],
  future_theme_note: ["note_id"],
  future_theme_research_metadata: ["scope", "entity_id"],
};

const REQUIRED_FOREIGN_KEYS: Readonly<Record<(typeof REQUIRED_TABLES)[number], readonly string[]>> = {
  candidate_manifest: [],
  future_theme_formula: [],
  future_theme_dataset: ["formula_id->future_theme_formula.formula_id"],
  future_theme_revision: [
    "dataset_id->future_theme_dataset.dataset_id",
    "parent_revision_id,dataset_id->future_theme_revision.revision_id,dataset_id",
    "supersedes_revision_id,dataset_id->future_theme_revision.revision_id,dataset_id",
  ],
  future_theme_member: ["revision_id->future_theme_revision.revision_id"],
  future_theme_chapter: [
    "revision_id->future_theme_revision.revision_id",
    "parent_chapter_theme_id,revision_id->future_theme_chapter.chapter_theme_id,revision_id",
  ],
  future_theme_chapter_member: [
    "revision_id->future_theme_revision.revision_id",
    "chapter_theme_id,revision_id->future_theme_chapter.chapter_theme_id,revision_id",
    "member_id,revision_id->future_theme_member.member_id,revision_id",
  ],
  future_theme_step: [
    "revision_id->future_theme_revision.revision_id",
    "chapter_theme_id,revision_id->future_theme_chapter.chapter_theme_id,revision_id",
  ],
  future_theme_step_member: [
    "revision_id->future_theme_revision.revision_id",
    "theme_step_id,revision_id->future_theme_step.theme_step_id,revision_id",
    "member_id,revision_id->future_theme_member.member_id,revision_id",
  ],
  future_theme_anchor: [
    "revision_id->future_theme_revision.revision_id",
    "step_member_id,revision_id->future_theme_step_member.step_member_id,revision_id",
  ],
  future_theme_transition: [
    "revision_id->future_theme_revision.revision_id",
    "from_chapter_theme_id,revision_id->future_theme_chapter.chapter_theme_id,revision_id",
    "to_chapter_theme_id,revision_id->future_theme_chapter.chapter_theme_id,revision_id",
  ],
  future_theme_note: [
    "revision_id->future_theme_revision.revision_id",
    "chapter_theme_id,revision_id->future_theme_chapter.chapter_theme_id,revision_id",
  ],
  future_theme_research_metadata: ["revision_id->future_theme_revision.revision_id"],
};

const REQUIRED_UNIQUE_COLUMNS: Readonly<Record<(typeof REQUIRED_TABLES)[number], readonly (readonly string[])[]>> = {
  candidate_manifest: [],
  future_theme_formula: [],
  future_theme_dataset: [["dataset_code"], ["dataset_id", "formula_id"]],
  future_theme_revision: [["dataset_id", "revision_number"], ["revision_id", "dataset_id"]],
  future_theme_member: [["revision_id", "member_key"], ["revision_id", "canonical_order"], ["member_id", "revision_id"]],
  future_theme_chapter: [["revision_id", "sequence_no"], ["revision_id", "display_order"], ["chapter_theme_id", "revision_id"]],
  future_theme_chapter_member: [["chapter_theme_id", "member_id"]],
  future_theme_step: [["chapter_theme_id", "display_order"], ["theme_step_id", "revision_id"]],
  future_theme_step_member: [["theme_step_id", "member_id"], ["step_member_id", "revision_id"]],
  future_theme_anchor: [["step_member_id", "anchor_order"]],
  future_theme_transition: [["revision_id", "from_chapter_theme_id", "to_chapter_theme_id"]],
  future_theme_note: [],
  future_theme_research_metadata: [],
};

function freezeValue<T>(value: T): T {
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return Object.freeze(value.map((item) => freezeValue(item))) as T;
  const copy: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value as object)) copy[key] = freezeValue(item);
  return Object.freeze(copy) as T;
}

function failure(status: FutureThemeChainSyntheticVerificationFailure["status"], message: string): FutureThemeChainSyntheticVerificationFailure {
  return freezeValue({ status, code: status, message });
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function parseJson<T>(value: unknown, field: string): T {
  if (typeof value !== "string") throw new Error(`Missing ${field}.`);
  return JSON.parse(value) as T;
}

function scalar(database: Database, sql: string): SqlValue {
  return database.exec(sql)[0]?.values[0]?.[0] ?? null;
}

function rows(database: Database, sql: string): unknown[][] {
  return database.exec(sql)[0]?.values ?? [];
}

function firstRow(database: Database, sql: string): unknown[] | null {
  const row = database.exec(sql)[0]?.values[0];
  return row ?? null;
}

function validateRequest(request: unknown): request is FutureThemeChainReaderRequest {
  if (!isObject(request) ||
      request.kind !== "EXACT_REVISION" ||
      !isNonEmpty(request.formulaId) ||
      !isNonEmpty(request.datasetId) ||
      !isNonEmpty(request.revisionId) ||
      !isNonEmpty(request.publicationId) ||
      (request.formulaId !== "formula-translation-n-plus-644" &&
       request.formulaId !== "formula-translation-n-plus-737")) {
    return false;
  }
  return true;
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (!isObject(value)) return value;
  const copy: Record<string, unknown> = {};
  for (const key of Object.keys(value).sort()) copy[key] = canonicalize(value[key]);
  return copy;
}

function validateSchema(database: Database): string | null {
  const applicationId = scalar(database, "PRAGMA application_id");
  if (applicationId !== CANDIDATE_APPLICATION_ID) return "SQLite application_id does not match the synthetic candidate schema.";
  const userVersion = scalar(database, "PRAGMA user_version");
  if (userVersion !== CANDIDATE_SCHEMA_VERSION) return "SQLite user_version does not match the synthetic candidate schema.";

  const tableRows = rows(database,
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name");
  const actualTables = tableRows.map((row) => row[0]).filter((value): value is string => typeof value === "string");
  const expectedTables = [...REQUIRED_TABLES].sort();
  if (JSON.stringify(actualTables) !== JSON.stringify(expectedTables)) {
    return "SQLite table surface does not match the synthetic candidate schema.";
  }

  for (const table of REQUIRED_TABLES) {
    const columnRows = rows(database, `PRAGMA table_info(${table})`);
    const actualColumns = columnRows.map((row) => row[1]).filter((value): value is string => typeof value === "string");
    if (JSON.stringify(actualColumns) !== JSON.stringify(REQUIRED_COLUMNS[table])) {
      return `SQLite columns do not match the synthetic schema for ${table}.`;
    }

    const primaryKeys = columnRows
      .filter((row) => typeof row[5] === "number" && (row[5] as number) > 0)
      .sort((left, right) => (left[5] as number) - (right[5] as number))
      .map((row) => row[1])
      .filter((value): value is string => typeof value === "string");
    if (JSON.stringify(primaryKeys) !== JSON.stringify(REQUIRED_PRIMARY_KEYS[table])) {
      return `SQLite primary key does not match the synthetic schema for ${table}.`;
    }

    const foreignKeys = rows(database, `PRAGMA foreign_key_list(${table})`)
      .reduce<Array<{ id: number; seq: number; table: string; from: string; to: string }>>((all, row) => {
        all.push({
          id: row[0] as number,
          seq: row[1] as number,
          table: row[2] as string,
          from: row[3] as string,
          to: row[4] as string,
        });
        return all;
      }, [])
      .sort((left, right) => left.id - right.id || left.seq - right.seq);
    const groupedForeignKeys = new Map<string, string[]>();
    for (const foreignKey of foreignKeys) {
      const key = `${foreignKey.id}`;
      const existing = groupedForeignKeys.get(key) ?? [];
      existing.push(`${foreignKey.from}->${foreignKey.table}.${foreignKey.to}`);
      groupedForeignKeys.set(key, existing);
    }
    const actualForeignKeys = [...groupedForeignKeys.values()]
      .map((parts) => {
        if (parts.length === 1) return parts[0];
        const sources = parts.map((part) => part.split("->")[0]).join(",");
        const targets = parts[0].split("->")[1];
        const targetParts = targets.split(".");
        const targetTable = targetParts[0];
        const targetColumns = parts.map((part) => part.split("->")[1].split(".")[1]).join(",");
        return `${sources}->${targetTable}.${targetColumns}`;
      })
      .sort();
    if (JSON.stringify(actualForeignKeys) !== JSON.stringify([...REQUIRED_FOREIGN_KEYS[table]].sort())) {
      return `SQLite foreign keys do not match the synthetic schema for ${table}.`;
    }

    const uniqueConstraints: string[][] = [];
    for (const indexRow of rows(database, `PRAGMA index_list(${table})`)) {
      const origin = indexRow[3];
      const indexName = indexRow[1];
      const isUnique = indexRow[2] === 1;
      if (typeof indexName !== "string") continue;
      if (origin === "c") {
        return `SQLite contains an unexpected explicit index for ${table}: ${indexName}.`;
      }
      if (!isUnique || origin !== "u") continue;
      const columns = rows(database, `PRAGMA index_info(${JSON.stringify(indexName).slice(1, -1)})`)
        .map((row) => row[2])
        .filter((value): value is string => typeof value === "string");
      uniqueConstraints.push(columns);
    }
    const canonicalUnique = (items: readonly (readonly string[])[]) =>
      items.map((item) => [...item].join("\u001f")).sort();
    if (JSON.stringify(canonicalUnique(uniqueConstraints)) !==
        JSON.stringify(canonicalUnique(REQUIRED_UNIQUE_COLUMNS[table]))) {
      return `SQLite unique constraints do not match the synthetic schema for ${table}.`;
    }
  }
  return null;
}

function readSqlSpecific<T>(value: unknown): Readonly<Record<string, unknown>> | undefined {
  if (typeof value !== "string") return undefined;
  const parsed = JSON.parse(value) as unknown;
  return isObject(parsed) ? freezeValue(parsed) : undefined;
}

function readBackPayload(database: Database): FutureThemeChainInputV1 {
  const formulaRow = firstRow(database,
    "SELECT formula_id,expression,title,summary,formula_specific_json,expression_specific_json FROM future_theme_formula");
  const datasetRow = firstRow(database,
    "SELECT dataset_id,dataset_code,title,dataset_specific_json FROM future_theme_dataset");
  const revisionRow = firstRow(database,
    "SELECT revision_id,revision_number,parent_revision_id,supersedes_revision_id,publication_status,change_summary,revision_specific_json FROM future_theme_revision");
  if (!formulaRow || !datasetRow || !revisionRow) throw new Error("Missing required identity record.");

  const formulaSpecific = readSqlSpecific(formulaRow[4]);
  const expressionSpecific = readSqlSpecific(formulaRow[5]);
  const expression = formulaRow[1] as "n+755";
  if (expression !== "n+755" && expression !== "n+644" && expression !== "n+737") {
    throw new Error("Unsupported Formula expression.");
  }
  if (expression === "n+755") throw new Error("n+755 is not eligible.");

  const revisions: FutureThemeChainRevision[] = rows(database,
    "SELECT revision_id,revision_number,parent_revision_id,supersedes_revision_id,publication_status,change_summary,revision_specific_json FROM future_theme_revision ORDER BY revision_number,revision_id")
    .map((row) => ({
      revisionId: row[0] as string,
      revisionNumber: row[1] as number,
      parentRevisionId: row[2] as string | null,
      supersedesRevisionId: row[3] as string | null,
      publicationStatus: row[4] as "DRAFT" | "PUBLISHED" | "SUPERSEDED",
      changeSummary: row[5] as string | null,
      revisionSpecific: readSqlSpecific(row[6]),
    }));

  const members: FutureThemeChainMember[] = rows(database,
    "SELECT member_id,member_key,work_code,book_code,book_label,start_chapter,end_chapter,canonical_order,member_specific_json FROM future_theme_member ORDER BY canonical_order,member_id")
    .map((row) => ({
      memberId: row[0] as string,
      memberKey: row[1] as string,
      workCode: row[2] as string,
      bookCode: row[3] as string,
      bookLabel: row[4] as string,
      startChapter: row[5] as number,
      endChapter: row[6] as number,
      canonicalOrder: row[7] as number,
      parentDatasetId: datasetRow[0] as string,
      memberSpecific: readSqlSpecific(row[8]),
    }));

  const chapterMembers: FutureThemeChainChapterMember[] = rows(database,
    "SELECT chapter_member_id,chapter_theme_id,member_id,chapter_number,summary,action_chain,member_specific_json FROM future_theme_chapter_member ORDER BY chapter_theme_id,member_id")
    .map((row) => ({
      chapterMemberId: row[0] as string,
      chapterThemeId: row[1] as string,
      memberId: row[2] as string,
      chapterNumber: row[3] as number,
      summary: row[4] as string,
      actionChain: row[5] as string | null,
      memberSpecific: readSqlSpecific(row[6]),
    }));

  const steps: FutureThemeChainStep[] = rows(database,
    "SELECT theme_step_id,chapter_theme_id,step_no,focus,correspondence,display_order,step_specific_json FROM future_theme_step ORDER BY display_order,theme_step_id")
    .map((row) => ({
      themeStepId: row[0] as string,
      chapterThemeId: row[1] as string,
      stepNo: row[2] as number | null,
      focus: row[3] as string,
      correspondence: row[4] as string | null,
      displayOrder: row[5] as number,
      stepSpecific: readSqlSpecific(row[6]),
    }));

  const stepMembers: FutureThemeChainStepMember[] = rows(database,
    "SELECT step_member_id,theme_step_id,member_id,source_reference,observation,reference_kind,member_specific_json FROM future_theme_step_member ORDER BY theme_step_id,member_id")
    .map((row) => ({
      stepMemberId: row[0] as string,
      stepThemeId: row[1] as string,
      memberId: row[2] as string,
      sourceReference: row[3] as string | null,
      observation: row[4] as string | null,
      referenceKind: row[5] as FutureThemeChainStepMember["referenceKind"],
      memberSpecific: readSqlSpecific(row[6]),
      anchors: [],
    }));

  const anchors: FutureThemeChainAnchor[] = rows(database,
    "SELECT anchor_id,step_member_id,anchor_order,work_code,book_code,start_chapter,start_verse,end_chapter,end_verse,source_reference,anchor_specific_json FROM future_theme_anchor ORDER BY step_member_id,anchor_order,anchor_id")
    .map((row) => ({
      anchorId: row[0] as string,
      anchorOrder: row[2] as number,
      workCode: row[3] as string,
      bookCode: row[4] as string,
      startChapter: row[5] as number,
      startVerse: row[6] as number | null,
      endChapter: row[7] as number,
      endVerse: row[8] as number | null,
      sourceReference: row[9] as string,
      parentStepMemberId: row[1] as string,
      anchorSpecific: readSqlSpecific(row[10]),
    }));

  for (const stepMember of stepMembers) {
    const stepAnchors = anchors.filter((anchor) => anchor.parentStepMemberId === stepMember.stepMemberId);
    (stepMember as { anchors: readonly FutureThemeChainAnchor[] }).anchors = Object.freeze(stepAnchors);
  }

  const transitions: FutureThemeChainTransition[] = rows(database,
    "SELECT transition_id,from_chapter_theme_id,to_chapter_theme_id,transition_label,explanation,strength_label,transition_specific_json FROM future_theme_transition ORDER BY transition_id")
    .map((row) => ({
      transitionId: row[0] as string,
      fromChapterThemeId: row[1] as string,
      toChapterThemeId: row[2] as string,
      transitionLabel: row[3] as string,
      explanation: row[4] as string | null,
      strengthLabel: row[5] as string | null,
      transitionSpecific: readSqlSpecific(row[6]),
    }));

  const notes: FutureThemeChainNote[] = rows(database,
    "SELECT note_id,chapter_theme_id,note_type,title,content,display_order,note_specific_json FROM future_theme_note ORDER BY display_order,note_id")
    .map((row) => ({
      noteId: row[0] as string,
      chapterThemeId: row[1] as string | null,
      noteType: row[2] as FutureThemeChainNote["noteType"],
      title: row[3] as string,
      content: row[4] as string,
      displayOrder: row[5] as number,
      noteSpecific: readSqlSpecific(row[6]),
    }));

  const chapters: FutureThemeChainChapter[] = rows(database,
    "SELECT chapter_theme_id,sequence_no,parent_chapter_theme_id,theme_name,theme_short_label,common_question,compact_question,boundary_counterevidence,research_status,research_confidence,display_order,chapter_specific_json FROM future_theme_chapter ORDER BY sequence_no,display_order,chapter_theme_id")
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
      chapterSpecific: readSqlSpecific(row[11]),
    }));

  const payload: FutureThemeChainInputV1 = {
    format: "BRMFutureThemeChainInput",
    version: 1,
    formula: {
      id: formulaRow[0] as string,
      expression,
      title: formulaRow[2] as string,
      summary: formulaRow[3] as string,
      formulaSpecific,
    },
    dataset: {
      datasetId: datasetRow[0] as string,
      datasetCode: datasetRow[1] as string,
      title: datasetRow[2] as string,
      datasetSpecific: readSqlSpecific(datasetRow[3]),
    },
    revision: {
      revisionId: revisionRow[0] as string,
      revisionNumber: revisionRow[1] as number,
      parentRevisionId: revisionRow[2] as string | null,
      supersedesRevisionId: revisionRow[3] as string | null,
      publicationStatus: revisionRow[4] as "DRAFT" | "PUBLISHED" | "SUPERSEDED",
      changeSummary: revisionRow[5] as string | null,
      revisionSpecific: readSqlSpecific(revisionRow[6]),
    },
    revisions,
    members,
    chapterMembers,
    chapters,
    steps,
    stepMembers,
    anchors: [],
    transitions,
    notes,
    ...(expression === "n+644" ? { nPlus644: expressionSpecific } : { nPlus737: expressionSpecific }),
  };

  const normalized = normalizeFutureThemeChainInputV1(payload);
  return normalized;
}

export async function verifyFutureThemeChainSnapshot(
  request: unknown,
  syntheticPackage: FutureThemeChainSyntheticPackage,
  initialize: () => Promise<SqlJsStatic>,
): Promise<FutureThemeChainSyntheticVerificationResult> {
  if (!validateRequest(request)) return failure("INVALID_REQUEST", "Exact snapshot request is malformed.");
  if (!syntheticPackage || !syntheticPackage.manifestBytes || !syntheticPackage.sqliteBytes) {
    return failure("NOT_FOUND", "Synthetic snapshot bytes are missing.");
  }

  let manifest: unknown;
  try {
    manifest = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(syntheticPackage.manifestBytes));
  } catch {
    return failure("INVALID_MANIFEST", "Manifest bytes are not valid UTF-8 JSON.");
  }
  if (!isObject(manifest)) return failure("INVALID_MANIFEST", "Manifest must be a JSON object.");
  if (manifest.manifestVersion !== 1) return failure("INVALID_MANIFEST", "Manifest schema is unsupported.");
  if (manifest.publicationStatus !== "PUBLISHED") return failure("INVALID_MANIFEST", "Manifest is not PUBLISHED.");

  const sha = new WebCryptoSha256Provider();

  let manifestSha256: string;
  let sqliteSha256: string;
  try {
    manifestSha256 = await sha.digest(syntheticPackage.manifestBytes);
    sqliteSha256 = await sha.digest(syntheticPackage.sqliteBytes);
  } catch {
    return failure("SOURCE_UNAVAILABLE", "SHA-256 verification is unavailable.");
  }

  const trusted = syntheticPackage.trustedReceipt;
  const sqliteHeader = new TextDecoder("ascii").decode(syntheticPackage.sqliteBytes.slice(0, 16));
  if (sqliteHeader !== "SQLite format 3\u0000") {
    return failure("CORRUPT_SNAPSHOT", "SQLite header is missing or unsupported.");
  }
  if (trusted.manifestSha256 !== manifestSha256) {
    return failure("HASH_MISMATCH", "Manifest bytes differ from the separately supplied synthetic receipt.");
  }
  if (trusted.sqliteSha256 !== sqliteSha256) {
    try {
      const sqlJs = await initialize();
      const probe = new sqlJs.Database(syntheticPackage.sqliteBytes.slice());
      probe.close();
    } catch {
      return failure("CORRUPT_SNAPSHOT", "SQLite bytes cannot be reopened in an isolated database.");
    }
    return failure("HASH_MISMATCH", "SQLite bytes differ from the separately supplied synthetic receipt.");
  }
  if (!SHA256_PATTERN.test(trusted.manifestSha256) || !SHA256_PATTERN.test(trusted.sqliteSha256)) {
    return failure("HASH_MISMATCH", "Synthetic receipt contains an invalid SHA-256 claim.");
  }
  if (!Number.isSafeInteger(trusted.manifestByteLength) ||
      !Number.isSafeInteger(trusted.sqliteByteLength) ||
      trusted.manifestByteLength !== syntheticPackage.manifestBytes.byteLength) {
    return failure("HASH_MISMATCH", "Manifest byte length differs from the synthetic receipt.");
  }
  if (trusted.sqliteByteLength !== syntheticPackage.sqliteBytes.byteLength) {
    return failure("HASH_MISMATCH", "SQLite byte length differs from the synthetic receipt.");
  }

  if (JSON.stringify(manifest) !== JSON.stringify(syntheticPackage.manifest)) {
    return failure("IDENTITY_CONFLICT", "Parsed Manifest differs from the supplied synthetic Manifest.");
  }
  if (typeof manifest.sqliteSha256 !== "string" || manifest.sqliteSha256 !== sqliteSha256) {
    return failure("HASH_MISMATCH", "Manifest SQLite hash differs from actual SQLite bytes.");
  }

  if (trusted.formulaId !== request.formulaId ||
      trusted.datasetId !== request.datasetId ||
      trusted.revisionId !== request.revisionId ||
      trusted.publicationId !== request.publicationId ||
      manifest.formulaId !== request.formulaId ||
      manifest.datasetId !== request.datasetId ||
      manifest.revisionId !== request.revisionId ||
      manifest.publicationId !== request.publicationId) {
    return failure("IDENTITY_CONFLICT", "Request, trusted receipt and Manifest identities conflict.");
  }

  const publicationIdentity: FutureThemeChainPublicationIdentityV1 = {
    publicationId: trusted.publicationId,
    formulaId: trusted.formulaId,
    datasetId: trusted.datasetId,
    revisionId: trusted.revisionId,
    candidateSha256: sqliteSha256,
    schemaVersion: trusted.schemaVersion,
    sourceIdentity: trusted.sourceIdentity,
  };
  if (!validateFutureThemeChainPublicationIdentityV1(publicationIdentity).valid) {
    return failure("SCHEMA_MISMATCH", "Synthetic Publication identity is invalid.");
  }
  if (!validateFutureThemeChainPublicationManifestV1(syntheticPackage.manifest, publicationIdentity).valid) {
    return failure("IDENTITY_CONFLICT", "Synthetic Manifest does not bind the trusted Publication identity.");
  }

  let sqlJs: SqlJsStatic;
  let database: Database | null = null;
  try {
    sqlJs = await initialize();
  } catch {
    return failure("SOURCE_UNAVAILABLE", "SQL.js initialization failed.");
  }
  try {
    database = new sqlJs.Database(syntheticPackage.sqliteBytes.slice());
  } catch {
    return failure("CORRUPT_SNAPSHOT", "SQLite bytes cannot be reopened in an isolated database.");
  }

  let readBack: FutureThemeChainInputV1 | null = null;
  try {
    database.run("PRAGMA query_only = ON;");
    let schemaFailure: string | null;
    try {
      schemaFailure = validateSchema(database);
    } catch (caught) {
      return failure("CORRUPT_SNAPSHOT",
        caught instanceof Error ? `SQLite structural validation failed: ${caught.message}` : "SQLite structural validation failed.");
    }
    if (schemaFailure) {
      return failure("SCHEMA_MISMATCH", schemaFailure);
    }
    const integrity = scalar(database, "PRAGMA integrity_check");
    if (integrity !== "ok") {
      return failure("CORRUPT_SNAPSHOT", "SQLite integrity_check did not return exactly ok.");
    }
    if (rows(database, "PRAGMA foreign_key_check").length !== 0) {
      return failure("CORRUPT_SNAPSHOT", "SQLite foreign_key_check returned violations.");
    }
    try {
      readBack = readBackPayload(database);
    } catch (caught) {
      return failure("CORRUPT_SNAPSHOT",
        caught instanceof Error ? `Complete semantic read-back failed: ${caught.message}` : "Complete semantic read-back failed.");
    }
    const validation = validateFutureThemeChainInputV1(readBack);
    if (!validation.valid) return failure("CORRUPT_SNAPSHOT", "Read-back payload fails complete UNIT-C validation.");
    if (readBack.formula.id !== trusted.formulaId ||
        readBack.dataset.datasetId !== trusted.datasetId ||
        readBack.revision.revisionId !== trusted.revisionId ||
        readBack.revision.revisionNumber !== trusted.revisionNumber ||
        readBack.revision.publicationStatus !== "PUBLISHED") {
      return failure("IDENTITY_CONFLICT", "SQLite read-back identities differ from the trusted synthetic receipt.");
    }
    if (JSON.stringify(canonicalize(readBack)) !== JSON.stringify(canonicalize(syntheticPackage.payload))) {
      return failure("CORRUPT_SNAPSHOT", "SQLite complete read-back differs from the synthetic expected payload.");
    }
  } finally {
    database?.close();
  }
  if (!readBack) return failure("CORRUPT_SNAPSHOT", "Complete SQLite read-back was not produced.");

  const snapshot: FutureThemeChainSnapshotReceipt = freezeValue({
    sourceClass: "TEST_SYNTHETIC",
    identity: {
      formulaId: trusted.formulaId,
      datasetId: trusted.datasetId,
      revisionId: trusted.revisionId,
      revisionNumber: trusted.revisionNumber,
      publicationId: trusted.publicationId,
      sourceIdentity: trusted.sourceIdentity,
      schemaVersion: trusted.schemaVersion,
      manifestSha256,
      sqliteSha256,
      publicationStatus: "PUBLISHED",
    },
    manifest: syntheticPackage.manifest,
    payload: readBack,
    manifestByteLength: syntheticPackage.manifestBytes.byteLength,
    sqliteByteLength: syntheticPackage.sqliteBytes.byteLength,
  });

  return freezeValue({
    status: "SNAPSHOT",
    snapshot,
    manifestSha256,
    sqliteSha256,
    manifestByteLength: syntheticPackage.manifestBytes.byteLength,
    sqliteByteLength: syntheticPackage.sqliteBytes.byteLength,
    readBack,
    trustClass: "SYNTHETIC_BYTE_VERIFIED",
  });
}

export class SyntheticFutureThemeChainSnapshotProvider implements FutureThemeChainSnapshotProvider {
  readonly #options: FutureThemeChainSnapshotVerificationProviderOptions;

  constructor(options: FutureThemeChainSnapshotVerificationProviderOptions) {
    this.#options = Object.freeze(options);
  }

  async readSnapshot(request: FutureThemeChainReaderRequest): Promise<FutureThemeChainSnapshotProviderOutcome> {
    const result = await verifyFutureThemeChainSnapshot(
      request,
      this.#options.package,
      this.#options.initializeSqlJs,
    );
    if (result.status === "SNAPSHOT") {
      if (result.snapshot.identity.manifestSha256 !== this.#options.package.trustedReceipt.manifestSha256 ||
          result.snapshot.identity.sqliteSha256 !== this.#options.package.trustedReceipt.sqliteSha256) {
        return { status: "RECOVERY_REQUIRED" };
      }
      return { status: "SNAPSHOT", snapshot: result.snapshot };
    }
    if (result.status === "NOT_FOUND") return { status: "NOT_FOUND" };
    if (result.status === "RECOVERY_REQUIRED") return { status: "RECOVERY_REQUIRED" };
    return { status: "SOURCE_UNAVAILABLE" };
  }
}

export function createSyntheticFutureThemeChainSnapshotProvider(
  options: Omit<FutureThemeChainSnapshotVerificationProviderOptions, "initializeSqlJs"> & {
    readonly initializeSqlJs?: () => Promise<SqlJsStatic>;
  },
): SyntheticFutureThemeChainSnapshotProvider {
  return new SyntheticFutureThemeChainSnapshotProvider({
    package: options.package,
    initializeSqlJs: options.initializeSqlJs ?? initializeSqlJs,
  });
}
