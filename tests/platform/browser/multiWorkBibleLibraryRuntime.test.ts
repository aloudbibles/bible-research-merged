import { afterEach, describe, expect, it, vi } from "vitest";
import { createLibrary, installWork, installedEntries, manifest, sha256 } from "../../../scripts/bible/mergedLibrary.js";
import { createBrowserBibleRepositoryRuntime } from "../../../src/platform/browser/createBrowserBibleRepositoryRuntime.js";
import type { BrowserDirectoryHandle } from "../../../src/platform/browser/BrowserDirectoryRawByteFileReader.js";
import { initializeSqlJs } from "../../../src/platform/sqlite/initializeSqlJs.js";
import { createPhysicalFixture } from "../aloudbibles/physicalFixture.js";

const cleanup: Array<() => Promise<void>> = [];
afterEach(async () => { while (cleanup.length) await cleanup.pop()!(); });

function directory(files: Map<string, Uint8Array>, prefix = "", reads: string[] = []): BrowserDirectoryHandle {
  return {
    kind: "directory",
    getFileHandle: vi.fn(async (name: string) => {
      const path = prefix + name;
      const bytes = files.get(path);
      if (!bytes) throw new DOMException("Bible file unavailable.", "NotFoundError");
      reads.push(path);
      return { kind: "file", getFile: async () => new Blob([Uint8Array.from(bytes)]) };
    }),
    getDirectoryHandle: vi.fn(async (name: string) => {
      if (![...files.keys()].some((path) => path.startsWith(prefix + name + "/"))) {
        throw new DOMException("Bible directory unavailable.", "NotFoundError");
      }
      return directory(files, prefix + name + "/", reads);
    }),
    queryPermission: vi.fn(async () => "granted" as const),
    requestPermission: vi.fn(async () => "granted" as const),
  };
}

async function libraryFixture() {
  const fixture = await createPhysicalFixture();
  cleanup.push(fixture.dispose);
  const sql = await initializeSqlJs();
  const files = new Map<string, Uint8Array>();
  const sources = [];
  for (const code of ["CUVS", "KJV"]) {
    const sourceDb = new sql.Database(await fixture.files.readBytes(fixture.databaseFileName));
    try {
      sourceDb.run("UPDATE works SET code = ?, work = ?, content = ?", [code, code, `${code}.txt`]);
      sourceDb.run("UPDATE books SET workCode = ?", [code]);
      sourceDb.run("UPDATE books SET _id = _id - 1000");
      sourceDb.run("UPDATE chapters SET _id = _id - 10000, bookId = bookId - 1000");
      sourceDb.run("UPDATE sections SET _id = 1, chapterId = chapterId - 10000");
      sourceDb.run("UPDATE verses SET _id = _id - 90000, chapterId = chapterId - 10000");
      sourceDb.run("CREATE TABLE android_metadata (locale TEXT)");
      sourceDb.run("INSERT INTO android_metadata VALUES ('en')");
      const databaseBytes = sourceDb.export();
      const contentBytes = code === "CUVS" ? fixture.contentBytes : new TextEncoder().encode("BéZA");
      const source = {
        code, databaseBytes, contentBytes,
        databaseSha256: sha256(databaseBytes), contentSha256: sha256(contentBytes),
      };
      sources.push(source);
      files.set(`sources/${code}/${code}.txt`, contentBytes);
    } finally { sourceDb.close(); }
  }
  const db = await createLibrary(sources[0]);
  sources.forEach((source) => installWork(db, source));
  files.set("bibles.sqlite", db.export());
  files.set("bibles.manifest.json", manifest(installedEntries(db)));
  db.close();
  const reads: string[] = [];
  return { files, reads, handle: directory(files, "", reads), sql };
}

function open(handle: BrowserDirectoryHandle) {
  return createBrowserBibleRepositoryRuntime({ directoryHandle: handle, kind: "library" });
}

describe("browser multi-Work Bible library", () => {
  it("uses one SQLite read and independent Work-specific verified texts in both panes", async () => {
    const fixture = await libraryFixture();
    const runtime = open(fixture.handle);
    try {
      await runtime.verify();
      expect((await runtime.repository.getWorks()).map((work) => work.code)).toEqual(["CUVS", "KJV"]);
      expect(fixture.reads.filter((name) => name === "bibles.sqlite")).toHaveLength(1);
      expect(fixture.reads.filter((name) => name === "sources/CUVS/CUVS.txt")).toHaveLength(1);
      expect(fixture.reads.filter((name) => name === "sources/KJV/KJV.txt")).toHaveLength(1);
      expect((await runtime.repository.getVerses("CUVS", 43, 1))[0].text).toBe("A");
      expect((await runtime.repository.getVerses("KJV", 43, 1))[0].text).toBe("B");
      expect((await runtime.repository.getVerses("CUVS", 43, 1))[0].workCode).toBe("CUVS");
      expect((await runtime.repository.resolveVerse({
        workCode: "not-installed", absoluteChapterNumber: 998, requestedVerseNumber: 1,
      })).status).toBe("work-unavailable");
    } finally { await runtime.dispose(); }
    await expect(runtime.repository.getWorks()).rejects.toThrow("disposed");
  });

  it.each([
    "sources/KJV/KJV.txt", "sources/CUVS/../CUVS.txt", "sources\\CUVS\\CUVS.txt",
    "/sources/CUVS/CUVS.txt", "C:/sources/CUVS/CUVS.txt", "\\\\host\\share\\CUVS.txt",
    "https://example.test/CUVS.txt", "sources//CUVS.txt",
  ])("rejects unsafe or cross-Work path %s before reading source", async (path) => {
    const fixture = await libraryFixture();
    const db = new fixture.sql.Database(fixture.files.get("bibles.sqlite")!);
    db.run("UPDATE works SET scripturePath = ? WHERE code = 'CUVS'", [path]);
    fixture.files.set("bibles.sqlite", db.export());
    db.close();
    const runtime = open(fixture.handle);
    try {
      await expect(runtime.verify()).rejects.toThrow("Unsafe or misbound");
      expect(fixture.reads.some((name) => name.startsWith("sources/"))).toBe(false);
    } finally { await runtime.dispose(); }
  });

  it("rejects missing and same-length mutated source without falling back to another Work", async () => {
    const fixture = await libraryFixture();
    fixture.files.delete("sources/CUVS/CUVS.txt");
    const missing = open(fixture.handle);
    await expect(missing.verify()).rejects.toThrow("invalid installed Work");
    await missing.dispose();

    fixture.files.set("sources/CUVS/CUVS.txt", new TextEncoder().encode("XéZB"));
    const modified = open(fixture.handle);
    await expect(modified.verify()).rejects.toThrow("identity mismatch");
    await modified.dispose();
  });

  it("rejects absent, malformed, empty and ownership-inconsistent SQLite", async () => {
    const fixture = await libraryFixture();
    for (const [bytes, reason] of [
      [undefined, "no bibles.sqlite"],
      [new TextEncoder().encode("not sqlite"), "malformed"],
    ] as const) {
      if (bytes) fixture.files.set("bibles.sqlite", bytes);
      else fixture.files.delete("bibles.sqlite");
      const runtime = open(fixture.handle);
      await expect(runtime.verify()).rejects.toThrow(reason);
      await runtime.dispose();
    }
    const db = new fixture.sql.Database();
    fixture.files.set("bibles.sqlite", db.export());
    db.close();
    const empty = open(fixture.handle);
    await expect(empty.verify()).rejects.toThrow("Bible library SQLite database");
    await empty.dispose();
  });

  it("reports a valid empty library separately from malformed SQLite", async () => {
    const fixture = await libraryFixture();
    const db = new fixture.sql.Database(fixture.files.get("bibles.sqlite")!);
    for (const table of ["verses", "sections", "chapters", "books", "works", "library_source_identity"]) {
      db.run(`DELETE FROM ${table}`);
    }
    fixture.files.set("bibles.sqlite", db.export());
    db.close();
    const runtime = open(fixture.handle);
    await expect(runtime.verify()).rejects.toThrow("no installed Works");
    await runtime.dispose();
  });

  it("rejects missing or stale manifest without rewriting the authorized directory", async () => {
    const fixture = await libraryFixture();
    const original = fixture.files.get("bibles.sqlite");
    const saved = fixture.files.get("bibles.manifest.json");
    fixture.files.delete("bibles.manifest.json");
    const missing = open(fixture.handle);
    await expect(missing.verify()).rejects.toThrow("invalid installed Work");
    await missing.dispose();
    fixture.files.set("bibles.manifest.json", new TextEncoder().encode("{}"));
    const stale = open(fixture.handle);
    await expect(stale.verify()).rejects.toThrow("invalid installed Work");
    await stale.dispose();
    expect(fixture.files.get("bibles.sqlite")).toBe(original);
    expect(fixture.files.get("bibles.manifest.json")).not.toBe(saved);
  });

  it("rejects work/source identity mismatches and disposed in-flight reads", async () => {
    const fixture = await libraryFixture();
    const db = new fixture.sql.Database(fixture.files.get("bibles.sqlite")!);
    db.run("DELETE FROM library_source_identity WHERE code = 'KJV'");
    fixture.files.set("bibles.sqlite", db.export());
    db.close();
    const broken = open(fixture.handle);
    await expect(broken.verify()).rejects.toThrow("Bible library SQLite database");
    await broken.dispose();

    const replacement = await libraryFixture();
    let release!: () => void;
    const delayed: BrowserDirectoryHandle = {
      ...replacement.handle,
      getFileHandle: async (name) => {
        if (name === "bibles.sqlite") await new Promise<void>((resolve) => { release = resolve; });
        return replacement.handle.getFileHandle(name);
      },
    };
    const pending = open(delayed);
    const verification = pending.verify();
    await vi.waitFor(() => expect(release).toBeTypeOf("function"));
    const disposed = pending.dispose();
    release();
    await expect(verification).rejects.toThrow();
    await expect(disposed).resolves.toBeUndefined();
  });

  it("does not read a library while the Unit B mutation lock exists", async () => {
    const fixture = await libraryFixture();
    fixture.files.set(".brm-bible-library.lock", new TextEncoder().encode("locked"));
    const runtime = open(fixture.handle);
    await expect(runtime.verify()).rejects.toThrow("locked for mutation");
    expect(fixture.reads).toEqual([".brm-bible-library.lock"]);
    await runtime.dispose();
  });

  it("reports lost read permission before opening the library SQLite", async () => {
    const fixture = await libraryFixture();
    const handle: BrowserDirectoryHandle = {
      ...fixture.handle,
      getFileHandle: async () => {
        throw new DOMException("Permission denied.", "NotAllowedError");
      },
    };
    const runtime = open(handle);
    await expect(runtime.verify()).rejects.toThrow("read permission may be unavailable");
    await runtime.dispose();
  });
});
