/// <reference types="node" />
import { mkdtemp, rm, writeFile, readFile, lstat, open, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { Database } from "sql.js";
import { initializeNodeSqlJs } from "../../../scripts/bible/initializeNodeSqlJs.js";
import {
  createDisposableFutureThemeChainCandidate,
  verifyDisposableCandidateFile,
  type DisposableCandidateResult,
} from "../../../scripts/future-theme-chain/createDisposableCandidate.js";
import { DisposableFutureThemeChainCandidateError } from "../../../scripts/future-theme-chain/disposableCandidateValidation.js";
import { FUTURE_THEME_CHAIN_CANDIDATE_APPLICATION_ID, FUTURE_THEME_CHAIN_CANDIDATE_SCHEMA_VERSION } from "../../../scripts/future-theme-chain/disposableCandidateSchema.js";

const repositoryRoot = resolve(process.cwd());
const disposableRoots: string[] = [];

async function makeRoot(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "brm-unit-d2-"));
  disposableRoots.push(root);
  return root;
}

function validInput(expression: "n+644" | "n+737"): Record<string, unknown> {
  const extension = expression === "n+644"
    ? { nPlus644: { targetAnchor: "Mark 644", preservedResearchField: "644-only" } }
    : { nPlus737: { targetAnchor: "Luke 737", preservedResearchField: "737-only" } };
  return {
    format: "BRMFutureThemeChainInput",
    version: 1,
    formula: {
      id: expression === "n+644" ? "formula-translation-n-plus-644" : "formula-translation-n-plus-737",
      expression,
      title: "Formula title",
      summary: "Formula summary",
      formulaSpecific: { researchText: "formula text  unchanged" },
    },
    dataset: {
      datasetId: "dataset:test",
      datasetCode: "TEST",
      title: "Unified Future Theme Chain test",
      datasetSpecific: { researchText: "dataset text  unchanged" },
    },
    revision: {
      revisionId: "revision:test:1",
      revisionNumber: 1,
      parentRevisionId: null,
      supersedesRevisionId: null,
      publicationStatus: "DRAFT",
      changeSummary: "Initial disposable candidate",
      revisionSpecific: { researchText: "revision text  unchanged" },
    },
    revisions: [{
      revisionId: "revision:test:1",
      revisionNumber: 1,
      parentRevisionId: null,
      supersedesRevisionId: null,
      publicationStatus: "DRAFT",
      changeSummary: "Initial disposable candidate",
      revisionSpecific: { researchText: "revision text  unchanged" },
    }],
    members: [{
      memberId: "member:a",
      memberKey: "source",
      workCode: "CUVS",
      bookCode: "2Kgs",
      bookLabel: "2 Kings",
      startChapter: 1,
      endChapter: 16,
      canonicalOrder: 1,
      parentDatasetId: "dataset:test",
      memberSpecific: { researchText: "member text  unchanged" },
    }],
    chapterMembers: [{
      chapterMemberId: "chapter-member:1",
      chapterThemeId: "chapter:1",
      memberId: "member:a",
      chapterNumber: 1,
      summary: "Test member summary",
      actionChain: null,
      memberSpecific: { researchText: "chapter member text  unchanged" },
    }],
    chapters: [{
      chapterThemeId: "chapter:1",
      sequenceNo: 1,
      parentChapterThemeId: null,
      themeName: "Test Chapter",
      themeShortLabel: "Test",
      commonQuestion: "Test question",
      compactQuestion: null,
      boundaryCounterevidence: null,
      researchStatus: "DRAFT",
      researchConfidence: "UNCLASSIFIED",
      displayOrder: 1,
      chapterSpecific: { researchText: "chapter text  unchanged" },
    }],
    steps: [{
      themeStepId: "step:1",
      chapterThemeId: "chapter:1",
      stepNo: 1,
      focus: "Test focus",
      correspondence: "Test correspondence",
      displayOrder: 1,
      stepSpecific: { researchText: "step text  unchanged" },
    }],
    stepMembers: [{
      stepMemberId: "step-member:1",
      stepThemeId: "step:1",
      memberId: "member:a",
      sourceReference: "2Kgs 1:1",
      observation: "Test observation",
      referenceKind: "VERSE",
      memberSpecific: { researchText: "step member text  unchanged" },
    }],
    anchors: [{
      anchorId: "anchor:1",
      anchorOrder: 1,
      workCode: "CUVS",
      bookCode: "2Kgs",
      startChapter: 1,
      startVerse: 1,
      endChapter: 1,
      endVerse: 2,
      sourceReference: "2 Kings 1:1-2",
      parentStepMemberId: "step-member:1",
      anchorSpecific: { researchText: "anchor text  unchanged" },
    }],
    transitions: [{
      transitionId: "transition:1",
      fromChapterThemeId: "chapter:1",
      toChapterThemeId: "chapter:1",
      transitionLabel: "Test transition",
      explanation: "Test explanation",
      strengthLabel: "MODERATE",
      transitionSpecific: { researchText: "transition text  unchanged" },
    }],
    notes: [
      {
        noteId: "note:dataset",
        chapterThemeId: null,
        noteType: "METHOD",
        title: "Dataset note",
        content: "Dataset-level note",
        displayOrder: 1,
        noteSpecific: { researchText: "dataset note text  unchanged" },
      },
      {
        noteId: "note:chapter",
        chapterThemeId: "chapter:1",
        noteType: "STEP_SUMMARY",
        title: "Chapter note",
        content: "Chapter-level note",
        displayOrder: 2,
        noteSpecific: { researchText: "chapter note text  unchanged" },
      },
    ],
    ...extension,
  };
}

async function create(expression: "n+644" | "n+737" = "n+644"): Promise<DisposableCandidateResult> {
  const root = await makeRoot();
  return createDisposableFutureThemeChainCandidate({
    input: validInput(expression),
    outputRoot: root,
    candidateFileName: "candidate.sqlite",
    repositoryRoot,
  });
}

function openDatabase(database: Database, sql: string): unknown[][] {
  return database.exec(sql)[0]?.values ?? [];
}

async function tamperCandidate(candidatePath: string, sql: string): Promise<void> {
  const sqlJs = await initializeNodeSqlJs();
  const database = new sqlJs.Database(await readFile(candidatePath));
  database.run(sql);
  await writeFile(candidatePath, Buffer.from(database.export()));
  database.close();
}

afterEach(async () => {
  await Promise.all(disposableRoots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

describe("UNIT-D2 disposable SQLite candidate persistence", () => {
  it("CASE-01 accepts legal n+644 input", async () => {
    expect((await create("n+644")).counts.formula).toBe(1);
  });

  it("CASE-02 accepts legal n+737 input", async () => {
    expect((await create("n+737")).counts.formula).toBe(1);
  });

  it("CASE-03 creates a Candidate SQLite file", async () => {
    const result = await create();
    await expect(lstat(result.candidatePath)).resolves.toBeTruthy();
  });

  it("CASE-04 reopens the persisted Candidate successfully", async () => {
    const result = await create();
    expect(await verifyDisposableCandidateFile(result.candidatePath, validInput("n+644"))).toEqual(result.counts);
  });

  it("CASE-05 persists the Formula identity", async () => {
    const result = await create();
    const sqlJs = await initializeNodeSqlJs();
    const database = new sqlJs.Database(await readFile(result.candidatePath));
    expect(openDatabase(database, "SELECT formula_id,expression FROM future_theme_formula")).toEqual([
      ["formula-translation-n-plus-644", "n+644"],
    ]);
    database.close();
  });

  it("CASE-06 persists the Dataset identity", async () => {
    const result = await create();
    const sqlJs = await initializeNodeSqlJs();
    const database = new sqlJs.Database(await readFile(result.candidatePath));
    expect(openDatabase(database, "SELECT dataset_id,dataset_code,title FROM future_theme_dataset")).toEqual([
      ["dataset:test", "TEST", "Unified Future Theme Chain test"],
    ]);
    database.close();
  });

  it("CASE-07 persists the sole Revision identity", async () => {
    const result = await create();
    const sqlJs = await initializeNodeSqlJs();
    const database = new sqlJs.Database(await readFile(result.candidatePath));
    expect(openDatabase(database, "SELECT revision_id,revision_number,parent_revision_id,supersedes_revision_id FROM future_theme_revision")).toEqual([
      ["revision:test:1", 1, null, null],
    ]);
    database.close();
  });

  it("CASE-08 persists Chapter and Step completely", async () => {
    const result = await create();
    const sqlJs = await initializeNodeSqlJs();
    const database = new sqlJs.Database(await readFile(result.candidatePath));
    expect(openDatabase(database, "SELECT chapter_theme_id,theme_name FROM future_theme_chapter")).toEqual([["chapter:1", "Test Chapter"]]);
    expect(openDatabase(database, "SELECT theme_step_id,step_no,focus FROM future_theme_step")).toEqual([["step:1", 1, "Test focus"]]);
    database.close();
  });

  it("CASE-09 persists Member and both Member scopes", async () => {
    const result = await create();
    const sqlJs = await initializeNodeSqlJs();
    const database = new sqlJs.Database(await readFile(result.candidatePath));
    expect(openDatabase(database, "SELECT member_id,member_key FROM future_theme_member")).toEqual([["member:a", "source"]]);
    expect(openDatabase(database, "SELECT chapter_member_id,member_id FROM future_theme_chapter_member")).toEqual([["chapter-member:1", "member:a"]]);
    expect(openDatabase(database, "SELECT step_member_id,member_id FROM future_theme_step_member")).toEqual([["step-member:1", "member:a"]]);
    database.close();
  });

  it("CASE-10 persists Anchor completely", async () => {
    const result = await create();
    const sqlJs = await initializeNodeSqlJs();
    const database = new sqlJs.Database(await readFile(result.candidatePath));
    expect(openDatabase(database, "SELECT anchor_id,anchor_order,source_reference FROM future_theme_anchor")).toEqual([["anchor:1", 1, "2 Kings 1:1-2"]]);
    database.close();
  });

  it("CASE-11 preserves Dataset Note with NULL Chapter Parent", async () => {
    const result = await create();
    const sqlJs = await initializeNodeSqlJs();
    const database = new sqlJs.Database(await readFile(result.candidatePath));
    expect(openDatabase(database, "SELECT note_id,chapter_theme_id FROM future_theme_note WHERE note_id='note:dataset'")).toEqual([["note:dataset", null]]);
    database.close();
  });

  it("CASE-12 preserves Chapter Note Parent", async () => {
    const result = await create();
    const sqlJs = await initializeNodeSqlJs();
    const database = new sqlJs.Database(await readFile(result.candidatePath));
    expect(openDatabase(database, "SELECT note_id,chapter_theme_id FROM future_theme_note WHERE note_id='note:chapter'")).toEqual([["note:chapter", "chapter:1"]]);
    database.close();
  });

  it("CASE-13 persists Transition completely", async () => {
    const result = await create();
    const sqlJs = await initializeNodeSqlJs();
    const database = new sqlJs.Database(await readFile(result.candidatePath));
    expect(openDatabase(database, "SELECT transition_id,from_chapter_theme_id,to_chapter_theme_id FROM future_theme_transition")).toEqual([["transition:1", "chapter:1", "chapter:1"]]);
    database.close();
  });

  it("CASE-14 preserves Formula-specific fields without loss", async () => {
    const result = await create("n+737");
    const sqlJs = await initializeNodeSqlJs();
    const database = new sqlJs.Database(await readFile(result.candidatePath));
    expect(openDatabase(database, "SELECT expression_specific_json FROM future_theme_formula")).toEqual([['{"preservedResearchField":"737-only","targetAnchor":"Luke 737"}']]);
    database.close();
  });

  it("CASE-15 rejects illegal input", async () => {
    const root = await makeRoot();
    await expect(createDisposableFutureThemeChainCandidate({
      input: { format: "wrong", version: 1 },
      outputRoot: root,
      candidateFileName: "bad.sqlite",
      repositoryRoot,
    })).rejects.toMatchObject({ code: "FUTURE_THEME_CHAIN_INPUT_INVALID" });
    await expect(lstat(join(root, "bad.sqlite.lock"))).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("CASE-16 rejects unknown Chapter Parent", async () => {
    const root = await makeRoot();
    const input = validInput("n+644");
    (input.chapters as Record<string, unknown>[])[0].parentChapterThemeId = "chapter:missing";
    await expect(createDisposableFutureThemeChainCandidate({
      input,
      outputRoot: root,
      candidateFileName: "bad.sqlite",
      repositoryRoot,
    })).rejects.toMatchObject({ code: "FUTURE_THEME_CHAIN_INPUT_INVALID" });
  });

  it("CASE-17 rejects cross-Revision associations", async () => {
    const root = await makeRoot();
    const input = validInput("n+644");
    (input.revision as Record<string, unknown>).parentRevisionId = "revision:other";
    await expect(createDisposableFutureThemeChainCandidate({
      input,
      outputRoot: root,
      candidateFileName: "bad.sqlite",
      repositoryRoot,
    })).rejects.toMatchObject({ code: "DISPOSABLE_REVISION_SCOPE_INVALID" });
  });

  it("CASE-18 rolls back an insertion failure without a partial Revision", async () => {
    const root = await makeRoot();
    await expect(createDisposableFutureThemeChainCandidate({
      input: validInput("n+644"),
      outputRoot: root,
      candidateFileName: "failure.sqlite",
      repositoryRoot,
      testInsertFailureAfter: "member",
    })).rejects.toMatchObject({ code: "TEST_INSERT_FAILURE" });
    await expect(lstat(join(root, "failure.sqlite"))).rejects.toMatchObject({ code: "ENOENT" });
    await expect(lstat(join(root, "failure.sqlite.lock"))).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("CASE-19 rejects reopening a damaged Candidate", async () => {
    const result = await create();
    await writeFile(result.candidatePath, Buffer.from("not sqlite"));
    await expect(verifyDisposableCandidateFile(result.candidatePath, validInput("n+644"))).rejects.toBeTruthy();
  });

  it("CASE-19A detects Chapter field tampering", async () => {
    const result = await create();
    await tamperCandidate(result.candidatePath, "UPDATE future_theme_chapter SET theme_name='Tampered' WHERE chapter_theme_id='chapter:1'");
    await expect(verifyDisposableCandidateFile(result.candidatePath, validInput("n+644")))
      .rejects.toMatchObject({ code: "BUSINESS_FIELD_MISMATCH_CHAPTER" });
  });

  it("CASE-19B detects Step field tampering", async () => {
    const result = await create();
    await tamperCandidate(result.candidatePath, "UPDATE future_theme_step SET focus='Tampered' WHERE theme_step_id='step:1'");
    await expect(verifyDisposableCandidateFile(result.candidatePath, validInput("n+644")))
      .rejects.toMatchObject({ code: "BUSINESS_FIELD_MISMATCH_STEP" });
  });

  it("CASE-19C detects Anchor field tampering", async () => {
    const result = await create();
    await tamperCandidate(result.candidatePath, "UPDATE future_theme_anchor SET source_reference='Tampered' WHERE anchor_id='anchor:1'");
    await expect(verifyDisposableCandidateFile(result.candidatePath, validInput("n+644")))
      .rejects.toMatchObject({ code: "BUSINESS_FIELD_MISMATCH_ANCHOR" });
  });

  it("CASE-19D detects Note and NULL Parent tampering", async () => {
    const result = await create();
    await tamperCandidate(result.candidatePath, "UPDATE future_theme_note SET chapter_theme_id='chapter:1',content='Tampered' WHERE note_id='note:dataset'");
    await expect(verifyDisposableCandidateFile(result.candidatePath, validInput("n+644")))
      .rejects.toMatchObject({ code: "BUSINESS_FIELD_MISMATCH_NOTE" });
  });

  it("CASE-19E detects Transition field tampering", async () => {
    const result = await create();
    await tamperCandidate(result.candidatePath, "UPDATE future_theme_transition SET explanation='Tampered' WHERE transition_id='transition:1'");
    await expect(verifyDisposableCandidateFile(result.candidatePath, validInput("n+644")))
      .rejects.toMatchObject({ code: "BUSINESS_FIELD_MISMATCH_TRANSITION" });
  });

  it("CASE-19F detects Formula-specific field tampering", async () => {
    const result = await create("n+737");
    await tamperCandidate(result.candidatePath, "UPDATE future_theme_formula SET expression_specific_json='{}'");
    await expect(verifyDisposableCandidateFile(result.candidatePath, validInput("n+737")))
      .rejects.toMatchObject({ code: "FORMULA_IDENTITY_MISMATCH" });
  });

  it("CASE-20 refuses to overwrite an existing Candidate", async () => {
    const root = await makeRoot();
    const input = validInput("n+644");
    await createDisposableFutureThemeChainCandidate({ input, outputRoot: root, candidateFileName: "same.sqlite", repositoryRoot });
    await expect(createDisposableFutureThemeChainCandidate({ input, outputRoot: root, candidateFileName: "same.sqlite", repositoryRoot }))
      .rejects.toMatchObject({ code: "CANDIDATE_EXISTS" });
  });

  it("CASE-21 rejects a concurrent Writer through an exclusive lock", async () => {
    const root = await makeRoot();
    const candidatePath = join(root, "raced.sqlite");
    await open(`${candidatePath}.lock`, "wx").then((handle) => handle.close());
    await expect(createDisposableFutureThemeChainCandidate({
      input: validInput("n+644"),
      outputRoot: root,
      candidateFileName: "raced.sqlite",
      repositoryRoot,
    })).rejects.toMatchObject({ code: "RECOVERY_REQUIRED" });
  });

  it("CASE-22 does not permit writes under formal asset directories", async () => {
    await expect(createDisposableFutureThemeChainCandidate({
      input: validInput("n+644"),
      outputRoot: join(repositoryRoot, "assets", "unit-d2-test"),
      candidateFileName: "candidate.sqlite",
      repositoryRoot,
    })).rejects.toMatchObject({ code: "CANDIDATE_OUTPUT_PROTECTED_REJECTED" });
  });

  it("CASE-23 rejects a Symlink or Junction disposable root", async () => {
    const root = await makeRoot();
    const linkPath = join(root, "redirect");
    await symlink(join(repositoryRoot, "assets"), linkPath, "junction");
    await expect(createDisposableFutureThemeChainCandidate({
      input: validInput("n+644"),
      outputRoot: linkPath,
      candidateFileName: "candidate.sqlite",
      repositoryRoot,
    })).rejects.toMatchObject({ code: "CANDIDATE_OUTPUT_PATH_REJECTED" });
  });

  it("CASE-24 preserves an existing lock owned by a live Writer", async () => {
    const root = await makeRoot();
    const candidatePath = join(root, "writer.sqlite");
    const lockPath = `${candidatePath}.lock`;
    await writeFile(lockPath, JSON.stringify({
      kind: "BRM_DISPOSABLE_WRITER_LOCK",
      ownerToken: "other-writer",
      pid: process.pid,
    }));
    await expect(createDisposableFutureThemeChainCandidate({
      input: validInput("n+644"),
      outputRoot: root,
      candidateFileName: "writer.sqlite",
      repositoryRoot,
    })).rejects.toMatchObject({ code: "LOCK_CONFLICT" });
    await expect(lstat(lockPath)).resolves.toBeTruthy();
  });

  it("CASE-25 releases a normally acquired lock", async () => {
    const root = await makeRoot();
    const candidatePath = join(root, "normal.sqlite");
    await createDisposableFutureThemeChainCandidate({
      input: validInput("n+644"),
      outputRoot: root,
      candidateFileName: "normal.sqlite",
      repositoryRoot,
    });
    await expect(lstat(`${candidatePath}.lock`)).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("CASE-26 does not delete a replaced lock even when the owner token is reused", async () => {
    const root = await makeRoot();
    const candidatePath = join(root, "replacement.sqlite");
    const lockPath = `${candidatePath}.lock`;
    await expect(createDisposableFutureThemeChainCandidate({
      input: validInput("n+644"),
      outputRoot: root,
      candidateFileName: "replacement.sqlite",
      repositoryRoot,
      testAfterLockAcquired: async (acquiredLockPath) => {
        const marker = JSON.parse((await readFile(acquiredLockPath)).toString("utf8"));
        await rm(acquiredLockPath, { force: true });
        await writeFile(acquiredLockPath, JSON.stringify(marker));
      },
    })).resolves.toMatchObject({ status: "CANDIDATE_VALIDATED" });
    await expect(lstat(lockPath)).resolves.toBeTruthy();
  });

  it("CASE-27 does not delete a corrupt replacement lock", async () => {
    const root = await makeRoot();
    const candidatePath = join(root, "corrupt-lock.sqlite");
    const lockPath = `${candidatePath}.lock`;
    await expect(createDisposableFutureThemeChainCandidate({
      input: validInput("n+644"),
      outputRoot: root,
      candidateFileName: "corrupt-lock.sqlite",
      repositoryRoot,
      testAfterLockAcquired: async (acquiredLockPath) => {
        await rm(acquiredLockPath, { force: true });
        await writeFile(acquiredLockPath, "{corrupt");
      },
    })).resolves.toMatchObject({ status: "CANDIDATE_VALIDATED" });
    await expect(readFile(lockPath)).resolves.toEqual(Buffer.from("{corrupt"));
  });

  it("CASE-28 tolerates lock disappearance before release", async () => {
    const root = await makeRoot();
    const candidatePath = join(root, "removed-lock.sqlite");
    await expect(createDisposableFutureThemeChainCandidate({
      input: validInput("n+644"),
      outputRoot: root,
      candidateFileName: "removed-lock.sqlite",
      repositoryRoot,
      testAfterLockAcquired: async (acquiredLockPath) => {
        await rm(acquiredLockPath, { force: true });
      },
    })).resolves.toMatchObject({ status: "CANDIDATE_VALIDATED" });
    await expect(lstat(`${candidatePath}.lock`)).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("CASE-29 rolls back a deterministic post-sync link failure", async () => {
    const root = await makeRoot();
    await expect(createDisposableFutureThemeChainCandidate({
      input: validInput("n+644"),
      outputRoot: root,
      candidateFileName: "link-failure.sqlite",
      repositoryRoot,
      testBeforeCandidateLink: async (_candidatePath, temporaryPath) => {
        await rm(temporaryPath, { force: true });
      },
    })).rejects.toMatchObject({ code: "REJECT_CANDIDATE" });
    await expect(lstat(join(root, "link-failure.sqlite"))).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("CASE-30 preserves an existing target during a no-replace race", async () => {
    const root = await makeRoot();
    const candidatePath = join(root, "race.sqlite");
    const competingBytes = Buffer.from("other writer candidate");
    await expect(createDisposableFutureThemeChainCandidate({
      input: validInput("n+644"),
      outputRoot: root,
      candidateFileName: "race.sqlite",
      repositoryRoot,
      testBeforeCandidateLink: async (publicationPath) => {
        await writeFile(publicationPath, competingBytes);
      },
    })).rejects.toMatchObject({ code: "CANDIDATE_EXISTS" });
    await expect(readFile(candidatePath)).resolves.toEqual(competingBytes);
  });

  it("CASE-31 rejects a post-link candidate identity replacement", async () => {
    const root = await makeRoot();
    const candidatePath = join(root, "identity-replacement.sqlite");
    await expect(createDisposableFutureThemeChainCandidate({
      input: validInput("n+644"),
      outputRoot: root,
      candidateFileName: "identity-replacement.sqlite",
      repositoryRoot,
      testAfterCandidateLink: async (publicationPath) => {
        await rm(publicationPath, { force: true });
        await writeFile(publicationPath, Buffer.from("foreign candidate"));
      },
    })).rejects.toMatchObject({ code: "CANDIDATE_OUTPUT_PATH_CHANGED" });
    await expect(readFile(candidatePath)).resolves.toEqual(Buffer.from("foreign candidate"));
  });

  it("CASE-32 reports uncertain reopen failure after Candidate creation", async () => {
    const root = await makeRoot();
    const candidatePath = join(root, "reopen-failure.sqlite");
    await expect(createDisposableFutureThemeChainCandidate({
      input: validInput("n+644"),
      outputRoot: root,
      candidateFileName: "reopen-failure.sqlite",
      repositoryRoot,
      testBeforeCandidateReopen: async (publicationPath) => {
        await writeFile(publicationPath, Buffer.from("damaged after publication"));
      },
    })).rejects.toMatchObject({ code: "RECOVERY_REQUIRED" });
    await expect(lstat(candidatePath)).resolves.toBeTruthy();
  });
});
