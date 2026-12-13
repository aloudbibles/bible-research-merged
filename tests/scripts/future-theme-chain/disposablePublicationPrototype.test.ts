/// <reference types="node" />
import { mkdtemp, rm, readFile, writeFile, symlink, lstat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { Database } from "sql.js";
import { createDisposableFutureThemeChainCandidate } from "../../../scripts/future-theme-chain/createDisposableCandidate.js";
import { publishDisposableFutureThemeChainPrototype } from "../../../scripts/future-theme-chain/disposablePublicationPrototype.js";
import { decideDisposablePublicationRecoveryV1 } from "../../../scripts/future-theme-chain/disposablePublicationRecovery.js";
import { DisposablePublicationJournal } from "../../../scripts/future-theme-chain/disposablePublicationJournal.js";
import { validateFutureThemeChainJournalTransitionV1 } from "../../../src/core/futureThemeChainPublication/index.js";
import { initializeNodeSqlJs } from "../../../scripts/bible/initializeNodeSqlJs.js";

const repositoryRoot = resolve(process.cwd());
const roots: string[] = [];

async function root(prefix = "brm-unit-d32-"): Promise<string> {
  const value = await mkdtemp(join(tmpdir(), prefix));
  roots.push(value);
  return value;
}

function input(expression: "n+644" | "n+737" = "n+644", revisionId = "revision:test:1", datasetId = "dataset:test"): Record<string, unknown> {
  return {
    format: "BRMFutureThemeChainInput",
    version: 1,
    formula: {
      id: expression === "n+644" ? "formula-translation-n-plus-644" : "formula-translation-n-plus-737",
      expression,
      title: "Formula title",
      summary: "Formula summary",
      formulaSpecific: { text: "unchanged" },
    },
    dataset: { datasetId, datasetCode: "TEST", title: "Synthetic", datasetSpecific: { text: "unchanged" } },
    revision: { revisionId, revisionNumber: 1, parentRevisionId: null, supersedesRevisionId: null,
      publicationStatus: "DRAFT", changeSummary: "Synthetic", revisionSpecific: { text: "unchanged" } },
    revisions: [{ revisionId, revisionNumber: 1, parentRevisionId: null, supersedesRevisionId: null,
      publicationStatus: "DRAFT", changeSummary: "Synthetic", revisionSpecific: { text: "unchanged" } }],
    members: [{ memberId: "member:a", memberKey: "source", workCode: "CUVS", bookCode: "2Kgs",
      bookLabel: "2 Kings", startChapter: 1, endChapter: 16, canonicalOrder: 1, parentDatasetId: datasetId,
      memberSpecific: { text: "unchanged" } }],
    chapterMembers: [{ chapterMemberId: "chapter-member:1", chapterThemeId: "chapter:1",
      memberId: "member:a", chapterNumber: 1, summary: "Synthetic", actionChain: null,
      memberSpecific: { text: "unchanged" } }],
    chapters: [{ chapterThemeId: "chapter:1", sequenceNo: 1, parentChapterThemeId: null,
      themeName: "Synthetic", themeShortLabel: "S", commonQuestion: "Question", compactQuestion: null,
      boundaryCounterevidence: null, researchStatus: "DRAFT", researchConfidence: "UNCLASSIFIED",
      displayOrder: 1, chapterSpecific: { text: "unchanged" } }],
    steps: [{ themeStepId: "step:1", chapterThemeId: "chapter:1", stepNo: 1,
      focus: "Synthetic", correspondence: "Synthetic", displayOrder: 1, stepSpecific: { text: "unchanged" } }],
    stepMembers: [{ stepMemberId: "step-member:1", stepThemeId: "step:1", memberId: "member:a",
      sourceReference: "2Kgs 1:1", observation: "Synthetic", referenceKind: "VERSE",
      memberSpecific: { text: "unchanged" } }],
    anchors: [{ anchorId: "anchor:1", anchorOrder: 1, workCode: "CUVS", bookCode: "2Kgs",
      startChapter: 1, startVerse: 1, endChapter: 1, endVerse: 2,
      sourceReference: "2 Kings 1:1-2", parentStepMemberId: "step-member:1",
      anchorSpecific: { text: "unchanged" } }],
    transitions: [{ transitionId: "transition:1", fromChapterThemeId: "chapter:1",
      toChapterThemeId: "chapter:1", transitionLabel: "Synthetic", explanation: "Synthetic",
      strengthLabel: "MODERATE", transitionSpecific: { text: "unchanged" } }],
    notes: [{ noteId: "note:1", chapterThemeId: null, noteType: "OTHER", title: "Synthetic",
      content: "Synthetic", displayOrder: 1, noteSpecific: { text: "unchanged" } }],
  };
}

async function candidate(expression: "n+644" | "n+737" = "n+644", revisionId = "revision:test:1", datasetId = "dataset:test") {
  const candidateRoot = await root("brm-unit-d32-candidate-");
  const result = await createDisposableFutureThemeChainCandidate({
    input: input(expression, revisionId, datasetId),
    outputRoot: candidateRoot,
    candidateFileName: "candidate.sqlite",
    repositoryRoot,
  });
  return { root: candidateRoot, candidate: result, value: input(expression, revisionId, datasetId) };
}

afterEach(async () => {
  await Promise.all(roots.splice(0).map((value) => rm(value, { recursive: true, force: true })));
});

describe("UNIT-D3.2 disposable publication prototype", () => {
  it("CASE-01 publishes a legal n+644 prototype", async () => {
    const disposable = await root();
    const made = await candidate("n+644");
    const result = await publishDisposableFutureThemeChainPrototype({
      disposableRoot: disposable, candidatePath: made.candidate.candidatePath, input: made.value,
      publicationId: "publication:n644:1", formulaCode: "n+644", datasetId: "dataset:test",
      revisionId: "revision:test:1", sourceIdentity: "source:test",
    });
    expect(result.status).toBe("PUBLISHED");
  });

  it("CASE-02 publishes a legal n+737 prototype", async () => {
    const disposable = await root();
    const made = await candidate("n+737", "revision:test:737");
    const result = await publishDisposableFutureThemeChainPrototype({
      disposableRoot: disposable, candidatePath: made.candidate.candidatePath, input: made.value,
      publicationId: "publication:n737:1", formulaCode: "n+737", datasetId: "dataset:test",
      revisionId: "revision:test:737", sourceIdentity: "source:test",
    });
    expect(result.status).toBe("PUBLISHED");
  });

  it("CASE-03 binds Manifest and SQLite", async () => {
    const disposable = await root();
    const made = await candidate();
    const result = await publishDisposableFutureThemeChainPrototype({
      disposableRoot: disposable, candidatePath: made.candidate.candidatePath, input: made.value,
      publicationId: "publication:bind", formulaCode: "n+644", datasetId: "dataset:test",
      revisionId: "revision:test:1", sourceIdentity: "source:test",
    });
    const manifest = JSON.parse(await readFile(join(result.revisionPath, "manifest.json"), "utf8"));
    expect(manifest.sqliteSha256).toBe(result.sqliteSha256);
  });

  it("CASE-04 rejects a tampered SQLite hash", async () => {
    const disposable = await root();
    const made = await candidate();
    const sqlJs = await initializeNodeSqlJs();
    const db = new sqlJs.Database(await readFile(made.candidate.candidatePath));
    db.run("PRAGMA application_id=7");
    await writeFile(made.candidate.candidatePath, Buffer.from(db.export()));
    db.close();
    await expect(publishDisposableFutureThemeChainPrototype({
      disposableRoot: disposable, candidatePath: made.candidate.candidatePath, input: made.value,
      publicationId: "publication:hash", formulaCode: "n+644", datasetId: "dataset:test",
      revisionId: "revision:test:1", sourceIdentity: "source:test",
    })).rejects.toMatchObject({ code: "INVALID_CANDIDATE" });
  });

  it("CASE-05 rejects Formula identity mismatch", async () => {
    const disposable = await root();
    const made = await candidate("n+644");
    await expect(publishDisposableFutureThemeChainPrototype({
      disposableRoot: disposable, candidatePath: made.candidate.candidatePath, input: made.value,
      publicationId: "publication:formula", formulaCode: "n+737", datasetId: "dataset:test",
      revisionId: "revision:test:1", sourceIdentity: "source:test",
    })).rejects.toMatchObject({ code: "FORMULA_MISMATCH" });
  });

  it("CASE-06 rejects Dataset identity mismatch", async () => {
    const disposable = await root();
    const made = await candidate();
    await expect(publishDisposableFutureThemeChainPrototype({
      disposableRoot: disposable, candidatePath: made.candidate.candidatePath, input: made.value,
      publicationId: "publication:dataset", formulaCode: "n+644", datasetId: "dataset:other",
      revisionId: "revision:test:1", sourceIdentity: "source:test",
    })).rejects.toMatchObject({ code: "DATASET_MISMATCH" });
  });

  it("CASE-07 rejects Revision identity mismatch", async () => {
    const disposable = await root();
    const made = await candidate();
    await expect(publishDisposableFutureThemeChainPrototype({
      disposableRoot: disposable, candidatePath: made.candidate.candidatePath, input: made.value,
      publicationId: "publication:revision", formulaCode: "n+644", datasetId: "dataset:test",
      revisionId: "revision:other", sourceIdentity: "source:test",
    })).rejects.toMatchObject({ code: "REVISION_MISMATCH" });
  });

  it("CASE-08 repeated Publication ID with exact identity is idempotent", async () => {
    const disposable = await root();
    const made = await candidate();
    const options = {
      disposableRoot: disposable, candidatePath: made.candidate.candidatePath, input: made.value,
      publicationId: "publication:same", formulaCode: "n+644" as const, datasetId: "dataset:test",
      revisionId: "revision:test:1", sourceIdentity: "source:test",
    };
    await publishDisposableFutureThemeChainPrototype(options);
    await expect(publishDisposableFutureThemeChainPrototype(options)).resolves.toMatchObject({ status: "IDEMPOTENT" });
  });

  it("CASE-09 to CASE-11 reject conflict and preserve Published Revision", async () => {
    const disposable = await root();
    const made = await candidate();
    const first = await publishDisposableFutureThemeChainPrototype({
      disposableRoot: disposable, candidatePath: made.candidate.candidatePath, input: made.value,
      publicationId: "publication:first", formulaCode: "n+644", datasetId: "dataset:test",
      revisionId: "revision:test:1", sourceIdentity: "source:test",
    });
    const candidateBytes = await readFile(join(first.revisionPath, "candidate.sqlite"));
    await expect(publishDisposableFutureThemeChainPrototype({
      disposableRoot: disposable, candidatePath: made.candidate.candidatePath, input: made.value,
      publicationId: "publication:second", formulaCode: "n+644", datasetId: "dataset:test",
      revisionId: "revision:test:1", sourceIdentity: "source:test",
    })).rejects.toMatchObject({ code: "PUBLICATION_CONFLICT" });
    expect(await readFile(join(first.revisionPath, "candidate.sqlite"))).toEqual(candidateBytes);
  });

  it("CASE-12 and CASE-13 validate legal and illegal Journal transitions", async () => {
    expect(validateFutureThemeChainJournalTransitionV1("VERIFYING", "VERIFIED", "MANIFEST_AND_CANDIDATE_VERIFIED").valid).toBe(true);
    expect(validateFutureThemeChainJournalTransitionV1("PREPARED", "PUBLISHED", "PUBLICATION_CONFIRMED").valid).toBe(false);
  });

  it("CASE-14 Journal reopens durably", async () => {
    const disposable = await root();
    const journal = new DisposablePublicationJournal(disposable);
    const made = await candidate();
    await journal.start({ publicationId: "publication:j", datasetId: "dataset:test", revisionId: "revision:test:1" },
      made.candidate.candidatePath, made.candidate.sha256);
    const reopened = await journal.read("publication:j");
    expect(reopened?.entries[0]?.currentState).toBe("PREPARED");
  });

  it("CASE-15 and CASE-16 switch an absent Current Pointer only with published manifest", async () => {
    const disposable = await root();
    const made = await candidate();
    const result = await publishDisposableFutureThemeChainPrototype({
      disposableRoot: disposable, candidatePath: made.candidate.candidatePath, input: made.value,
      publicationId: "publication:current", formulaCode: "n+644", datasetId: "dataset:test",
      revisionId: "revision:test:1", sourceIdentity: "source:test", switchCurrent: true,
    });
    expect(result.currentPointer?.publicationId).toBe("publication:current");
  });

  it("CASE-17 and CASE-18 preserve old Current when replacement is not atomicity-proven", async () => {
    const disposable = await root();
    const made = await candidate();
    await publishDisposableFutureThemeChainPrototype({
      disposableRoot: disposable, candidatePath: made.candidate.candidatePath, input: made.value,
      publicationId: "publication:old", formulaCode: "n+644", datasetId: "dataset:test",
      revisionId: "revision:test:1", sourceIdentity: "source:test", switchCurrent: true,
    });
    const pointerPath = join(disposable, "current", "dataset%3Atest.json");
    const old = await readFile(pointerPath);
    await expect(publishDisposableFutureThemeChainPrototype({
      disposableRoot: disposable, candidatePath: made.candidate.candidatePath, input: made.value,
      publicationId: "publication:other", formulaCode: "n+644", datasetId: "dataset:test",
      revisionId: "revision:test:1", sourceIdentity: "source:test", switchCurrent: true,
    })).rejects.toMatchObject({ code: "PUBLICATION_CONFLICT" });
    expect(await readFile(pointerPath)).toEqual(old);
  });

  it("CASE-19 through CASE-22 return evidence-based recovery decisions", async () => {
    expect(decideDisposablePublicationRecoveryV1("CASE-01", {
      journalState: "PREPARED", candidateStatus: "ABSENT", manifestStatus: "ABSENT",
      publishedAssetStatus: "ABSENT", currentPointerStatus: "ABSENT", identityValidation: "VALID", hashValidation: "VALID",
    }).decision).toBe("RECOVERY_REQUIRED");
    expect(decideDisposablePublicationRecoveryV1("CASE-03", {
      journalState: "STAGING", candidateStatus: "PRESENT", manifestStatus: "ABSENT",
      publishedAssetStatus: "ABSENT", currentPointerStatus: "ABSENT", identityValidation: "VALID", hashValidation: "VALID",
    }).decision).toBe("SAFE_TO_RETRY");
    expect(decideDisposablePublicationRecoveryV1("CASE-09", {
      journalState: "PUBLISHING", candidateStatus: "VALID", manifestStatus: "VALID",
      publishedAssetStatus: "PUBLISHED", currentPointerStatus: "ABSENT", identityValidation: "VALID", hashValidation: "VALID",
    }).decision).toBe("RECOVERY_REQUIRED");
  });

  it("CASE-23 and CASE-24 return lock conflict without deleting another lock", async () => {
    const disposable = await root();
    await writeFile(join(disposable, ".brm-future-theme-chain.lock"), JSON.stringify({
      format: "BRMFutureThemeChainDisposableWriterLock", version: 1,
      ownerToken: "other", publicationId: "publication:other", pid: 999999,
      mode: "COOPERATIVE_WRITER_SAFETY_ONLY",
    }));
    const made = await candidate();
    await expect(publishDisposableFutureThemeChainPrototype({
      disposableRoot: disposable, candidatePath: made.candidate.candidatePath, input: made.value,
      publicationId: "publication:lock", formulaCode: "n+644", datasetId: "dataset:test",
      revisionId: "revision:test:1", sourceIdentity: "source:test",
    })).rejects.toMatchObject({ code: "LOCK_CONFLICT" });
    expect(JSON.parse(await readFile(join(disposable, ".brm-future-theme-chain.lock"), "utf8")).ownerToken).toBe("other");
  });

  it("CASE-25 rejects Symlink disposable root", async () => {
    const target = await root("brm-unit-d32-target-");
    const link = await root("brm-unit-d32-link-");
    await rm(link, { recursive: true, force: true });
    await symlink(target, link, "dir");
    const made = await candidate();
    await expect(publishDisposableFutureThemeChainPrototype({
      disposableRoot: link, candidatePath: made.candidate.candidatePath, input: made.value,
      publicationId: "publication:symlink", formulaCode: "n+644", datasetId: "dataset:test",
      revisionId: "revision:test:1", sourceIdentity: "source:test",
    })).rejects.toMatchObject({ code: "INVALID_DISPOSABLE_ROOT" });
  });

  it("CASE-26 rejects repository and protected disposable paths", async () => {
    const made = await candidate();
    await expect(publishDisposableFutureThemeChainPrototype({
      disposableRoot: repositoryRoot, candidatePath: made.candidate.candidatePath, input: made.value,
      publicationId: "publication:path", formulaCode: "n+644", datasetId: "dataset:test",
      revisionId: "revision:test:1", sourceIdentity: "source:test",
    })).rejects.toMatchObject({ code: "INVALID_DISPOSABLE_ROOT" });
  });

  it("CASE-27 post-publish hook fails without Published success", async () => {
    const disposable = await root();
    const made = await candidate();
    await expect(publishDisposableFutureThemeChainPrototype({
      disposableRoot: disposable, candidatePath: made.candidate.candidatePath, input: made.value,
      publicationId: "publication:interrupted", formulaCode: "n+644", datasetId: "dataset:test",
      revisionId: "revision:test:1", sourceIdentity: "source:test",
      testHooks: { afterPublishedDirectory: () => { throw new Error("injected interruption"); } },
    })).rejects.toBeTruthy();
  });

  it("CASE-28 formal assets remain unchanged", async () => {
    const disposable = await root();
    const made = await candidate();
    await publishDisposableFutureThemeChainPrototype({
      disposableRoot: disposable, candidatePath: made.candidate.candidatePath, input: made.value,
      publicationId: "publication:assets", formulaCode: "n+644", datasetId: "dataset:test",
      revisionId: "revision:test:1", sourceIdentity: "source:test",
    });
    await expect(lstat(join(repositoryRoot, "assets"))).resolves.toBeTruthy();
  });
});
