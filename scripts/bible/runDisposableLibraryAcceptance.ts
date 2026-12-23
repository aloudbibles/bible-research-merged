import { deepStrictEqual, strictEqual } from "node:assert";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { BibleLibrary } from "./bibleLibrary.js";
import { sha256 } from "./mergedLibrary.js";
import { ROOTS, sourceSnapshot, verifyRepository } from "./runDisposableMergePilot.js";

const sourcesBefore = await sourceSnapshot();
const assetDirectory = resolve("assets", "fingerprint", "cuvs");
const assetEntries = (await readdir(assetDirectory)).sort();
const assetBefore = sha256(await readFile(join(assetDirectory, "brm-fingerprint-cuvs.sqlite")));
const parent = await mkdtemp(join(tmpdir(), "brm-bible-library-acceptance-"));
const root = join(parent, "library");
try {
  const library = new BibleLibrary(root);
  strictEqual(await library.bootstrapFromLocalPackage(ROOTS.CUVS), "INSTALLED");
  let entries = (await new BibleLibrary(root).verifyLibrary()).works;
  strictEqual(entries[0].offsets.books, 0);
  await verifyRepository(root, entries, ["CUVS"]);
  strictEqual(await new BibleLibrary(root).installFromLocalPackage(ROOTS.KJV), "INSTALLED");
  entries = (await new BibleLibrary(root).verifyLibrary()).works;
  deepStrictEqual(entries.map((entry) => entry.code), ["CUVS", "KJV"]);
  deepStrictEqual(entries[1].offsets, { books: 66, chapters: 1189, sections: 0, verses: 31100 });
  await verifyRepository(root, entries, ["CUVS", "KJV"]);
  strictEqual(await new BibleLibrary(root).installFromLocalPackage(ROOTS.KJV), "ALREADY_INSTALLED");
  strictEqual(await new BibleLibrary(root).removeWork("KJV"), "REMOVED");
  entries = (await new BibleLibrary(root).verifyLibrary()).works;
  await verifyRepository(root, entries, ["CUVS"]);
  strictEqual(await new BibleLibrary(root).installFromLocalPackage(ROOTS.KJV), "INSTALLED");
  entries = (await new BibleLibrary(root).verifyLibrary()).works;
  deepStrictEqual(entries[1].offsets, { books: 66, chapters: 1189, sections: 0, verses: 31100 });
  await verifyRepository(root, entries, ["CUVS", "KJV"]);
  deepStrictEqual(await sourceSnapshot(), sourcesBefore);
  deepStrictEqual((await readdir(assetDirectory)).sort(), assetEntries);
  strictEqual(sha256(await readFile(join(assetDirectory, "brm-fingerprint-cuvs.sqlite"))), assetBefore);
  console.log("MULTI_WORK_LIBRARY_LIFECYCLE_V1_DISPOSABLE_ACCEPTANCE_PASS");
} finally {
  await rm(parent, { recursive: true, force: true });
}
