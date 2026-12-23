import { afterEach, describe, expect, it } from "vitest";
import { createServer } from "node:net";
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startWindowsHost, type RunningWindowsHost } from "../../../scripts/bible-host/windowsHost.js";
import { createLibrary, installWork, installedEntries, manifest, sha256 } from "../../../scripts/bible/mergedLibrary.js";
import { initializeNodeSqlJs } from "../../../scripts/bible/initializeNodeSqlJs.js";
import { LibraryError } from "../../../scripts/bible/bibleLibrary.js";
import {
  WINDOWS_HOST_PROTOCOL, WINDOWS_HOST_VERSION,
} from "../../../src/application/bible-library/windowsHostProtocol.js";

const origin = "http://localhost:5173";
const otherOrigin = "http://localhost:5174";
const token = "a".repeat(64);
const running: RunningWindowsHost[] = [];
const folders: string[] = [];

afterEach(async () => {
  while (running.length) await running.pop()!.close();
  while (folders.length) await rm(folders.pop()!, { recursive: true, force: true });
});

async function unusedPort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Missing test port.");
  await new Promise<void>((done) => server.close(() => done()));
  return address.port;
}

async function host(root?: string, libraryFactory?: Parameters<typeof startWindowsHost>[0]["libraryFactory"]) {
  const port = await unusedPort();
  const testRoot = root ?? await mkdtemp(join(tmpdir(), "brm-windows-host-"));
  if (!root) folders.push(testRoot);
  const result = await startWindowsHost({ root: testRoot,
    port, allowedOrigins: [origin], token, libraryFactory });
  running.push(result);
  return result;
}

async function post(hostPort: number, operation: "inspectLibrary" | "verifyLibrary", init?: RequestInit) {
  return fetch(`http://127.0.0.1:${hostPort}/v1/library/${operation === "inspectLibrary" ? "inspect" : "verify"}`, {
    method: "POST",
    headers: { Origin: origin, "X-BRM-Session-Token": token, "Content-Type": "application/json" },
    body: JSON.stringify({ protocol: WINDOWS_HOST_PROTOCOL, version: WINDOWS_HOST_VERSION,
      requestId: "test-1", operation }),
    ...init,
  });
}

async function installedSyntheticLibrary(folder: string): Promise<void> {
  const sql = await initializeNodeSqlJs();
  const legacy = new sql.Database();
  const text = new TextEncoder().encode("Verse");
  let sourceBytes: Uint8Array;
  try {
    legacy.run(`
      CREATE TABLE works (code TEXT, work TEXT, version TEXT, charset TEXT, locale TEXT,
        content TEXT, description TEXT, metaData TEXT, booksOffset INTEGER, chaptersOffset INTEGER,
        sectionsOffset INTEGER, versesOffset INTEGER, bookCount INTEGER, chapterCount INTEGER,
        sectionCount INTEGER, verseCount INTEGER, bLength INTEGER, length INTEGER);
      CREATE TABLE books (_id INTEGER, workCode TEXT, book INTEGER, title TEXT,
        abbreviation TEXT, metaData TEXT, chaptersOffset INTEGER, chapterCount INTEGER,
        sectionCount INTEGER, verseCount INTEGER, bStart INTEGER, bLength INTEGER,
        cStart INTEGER, length INTEGER);
      CREATE TABLE chapters (_id INTEGER, bookId INTEGER, chapter INTEGER,
        sectionsOffset INTEGER, versesOffset INTEGER, sectionCount INTEGER, verseCount INTEGER,
        bStart INTEGER, bLength INTEGER, cStart INTEGER, length INTEGER);
      CREATE TABLE sections (_id INTEGER, chapterId INTEGER, section INTEGER,
        title TEXT, versesOffset INTEGER, verseCount INTEGER);
      CREATE TABLE verses (_id INTEGER, chapterId INTEGER, verse INTEGER,
        bStart INTEGER, bLength INTEGER, cStart INTEGER, length INTEGER);
      CREATE TABLE android_metadata (locale TEXT);
      INSERT INTO android_metadata VALUES ('en');
      INSERT INTO works VALUES ('A','Synthetic','test','utf-8','en','A.txt','','',
        0,0,0,0,1,1,0,1,5,5);
      INSERT INTO books VALUES (1,'A',1,'Genesis','Gen','',0,1,0,1,0,5,0,5);
      INSERT INTO chapters VALUES (1,1,1,0,0,0,1,0,5,0,5);
      INSERT INTO verses VALUES (1,1,1,0,5,0,5);
    `);
    sourceBytes = legacy.export();
  } finally { legacy.close(); }
  const source = { code: "A", databaseBytes: sourceBytes, databaseSha256: sha256(sourceBytes),
    contentBytes: text, contentSha256: sha256(text) };
  const target = await createLibrary(source);
  let sqlite: Uint8Array;
  let libraryManifest: Uint8Array;
  try {
    installWork(target, source);
    libraryManifest = manifest(installedEntries(target));
    sqlite = target.export();
  } finally { target.close(); }
  await mkdir(join(folder, "sources", "A"), { recursive: true });
  await writeFile(join(folder, "sources", "A", "A.txt"), text);
  await writeFile(join(folder, "bibles.sqlite"), sqlite);
  await writeFile(join(folder, "bibles.manifest.json"), libraryManifest);
}

describe("bounded Windows development host", () => {
  it("reads a healthy disposable library without changing any bytes or entries", async () => {
    const folder = await mkdtemp(join(tmpdir(), "brm-windows-host-"));
    folders.push(folder);
    await installedSyntheticLibrary(folder);
    const paths = ["bibles.sqlite", "bibles.manifest.json", join("sources", "A", "A.txt")];
    const before = await Promise.all(paths.map((path) => readFile(join(folder, path))));
    const entries = [await readdir(folder), await readdir(join(folder, "sources")),
      await readdir(join(folder, "sources", "A"))];
    const runningHost = await host(folder);
    for (const operation of ["inspectLibrary", "verifyLibrary"] as const) {
      const response = await post(runningHost.port, operation);
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ protocol: WINDOWS_HOST_PROTOCOL, version: 1,
        requestId: "test-1", kind: "success", state: { status: "healthy", works: [{
          code: "A", name: "Synthetic", locale: "en", bookCount: 1, chapterCount: 1, verseCount: 1,
        }] } });
    }
    expect(await Promise.all(paths.map((path) => readFile(join(folder, path))))).toEqual(before);
    expect([await readdir(folder), await readdir(join(folder, "sources")),
      await readdir(join(folder, "sources", "A"))]).toEqual(entries);
    const health = await fetch(`http://127.0.0.1:${runningHost.port}/health`, {
      headers: { Origin: origin, "X-BRM-Request-Id": "health-1" },
    });
    expect(health.status).toBe(200);
    expect(await health.json()).toEqual({ protocol: WINDOWS_HOST_PROTOCOL, version: 1,
      requestId: "health-1",
      hostVersion: "0.1.0", supportedOperations: ["health", "inspectLibrary", "verifyLibrary"],
      status: "ready" });
  });

  it("projects locked, reconciliation, and domain failures without invoking mutation", async () => {
    const folder = await mkdtemp(join(tmpdir(), "brm-windows-host-"));
    folders.push(folder);
    await mkdir(join(folder, "sources"));
    const runningHost = await host(folder);
    expect((await (await post(runningHost.port, "inspectLibrary")).json()).state.status)
      .toBe("reconciliation-required");
    await writeFile(join(folder, ".brm-bible-library.lock"), "busy");
    expect((await (await post(runningHost.port, "verifyLibrary")).json()).state.status).toBe("locked");
    expect(await readFile(join(folder, ".brm-bible-library.lock"), "utf8")).toBe("busy");
    const port = await unusedPort();
    const library = { inspectLibrary: async () => { throw new LibraryError("INSTALLED_SOURCE_MISSING"); },
      verifyLibrary: async () => { throw new Error("private filesystem location"); }, close: () => {} };
    const injected = await startWindowsHost({ root: folder, port, allowedOrigins: [origin], token,
      libraryFactory: () => library });
    running.push(injected);
    expect(await (await post(port, "inspectLibrary")).json()).toEqual({
      protocol: WINDOWS_HOST_PROTOCOL, version: 1, requestId: "test-1", kind: "domain-result",
      state: { status: "error", works: [], reason: "INSTALLED_SOURCE_MISSING" },
    });

    expect(await (await post(port, "verifyLibrary")).json()).toEqual({
      protocol: WINDOWS_HOST_PROTOCOL, version: 1, requestId: "test-1",
      kind: "host-failure", error: { code: "HOST_READ_FAILED" },
    });
  });

  it("projects only management work fields and uses only the requested read method", async () => {
      let inspectCalls = 0;
      let verifyCalls = 0;
      const inspection = { status: "HEALTHY" as const, works: [{
        code: "A", name: "Synthetic", locale: "en", charset: "utf8",
        content: "private-source", scripturePath: "private/source/path",
        source: { byteLength: 3, sha256: "a".repeat(64) },
        database: { byteLength: 4, sha256: "b".repeat(64) },
        counts: { books: 66, chapters: 1189, sections: 0, verses: 31100 },
        offsets: { books: 0, chapters: 0, sections: 0, verses: 0 },
      }] };
      const runningHost = await host(undefined, () => ({
        inspectLibrary: async () => { inspectCalls++; return inspection; },
        verifyLibrary: async () => { verifyCalls++; return inspection; },
        close: () => {},
      }));
      for (const operation of ["inspectLibrary", "verifyLibrary"] as const) {
        expect(await (await post(runningHost.port, operation)).json()).toEqual({
          protocol: WINDOWS_HOST_PROTOCOL, version: 1, requestId: "test-1", kind: "success",
          state: { status: "healthy", works: [{ code: "A", name: "Synthetic", locale: "en",
            bookCount: 66, chapterCount: 1189, verseCount: 31100 }] },
        });
      }
      expect([inspectCalls, verifyCalls]).toEqual([1, 1]);
  });

  it("rejects foreign origins, wrong tokens, methods, media types and malformed envelopes", async () => {
    const runningHost = await host(undefined, () => ({
      inspectLibrary: async () => ({ status: "HEALTHY", works: [] }),
      verifyLibrary: async () => ({ status: "HEALTHY", works: [] }),
      close: () => {},
    }));
    const port = runningHost.port;
    expect((await post(port, "inspectLibrary", { headers: {
      Origin: otherOrigin, "X-BRM-Session-Token": token, "Content-Type": "application/json",
    } })).status).toBe(403);
    expect((await post(port, "inspectLibrary", { headers: {
      Origin: origin, "X-BRM-Session-Token": "b".repeat(64), "Content-Type": "application/json",
    } })).status).toBe(401);
    expect((await fetch(`http://127.0.0.1:${port}/v1/library/inspect`, {
      headers: { Origin: origin },
    })).status).toBe(405);
    expect((await post(port, "inspectLibrary", { headers: {
      Origin: origin, "X-BRM-Session-Token": token, "Content-Type": "text/plain",
    } })).status).toBe(415);
    const unsupported = await post(port, "inspectLibrary", { body: JSON.stringify({
      protocol: WINDOWS_HOST_PROTOCOL, version: 2, requestId: "test-1", operation: "inspectLibrary",
    }) });
    expect(unsupported.status).toBe(426);
    expect(await unsupported.json()).toEqual({ protocol: WINDOWS_HOST_PROTOCOL, version: 1,
      requestId: "test-1", kind: "protocol-error", error: { code: "UNSUPPORTED_VERSION" } });
    const reserved = await fetch(`http://127.0.0.1:${port}/v1/library/install`, {
      method: "POST", headers: { Origin: origin, "X-BRM-Session-Token": token,
        "Content-Type": "application/json" }, body: JSON.stringify({
        protocol: WINDOWS_HOST_PROTOCOL, version: 1, requestId: "reserved-1",
        operation: "installLocalPackage",
      }),
    });
    expect(reserved.status).toBe(501);
    expect(await reserved.json()).toEqual({ protocol: WINDOWS_HOST_PROTOCOL, version: 1,
      requestId: "reserved-1", kind: "protocol-error", error: { code: "OPERATION_NOT_IMPLEMENTED" } });
    expect((await post(port, "inspectLibrary", { body: JSON.stringify({
      protocol: WINDOWS_HOST_PROTOCOL, version: 1, requestId: "test-1", operation: "verifyLibrary",
    }) })).status).toBe(400);
    for (const invalid of [
      { protocol: WINDOWS_HOST_PROTOCOL, version: 1, operation: "inspectLibrary" },
      { protocol: WINDOWS_HOST_PROTOCOL, version: 1, requestId: "bad id", operation: "inspectLibrary" },
      { protocol: WINDOWS_HOST_PROTOCOL, version: 1, requestId: "test-1", operation: "unknown" },
      { protocol: WINDOWS_HOST_PROTOCOL, version: 1, requestId: "test-1",
        operation: "inspectLibrary", command: "readFile" },
    ]) {
      expect((await post(port, "inspectLibrary", { body: JSON.stringify(invalid) })).status).toBe(400);
    }
    const preflight = await fetch(`http://127.0.0.1:${port}/v1/library/inspect`, {
      method: "OPTIONS", headers: { Origin: origin, "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type,x-brm-session-token" },
    });
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get("access-control-allow-origin")).toBe(origin);
    expect(preflight.headers.get("access-control-allow-origin")).not.toBe("*");
    const healthPreflight = await fetch(`http://127.0.0.1:${port}/health`, {
      method: "OPTIONS", headers: { Origin: origin, "Access-Control-Request-Method": "GET",
        "Access-Control-Request-Headers": "x-brm-request-id" },
    });
    expect(healthPreflight.status).toBe(204);
    expect(healthPreflight.headers.get("access-control-allow-headers")).toBe("X-BRM-Request-Id");
    expect((await fetch(`http://127.0.0.1:${port}/health`, {
      headers: { Origin: origin },
    })).status).toBe(400);
    expect((await post(port, "inspectLibrary", { body: "x".repeat(4097) })).status).toBe(413);
    expect((await fetch(`http://127.0.0.1:${port}/health`, { headers: { Origin: otherOrigin } })).status).toBe(403);
  });

  it("binds only loopback, rejects occupied ports and shuts down", async () => {
    const runningHost = await host(undefined, () => ({
      inspectLibrary: async () => ({ status: "HEALTHY", works: [] }),
      verifyLibrary: async () => ({ status: "HEALTHY", works: [] }),
      close: () => {},
    }));
    await expect(startWindowsHost({ root: "unused", port: runningHost.port, token,
      allowedOrigins: [origin], libraryFactory: () => ({
        inspectLibrary: async () => ({ status: "HEALTHY", works: [] }),
        verifyLibrary: async () => ({ status: "HEALTHY", works: [] }), close: () => {},
      }) })).rejects.toThrow();
    await runningHost.close();
    running.pop();
    await expect(fetch(`http://127.0.0.1:${runningHost.port}/health`,
      { headers: { Origin: origin } })).rejects.toThrow();
    await expect(startWindowsHost({ root: "unused", port: 0,
      allowedOrigins: [origin] })).rejects.toThrow();
    await expect(startWindowsHost({ root: "unused", port: 4317,
      allowedOrigins: ["https://evil.example"] })).rejects.toThrow();
  });

  it("drains an in-flight read before closing its library and refuses subsequent connections", async () => {
    let entered!: () => void;
    const reading = new Promise<void>((resolve) => { entered = resolve; });
    let release!: () => void;
    const hold = new Promise<void>((resolve) => { release = resolve; });
    let closed = 0;
    const runningHost = await host(undefined, () => ({
      inspectLibrary: async () => {
        entered();
        await hold;
        return { status: "HEALTHY", works: [] };
      },
      verifyLibrary: async () => ({ status: "HEALTHY", works: [] }),
      close: () => { closed++; },
    }));
    const response = post(runningHost.port, "inspectLibrary");
    await reading;
    const stopping = runningHost.close();
    expect(closed).toBe(0);
    release();
    expect((await (await response).json()).state.status).toBe("healthy");
    await stopping;
    running.pop();
    expect(closed).toBe(1);
    await expect(post(runningHost.port, "inspectLibrary")).rejects.toThrow();
  });
});
