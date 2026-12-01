import assert from "node:assert/strict";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { initializeNodeSqlJs } from "../bible/initializeNodeSqlJs.js";
import { SqliteReviewedThemeChainReader, validateReviewedThemeChainManifest } from "../../src/platform/sqlite/SqliteReviewedThemeChainReader.js";
import { hashReviewedThemeBytes } from "./reviewedThemeChainCanonicalJson.js";

const stem = "mark-2kings-16.reviewed-theme-chain";
const exportName = `${stem}.json`;
const validationName = `${stem}.validation.json`;

const jsonBytes = (value: unknown) => Buffer.from(`${JSON.stringify(value, null, 2)}\n`, "utf8");
const compareId = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;

export async function buildReviewedThemeChainChapter16Export(databaseBytes: Uint8Array, manifestBytes: Uint8Array) {
  const manifest = validateReviewedThemeChainManifest(JSON.parse(
    new TextDecoder("utf-8", { fatal: true }).decode(manifestBytes),
  ));
  assert.equal(manifest.datasetCode, "MARK_2KINGS_01_16", "Unexpected published dataset.");
  const runtime = await initializeNodeSqlJs();
  const reader = await SqliteReviewedThemeChainReader.open({ manifest, databaseBytes });
  try {
    const [dataset] = await reader.listDatasets();
    assert(dataset, "Published dataset is missing.");
    const overview = await reader.loadOverview(dataset.datasetId);
    const chapter = await reader.loadChapter(dataset.datasetId, 16);
    assert(overview && chapter, "Published chapter detail is missing.");
    const { members } = overview;
    assert.deepEqual(chapter.memberContent.map((content) => [
      members.find((member) => member.memberId === content.memberId)?.bookCode,
      content.chapterNumber,
    ]), [["Mark", 16], ["2Kgs", 16]], "Stored chapter members do not match Mark 16 and 2 Kings 16.");
    const memberIds = chapter.memberContent.map((content) => content.memberId);
    assert.deepEqual(members.map((member) => member.memberId), memberIds, "Unexpected dataset members.");
    const revision = dataset.currentRevision;
    for (const key of ["sourceFileName", "importerVersion", "parentRevisionId", "supersedesRevisionId"] as const) {
      assert.equal(revision[key], manifest[key], `Published revision ${key} does not match the manifest.`);
    }

    // The production reader omits these stored revision and step provenance fields.
    const database = new runtime.Database(databaseBytes);
    try {
      database.run("PRAGMA query_only = ON");
      const revisionRows = database.exec(
        "SELECT created_at, change_summary FROM reviewed_theme_revision WHERE revision_id = ?", [revision.revisionId],
      )[0]?.values;
      const [createdAt, changeSummary] = revisionRows?.[0] ?? [];
      assert(revisionRows?.length === 1 && typeof createdAt === "string" &&
        (changeSummary === null || typeof changeSummary === "string"), "Invalid stored revision provenance.");
      const provenance = database.exec(
        "SELECT theme_step_id, source_sheet, source_row FROM reviewed_theme_step WHERE chapter_theme_id = ? ORDER BY display_order",
        [chapter.chapterThemeId],
      )[0]?.values ?? [];
      assert(chapter.steps.length > 0 && chapter.steps.length === provenance.length, "Step provenance coverage mismatch.");
      const steps = chapter.steps.map((step, index) => {
        const [stepId, sourceSheet, sourceRow] = provenance[index]!;
        assert(stepId === step.themeStepId && typeof sourceSheet === "string" &&
          typeof sourceRow === "number" && Number.isSafeInteger(sourceRow) && sourceRow > 0, "Invalid stored step provenance.");
        assert.deepEqual(step.memberContent.map((content) => content.memberId), memberIds, `Unexpected members for ${step.themeStepId}.`);
        return { ...step, sourceSheet, sourceRow };
      });
      const byTransition = (a: typeof chapter.incomingTransitions[number], b: typeof a) =>
        a.fromSequenceNo - b.fromSequenceNo || a.toSequenceNo - b.toSequenceNo || compareId(a.transitionId, b.transitionId);
      const { notes, incomingTransitions, outgoingTransitions } = chapter;
      const chapterExport = {
        ...chapter,
        steps,
        notes: [...notes].sort((a, b) => a.displayOrder - b.displayOrder || compareId(a.noteId, b.noteId)),
        incomingTransitions: [...incomingTransitions].sort(byTransition),
        outgoingTransitions: [...outgoingTransitions].sort(byTransition),
      };
      const source = {
        schemaVersion: manifest.schemaVersion,
        applicationId: manifest.applicationId,
        userVersion: manifest.userVersion,
        sqliteSha256: manifest.sqliteSha256,
        manifestSha256: hashReviewedThemeBytes(manifestBytes),
      };
      const data = jsonBytes({
        format: "BRMReviewedThemeChainChapterExport",
        version: 1,
        source,
        dataset: { ...dataset, currentRevision: { ...revision, createdAt, changeSummary } },
        members,
        chapter: chapterExport,
      });
      const stepMembers = steps.flatMap((step) => step.memberContent);
      const referenceKindCounts = new Map<string, number>();
      for (const member of stepMembers) {
        referenceKindCounts.set(member.referenceKind, (referenceKindCounts.get(member.referenceKind) ?? 0) + 1);
      }
      const validation = jsonBytes({
        format: "BRMReviewedThemeChainChapterExportValidation",
        version: 1,
        status: "PASS",
        checks: ["manifest-and-reader-open", "stored-chapter-pair", "revision-provenance", "step-provenance-and-member-coverage"],
        source,
        datasetCode: dataset.datasetCode,
        revisionId: revision.revisionId,
        chapterThemeId: chapter.chapterThemeId,
        sequenceNo: chapter.sequenceNo,
        counts: {
          members: members.length,
          chapterMembers: chapter.memberContent.length,
          steps: steps.length,
          stepMembers: stepMembers.length,
          anchors: stepMembers.reduce((count, member) => count + member.anchors.length, 0),
          referenceKinds: Object.fromEntries([...referenceKindCounts].sort(([a], [b]) => compareId(a, b))),
          revisionNotes: notes.filter((note) => note.chapterThemeId === null).length,
          chapterNotes: notes.filter((note) => note.chapterThemeId !== null).length,
          incomingTransitions: incomingTransitions.length,
          outgoingTransitions: outgoingTransitions.length,
        },
        export: { fileName: exportName, byteLength: data.length, sha256: hashReviewedThemeBytes(data) },
      });
      return { data, validation };
    } finally {
      database.close();
    }
  } finally {
    await reader.dispose();
  }
}

export async function exportReviewedThemeChainChapter16(root: string): Promise<void> {
  const asset = resolve(root, "assets", "reviewed-theme-chain", "mark-2kings-1-16");
  const databasePath = resolve(asset, "brm-reviewed-theme-chain.sqlite");
  const manifestPath = resolve(asset, "brm-reviewed-theme-chain.manifest.json");
  const [databaseBytes, manifestBytes, entries] = await Promise.all([readFile(databasePath), readFile(manifestPath), readdir(asset)]);
  const { data, validation } = await buildReviewedThemeChainChapter16Export(databaseBytes, manifestBytes);
  const [databaseAfter, manifestAfter, entriesAfter] = await Promise.all([readFile(databasePath), readFile(manifestPath), readdir(asset)]);
  assert(databaseBytes.equals(databaseAfter) && manifestBytes.equals(manifestAfter), "Published asset bytes changed during export.");
  assert.deepEqual(entriesAfter.sort(), entries.sort(), "Published asset directory entries changed during export.");

  const output = resolve(root, "local-output", "reviewed-theme-chain", "mark-2kings-16");
  await mkdir(output, { recursive: true });
  const outputs = [[exportName, data], [validationName, validation]] as const;
  const existing = new Set(await readdir(output));
  for (const [name, bytes] of outputs) {
    if (existing.has(name)) {
      const path = resolve(output, name);
      assert(bytes.equals(await readFile(path)), `Refusing to overwrite different bytes: ${path}`);
    }
  }
  for (const [name, bytes] of outputs) {
    const path = resolve(output, name);
    if (!existing.has(name)) {
      await writeFile(path, bytes, { flag: "wx" });
    }
    assert(bytes.equals(await readFile(path)), `Saved export bytes do not match: ${path}`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await exportReviewedThemeChainChapter16(fileURLToPath(new URL("../../", import.meta.url)));
}
