/// <reference types="node" />
import { mkdtemp, rm, readFile, writeFile, mkdir, symlink, lstat, readdir, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createHash } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { createDisposableFutureThemeChainCandidate } from "../../../scripts/future-theme-chain/createDisposableCandidate.js";
import { publishDisposableFutureThemeChainPrototype } from "../../../scripts/future-theme-chain/disposablePublicationPrototype.js";
import { collectDisposablePublicationEvidence } from "../../../scripts/future-theme-chain/collectDisposablePublicationEvidence.js";
import { probeDisposableCurrentAtomicity } from "../../../scripts/future-theme-chain/probeDisposableCurrentAtomicity.js";
import { probeDisposableJournalDurability } from "../../../scripts/future-theme-chain/probeDisposableJournalDurability.js";

const repositoryRoot = resolve(process.cwd());
const roots: string[] = [];

async function root(prefix = "brm-d33-"): Promise<string> {
  const value = await mkdtemp(join(tmpdir(), prefix));
  roots.push(value);
  return value;
}

function input(): Record<string, unknown> {
  return {
    format: "BRMFutureThemeChainInput", version: 1,
    formula: { id: "formula-translation-n-plus-644", expression: "n+644", title: "Synthetic",
      summary: "Synthetic", formulaSpecific: { value: "synthetic" } },
    dataset: { datasetId: "dataset:feasibility", datasetCode: "FEASIBILITY", title: "Synthetic",
      datasetSpecific: { value: "synthetic" } },
    revision: { revisionId: "revision:feasibility:1", revisionNumber: 1, parentRevisionId: null,
      supersedesRevisionId: null, publicationStatus: "DRAFT", changeSummary: "Synthetic",
      revisionSpecific: { value: "synthetic" } },
    revisions: [{ revisionId: "revision:feasibility:1", revisionNumber: 1, parentRevisionId: null,
      supersedesRevisionId: null, publicationStatus: "DRAFT", changeSummary: "Synthetic",
      revisionSpecific: { value: "synthetic" } }],
    members: [{ memberId: "member:a", memberKey: "source", workCode: "CUVS", bookCode: "2Kgs",
      bookLabel: "2 Kings", startChapter: 1, endChapter: 16, canonicalOrder: 1,
      parentDatasetId: "dataset:feasibility", memberSpecific: { value: "synthetic" } }],
    chapterMembers: [{ chapterMemberId: "chapter-member:1", chapterThemeId: "chapter:1",
      memberId: "member:a", chapterNumber: 1, summary: "Synthetic", actionChain: null,
      memberSpecific: { value: "synthetic" } }],
    chapters: [{ chapterThemeId: "chapter:1", sequenceNo: 1, parentChapterThemeId: null,
      themeName: "Synthetic", themeShortLabel: "S", commonQuestion: "Question", compactQuestion: null,
      boundaryCounterevidence: null, researchStatus: "DRAFT", researchConfidence: "UNCLASSIFIED",
      displayOrder: 1, chapterSpecific: { value: "synthetic" } }],
    steps: [{ themeStepId: "step:1", chapterThemeId: "chapter:1", stepNo: 1, focus: "Synthetic",
      correspondence: "Synthetic", displayOrder: 1, stepSpecific: { value: "synthetic" } }],
    stepMembers: [{ stepMemberId: "step-member:1", stepThemeId: "step:1", memberId: "member:a",
      sourceReference: "2Kgs 1:1", observation: "Synthetic", referenceKind: "VERSE",
      memberSpecific: { value: "synthetic" } }],
    anchors: [{ anchorId: "anchor:1", anchorOrder: 1, workCode: "CUVS", bookCode: "2Kgs",
      startChapter: 1, startVerse: 1, endChapter: 1, endVerse: 2, sourceReference: "2 Kings 1:1-2",
      parentStepMemberId: "step-member:1", anchorSpecific: { value: "synthetic" } }],
    transitions: [], notes: [],
    nPlus644: { targetAnchor: "Synthetic" },
  };
}

async function fixture(switchCurrent = true): Promise<{
  disposableRoot: string;
  candidatePath: string;
  publicationId: string;
}> {
  const disposableRoot = await root();
  const candidateRoot = await root("brm-d33-candidate-");
  const value = input();
  const created = await createDisposableFutureThemeChainCandidate({
    input: value,
    outputRoot: candidateRoot,
    candidateFileName: "candidate.sqlite",
    repositoryRoot,
  });
  await publishDisposableFutureThemeChainPrototype({
    disposableRoot,
    candidatePath: created.candidatePath,
    input: value,
    publicationId: "publication:feasibility",
    formulaCode: "n+644",
    datasetId: "dataset:feasibility",
    revisionId: "revision:feasibility:1",
    sourceIdentity: "source:feasibility",
    switchCurrent,
  });
  return { disposableRoot, candidatePath: created.candidatePath, publicationId: "publication:feasibility" };
}

async function collect(disposableRoot: string, candidatePath: string) {
  return collectDisposablePublicationEvidence({
    disposableRoot,
    repositoryRoot,
    publicationId: "publication:feasibility",
    formulaId: "formula-translation-n-plus-644",
    formulaCode: "n+644",
    datasetId: "dataset:feasibility",
    revisionId: "revision:feasibility:1",
    sourceIdentity: "source:feasibility",
    candidatePath,
  });
}

interface InventoryEntryV1 {
  readonly relativePath: string;
  readonly type: "file" | "directory" | "symlink" | "other";
  readonly byteLength: number | null;
  readonly sha256: string | null;
}

async function inventory(root: string): Promise<readonly InventoryEntryV1[]> {
  const entries: InventoryEntryV1[] = [];
  async function visit(directory: string): Promise<void> {
    const children = await readdir(directory, { withFileTypes: true });
    for (const child of children.sort((left, right) => left.name.localeCompare(right.name))) {
      const absolute = join(directory, child.name);
      const relativePath = absolute.slice(root.length + 1).replaceAll("\\", "/");
      if (child.isSymbolicLink()) {
        entries.push({ relativePath, type: "symlink", byteLength: null, sha256: null });
      } else if (child.isDirectory()) {
        entries.push({ relativePath, type: "directory", byteLength: null, sha256: null });
        await visit(absolute);
      } else if (child.isFile()) {
        const bytes = await readFile(absolute);
        entries.push({
          relativePath,
          type: "file",
          byteLength: (await stat(absolute)).size,
          sha256: createHash("sha256").update(bytes).digest("hex"),
        });
      } else {
        entries.push({ relativePath, type: "other", byteLength: null, sha256: null });
      }
    }
  }
  await visit(root);
  return entries;
}

afterEach(async () => {
  await Promise.all(roots.splice(0).map((value) => rm(value, { recursive: true, force: true })));
});

describe("UNIT-D3.3 publication feasibility gates", () => {
  it("GATE-A performs Windows current feasibility probe", async () => {
    const result = await probeDisposableCurrentAtomicity();
    expect(result.kind).toBe("WINDOWS_CURRENT_ATOMICITY_PROBE_V1");
    expect(result.cases.map((entry) => entry.caseId)).toEqual([
      "CASE-A01", "CASE-A02", "CASE-A03", "CASE-A04", "CASE-A05", "CASE-A06",
      "CASE-A07", "CASE-A08", "CASE-A09", "CASE-A10", "CASE-A11", "CASE-A12",
    ]);
  });

  it("GATE-B performs Journal durability probe", async () => {
    const result = await probeDisposableJournalDurability();
    expect(result.kind).toBe("DISPOSABLE_JOURNAL_DURABILITY_PROBE_V1");
    expect(result.cases).toHaveLength(12);
  });

  it("CASE-C01 complete published evidence is collected", async () => {
    const fixtureValue = await fixture();
    const result = await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    expect(result.raw.candidate.status).toBe("VALID");
    expect(result.raw.manifest.status).toBe("VALID");
    expect(result.raw.publishedCandidate.status).toBe("VALID");
    expect(result.raw.current.status).toBe("VALID");
    expect(result.normalized.hashValidation).toBe("VALID");
  });

  it("CASE-C02 Candidate missing", async () => {
    const fixtureValue = await fixture(false);
    await rm(fixtureValue.candidatePath);
    const result = await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    expect(result.raw.candidate.status).toBe("ABSENT");
  });

  it("CASE-C03 Manifest missing", async () => {
    const fixtureValue = await fixture();
    const files = await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    const manifest = files.raw.manifest.path!;
    await rm(manifest, { force: true });
    const collected = await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    expect(collected.raw.manifest.status).toBe("ABSENT");
  });

  it("CASE-C04 Journal missing", async () => {
    const fixtureValue = await fixture();
    await rm(join(fixtureValue.disposableRoot, "journal", "publication%3Afeasibility.json"), { force: true });
    const result = await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    expect(result.raw.journal.status).toBe("ABSENT");
  });

  it("CASE-C05 Current missing", async () => {
    const fixtureValue = await fixture(false);
    const result = await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    expect(result.raw.current.status).toBe("ABSENT");
  });

  it("CASE-C06 SQLite hash mismatch", async () => {
    const fixtureValue = await fixture();
    const result = await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    const publishedCandidate = result.raw.publishedCandidate.path!;
    await writeFile(publishedCandidate, Buffer.from("tampered-published-candidate"));
    const collected = await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    expect(collected.normalized.hashValidation).toBe("INVALID");
  });

  it("CASE-C07 Manifest hash mismatch", async () => {
    const fixtureValue = await fixture();
    const result = await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    const manifestPath = result.raw.manifest.path!;
    const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
    manifest.sqliteSha256 = "f".repeat(64);
    await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
    const collected = await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    expect(collected.raw.manifest.status).toBe("INVALID");
  });

  it("CASE-C08 Formula mismatch fail closed", async () => {
    const fixtureValue = await fixture();
    const result = await collectDisposablePublicationEvidence({
      disposableRoot: fixtureValue.disposableRoot,
      repositoryRoot,
      publicationId: "publication:feasibility",
      formulaId: "formula-translation-n-plus-737",
      formulaCode: "n+737",
      datasetId: "dataset:feasibility",
      revisionId: "revision:feasibility:1",
      sourceIdentity: "source:feasibility",
      candidatePath: fixtureValue.candidatePath,
    });
    expect(result.normalized.identityValidation).toBe("INVALID");
  });

  it("CASE-C09 Dataset mismatch fail closed", async () => {
    const fixtureValue = await fixture();
    const result = await collectDisposablePublicationEvidence({
      disposableRoot: fixtureValue.disposableRoot,
      repositoryRoot,
      publicationId: "publication:feasibility",
      formulaId: "formula-translation-n-plus-644",
      formulaCode: "n+644",
      datasetId: "dataset:unknown",
      revisionId: "revision:feasibility:1",
      sourceIdentity: "source:feasibility",
      candidatePath: fixtureValue.candidatePath,
    });
    expect(result.normalized.candidateStatus).toBe("INVALID");
  });

  it("CASE-C10 Revision mismatch fail closed", async () => {
    const fixtureValue = await fixture();
    const result = await collectDisposablePublicationEvidence({
      disposableRoot: fixtureValue.disposableRoot,
      repositoryRoot,
      publicationId: "publication:feasibility",
      formulaId: "formula-translation-n-plus-644",
      formulaCode: "n+644",
      datasetId: "dataset:feasibility",
      revisionId: "revision:unknown",
      sourceIdentity: "source:feasibility",
      candidatePath: fixtureValue.candidatePath,
    });
    expect(result.raw.candidate.status).toBe("INVALID");
    expect(result.raw.candidate.error).toBe("REVISION_MISMATCH");
    expect(result.identityErrors.some((entry) => entry.code === "REVISION_MISMATCH")).toBe(true);
  });

  it("CASE-C11 Journal corrupt", async () => {
    const fixtureValue = await fixture();
    await writeFile(join(fixtureValue.disposableRoot, "journal", "publication%3Afeasibility.json"),
      Buffer.from("{bad"));
    const result = await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    expect(result.raw.journal.status).toBe("INVALID");
  });

  it("CASE-C12 illegal Journal transition", async () => {
    const fixtureValue = await fixture();
    const journalPath = join(fixtureValue.disposableRoot, "journal", "publication%3Afeasibility.json");
    const journal = JSON.parse(await readFile(journalPath, "utf8"));
    journal.entries[0].currentState = "PUBLISHED";
    await writeFile(journalPath, JSON.stringify(journal));
    const result = await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    expect(result.raw.journal.status).toBe("INVALID");
  });

  it("CASE-C13 unknown Current revision fail closed", async () => {
    const fixtureValue = await fixture();
    const result = await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    const currentPath = result.raw.current.path!;
    const pointer = JSON.parse(await readFile(currentPath, "utf8"));
    pointer.revisionId = "revision:unknown";
    await writeFile(currentPath, JSON.stringify(pointer));
    const collected = await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    expect(collected.normalized.currentPointerStatus).not.toBe("PUBLISHED");
  });

  it("CASE-C14 incomplete Published directory fail closed", async () => {
    const fixtureValue = await fixture();
    const result = await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    await rm(result.raw.publishedCandidate.path!, { force: true });
    const collected = await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    expect(collected.raw.publishedCandidate.status).toBe("ABSENT");
  });

  it("CASE-C15 rejects Symlink", async () => {
    const target = await root("brm-d33-target-");
    await symlink(join(target, "real"), join(target, "link"), "dir");
    await expect(collect(target, join(target, "link", "candidate.sqlite"))).rejects.toBeTruthy();
  });

  it("CASE-C16A Candidate path directory is INVALID", async () => {
    const fixtureValue = await fixture();
    const directoryCandidate = join(fixtureValue.disposableRoot, "candidate-directory");
    await mkdir(directoryCandidate);
    const result = await collectDisposablePublicationEvidence({
      disposableRoot: fixtureValue.disposableRoot,
      repositoryRoot,
      publicationId: "publication:feasibility",
      formulaId: "formula-translation-n-plus-644",
      formulaCode: "n+644",
      datasetId: "dataset:feasibility",
      revisionId: "revision:feasibility:1",
      sourceIdentity: "source:feasibility",
      candidatePath: directoryCandidate,
    });
    expect(result.raw.candidate.status).toBe("INVALID");
    expect(result.raw.candidate.error).toBe("NOT_A_REGULAR_FILE");
  });

  it("CASE-C16B injected read permission failure is UNKNOWN", async () => {
    const fixtureValue = await fixture();
    const result = await collectDisposablePublicationEvidence({
      disposableRoot: fixtureValue.disposableRoot,
      repositoryRoot,
      publicationId: "publication:feasibility",
      formulaId: "formula-translation-n-plus-644",
      formulaCode: "n+644",
      datasetId: "dataset:feasibility",
      revisionId: "revision:feasibility:1",
      sourceIdentity: "source:feasibility",
      candidatePath: fixtureValue.candidatePath,
      testReadFault: (path) => {
        if (path === fixtureValue.candidatePath) {
          const error = Object.assign(new Error("FAULT_INJECTION_ONLY EACCES"), { code: "EACCES" });
          throw error;
        }
      },
    });
    expect(result.raw.candidate.status).toBe("UNKNOWN");
    expect(result.raw.candidate.error).toBe("EACCES");
    expect(result.normalized.candidateStatus).toBe("UNKNOWN");
    expect(result.normalized.identityValidation).toBe("UNKNOWN");
  });

  it("CASE-C17 unknown evidence never becomes absent", async () => {
    const disposableRoot = await root();
    await mkdir(join(disposableRoot, "journal"), { recursive: true });
    await writeFile(join(disposableRoot, "journal", "publication%3Afeasibility.json"),
      Buffer.from("{bad"));
    const candidate = join(disposableRoot, "candidate.sqlite");
    const result = await collect(disposableRoot, candidate);
    expect(result.normalized.journalState).toBe("RECOVERY_REQUIRED");
  });

  it("CASE-C18 SAFE_TO_RETRY remains revalidation required", async () => {
    const result = await collectDisposablePublicationEvidence({
      disposableRoot: await root(),
      repositoryRoot,
      publicationId: "publication:missing",
      formulaId: "formula-translation-n-plus-644",
      formulaCode: "n+644",
      datasetId: "dataset:missing",
      revisionId: "revision:missing",
      sourceIdentity: "source:missing",
      interruptionCase: "CASE-03",
    });
    expect(result.decision).not.toBe("SAFE_TO_RETRY");
  });

  it("CASE-C19 collector is read-only", async () => {
    const fixtureValue = await fixture();
    const before = await inventory(fixtureValue.disposableRoot);
    await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    const after = await inventory(fixtureValue.disposableRoot);
    expect(after).toEqual(before);
  });

  it("CASE-P01 complete Candidate retains the stable Published path", async () => {
    const fixtureValue = await fixture();
    const result = await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    expect(result.raw.publishedCandidate.status).toBe("VALID");
    expect(result.raw.manifest.status).toBe("VALID");
    expect(result.raw.publishedCandidate.path?.replaceAll("\\", "/")).toContain("/publications/datasets/");
  });

  it("CASE-P02 missing Candidate still locates the Published directory", async () => {
    const fixtureValue = await fixture();
    await rm(fixtureValue.candidatePath, { force: true });
    const result = await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    expect(result.raw.candidate.status).toBe("ABSENT");
    expect(result.raw.manifest.status).toBe("VALID");
    expect(result.raw.publishedCandidate.status).toBe("VALID");
  });

  it("CASE-P03 corrupt Candidate does not change the Published path", async () => {
    const fixtureValue = await fixture();
    const first = await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    await writeFile(fixtureValue.candidatePath, Buffer.from("corrupt-candidate"));
    const second = await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    expect(second.raw.publishedCandidate.path).toBe(first.raw.publishedCandidate.path);
  });

  it("CASE-P04 changed Candidate Hash does not change Published identity", async () => {
    const fixtureValue = await fixture();
    const first = await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    const original = await readFile(fixtureValue.candidatePath);
    await writeFile(fixtureValue.candidatePath, Buffer.concat([original, Buffer.from("changed")]));
    const second = await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    expect(second.raw.publishedCandidate.path).toBe(first.raw.publishedCandidate.path);
  });

  it("CASE-P05 Manifest valid and Candidate missing uses persisted evidence", async () => {
    const fixtureValue = await fixture();
    await rm(fixtureValue.candidatePath, { force: true });
    const result = await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    expect(result.raw.manifest.status).toBe("VALID");
    expect(result.normalized.publishedAssetStatus).toBe("PUBLISHED");
  });

  it("CASE-P06 Journal and Manifest conflict fail closed", async () => {
    const fixtureValue = await fixture();
    const journalPath = join(fixtureValue.disposableRoot, "journal", "publication%3Afeasibility.json");
    const journal = JSON.parse(await readFile(journalPath, "utf8"));
    journal.entries[0].revisionId = "revision:conflict";
    await writeFile(journalPath, JSON.stringify(journal));
    const manifest = await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    expect(manifest.raw.journal.status).toBe("INVALID");
    expect(manifest.normalized.identityValidation).not.toBe("VALID");
  });

  it("CASE-P07 unresolved Published path identity is UNKNOWN", async () => {
    const result = await collectDisposablePublicationEvidence({
      disposableRoot: await root(),
      repositoryRoot,
      publicationId: "publication:path-unknown",
      formulaId: "formula-translation-n-plus-755" as never,
      formulaCode: "n+755" as never,
      datasetId: "",
      revisionId: "",
      sourceIdentity: "source:unknown",
    });
    expect(result.raw.manifest.status).toBe("UNKNOWN");
    expect(result.raw.publishedCandidate.status).toBe("UNKNOWN");
  });

  it("CASE-C20 recovery decisions are deterministic", async () => {
    const fixtureValue = await fixture();
    const first = await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    const second = await collect(fixtureValue.disposableRoot, fixtureValue.candidatePath);
    expect(second.decision).toBe(first.decision);
  });
});
