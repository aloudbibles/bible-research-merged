import { deepStrictEqual, notStrictEqual, strictEqual } from "node:assert";
import { lstat, mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, it } from "vitest";
import { BibleLibrary } from "../../../scripts/bible/bibleLibrary.js";
import { sha256 } from "../../../scripts/bible/mergedLibrary.js";
import { ROOTS, sourceSnapshot } from "../../../scripts/bible/runDisposableMergePilot.js";
import { createBrowserBibleRepositoryRuntime } from "../../../src/platform/browser/createBrowserBibleRepositoryRuntime.js";
import type { BrowserDirectoryHandle } from "../../../src/platform/browser/BrowserDirectoryRawByteFileReader.js";

function directory(root: string): BrowserDirectoryHandle {
  return {
    kind: "directory",
    async getFileHandle(name) {
      if (name.includes("/") || name.includes("\\") || name === "." || name === "..") {
        throw new Error("Non-local file component.");
      }
      let info;
      try { info = await lstat(join(root, name)); }
      catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") {
          throw new DOMException("Bible file unavailable.", "NotFoundError");
        }
        throw error;
      }
      if (!info.isFile() || info.isSymbolicLink()) throw new Error("Not a regular Bible file.");
      return {
        kind: "file",
        async getFile() { return new Blob([Uint8Array.from(await readFile(join(root, name)))]); },
      };
    },
    async getDirectoryHandle(name) {
      if (name.includes("/") || name.includes("\\") || name === "." || name === "..") {
        throw new Error("Non-local directory component.");
      }
      const info = await lstat(join(root, name));
      if (!info.isDirectory() || info.isSymbolicLink()) throw new Error("Not a regular Bible directory.");
      return directory(join(root, name));
    },
    async queryPermission() { return "granted"; },
    async requestPermission() { return "granted"; },
  };
}

describe("real disposable browser multi-Work library", () => {
  const acceptance = process.env.BRM_MULTI_WORK_REAL_ACCEPTANCE === "1" ? it : it.skip;
  acceptance("opens the Unit B CUVS/KJV library without modifying protected inputs", async () => {
    const sourcesBefore = await sourceSnapshot();
    const assetRoot = resolve("assets", "fingerprint", "cuvs");
    const assetEntries = (await readdir(assetRoot)).sort();
    const assetBefore = sha256(await readFile(join(assetRoot, "brm-fingerprint-cuvs.sqlite")));
    const parent = await mkdtemp(join(tmpdir(), "brm-browser-library-"));
    const root = join(parent, "library");
    try {
      strictEqual(await new BibleLibrary(root).bootstrapFromLocalPackage(ROOTS.CUVS), "INSTALLED");
      strictEqual(await new BibleLibrary(root).installFromLocalPackage(ROOTS.KJV), "INSTALLED");
      const runtime = createBrowserBibleRepositoryRuntime({ directoryHandle: directory(root), kind: "library" });
      try {
        await runtime.verify();
        deepStrictEqual((await runtime.repository.getWorks()).map((work) => work.code), ["CUVS", "KJV"]);
        for (const [book, chapter] of [[1, 1], [43, 7], [66, 22]]) {
          const cuvs = await runtime.repository.getVerses("CUVS", book, chapter);
          const kjv = await runtime.repository.getVerses("KJV", book, chapter);
          strictEqual(cuvs[0].workCode, "CUVS");
          strictEqual(kjv[0].workCode, "KJV");
          strictEqual(cuvs[0].verseNumber, 1);
          strictEqual(kjv[0].verseNumber, 1);
          notStrictEqual(cuvs[0].text, kjv[0].text);
        }
        strictEqual((await runtime.repository.resolveVerse({
          workCode: "CUVS", absoluteChapterNumber: 594, requestedVerseNumber: 19,
        })).status, "verse-unavailable");
        strictEqual((await runtime.repository.resolveVerse({
          workCode: "KJV", absoluteChapterNumber: 594, requestedVerseNumber: 19,
        })).status, "available");
      } finally { await runtime.dispose(); }
    } finally {
      await rm(parent, { recursive: true, force: true });
      deepStrictEqual(await sourceSnapshot(), sourcesBefore);
      deepStrictEqual((await readdir(assetRoot)).sort(), assetEntries);
      strictEqual(sha256(await readFile(join(assetRoot, "brm-fingerprint-cuvs.sqlite"))), assetBefore);
    }
  }, 120_000);
});
