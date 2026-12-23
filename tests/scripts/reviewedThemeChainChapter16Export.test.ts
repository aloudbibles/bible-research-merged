import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, readdir, rmdir, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import {
  buildReviewedThemeChainChapter16Export,
  exportReviewedThemeChainChapter16,
} from "../../scripts/reviewed-theme-chain/exportReviewedThemeChainChapter16.js";
import type { ReviewedChapterThemeDetail } from "../../src/core/reviewedThemeChain/ReviewedThemeChainTypes.js";

const databaseName = "brm-reviewed-theme-chain.sqlite";
const manifestName = "brm-reviewed-theme-chain.manifest.json";
const reportName = "mark-2kings-16.reviewed-theme-chain.validation.json";
const assetPath = (root: string) => resolve(root, "assets", "reviewed-theme-chain", "mark-2kings-1-16");
let database: Buffer;
let manifest: Buffer;

beforeAll(async () => {
  const asset = assetPath(process.cwd());
  [database, manifest] = await Promise.all([readFile(resolve(asset, databaseName)), readFile(resolve(asset, manifestName))]);
});

describe("published Chapter 16 JSON export", () => {
  it("preserves scoped published rows and produces identical validated bytes", async () => {
    const first = await buildReviewedThemeChainChapter16Export(database, manifest);
    const second = await buildReviewedThemeChainChapter16Export(database, manifest);
    expect(second).toEqual(first);
    const exported: { dataset: { currentRevision: unknown }; chapter: ReviewedChapterThemeDetail } =
      JSON.parse(first.data.toString("utf8"));
    expect(exported.dataset.currentRevision).toMatchObject({
      revisionId: "revision:mark-2kings-1-16:3",
      publicationStatus: "PUBLISHED",
      sourceLockStatus: "FROZEN_FOR_DEVELOPMENT",
      sourceProvider: "AloudBibles",
    });
    expect(exported.chapter).toMatchObject({
      sequenceNo: 16,
      researchStatus: "FROZEN",
      memberContent: [{ chapterNumber: 16 }, { chapterNumber: 16 }],
      incomingTransitions: [{ fromSequenceNo: 15, toSequenceNo: 16 }],
      outgoingTransitions: [],
    });
    expect(exported.chapter.steps[0]).toMatchObject({ sourceSheet: expect.any(String), sourceRow: expect.any(Number) });
    expect(exported.chapter.steps.flatMap((step) => step.memberContent)).toContainEqual(
      expect.objectContaining({ referenceKind: "NARRATIVE_SCOPE", anchors: [] }),
    );
    expect(JSON.parse(first.validation.toString("utf8"))).toMatchObject({
      status: "PASS",
      counts: {
        members: 2, chapterMembers: 2, steps: 9, stepMembers: 18, anchors: 17,
        referenceKinds: { NARRATIVE_SCOPE: 1, VERSE: 3, VERSE_RANGE: 12, WHOLE_CHAPTER: 2 },
        revisionNotes: 51, chapterNotes: 0, incomingTransitions: 1, outgoingTransitions: 0,
      },
      export: { byteLength: first.data.length, sha256: createHash("sha256").update(first.data).digest("hex") },
    });
  });

  it("rejects SQLite bytes not bound to the published manifest", async () => {
    const altered = Buffer.concat([database, Buffer.of(0)]);
    await expect(buildReviewedThemeChainChapter16Export(altered, manifest)).rejects.toMatchObject({
      code: "THEME_CHAIN_ASSET_HASH_MISMATCH",
    });
  });

  it("preserves conflicting output and does not create its companion", async () => {
    const root = await mkdtemp(resolve(tmpdir(), "brm-theme-export-"));
    const asset = assetPath(root);
    const output = resolve(root, "local-output", "reviewed-theme-chain", "mark-2kings-16");
    const report = resolve(output, reportName);
    const sqlite = resolve(asset, databaseName);
    const manifestFile = resolve(asset, manifestName);
    try {
      await Promise.all([mkdir(asset, { recursive: true }), mkdir(output, { recursive: true })]);
      await Promise.all([writeFile(sqlite, database), writeFile(manifestFile, manifest), writeFile(report, "existing\n")]);
      await expect(exportReviewedThemeChainChapter16(root)).rejects.toThrow("Refusing to overwrite different bytes");
      expect(await readdir(output)).toEqual([reportName]);
      expect(await readFile(report, "utf8")).toBe("existing\n");
    } finally {
      for (const path of [report, sqlite, manifestFile]) await unlink(path);
      for (const path of [asset, output, resolve(asset, ".."), resolve(output, ".."),
        resolve(root, "assets"), resolve(root, "local-output"), root]) await rmdir(path);
    }
  });
});
