import { deepStrictEqual, notDeepStrictEqual, strictEqual } from "node:assert";
import { mkdtemp, mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Database } from "sql.js";
import { AloudBiblesReader } from "../../src/core/legacy/AloudBiblesReader.js";
import { DefaultLegacyContentVerifier } from "../../src/core/legacy/LegacyContentVerifier.js";
import { AloudBiblesRepository } from "../../src/platform/aloudbibles/AloudBiblesRepository.js";
import { SqliteAloudBiblesRepositorySource } from "../../src/platform/aloudbibles/SqliteAloudBiblesRepositorySource.js";
import { TextDecoderLegacyTextDecoder } from "../../src/platform/encoding/TextDecoderLegacyTextDecoder.js";
import { WebCryptoSha256Provider } from "../../src/platform/crypto/WebCryptoSha256Provider.js";
import { initializeSqlJs } from "../../src/platform/sqlite/initializeSqlJs.js";
import type { RawByteFileReader } from "../../src/platform/files/RawByteFileReader.js";
import {
  createLibrary, installWork, manifest, offsets, publishFile, removeWork,
  resolveScripturePath, rows, sha256, validateOwnership,
  type InstalledWork, type SourcePackage,
} from "./mergedLibrary.js";

export const ROOTS = {
  CUVS: "C:\\BibleResearch\\data\\CUVS Legacy Baseline v1",
  KJV: "C:\\BibleResearch\\data\\KJV Legacy Baseline v1",
} as const;
const EXPECTED: Record<Code, Record<string, readonly [number, string]>> = {
  CUVS: {
    "CUVS.db": [844800, "d7f2605809d06717035258e606cb4743f9952fb5327c80538624ffeece514dc3"],
    "CUVS.txt": [3159350, "55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3"],
    "CUVS.manifest.json": [278, "148bc7eb64eca753984d93ca110d35b46ae34ad57f4059d08e72a3167b960d2e"],
    "bibles.json": [8923, "0f6b1779a0fd4ef9583370aba35971643a78f6258ff3925ab3ce31eecfefc331"],
  },
  KJV: {
    "KJV.db": [866304, "2b94be4ffe7a22b147c494da6eabbd7fbd05493d8d3e29d29b2a49aa2d44d873"],
    "KJV.txt": [4106803, "8385c53308884812ef058629e5e0df0cd1e854faeecebe45676010d29cc66715"],
    "KJV.manifest.json": [276, "d4748c1b97d8e8825ce4538b46a79ad46459d6dab0c82ab560efe9066df8c244"],
    "bibles.json": [8923, "0f6b1779a0fd4ef9583370aba35971643a78f6258ff3925ab3ce31eecfefc331"],
  },
};
type Code = keyof typeof ROOTS;
type Snapshot = Record<Code, Record<string, string>>;
const CHAPTERS = [[1, 1], [5, 13], [19, 116], [19, 119], [40, 5], [43, 7], [66, 22]] as const;

export async function sourceSnapshot(): Promise<Snapshot> {
  const result = {} as Snapshot;
  for (const code of ["CUVS", "KJV"] as const) {
    const files = Object.keys(EXPECTED[code]).sort();
    deepStrictEqual((await readdir(ROOTS[code])).sort(), files);
    result[code] = {};
    for (const file of files) {
      const bytes = await readFile(join(ROOTS[code], file));
      const digest = sha256(bytes);
      const [length, expected] = EXPECTED[code][file as keyof typeof EXPECTED[typeof code]];
      if (bytes.length !== length || digest !== expected) throw new Error("SOURCE_IDENTITY_MISMATCH");
      result[code][file] = digest;
    }
  }
  return result;
}

export async function sourcePackage(code: Code): Promise<SourcePackage> {
  const databaseBytes = await readFile(join(ROOTS[code], `${code}.db`));
  const contentBytes = await readFile(join(ROOTS[code], `${code}.txt`));
  const databaseSha256 = sha256(databaseBytes);
  const contentSha256 = sha256(contentBytes);
  if (databaseBytes.length !== EXPECTED[code][`${code}.db`][0] ||
      databaseSha256 !== EXPECTED[code][`${code}.db`][1] ||
      contentBytes.length !== EXPECTED[code][`${code}.txt`][0] ||
      contentSha256 !== EXPECTED[code][`${code}.txt`][1]) {
    throw new Error("SOURCE_IDENTITY_MISMATCH");
  }
  return {
    code, databaseBytes, contentBytes,
    databaseSha256, contentSha256,
  };
}

async function sourceReads(sourcePackage: SourcePackage): Promise<string[]> {
  const code = sourcePackage.code as Code;
  const source = new SqliteAloudBiblesRepositorySource({
    async readBytes(name) {
      if (name === `${code}.db`) return sourcePackage.databaseBytes;
      if (name === `${code}.txt`) return sourcePackage.contentBytes;
      if (name === `${code}.manifest.json`) return new Uint8Array(await readFile(join(ROOTS[code], name)));
      throw new Error("Unexpected source file request.");
    },
  }, { databaseFileName: `${code}.db`, manifestFileName: `${code}.manifest.json` });
  try {
    const repository = new AloudBiblesRepository(source, reader());
    deepStrictEqual((await repository.getWorks()).map((work) => work.code), [code]);
    deepStrictEqual(await repository.getWorkFailures(), []);
    const result: string[] = [];
    for (const [book, chapter] of CHAPTERS) {
      const verses = await repository.getVerses(code, book, chapter);
      strictEqual(verses[0].verseNumber, 1);
      result.push(`${book}:${chapter} ${verses.length} verses (${verses[0].verseNumber}-${verses.at(-1)?.verseNumber}) sha256=${sha256(new TextEncoder().encode(verses.map((verse) => verse.text).join("|")))}`);
    }
    return result;
  } finally {
    await source.dispose();
  }
}

function reader(): AloudBiblesReader {
  return new AloudBiblesReader(
    new DefaultLegacyContentVerifier(new WebCryptoSha256Provider()),
    new TextDecoderLegacyTextDecoder(),
  );
}

function legacyManifest(entries: readonly InstalledWork[]): Uint8Array {
  return new TextEncoder().encode(JSON.stringify({
    format: "AloudBiblesContentIdentity", version: 1,
    works: Object.fromEntries(entries.map((entry) => [entry.content, {
      fileName: entry.content, byteLength: entry.source.byteLength,
      hashAlgorithm: "SHA-256", sha256: entry.source.sha256,
    }])),
  }));
}

export async function verifyRepository(root: string, entries: readonly InstalledWork[], expectedCodes: readonly Code[]) {
  const bytes = await readFile(join(root, "bibles.sqlite"));
  const sql = await initializeSqlJs();
  const db = new sql.Database(bytes);
  try {
    validateOwnership(db);
    deepStrictEqual(rows(db, "SELECT code FROM works ORDER BY code").map(([code]) => code), [...expectedCodes].sort());
    const totals = [entries.length, entries.reduce((n, e) => n + e.counts.books, 0),
      entries.reduce((n, e) => n + e.counts.chapters, 0),
      entries.reduce((n, e) => n + e.counts.sections, 0),
      entries.reduce((n, e) => n + e.counts.verses, 0)];
    deepStrictEqual(["works", "books", "chapters", "sections", "verses"].map((table) =>
      rows(db, `SELECT COUNT(*) FROM ${table}`)[0][0]), totals);
    const storedEntries = JSON.parse((await readFile(join(root, "bibles.manifest.json"))).toString()) as {
      format: string; version: number; works: Record<string, InstalledWork>;
    };
    strictEqual(storedEntries.format, "BRMMultiWorkBibleLibrary");
    strictEqual(storedEntries.version, 1);
    deepStrictEqual(Object.keys(storedEntries.works).sort(), [...expectedCodes].sort());
    for (const entry of entries) {
      deepStrictEqual(storedEntries.works[entry.code], entry);
      strictEqual(rows(db, "SELECT scripturePath FROM works WHERE code = ?", [entry.code])[0][0], entry.scripturePath);
    }
  } finally {
    db.close();
  }
  const reads: Record<string, string[]> = {};
  const loaded: Record<string, number> = {};
  const files: RawByteFileReader = {
    async readBytes(name) {
      if (name === "bibles.sqlite") return new Uint8Array(bytes);
      if (name === "legacy-manifest") return legacyManifest(entries);
      const entry = entries.find((work) => work.content === name);
      if (!entry) throw new Error("No matching installed Work content.");
      loaded[entry.code] = (loaded[entry.code] ?? 0) + 1;
      const content = await readFile(resolveScripturePath(root, entry.code, entry.scripturePath));
      if (content.length !== entry.source.byteLength || sha256(content) !== entry.source.sha256) {
        throw new Error("Work-specific source identity mismatch.");
      }
      return content;
    },
  };
  const source = new SqliteAloudBiblesRepositorySource(files, {
    databaseFileName: "bibles.sqlite", manifestFileName: "legacy-manifest",
  });
  try {
    const repository = new AloudBiblesRepository(source, reader());
    deepStrictEqual((await repository.getWorks()).map((work) => work.code), [...expectedCodes].sort());
    deepStrictEqual(await repository.getWorkFailures(), []);
    for (const code of expectedCodes) {
      strictEqual(loaded[code], 1);
      reads[code] = [];
      for (const [book, chapter] of CHAPTERS) {
        const verses = await repository.getVerses(code, book, chapter);
        const again = await repository.getVerses(code, book, chapter);
        strictEqual(verses.length, again.length);
        strictEqual(verses[0].verseNumber, 1);
        for (const [index, verse] of verses.entries()) {
          strictEqual(verse.workCode, code);
          strictEqual(verse.bookNumber, book);
          strictEqual(verse.chapterNumber, chapter);
          strictEqual(verse.verseNumber, index + 1);
          strictEqual(verse.text, again[index].text);
        }
        reads[code].push(`${book}:${chapter} ${verses.length} verses (${verses[0].verseNumber}-${verses.at(-1)?.verseNumber}) sha256=${sha256(new TextEncoder().encode(verses.map((verse) => verse.text).join("|")))}`);
      }
      strictEqual(loaded[code], 1);
    }
    if (expectedCodes.includes("CUVS") && expectedCodes.includes("KJV")) {
      notDeepStrictEqual(reads.CUVS[0], reads.KJV[0]);
      const empty = await repository.resolveVerse({ workCode: "CUVS", absoluteChapterNumber: 166, requestedVerseNumber: 13 });
      strictEqual(empty.status, "available");
      if (empty.status === "available") strictEqual(empty.verse.text, "");
      const missing = await repository.resolveVerse({ workCode: "CUVS", absoluteChapterNumber: 594, requestedVerseNumber: 19 });
      strictEqual(missing.status, "verse-unavailable");
      const kjvVerse = await repository.resolveVerse({ workCode: "KJV", absoluteChapterNumber: 594, requestedVerseNumber: 19 });
      strictEqual(kjvVerse.status, "available");
    }
  } finally {
    await source.dispose();
  }
  return { reads, loaded };
}

async function publish(root: string, db: Database, entries: readonly InstalledWork[]): Promise<void> {
  await publishFile(join(root, "bibles.sqlite"), db.export());
  await publishFile(join(root, "bibles.manifest.json"), manifest(entries));
}

async function stage(root: string, source: SourcePackage): Promise<void> {
  const directory = join(root, "sources", source.code);
  await mkdir(directory, { recursive: false });
  const path = resolveScripturePath(root, source.code, `sources/${source.code}/${source.code}.txt`);
  await writeFile(path, source.contentBytes, { flag: "wx" });
  const actual = await readFile(path);
  if (actual.length !== source.contentBytes.length || sha256(actual) !== source.contentSha256 ||
      !actual.equals(Buffer.from(source.contentBytes))) throw new Error("Staged source mismatch.");
}

export async function runPilot(reportPath: string): Promise<void> {
  await initializeSqlJs(new Uint8Array(await readFile(
    fileURLToPath(new URL("../../node_modules/sql.js/dist/sql-wasm.wasm", import.meta.url)),
  )));
  const before = await sourceSnapshot();
  const assetPath = resolve("assets", "fingerprint", "cuvs", "brm-fingerprint-cuvs.sqlite");
  const assetEntries = (await readdir(resolve("assets", "fingerprint", "cuvs"))).sort();
  const assetBytes = await readFile(assetPath);
  const assetIdentity = `${assetBytes.length} ${sha256(assetBytes)}`;
  const root = await mkdtemp(join(tmpdir(), "brm-multi-work-bible-pilot-"));
  const notes: string[] = [`# CUVS-KJV disposable merge pilot`, `Starting HEAD: 108607c20ffdebd60996852a162d625978d91a08`,
    `Disposable root: ${root} (removed after validation)`, `Source identities: ${JSON.stringify(before)}`,
    `Protected Fingerprint: ${assetIdentity}`, `Asset entries: ${assetEntries.join(", ")}`];
  let database: Database | undefined;
  try {
    await mkdir(join(root, "sources"));
    await mkdir(join(root, "trash"));
    await mkdir(join(root, "staging"));
    const cuvs = await sourcePackage("CUVS");
    const kjv = await sourcePackage("KJV");
    const expectedReads = { CUVS: await sourceReads(cuvs), KJV: await sourceReads(kjv) };
    notes.push(`Verified original Reader reads: ${JSON.stringify(expectedReads)}`);
    database = await createLibrary(cuvs);
    const schema = rows(database, "SELECT sql FROM sqlite_master WHERE name = 'works'")[0][0];
    notes.push(`Schema SHA-256: ${sha256(new TextEncoder().encode(String(schema)))}`);
    await stage(root, cuvs);
    const first = installWork(database, cuvs);
    strictEqual(first.status, "installed");
    deepStrictEqual(first.entry.offsets, { books: 0, chapters: 0, sections: 0, verses: 0 });
    deepStrictEqual(first.entry.counts, { books: 66, chapters: 1189, sections: 0, verses: 31100 });
    let entries = [first.entry];
    try {
      installWork(database, cuvs);
      throw new Error("Conflicting bootstrap was not rejected.");
    } catch (error) {
      if (!(error instanceof Error) || error.message !== "INSTALLED_WORK_CONFLICT") throw error;
    }
    await publish(root, database, entries);
    notes.push(`CUVS bootstrap: ${JSON.stringify(first.entry)}`);
    const bootstrapRead = await verifyRepository(root, entries, ["CUVS"]);
    deepStrictEqual(bootstrapRead.reads.CUVS, expectedReads.CUVS);
    notes.push(`CUVS reopen: ${JSON.stringify(bootstrapRead)}`);
    await stage(root, kjv);
    const second = installWork(database, kjv);
    strictEqual(second.status, "installed");
    deepStrictEqual(second.entry.offsets, { books: 66, chapters: 1189, sections: 0, verses: 31100 });
    deepStrictEqual(second.entry.counts, { books: 66, chapters: 1189, sections: 0, verses: 31102 });
    entries = [first.entry, second.entry];
    strictEqual(installWork(database, kjv, second.entry).status, "already-installed");
    notes.push(`Duplicate KJV: ALREADY_INSTALLED; KJV install: ${JSON.stringify(second.entry)}`);
    await publish(root, database, entries);
    database.close();
    database = undefined;
    const twoWorkRead = await verifyRepository(root, entries, ["CUVS", "KJV"]);
    deepStrictEqual(twoWorkRead.reads, expectedReads);
    notes.push(`Two-Work reopen: ${JSON.stringify(twoWorkRead)}`);
    try {
      resolveScripturePath(root, first.entry.code, second.entry.scripturePath);
      throw new Error("Cross-source misbinding was not rejected.");
    } catch (error) {
      if (!(error instanceof Error) || error.message !== "Unsafe or misbound scripturePath.") throw error;
    }
    notes.push("Cross-source misbinding: rejected; present-empty CUVS Deut.13:13 available; CUVS Ps.116:19 unavailable, KJV available.");
    const sql = await initializeSqlJs();
    database = new sql.Database(await readFile(join(root, "bibles.sqlite")));
    const maxBefore = offsets(database);
    removeWork(database, "KJV");
    deepStrictEqual(offsets(database), { books: 66, chapters: 1189, sections: 0, verses: 31100 });
    await publish(root, database, [first.entry]);
    await rename(join(root, "sources", "KJV"), join(root, "trash", "KJV-removed"));
    notes.push("Simulated cleanup failure: KJV source remains in trash as pending cleanup; active KJV source directory absent, installed Works authoritative in SQLite.");
    notes.push(`Delete KJV: MAX before ${JSON.stringify(maxBefore)}; after ${JSON.stringify(offsets(database))}; no renumbering.`);
    const postDelete = await verifyRepository(root, [first.entry], ["CUVS"]);
    deepStrictEqual(postDelete.reads.CUVS, expectedReads.CUVS);
    notes.push(`CUVS post-delete: ${JSON.stringify(postDelete)}`);
    await rename(join(root, "trash", "KJV-removed"), join(root, "sources", "KJV"));
    const reinstall = installWork(database, kjv);
    strictEqual(reinstall.status, "installed");
    deepStrictEqual(reinstall.entry.offsets, first.entry.counts);
    notes.push(`KJV reinstall: ${JSON.stringify(reinstall.entry)} (trailing range safely reused per current MAX contract)`);
    entries = [first.entry, reinstall.entry];
    await publish(root, database, entries);
    database.close();
    database = undefined;
    const finalRead = await verifyRepository(root, entries, ["CUVS", "KJV"]);
    deepStrictEqual(finalRead.reads, expectedReads);
    notes.push(`Final two-Work reopen: ${JSON.stringify(finalRead)}`);
    deepStrictEqual(await sourceSnapshot(), before);
    const assetAfter = await readFile(assetPath);
    strictEqual(`${assetAfter.length} ${sha256(assetAfter)}`, assetIdentity);
    deepStrictEqual((await readdir(resolve("assets", "fingerprint", "cuvs"))).sort(), assetEntries);
    notes.push("Authoritative sources and protected production Fingerprint asset: byte identities and directory entries unchanged.");
    notes.push("Unit B: add permanent lifecycle, cross-process mutation locking and crash reconciliation before production use.");
    notes.push("V1 clarification: trailing deleted ranges may be reused by current MAX; holes below a later installed Work are never reused.");
    notes.push("MULTI_WORK_MERGE_PILOT_VALIDATED");
    await writeFile(reportPath, notes.join("\n\n") + "\n", { flag: "wx" });
  } finally {
    database?.close();
    await rm(root, { recursive: true, force: true });
  }
}

if (process.argv[1]?.endsWith("runDisposableMergePilot.ts")) {
  const report = process.argv[2];
  if (!report) throw new Error("Provide an absolute session-local report path.");
  await runPilot(report);
}
