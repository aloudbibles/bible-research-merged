import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { buildP3InputPackage } from "../../../scripts/fingerprint-analysis/p3DbPilot.js";
import { validateP3RunManifest } from "../../../scripts/fingerprint-analysis/p3DbPilotValidation.js";
import type { BibleRepository } from "../../../src/core/repository/BibleRepository.js";
import type { BibleWork } from "../../../src/core/scripture/BibleWork.js";
import type { Chapter } from "../../../src/core/scripture/Chapter.js";
import type { Verse } from "../../../src/core/scripture/Verse.js";
import { absoluteChapterToBookChapter } from "../../../src/core/scripture/chapterCoordinates.js";
import { getFingerprintsForPassage } from "../../../src/application/fingerprint/getFingerprintsForPassage.js";
import { initializeSqlJs } from "../../../src/platform/sqlite/initializeSqlJs.js";
import { SqliteFingerprintRepository } from "../../../src/platform/sqlite/SqliteFingerprintRepository.js";
import { fingerprintFixture } from "../../platform/sqlite/fingerprintFixture.js";

const databaseDirectory = join(process.cwd(), "assets", "fingerprint", "kjv");
const databasePath = join(databaseDirectory, "brm-fingerprint-kjv.sqlite");
const wasmPath = join(process.cwd(), "node_modules", "sql.js", "dist", "sql-wasm.wasm");
const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const repos: SqliteFingerprintRepository[] = [];
const wasmBinary = new Uint8Array(await readFile(wasmPath));

const testManifest = {
  runId: "p3-gca-db-v1",
  workCode: "KJV",
  chapterA: { bookCode: "Ezek", chapter: 12, absoluteChapter: 814 },
  chapterB: { bookCode: "2Thess", chapter: 2, absoluteChapter: 1118 },
  mapping: {
    formula: "(1932-n)%1189",
    inputAbsoluteChapter: 814,
    expectedMappedChapter: 1118,
    resultZeroPolicy: "MAP_ZERO_TO_1189",
  },
  protocolVersion: "V3.1+P2-C01-C06-PATCH-01",
  modelRequested: "GPT 6 Luna",
  modelActual: "MUST_BE_RECORDED_BY_RUNNER",
  mode: "READ_ONLY_BOUNDED_PILOT",
  revisionSelection: {
    strategy: "SINGLE_OR_EXPLICIT_ID",
    chapterARevisionId: null,
    chapterBRevisionId: null,
  },
} as const;

class TestKjvBibleRepository implements BibleRepository {
  readonly #chapters = new Map<number, Chapter>();
  readonly #verses = new Map<number, readonly Verse[]>();
  readonly #work: BibleWork = {
    code: "KJV", name: "King James Version", version: "fixture", locale: "en-UK",
    charset: "utf-8", bookCount: 66, chapterCount: 1189, sectionCount: 0,
    verseCount: 0, compatibility: "66/1189",
  };

  constructor() {
    for (const identity of [testManifest.chapterA, testManifest.chapterB]) {
      const location = absoluteChapterToBookChapter(identity.absoluteChapter);
      if (!location.valid) throw new Error(location.error);
      const chapter: Chapter = {
        workCode: "KJV",
        bookNumber: location.value.bookNumber,
        chapterNumber: identity.chapter,
        absoluteChapterNumber: identity.absoluteChapter,
        reference: {
          workCode: "KJV",
          bookNumber: location.value.bookNumber,
          osisId: identity.bookCode,
          chapterNumber: identity.chapter,
        },
        sectionCount: 0,
        verseCount: 150,
      };
      this.#chapters.set(identity.absoluteChapter, chapter);
      this.#verses.set(identity.absoluteChapter, Object.freeze(
        Array.from({ length: 150 }, (_, index): Verse => ({
          workCode: "KJV",
          bookNumber: location.value.bookNumber,
          chapterNumber: identity.chapter,
          verseNumber: index + 1,
          reference: {
            workCode: "KJV",
            bookNumber: location.value.bookNumber,
            osisId: identity.bookCode,
            chapterNumber: identity.chapter,
            verseNumber: index + 1,
          },
          text: `Fixture verse ${identity.bookCode}.${identity.chapter}.${index + 1}`,
        })),
      ));
    }
  }

  async getWorks() { return [this.#work]; }
  async getWork(workCode: string) { return workCode === "KJV" ? this.#work : null; }
  async getBooks() { return []; }
  async getBook() { return null; }
  async getChapter(_workCode: string, bookNumber: number, chapterNumber: number) {
    return [...this.#chapters.values()].find((chapter) =>
      chapter.bookNumber === bookNumber && chapter.chapterNumber === chapterNumber) ?? null;
  }
  async getChapterByAbsoluteNumber(_workCode: string, absoluteChapterNumber: number) {
    return this.#chapters.get(absoluteChapterNumber) ?? null;
  }
  async getVerses(_workCode: string, bookNumber: number, chapterNumber: number) {
    const chapter = [...this.#chapters.values()].find((value) =>
      value.bookNumber === bookNumber && value.chapterNumber === chapterNumber);
    return chapter ? this.#verses.get(chapter.absoluteChapterNumber) ?? [] : [];
  }
  async getVerse() { return null; }
  async resolveVerse(request: Parameters<BibleRepository["resolveVerse"]>[0]) {
    return { status: "work-unavailable" as const, request };
  }
}

beforeAll(async () => {
  await initializeSqlJs(wasmBinary);
});

afterEach(async () => {
  await Promise.all(repos.splice(0).map((repository) => repository.dispose()));
});

function kjvFingerprintFixture(
  suffix: string,
  identity: typeof testManifest.chapterA | typeof testManifest.chapterB,
) {
  const fixture = fingerprintFixture(suffix);
  return {
    ...fixture,
    artifactKey: `p3-test:${suffix}`,
    passage: {
      ...fixture.passage,
      bookCode: identity.bookCode,
      startChapter: identity.chapter,
      startVerse: 1,
      endChapter: identity.chapter,
      endVerse: 150,
      canonicalLabel: `${identity.bookCode}.${identity.chapter}.1-${identity.bookCode}.${identity.chapter}.150`,
    },
    witness: { ...fixture.witness, workCode: "KJV" },
    steps: fixture.steps.map((step) => ({
      ...step,
      sourceRange: `${identity.bookCode} ${identity.chapter}:${step.stepOrder}`,
    })),
  };
}

async function openKjvReader(): Promise<SqliteFingerprintRepository> {
  const reader = await SqliteFingerprintRepository.open();
  repos.push(reader);
  await reader.appendRevision(kjvFingerprintFixture("ezekiel-12", testManifest.chapterA));
  await reader.appendRevision(kjvFingerprintFixture("2thessalonians-2", testManifest.chapterB));
  return reader;
}

it("fails closed on unresolved manifest values and inconsistent mapping identities", () => {
  expect(() => validateP3RunManifest({ ...testManifest, chapterA: { ...testManifest.chapterA, absoluteChapter: null } }))
    .toThrow(/positive safe integer/);
  expect(() => validateP3RunManifest({
    ...testManifest,
    mapping: { ...testManifest.mapping, expectedMappedChapter: 1117 },
  })).toThrow(/does not match the declared formula/);
  expect(() => validateP3RunManifest({
    ...testManifest,
    mapping: { ...testManifest.mapping, resultZeroPolicy: "MUST_BE_EXPLICIT" },
  })).toThrow(/resultZeroPolicy must explicitly/);
  expect(() => validateP3RunManifest({ ...testManifest, unexpected: true })).toThrow(/exactly/);
});

it("creates a deterministic dry-run package through the KJV Fingerprint reader and BibleRepository boundary", async () => {
  const entriesBefore = (await readdir(databaseDirectory)).sort();
  const databaseBefore = new Uint8Array(await readFile(databasePath));
  const reader = await openKjvReader();
  const scriptureRepository = new TestKjvBibleRepository();
  const dependencies = { fingerprintReader: reader, scriptureRepository };

  const first = await buildP3InputPackage(testManifest, dependencies);
  const second = await buildP3InputPackage(testManifest, dependencies);

  expect(Object.keys(first.files).sort()).toEqual([
    "chapter-a-fingerprint.json",
    "chapter-a-kjv.json",
    "chapter-b-fingerprint.json",
    "chapter-b-kjv.json",
    "input-hashes.json",
    "run-manifest.normalized.json",
  ].sort());
  for (const name of Object.keys(first.files)) {
    expect(first.files[name]).toEqual(second.files[name]);
  }
  expect(first.selectedRevisionIds).toEqual(second.selectedRevisionIds);
  expect(first.fingerprints.chapterA.fingerprints).toHaveLength(1);
  expect(first.fingerprints.chapterB.fingerprints).toHaveLength(1);

  const chapterAFingerprint = JSON.parse(new TextDecoder().decode(first.files["chapter-a-fingerprint.json"]!));
  expect(chapterAFingerprint.identity).toEqual({
    workCode: "KJV", bookCode: "Ezek", chapter: 12, absoluteChapter: 814,
  });
  expect(chapterAFingerprint.artifacts[0].revisions[0].revisionId).toBe(first.selectedRevisionIds.chapterA);
  expect(chapterAFingerprint.artifacts[0].revisions[0].steps.map((step: { stepOrder: number }) => step.stepOrder))
    .toEqual([...chapterAFingerprint.artifacts[0].revisions[0].steps]
      .map((step: { stepOrder: number }) => step.stepOrder).sort((a: number, b: number) => a - b));
  expect(chapterAFingerprint.witness.contentHash).toBeNull();
  expect(chapterAFingerprint.artifacts[0].revisions[0].steps[0].observations[0].vocabularyCode)
    .toBe(chapterAFingerprint.artifacts[0].revisions[0].vocabulary.snapshotCode);

  const chapterAKjv = JSON.parse(new TextDecoder().decode(first.files["chapter-a-kjv.json"]!));
  const chapterBKjv = JSON.parse(new TextDecoder().decode(first.files["chapter-b-kjv.json"]!));
  expect(chapterAKjv.verses[0]).toEqual({ verse: 1, text: "Fixture verse Ezek.12.1" });
  expect(chapterBKjv.verses[0]).toEqual({ verse: 1, text: "Fixture verse 2Thess.2.1" });

  const hashes = JSON.parse(new TextDecoder().decode(first.files["input-hashes.json"]!));
  expect(hashes.files).toHaveLength(5);
  expect(hashes.files.every((entry: { sha256: string }) => /^[0-9a-f]{64}$/.test(entry.sha256))).toBe(true);

  const databaseAfter = new Uint8Array(await readFile(databasePath));
  expect(databaseAfter.byteLength).toBe(databaseBefore.byteLength);
  expect(hash(databaseAfter)).toBe(hash(databaseBefore));
  expect((await readdir(databaseDirectory)).sort()).toEqual(entriesBefore);
  expect(hash(databaseBefore)).toBe("e8ea0bc24b634217d58e064cd4f5753b7f9114d810a2c014410dfb406e74bf67");
});

it("requires an explicit Revision ID when a chapter has multiple matching Revisions", async () => {
  const reader = await openKjvReader();
  const scriptureRepository = new TestKjvBibleRepository();
  const originalRead = reader.listRevisionsForPassage.bind(reader);
  const duplicateReader = {
    async listRevisionsForPassage(query: Parameters<typeof originalRead>[0]) {
      const revisions = await originalRead(query);
      if (query.passage.bookCode === "Ezek") {
        return revisions.map((revision) => [
          revision,
          { ...revision, revisionId: `${revision.revisionId}:second`, revisionNumber: revision.revisionNumber + 1 },
        ]).flat();
      }
      return revisions;
    },
  };

  await expect(buildP3InputPackage(testManifest, {
    fingerprintReader: duplicateReader,
    scriptureRepository,
  })).rejects.toMatchObject({ code: "REVISION_SELECTION_REQUIRED" });

  const explicit = {
    ...testManifest,
    revisionSelection: {
      ...testManifest.revisionSelection,
      chapterARevisionId: `${(await getFingerprintsForPassage(reader, {
        workCode: "KJV",
        passage: { bookCode: "Ezek", startChapter: 12, startVerse: 1, endChapter: 12, endVerse: Number.MAX_SAFE_INTEGER },
      })).fingerprints[0]!.revisions[0]!.revisionId}:second`,
    },
  };
  const selectedReader = {
    async listRevisionsForPassage(query: Parameters<typeof originalRead>[0]) {
      const revisions = await originalRead(query);
      if (query.passage.bookCode === "Ezek") {
        return revisions.map((revision) => [
          revision,
          { ...revision, revisionId: `${revision.revisionId}:second`, revisionNumber: revision.revisionNumber + 1 },
        ]).flat();
      }
      return revisions;
    },
  };
  const selected = await buildP3InputPackage(explicit, {
    fingerprintReader: selectedReader,
    scriptureRepository,
  });
  expect(selected.selectedRevisionIds.chapterA).toBe(explicit.revisionSelection.chapterARevisionId);
});

it("rejects Scripture repositories that return a mismatched canonical chapter", async () => {
  const reader = await openKjvReader();
  const scriptureRepository = new TestKjvBibleRepository();
  vi.spyOn(scriptureRepository, "getChapter").mockResolvedValue(null);
  await expect(buildP3InputPackage(testManifest, {
    fingerprintReader: reader,
    scriptureRepository,
  })).rejects.toMatchObject({ code: "SCRIPTURE_TEXT_UNAVAILABLE" });
});
