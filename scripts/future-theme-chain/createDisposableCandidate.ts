/// <reference types="node" />
import { createHash, randomUUID } from "node:crypto";
import { lstat, link, mkdir, open, readFile, realpath, rm, stat } from "node:fs/promises";
import { resolve, basename, sep, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Database, SqlJsStatic, SqlValue } from "sql.js";
import {
  normalizeFutureThemeChainInputV1,
  validateFutureThemeChainInputV1,
  type FutureThemeChainInputV1,
} from "../../src/core/futureThemeChain/index.js";
import { initializeNodeSqlJs } from "../bible/initializeNodeSqlJs.js";
import {
  FUTURE_THEME_CHAIN_CANDIDATE_APPLICATION_ID,
  FUTURE_THEME_CHAIN_CANDIDATE_SCHEMA_SQL,
  FUTURE_THEME_CHAIN_CANDIDATE_SCHEMA_VERSION,
} from "./disposableCandidateSchema.js";
import {
  DisposableFutureThemeChainCandidateError,
  canonicalJson,
  fail,
  specificJson,
  validateDisposableRevisionScope,
} from "./disposableCandidateValidation.js";

export interface CreateDisposableCandidateOptions {
  readonly input: unknown;
  readonly outputRoot: string;
  readonly candidateFileName: string;
  readonly repositoryRoot?: string;
  readonly testInsertFailureAfter?: string;
  readonly testAfterLockAcquired?: (lockPath: string, candidatePath: string) => void | Promise<void>;
  readonly testBeforeCandidateLink?: (candidatePath: string, temporaryPath: string) => void | Promise<void>;
  readonly testAfterCandidateLink?: (candidatePath: string, temporaryPath: string) => void | Promise<void>;
  readonly testBeforeCandidateReopen?: (candidatePath: string) => void | Promise<void>;
}

export interface DisposableCandidateCounts {
  readonly formula: number;
  readonly dataset: number;
  readonly revision: number;
  readonly member: number;
  readonly chapter: number;
  readonly step: number;
  readonly chapterMember: number;
  readonly stepMember: number;
  readonly anchor: number;
  readonly note: number;
  readonly transition: number;
  readonly researchMetadata: number;
}

export interface DisposableCandidateResult {
  readonly status: "CANDIDATE_VALIDATED";
  readonly candidatePath: string;
  readonly sha256: string;
  readonly byteLength: number;
  readonly applicationId: number;
  readonly userVersion: number;
  readonly counts: DisposableCandidateCounts;
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function isMissing(error: unknown): boolean {
  return (error as NodeJS.ErrnoException)?.code === "ENOENT";
}

function scalar(database: Database, sql: string): number | string | null {
  const row = database.exec(sql)[0]?.values[0]?.[0];
  return row as number | string | null;
}

function rows(database: Database, sql: string): unknown[][] {
  return database.exec(sql)[0]?.values ?? [];
}

function count(database: Database, table: string): number {
  const value = scalar(database, `SELECT COUNT(*) FROM ${table}`);
  if (typeof value !== "number") fail("SQLITE_INVALID_METADATA", `Count unavailable for ${table}.`);
  return value;
}

function text<T>(value: T | null | undefined): T | null {
  return value ?? null;
}

function nullIfUndefined<T>(value: T | undefined): T | null {
  return value === undefined ? null : value;
}

function outsideRepository(root: string, repositoryRoot: string): boolean {
  const resolvedRoot = resolve(root);
  const resolvedRepository = resolve(repositoryRoot);
  return resolvedRoot !== resolvedRepository &&
    !resolvedRoot.startsWith(resolvedRepository + sep);
}

function isWithin(realPath: string, realRoot: string): boolean {
  const normalizedPath = resolve(realPath);
  const normalizedRoot = resolve(realRoot);
  return normalizedPath === normalizedRoot ||
    normalizedPath.startsWith(normalizedRoot + sep);
}

async function realPathExistingOrNearest(path: string): Promise<string> {
  let current = resolve(path);
  while (true) {
    try {
      return await realpath(current);
    } catch (error) {
      if (!isMissing(error)) throw error;
      const parent = dirname(current);
      if (parent === current) throw error;
      current = parent;
    }
  }
}

async function assertSafeDisposableOutput(outputRoot: string, repositoryRoot: string): Promise<string> {
  const realRepository = await realPathExistingOrNearest(repositoryRoot);
  await mkdir(outputRoot, { recursive: true });

  const rootStat = await lstat(outputRoot);
  if (rootStat.isSymbolicLink()) {
    fail("CANDIDATE_OUTPUT_PATH_REJECTED", "Disposable output may not be a Symlink or Junction.");
  }

  const realOutput = await realpath(outputRoot);
  for (const protectedName of ["assets", "local-input", "local-output"]) {
    const protectedLexical = resolve(repositoryRoot, protectedName);
    let protectedReal: string | null = null;
    try {
      protectedReal = await realpath(protectedLexical);
    } catch (error) {
      if (!isMissing(error)) throw error;
    }
    if (isWithin(realOutput, resolve(protectedLexical)) ||
        (protectedReal !== null && isWithin(realOutput, protectedReal))) {
      fail("CANDIDATE_OUTPUT_PROTECTED_REJECTED",
        "Disposable output may not be under assets or local input/output.");
    }
  }
  if (isWithin(realOutput, realRepository)) {
    fail("CANDIDATE_OUTPUT_REPOSITORY_REJECTED", "Disposable output must be outside the repository.");
  }

  const candidateParentStat = await lstat(outputRoot);
  if (!candidateParentStat.isDirectory() || candidateParentStat.isSymbolicLink()) {
    fail("CANDIDATE_OUTPUT_PATH_REJECTED", "Disposable output must be a real directory.");
  }
  return realOutput;
}

function validateCandidateFileName(fileName: string): void {
  if (!fileName || basename(fileName) !== fileName || fileName.includes("/") || fileName.includes("\\") ||
      !fileName.toLowerCase().endsWith(".sqlite")) {
    fail("CANDIDATE_PATH_INVALID", "candidateFileName must be a single SQLite file name.");
  }
  if (/(\bassets\b|\blocal-input\b|\blocal-output\b)/i.test(fileName)) {
    fail("CANDIDATE_PATH_REJECTED", "Formal asset directory names are not allowed in Candidate file names.");
  }
}

function run(database: Database, sql: string, values: SqlValue[] = []): void {
  try {
    database.run(sql, values);
  } catch (error) {
    fail("SQLITE_INSERT_FAILED", "SQLite insertion failed.", {
      sql,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

function insertCandidateRecords(
  database: Database,
  input: FutureThemeChainInputV1,
  testInsertFailureAfter?: string,
): void {
  const revisionId = input.revision.revisionId;
  const formula = input.formula;
  const dataset = input.dataset;

  const canonicalInput = canonicalJson(input);
  run(database,
    "INSERT INTO candidate_manifest(key,value) VALUES(?,?)",
    ["normalized_input_json", canonicalInput]);
  run(database,
    "INSERT INTO candidate_manifest(key,value) VALUES(?,?)",
    ["normalized_input_sha256", sha256(new TextEncoder().encode(canonicalInput))]);
  run(database,
    "INSERT INTO candidate_manifest(key,value) VALUES(?,?)",
    ["schema_version", String(FUTURE_THEME_CHAIN_CANDIDATE_SCHEMA_VERSION)]);
  run(database,
    "INSERT INTO candidate_manifest(key,value) VALUES(?,?)",
    ["candidate_status", "COMMITTED_NOT_PUBLISHED"]);

  run(database,
    "INSERT INTO future_theme_formula(formula_id,expression,title,summary,formula_specific_json,expression_specific_json) VALUES(?,?,?,?,?,?)",
    [formula.id, formula.expression, text(formula.title), text(formula.summary),
      specificJson(formula.formulaSpecific), specificJson(formula.expression === "n+644" ? input.nPlus644 : input.nPlus737)]);

  run(database,
    "INSERT INTO future_theme_dataset(dataset_id,formula_id,dataset_code,title,dataset_specific_json) VALUES(?,?,?,?,?)",
    [dataset.datasetId, formula.id, dataset.datasetCode, dataset.title, specificJson(dataset.datasetSpecific)]);

  const revision = input.revision;
  run(database,
    "INSERT INTO future_theme_revision(revision_id,dataset_id,revision_number,parent_revision_id,supersedes_revision_id,publication_status,change_summary,revision_specific_json) VALUES(?,?,?,?,?,?,?,?)",
    [revision.revisionId, dataset.datasetId, revision.revisionNumber, revision.parentRevisionId,
      revision.supersedesRevisionId, revision.publicationStatus ?? null, text(revision.changeSummary),
      specificJson(revision.revisionSpecific)]);
  if (testInsertFailureAfter === "revision") fail("TEST_INSERT_FAILURE", "Synthetic transaction insertion failure.");

  run(database,
    "INSERT INTO future_theme_research_metadata(scope,entity_id,revision_id,metadata_json) VALUES(?,?,?,?)",
    ["revision", revision.revisionId, revision.revisionId, specificJson(revision.revisionSpecific)]);

  for (const member of input.members) {
    run(database,
      "INSERT INTO future_theme_member(member_id,revision_id,member_key,work_code,book_code,book_label,start_chapter,end_chapter,canonical_order,member_specific_json) VALUES(?,?,?,?,?,?,?,?,?,?)",
      [member.memberId, revisionId, member.memberKey, member.workCode, member.bookCode, member.bookLabel,
        member.startChapter, member.endChapter, member.canonicalOrder, specificJson(member.memberSpecific)]);
  }
  if (testInsertFailureAfter === "member") fail("TEST_INSERT_FAILURE", "Synthetic transaction insertion failure.");

  for (const chapter of input.chapters) {
    run(database,
      "INSERT INTO future_theme_chapter(chapter_theme_id,revision_id,sequence_no,parent_chapter_theme_id,theme_name,theme_short_label,common_question,compact_question,boundary_counterevidence,research_status,research_confidence,display_order,chapter_specific_json) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
      [chapter.chapterThemeId, revisionId, chapter.sequenceNo, chapter.parentChapterThemeId,
        chapter.themeName, chapter.themeShortLabel, chapter.commonQuestion, text(chapter.compactQuestion),
        text(chapter.boundaryCounterevidence), chapter.researchStatus, chapter.researchConfidence,
        chapter.displayOrder, specificJson(chapter.chapterSpecific)]);
  }

  for (const chapterMember of input.chapterMembers ?? []) {
    run(database,
      "INSERT INTO future_theme_chapter_member(chapter_member_id,revision_id,chapter_theme_id,member_id,chapter_number,summary,action_chain,member_specific_json) VALUES(?,?,?,?,?,?,?,?)",
      [chapterMember.chapterMemberId, revisionId, chapterMember.chapterThemeId, chapterMember.memberId,
        chapterMember.chapterNumber, chapterMember.summary, text(chapterMember.actionChain),
        specificJson(chapterMember.memberSpecific)]);
  }

  for (const step of input.steps ?? []) {
    run(database,
      "INSERT INTO future_theme_step(theme_step_id,revision_id,chapter_theme_id,step_no,focus,correspondence,display_order,step_specific_json) VALUES(?,?,?,?,?,?,?,?)",
      [step.themeStepId, revisionId, step.chapterThemeId, nullIfUndefined(step.stepNo),
        step.focus, text(step.correspondence), step.displayOrder, specificJson(step.stepSpecific)]);
  }

  for (const stepMember of input.stepMembers ?? []) {
    run(database,
      "INSERT INTO future_theme_step_member(step_member_id,revision_id,theme_step_id,member_id,source_reference,observation,reference_kind,member_specific_json) VALUES(?,?,?,?,?,?,?,?)",
      [stepMember.stepMemberId, revisionId, stepMember.stepThemeId, stepMember.memberId,
        text(stepMember.sourceReference), text(stepMember.observation), stepMember.referenceKind,
        specificJson(stepMember.memberSpecific)]);
  }

  for (const anchor of input.anchors ?? []) {
    run(database,
      "INSERT INTO future_theme_anchor(anchor_id,revision_id,step_member_id,anchor_order,work_code,book_code,start_chapter,start_verse,end_chapter,end_verse,source_reference,anchor_specific_json) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
      [anchor.anchorId, revisionId, anchor.parentStepMemberId, anchor.anchorOrder, anchor.workCode,
        anchor.bookCode, anchor.startChapter,         anchor.startVerse ?? null, anchor.endChapter,
        anchor.endVerse ?? null, anchor.sourceReference, specificJson(anchor.anchorSpecific)]);
  }
  if (testInsertFailureAfter === "anchor") fail("TEST_INSERT_FAILURE", "Synthetic transaction insertion failure.");

  for (const transition of input.transitions ?? []) {
    run(database,
      "INSERT INTO future_theme_transition(transition_id,revision_id,from_chapter_theme_id,to_chapter_theme_id,transition_label,explanation,strength_label,transition_specific_json) VALUES(?,?,?,?,?,?,?,?)",
      [transition.transitionId, revisionId, transition.fromChapterThemeId, transition.toChapterThemeId,
        transition.transitionLabel, text(transition.explanation), text(transition.strengthLabel),
        specificJson(transition.transitionSpecific)]);
  }

  for (const note of [...(input.notes ?? []), ...(input.datasetNotes ?? [])]) {
    run(database,
      "INSERT INTO future_theme_note(note_id,revision_id,chapter_theme_id,note_type,title,content,display_order,note_specific_json) VALUES(?,?,?,?,?,?,?,?)",
      [note.noteId, revisionId, note.chapterThemeId, note.noteType, note.title, note.content,
        note.displayOrder, specificJson(note.noteSpecific)]);
  }

  run(database,
    "INSERT INTO future_theme_research_metadata(scope,entity_id,revision_id,metadata_json) VALUES(?,?,?,?)",
    ["formula", formula.id, null, specificJson(formula.formulaSpecific)]);
  run(database,
    "INSERT INTO future_theme_research_metadata(scope,entity_id,revision_id,metadata_json) VALUES(?,?,?,?)",
    ["dataset", dataset.datasetId, revisionId, specificJson(dataset.datasetSpecific)]);

  for (const member of input.members) run(database,
    "INSERT INTO future_theme_research_metadata(scope,entity_id,revision_id,metadata_json) VALUES(?,?,?,?)",
    ["member", member.memberId, revisionId, specificJson(member.memberSpecific)]);
  for (const chapter of input.chapters) run(database,
    "INSERT INTO future_theme_research_metadata(scope,entity_id,revision_id,metadata_json) VALUES(?,?,?,?)",
    ["chapter", chapter.chapterThemeId, revisionId, specificJson(chapter.chapterSpecific)]);
  for (const step of input.steps ?? []) run(database,
    "INSERT INTO future_theme_research_metadata(scope,entity_id,revision_id,metadata_json) VALUES(?,?,?,?)",
    ["step", step.themeStepId, revisionId, specificJson(step.stepSpecific)]);
  for (const note of [...(input.notes ?? []), ...(input.datasetNotes ?? [])]) run(database,
    "INSERT INTO future_theme_research_metadata(scope,entity_id,revision_id,metadata_json) VALUES(?,?,?,?)",
    ["note", note.noteId, revisionId, specificJson(note.noteSpecific)]);
}

function validateInMemory(database: Database, input: FutureThemeChainInputV1): DisposableCandidateCounts {
  const foreignKeyViolations = rows(database, "PRAGMA foreign_key_check");
  if (foreignKeyViolations.length !== 0) {
    fail("SQLITE_FOREIGN_KEY_FAILURE", "foreign_key_check returned violations.", foreignKeyViolations);
  }
  if (scalar(database, "PRAGMA integrity_check") !== "ok") {
    fail("SQLITE_INTEGRITY_FAILURE", "integrity_check failed.");
  }
  const counts: DisposableCandidateCounts = {
    formula: count(database, "future_theme_formula"),
    dataset: count(database, "future_theme_dataset"),
    revision: count(database, "future_theme_revision"),
    member: count(database, "future_theme_member"),
    chapter: count(database, "future_theme_chapter"),
    step: count(database, "future_theme_step"),
    chapterMember: count(database, "future_theme_chapter_member"),
    stepMember: count(database, "future_theme_step_member"),
    anchor: count(database, "future_theme_anchor"),
    note: count(database, "future_theme_note"),
    transition: count(database, "future_theme_transition"),
    researchMetadata: count(database, "future_theme_research_metadata"),
  };
  if (counts.formula !== 1 || counts.dataset !== 1 || counts.revision !== 1) {
    fail("SQLITE_BUSINESS_SCOPE_INVALID", "Candidate must contain exactly one Formula, Dataset and Revision.");
  }
  if (counts.member !== input.members.length ||
      counts.chapter !== input.chapters.length ||
      counts.step !== (input.steps?.length ?? 0) ||
      counts.chapterMember !== (input.chapterMembers?.length ?? 0) ||
      counts.stepMember !== (input.stepMembers?.length ?? 0) ||
      counts.anchor !== (input.anchors?.length ?? 0) ||
      counts.note !== [...(input.notes ?? []), ...(input.datasetNotes ?? [])].length ||
      counts.transition !== (input.transitions?.length ?? 0)) {
    fail("SQLITE_BUSINESS_COUNT_MISMATCH", "Persisted business record counts do not match normalized input.");
  }
  const revisionRow = rows(database,
    "SELECT revision_id,dataset_id,revision_number,parent_revision_id,supersedes_revision_id FROM future_theme_revision");
  const expectedRevision = [input.revision.revisionId, input.dataset.datasetId, input.revision.revisionNumber, null, null];
  if (JSON.stringify(revisionRow[0]) !== JSON.stringify(expectedRevision)) {
    fail("SQLITE_REVISION_SCOPE_INVALID", "Persisted Revision identity or scope is incorrect.");
  }
  if (rows(database, "SELECT parent_revision_id FROM future_theme_revision WHERE parent_revision_id IS NOT NULL").length !== 0 ||
      rows(database, "SELECT supersedes_revision_id FROM future_theme_revision WHERE supersedes_revision_id IS NOT NULL").length !== 0) {
    fail("SQLITE_REVISION_SCOPE_INVALID", "Disposable Revision may not contain parent or supersedes links.");
  }
  validatePersistedBusinessFields(database, input);
  return counts;
}

function assertPersistedRows(
  database: Database,
  sql: string,
  expected: unknown[][],
  code: string,
  message: string,
): void {
  const actual = rows(database, sql);
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    fail(code, message, { actual, expected });
  }
}

function validatePersistedBusinessFields(
  database: Database,
  input: FutureThemeChainInputV1,
): void {
  assertPersistedRows(database,
    "SELECT formula_id,expression,title,summary,formula_specific_json,expression_specific_json FROM future_theme_formula",
    [[input.formula.id, input.formula.expression, text(input.formula.title), text(input.formula.summary),
      specificJson(input.formula.formulaSpecific),
      specificJson(input.formula.expression === "n+644" ? input.nPlus644 : input.nPlus737)]],
    "FORMULA_IDENTITY_MISMATCH",
    "Persisted Formula fields do not match normalized input.");

  assertPersistedRows(database,
    "SELECT dataset_id,formula_id,dataset_code,title,dataset_specific_json FROM future_theme_dataset",
    [[input.dataset.datasetId, input.formula.id, input.dataset.datasetCode, input.dataset.title,
      specificJson(input.dataset.datasetSpecific)]],
    "DATASET_IDENTITY_MISMATCH",
    "Persisted Dataset fields do not match normalized input.");

  assertPersistedRows(database,
    "SELECT revision_id,dataset_id,revision_number,parent_revision_id,supersedes_revision_id,publication_status,change_summary,revision_specific_json FROM future_theme_revision",
    [[input.revision.revisionId, input.dataset.datasetId, input.revision.revisionNumber,
      input.revision.parentRevisionId, input.revision.supersedesRevisionId,
      input.revision.publicationStatus ?? null, text(input.revision.changeSummary),
      specificJson(input.revision.revisionSpecific)]],
    "SQLITE_REVISION_SCOPE_INVALID",
    "Persisted Revision fields do not match normalized input.");

  assertPersistedRows(database,
    "SELECT member_id,revision_id,member_key,work_code,book_code,book_label,start_chapter,end_chapter,canonical_order,member_specific_json FROM future_theme_member ORDER BY canonical_order,member_id",
    input.members.map((member) => [
      member.memberId, input.revision.revisionId, member.memberKey, member.workCode, member.bookCode,
      member.bookLabel, member.startChapter, member.endChapter, member.canonicalOrder,
      specificJson(member.memberSpecific),
    ]),
    "BUSINESS_FIELD_MISMATCH_MEMBER",
    "Persisted Member fields do not match normalized input.");

  assertPersistedRows(database,
    "SELECT chapter_theme_id,revision_id,sequence_no,parent_chapter_theme_id,theme_name,theme_short_label,common_question,compact_question,boundary_counterevidence,research_status,research_confidence,display_order,chapter_specific_json FROM future_theme_chapter ORDER BY sequence_no,display_order,chapter_theme_id",
    input.chapters.map((chapter) => [
      chapter.chapterThemeId, input.revision.revisionId, chapter.sequenceNo,
      chapter.parentChapterThemeId, chapter.themeName, chapter.themeShortLabel,
      chapter.commonQuestion, text(chapter.compactQuestion),
      text(chapter.boundaryCounterevidence), chapter.researchStatus,
      chapter.researchConfidence, chapter.displayOrder,
      specificJson(chapter.chapterSpecific),
    ]),
    "BUSINESS_FIELD_MISMATCH_CHAPTER",
    "Persisted Chapter fields do not match normalized input.");

  assertPersistedRows(database,
    "SELECT chapter_member_id,revision_id,chapter_theme_id,member_id,chapter_number,summary,action_chain,member_specific_json FROM future_theme_chapter_member ORDER BY chapter_theme_id,member_id,chapter_member_id",
    (input.chapterMembers ?? []).map((member) => [
      member.chapterMemberId, input.revision.revisionId, member.chapterThemeId, member.memberId,
      member.chapterNumber, member.summary, text(member.actionChain),
      specificJson(member.memberSpecific),
    ]),
    "BUSINESS_FIELD_MISMATCH_CHAPTER_MEMBER",
    "Persisted Chapter Member fields do not match normalized input.");

  assertPersistedRows(database,
    "SELECT theme_step_id,revision_id,chapter_theme_id,step_no,focus,correspondence,display_order,step_specific_json FROM future_theme_step ORDER BY display_order,theme_step_id",
    (input.steps ?? []).map((step) => [
      step.themeStepId, input.revision.revisionId, step.chapterThemeId,
      nullIfUndefined(step.stepNo), step.focus, text(step.correspondence),
      step.displayOrder, specificJson(step.stepSpecific),
    ]),
    "BUSINESS_FIELD_MISMATCH_STEP",
    "Persisted Step fields do not match normalized input.");

  assertPersistedRows(database,
    "SELECT step_member_id,revision_id,theme_step_id,member_id,source_reference,observation,reference_kind,member_specific_json FROM future_theme_step_member ORDER BY theme_step_id,member_id,step_member_id",
    (input.stepMembers ?? []).map((member) => [
      member.stepMemberId, input.revision.revisionId, member.stepThemeId, member.memberId,
      text(member.sourceReference), text(member.observation), member.referenceKind,
      specificJson(member.memberSpecific),
    ]),
    "BUSINESS_FIELD_MISMATCH_STEP_MEMBER",
    "Persisted Step Member fields do not match normalized input.");

  assertPersistedRows(database,
    "SELECT anchor_id,revision_id,step_member_id,anchor_order,work_code,book_code,start_chapter,start_verse,end_chapter,end_verse,source_reference,anchor_specific_json FROM future_theme_anchor ORDER BY step_member_id,anchor_order,anchor_id",
    (input.anchors ?? []).map((anchor) => [
      anchor.anchorId, input.revision.revisionId, anchor.parentStepMemberId, anchor.anchorOrder,
      anchor.workCode, anchor.bookCode, anchor.startChapter, text(anchor.startVerse),
      anchor.endChapter, text(anchor.endVerse), anchor.sourceReference,
      specificJson(anchor.anchorSpecific),
    ]),
    "BUSINESS_FIELD_MISMATCH_ANCHOR",
    "Persisted Anchor fields do not match normalized input.");

  assertPersistedRows(database,
    "SELECT transition_id,revision_id,from_chapter_theme_id,to_chapter_theme_id,transition_label,explanation,strength_label,transition_specific_json FROM future_theme_transition ORDER BY transition_id",
    (input.transitions ?? []).map((transition) => [
      transition.transitionId, input.revision.revisionId,
      transition.fromChapterThemeId, transition.toChapterThemeId,
      transition.transitionLabel, text(transition.explanation),
      text(transition.strengthLabel), specificJson(transition.transitionSpecific),
    ]),
    "BUSINESS_FIELD_MISMATCH_TRANSITION",
    "Persisted Transition fields do not match normalized input.");

  const notes = [...(input.notes ?? []), ...(input.datasetNotes ?? [])];
  assertPersistedRows(database,
    "SELECT note_id,revision_id,chapter_theme_id,note_type,title,content,display_order,note_specific_json FROM future_theme_note ORDER BY COALESCE(chapter_theme_id,''),display_order,note_id",
    notes.map((note) => [
      note.noteId, input.revision.revisionId, text(note.chapterThemeId),
      note.noteType, note.title, note.content, note.displayOrder,
      specificJson(note.noteSpecific),
    ]),
    "BUSINESS_FIELD_MISMATCH_NOTE",
    "Persisted Note fields do not match normalized input.");

  const metadata: unknown[][] = [
    ["revision", input.revision.revisionId, input.revision.revisionId, specificJson(input.revision.revisionSpecific)],
    ["formula", input.formula.id, null, specificJson(input.formula.formulaSpecific)],
    ["dataset", input.dataset.datasetId, input.revision.revisionId, specificJson(input.dataset.datasetSpecific)],
  ];
  for (const member of input.members) metadata.push(["member", member.memberId, input.revision.revisionId, specificJson(member.memberSpecific)]);
  for (const chapter of input.chapters) metadata.push(["chapter", chapter.chapterThemeId, input.revision.revisionId, specificJson(chapter.chapterSpecific)]);
  for (const step of input.steps ?? []) metadata.push(["step", step.themeStepId, input.revision.revisionId, specificJson(step.stepSpecific)]);
  for (const note of notes) metadata.push(["note", note.noteId, input.revision.revisionId, specificJson(note.noteSpecific)]);
  metadata.sort((left, right) => {
    const scope = String(left[0]).localeCompare(String(right[0]));
    return scope !== 0 ? scope : String(left[1]).localeCompare(String(right[1]));
  });
  assertPersistedRows(database,
    "SELECT scope,entity_id,revision_id,metadata_json FROM future_theme_research_metadata ORDER BY scope,entity_id",
    metadata,
    "BUSINESS_FIELD_MISMATCH_RESEARCH_METADATA",
    "Persisted Research Metadata fields do not match normalized input.");
}

function validateNormalizedInput(value: unknown): FutureThemeChainInputV1 {
  const validation = validateFutureThemeChainInputV1(value);
  if (!validation.valid) {
    throw new DisposableFutureThemeChainCandidateError(
      "FUTURE_THEME_CHAIN_INPUT_INVALID",
      "UNIT-C validation failed.",
      validation.issues,
    );
  }
  let normalized: FutureThemeChainInputV1;
  try {
    normalized = normalizeFutureThemeChainInputV1(value);
  } catch (error) {
    if (error instanceof DisposableFutureThemeChainCandidateError) throw error;
    throw new DisposableFutureThemeChainCandidateError(
      "FUTURE_THEME_CHAIN_INPUT_NORMALIZATION_FAILED",
      "UNIT-C normalization failed.",
      error instanceof Error ? error.message : String(error),
    );
  }
  validateDisposableRevisionScope(normalized);
  return normalized;
}

async function exists(path: string): Promise<boolean> {
  try {
    await lstat(path);
    return true;
  } catch (error) {
    if (isMissing(error)) return false;
    throw error;
  }
}

interface LockOwnerMarker {
  readonly kind: "BRM_DISPOSABLE_WRITER_LOCK";
  readonly ownerToken: string;
  readonly pid: number;
}

interface LockFileIdentity {
  readonly dev: number;
  readonly ino: number;
}

function processIsAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException)?.code;
    return code !== "ESRCH";
  }
}

async function classifyExistingLock(lockPath: string): Promise<never> {
  let bytes: Uint8Array;
  try {
    bytes = await readFile(lockPath);
  } catch (error) {
    if (isMissing(error)) {
      throw new DisposableFutureThemeChainCandidateError(
        "RECOVERY_REQUIRED",
        "The lock disappeared while its ownership was being verified.",
      );
    }
    throw error;
  }
  let marker: Partial<LockOwnerMarker>;
  try {
    marker = JSON.parse(Buffer.from(bytes).toString("utf8")) as Partial<LockOwnerMarker>;
  } catch {
    throw new DisposableFutureThemeChainCandidateError(
      "RECOVERY_REQUIRED",
      "An unrecognized lock is present; automatic recovery is not allowed.",
    );
  }
  if (marker.kind !== "BRM_DISPOSABLE_WRITER_LOCK" ||
      typeof marker.ownerToken !== "string" ||
      typeof marker.pid !== "number" ||
      !Number.isSafeInteger(marker.pid) ||
      marker.pid <= 0) {
    throw new DisposableFutureThemeChainCandidateError(
      "RECOVERY_REQUIRED",
      "An unrecognized lock is present; automatic recovery is not allowed.",
    );
  }
  if (processIsAlive(marker.pid)) {
    throw new DisposableFutureThemeChainCandidateError(
      "LOCK_CONFLICT",
      "Another Writer is using the Candidate path.",
    );
  }
  throw new DisposableFutureThemeChainCandidateError(
    "RECOVERY_REQUIRED",
    "A lock with uncertain process ownership is present; automatic recovery is not allowed.",
  );
}

async function acquireWriterLock(lockPath: string): Promise<{
  readonly handle: Awaited<ReturnType<typeof open>>;
  readonly ownerToken: string;
  readonly lockIdentity: LockFileIdentity;
}> {
  let handle: Awaited<ReturnType<typeof open>>;
  try {
    handle = await open(lockPath, "wx");
  } catch (error) {
    if ((error as NodeJS.ErrnoException)?.code === "EEXIST") {
      await classifyExistingLock(lockPath);
    }
    throw error;
  }
  const ownerToken = randomUUID();
  const marker: LockOwnerMarker = {
    kind: "BRM_DISPOSABLE_WRITER_LOCK",
    ownerToken,
    pid: process.pid,
  };
  try {
    await handle.writeFile(Buffer.from(JSON.stringify(marker), "utf8"));
    await handle.sync();
    const lockIdentity = await lstat(lockPath);
    return {
      handle,
      ownerToken,
      lockIdentity: { dev: lockIdentity.dev, ino: lockIdentity.ino },
    };
  } catch (error) {
    await handle.close();
    await rm(lockPath, { force: true });
    throw error;
  }
}

async function releaseOwnedWriterLock(
  handle: Awaited<ReturnType<typeof open>> | null,
  lockPath: string,
  ownerToken: string | null,
  lockIdentity: LockFileIdentity | null,
): Promise<void> {
  if (handle === null || ownerToken === null || lockIdentity === null) return;
  try {
    await handle.close();
  } catch {
    return;
  }
  let lockStat;
  let bytes: Uint8Array;
  try {
    lockStat = await lstat(lockPath);
  } catch (error) {
    if (isMissing(error)) return;
    return;
  }
  if (lockStat.dev !== lockIdentity.dev || lockStat.ino !== lockIdentity.ino) return;
  try {
    bytes = await readFile(lockPath);
  } catch (error) {
    if (isMissing(error)) return;
    return;
  }
  try {
    const marker = JSON.parse(Buffer.from(bytes).toString("utf8")) as Partial<LockOwnerMarker>;
    if (marker.kind !== "BRM_DISPOSABLE_WRITER_LOCK" ||
        marker.ownerToken !== ownerToken ||
        marker.pid !== process.pid) return;
  } catch {
    return;
  }
  await rm(lockPath, { force: true });
}

export function verifyCandidateDatabase(
  database: Database,
  input: FutureThemeChainInputV1,
): DisposableCandidateCounts {
  if (scalar(database, "PRAGMA application_id") !== FUTURE_THEME_CHAIN_CANDIDATE_APPLICATION_ID) {
    fail("SCHEMA_APPLICATION_ID_MISMATCH", "Candidate application_id is incorrect.");
  }
  if (scalar(database, "PRAGMA user_version") !== FUTURE_THEME_CHAIN_CANDIDATE_SCHEMA_VERSION) {
    fail("SCHEMA_USER_VERSION_MISMATCH", "Candidate user_version is incorrect.");
  }
  if (scalar(database, "PRAGMA integrity_check") !== "ok") {
    fail("SQLITE_INTEGRITY_FAILURE", "Candidate integrity_check failed.");
  }
  const foreignKeyViolations = rows(database, "PRAGMA foreign_key_check");
  if (foreignKeyViolations.length !== 0) {
    fail("SQLITE_FOREIGN_KEY_FAILURE", "Candidate foreign_key_check failed.", foreignKeyViolations);
  }
  const formulaRow = rows(database,
    "SELECT formula_id,expression,title,summary,formula_specific_json,expression_specific_json FROM future_theme_formula");
  const expectedFormula = [
    input.formula.id,
    input.formula.expression,
    input.formula.title ?? null,
    input.formula.summary ?? null,
    specificJson(input.formula.formulaSpecific),
    specificJson(input.formula.expression === "n+644" ? input.nPlus644 : input.nPlus737),
  ];
  if (JSON.stringify(formulaRow[0]) !== JSON.stringify(expectedFormula)) {
    fail("FORMULA_IDENTITY_MISMATCH", "Formula identity or formula-specific fields do not match.");
  }
  const datasetRow = rows(database,
    "SELECT dataset_id,formula_id,dataset_code,title,dataset_specific_json FROM future_theme_dataset");
  const expectedDataset = [
    input.dataset.datasetId,
    input.formula.id,
    input.dataset.datasetCode,
    input.dataset.title,
    specificJson(input.dataset.datasetSpecific),
  ];
  if (JSON.stringify(datasetRow[0]) !== JSON.stringify(expectedDataset)) {
    fail("DATASET_IDENTITY_MISMATCH", "Dataset identity or dataset-specific fields do not match.");
  }
  const manifest = new Map(rows(database,
    "SELECT key,value FROM candidate_manifest").map((row) => [String(row[0]), String(row[1])]));
  const canonicalInput = canonicalJson(input);
  if (manifest.get("normalized_input_json") !== canonicalInput ||
      manifest.get("normalized_input_sha256") !== sha256(new TextEncoder().encode(canonicalInput)) ||
      manifest.get("schema_version") !== String(FUTURE_THEME_CHAIN_CANDIDATE_SCHEMA_VERSION) ||
      manifest.get("candidate_status") !== "COMMITTED_NOT_PUBLISHED") {
    fail("CANDIDATE_MANIFEST_MISMATCH", "Candidate manifest is incomplete or inconsistent.");
  }
  return validateInMemory(database, input);
}

async function durableSyncFile(
  path: string,
  bytes: Uint8Array,
  testBeforeCandidateLink?: (candidatePath: string, temporaryPath: string) => void | Promise<void>,
  testAfterCandidateLink?: (candidatePath: string, temporaryPath: string) => void | Promise<void>,
): Promise<void> {
  const temporary = `${path}.${randomUUID()}.tmp`;
  let handle;
  try {
    handle = await open(temporary, "wx");
    try {
      await handle.writeFile(bytes);
      await handle.sync();
    } finally {
      await handle.close();
    }
    const actual = await readFile(temporary);
    if (!Buffer.from(actual).equals(Buffer.from(bytes))) {
      await rm(temporary, { force: true });
      fail("DURABLE_WRITE_VERIFICATION_FAILED", "Temporary Candidate bytes changed before publication.");
    }
    const temporaryStat = await lstat(temporary);
    const candidateParentReal = await realpath(dirname(path));
    const candidateParentStat = await lstat(dirname(path));
    if (!candidateParentStat.isDirectory() || candidateParentStat.isSymbolicLink()) {
      await rm(temporary, { force: true });
      fail("CANDIDATE_OUTPUT_PATH_CHANGED", "Candidate parent became a Symlink or Junction.");
    }
    try {
      await lstat(path);
      await rm(temporary, { force: true });
      fail("CANDIDATE_EXISTS", "Candidate path already exists; overwrite is prohibited.");
    } catch (error) {
      if (!isMissing(error)) {
        if (error instanceof DisposableFutureThemeChainCandidateError) throw error;
        throw error;
      }
    }
    if (testBeforeCandidateLink) {
      await testBeforeCandidateLink(path, temporary);
    }
    try {
      await link(temporary, path);
    } catch (error) {
      await rm(temporary, { force: true });
      if ((error as NodeJS.ErrnoException)?.code === "EEXIST") {
        throw new DisposableFutureThemeChainCandidateError(
          "CANDIDATE_EXISTS",
          "Candidate path already exists; overwrite is prohibited.",
        );
      }
      throw error;
    }
    if (testAfterCandidateLink) {
      await testAfterCandidateLink(path, temporary);
    }
    const candidateStat = await lstat(path);
    if (candidateStat.isSymbolicLink()) {
      await rm(temporary, { force: true });
      fail("CANDIDATE_OUTPUT_PATH_CHANGED", "Candidate publication became a Symlink or Junction.");
    }
    const publishedStat = await stat(path);
    if (publishedStat.dev !== temporaryStat.dev || publishedStat.ino !== temporaryStat.ino) {
      await rm(temporary, { force: true });
      fail("CANDIDATE_OUTPUT_PATH_CHANGED", "Candidate publication identity changed after exclusive link.");
    }
    const postParentReal = await realpath(dirname(path));
    if (postParentReal !== candidateParentReal) {
      await rm(temporary, { force: true });
      fail("CANDIDATE_OUTPUT_PATH_CHANGED", "Candidate parent real path changed before publication.");
    }
    await rm(temporary, { force: true });
    const reopenedHandle = await open(path, "r+");
    try {
      await reopenedHandle.sync();
    } finally {
      await reopenedHandle.close();
    }
  } finally {
    if (await exists(temporary)) await rm(temporary, { force: true });
  }
}

export async function createDisposableFutureThemeChainCandidate(
  options: CreateDisposableCandidateOptions,
): Promise<DisposableCandidateResult> {
  const repositoryRoot = resolve(options.repositoryRoot ?? process.cwd());
  validateCandidateFileName(options.candidateFileName);
  const outputRoot = resolve(options.outputRoot);
  await assertSafeDisposableOutput(outputRoot, repositoryRoot);
  const candidatePath = resolve(outputRoot, options.candidateFileName);
  if (await exists(candidatePath)) {
    fail("CANDIDATE_EXISTS", "Candidate path already exists; overwrite is prohibited.");
  }

  const lockPath = `${candidatePath}.lock`;
  let lockHandle: Awaited<ReturnType<typeof open>> | null = null;
  let lockOwnerToken: string | null = null;
  let lockIdentity: LockFileIdentity | null = null;
  try {
    const acquired = await acquireWriterLock(lockPath);
    lockHandle = acquired.handle;
    lockOwnerToken = acquired.ownerToken;
    lockIdentity = acquired.lockIdentity;
    if (options.testAfterLockAcquired) {
      await options.testAfterLockAcquired(lockPath, candidatePath);
    }

    await assertSafeDisposableOutput(outputRoot, repositoryRoot);
    if (await exists(candidatePath)) {
      fail("CANDIDATE_EXISTS", "Candidate path already exists; overwrite is prohibited.");
    }

    const input = validateNormalizedInput(options.input);
    let sqlJs: SqlJsStatic;
    try {
      sqlJs = await initializeNodeSqlJs();
    } catch (error) {
      throw new DisposableFutureThemeChainCandidateError(
        "SQLITE_INITIALIZATION_FAILED",
        "SQLite initialization failed while holding the Writer lock.",
        error instanceof Error ? error.message : String(error),
      );
    }
    const database = new sqlJs.Database();
    let transactionCommitted = false;
    let exportedBytes: Uint8Array | null = null;
    try {
      database.run(`PRAGMA application_id=${FUTURE_THEME_CHAIN_CANDIDATE_APPLICATION_ID};`);
      database.run(`PRAGMA user_version=${FUTURE_THEME_CHAIN_CANDIDATE_SCHEMA_VERSION};`);
      database.run(FUTURE_THEME_CHAIN_CANDIDATE_SCHEMA_SQL);
      database.run("BEGIN");
      try {
        insertCandidateRecords(database, input, options.testInsertFailureAfter);
        validateInMemory(database, input);
        database.run("COMMIT");
        transactionCommitted = true;
      } catch (error) {
        try { database.run("ROLLBACK"); } catch { /* retain original */ }
        throw error;
      }
      exportedBytes = database.export();
    } catch (error) {
      if (error instanceof DisposableFutureThemeChainCandidateError) throw error;
      throw new DisposableFutureThemeChainCandidateError(
        "SQLITE_TRANSACTION_FAILED",
        "Candidate transaction failed and was rolled back.",
        error instanceof Error ? error.message : String(error),
      );
    } finally {
      try { database.close(); } catch { /* already closed */ }
    }

    if (!transactionCommitted || exportedBytes === null) {
      fail("SQLITE_TRANSACTION_FAILED", "Candidate transaction did not commit.");
    }

    await assertSafeDisposableOutput(outputRoot, repositoryRoot);
    const preParentReal = await realpath(outputRoot);
    try {
      await durableSyncFile(
        candidatePath,
        exportedBytes,
        options.testBeforeCandidateLink,
        options.testAfterCandidateLink,
      );
    } catch (error) {
      if (error instanceof DisposableFutureThemeChainCandidateError) throw error;
      throw new DisposableFutureThemeChainCandidateError(
        "REJECT_CANDIDATE",
        "COMMIT succeeded but durable Candidate export failed.",
        error instanceof Error ? error.message : String(error),
      );
    }
    await assertSafeDisposableOutput(outputRoot, repositoryRoot);
    const postParentReal = await realpath(outputRoot);
    if (preParentReal !== postParentReal) {
      fail("CANDIDATE_OUTPUT_PATH_CHANGED", "Disposable output real path changed during publication.");
    }

    let reopened: Database | null = null;
    try {
      if (options.testBeforeCandidateReopen) {
        await options.testBeforeCandidateReopen(candidatePath);
      }
      const bytes = await readFile(candidatePath);
      const reopenedSqlJs = await initializeNodeSqlJs();
      reopened = new reopenedSqlJs.Database(bytes);
      const counts = verifyCandidateDatabase(reopened, input);
      reopened.close();
      reopened = null;
      return {
        status: "CANDIDATE_VALIDATED",
        candidatePath,
        sha256: sha256(bytes),
        byteLength: bytes.length,
        applicationId: FUTURE_THEME_CHAIN_CANDIDATE_APPLICATION_ID,
        userVersion: FUTURE_THEME_CHAIN_CANDIDATE_SCHEMA_VERSION,
        counts,
      };
    } catch (error) {
      if (reopened) {
        try { reopened.close(); } catch { /* already closed */ }
      }
      throw new DisposableFutureThemeChainCandidateError(
        "RECOVERY_REQUIRED",
        "Candidate bytes exist but reopen verification is uncertain or failed.",
        error instanceof Error ? error.message : String(error),
      );
    }
  } finally {
    await releaseOwnedWriterLock(lockHandle, lockPath, lockOwnerToken, lockIdentity);
  }
}

export async function verifyDisposableCandidateFile(
  candidatePath: string,
  input: unknown,
): Promise<DisposableCandidateCounts> {
  const normalized = validateNormalizedInput(input);
  const bytes = await readFile(candidatePath);
  const sqlJs = await initializeNodeSqlJs();
  const database = new sqlJs.Database(bytes);
  try {
    return verifyCandidateDatabase(database, normalized);
  } finally {
    database.close();
  }
}

export function parseDisposableCandidateArguments(arguments_: readonly string[]): {
  readonly inputPath: string;
  readonly outputRoot: string;
  readonly candidateFileName: string;
} {
  let inputPath: string | undefined;
  let outputRoot: string | undefined;
  let candidateFileName: string | undefined;
  for (let index = 0; index < arguments_.length; index += 1) {
    if (arguments_[index] === "--") continue;
    if (arguments_[index] === "--input") inputPath = arguments_[++index];
    else if (arguments_[index] === "--output-root") outputRoot = arguments_[++index];
    else if (arguments_[index] === "--candidate") candidateFileName = arguments_[++index];
    else fail("ARGUMENT_INVALID", `Unknown argument: ${arguments_[index]}`);
  }
  if (!inputPath || !outputRoot || !candidateFileName) {
    fail("ARGUMENT_INVALID", "--input, --output-root, and --candidate are required.");
  }
  return { inputPath: resolve(inputPath), outputRoot: resolve(outputRoot), candidateFileName };
}

async function main(): Promise<void> {
  const args = parseDisposableCandidateArguments(process.argv.slice(2));
  const bytes = await readFile(args.inputPath);
  const input = JSON.parse(bytes.toString("utf8")) as unknown;
  const result = await createDisposableFutureThemeChainCandidate({
    input,
    outputRoot: args.outputRoot,
    candidateFileName: args.candidateFileName,
  });
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error: unknown) => {
    if (error instanceof DisposableFutureThemeChainCandidateError) {
      process.stderr.write(`${error.code}: ${error.message}\n`);
      process.exitCode = 1;
    } else {
      process.stderr.write(`UNEXPECTED_FAILURE: ${error instanceof Error ? error.message : String(error)}\n`);
      process.exitCode = 1;
    }
  });
}
