import { createHash } from "node:crypto";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { get } from "node:http";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createServer, type ViteDevServer } from "vite";
import { devLibraryPlugin } from "../../../scripts/bible/devLibraryPlugin.js";
import { openDevelopmentBibleLibrary } from "../../../src/platform/browser/openDevelopmentBibleLibrary.js";
import { initializeSqlJs } from "../../../src/platform/sqlite/initializeSqlJs.js";

const servers: ViteDevServer[] = [];
afterEach(async () => {
  vi.unstubAllGlobals();
  while (servers.length) await servers.pop()!.close();
});

async function serve(root: string) {
  const server = await createServer({
    configFile: false,
    plugins: [devLibraryPlugin(root)],
    server: { port: 0, host: "127.0.0.1" },
  });
  servers.push(server);
  await server.listen();
  const address = server.httpServer!.address();
  if (!address || typeof address === "string") throw new Error("Missing development server address.");
  return `http://127.0.0.1:${address.port}`;
}

function digest(bytes: Uint8Array) {
  return createHash("sha256").update(bytes).digest("hex");
}

function rawStatus(origin: string, path: string): Promise<number> {
  return new Promise((resolveStatus, reject) => {
    const url = new URL(origin);
    get({ hostname: url.hostname, port: url.port, path }, (response) => {
      response.resume();
      response.on("end", () => resolveStatus(response.statusCode ?? 0));
    }).on("error", reject);
  });
}

describe("development default Bible library", () => {
  it("opens real installed Works automatically without a picker or library writes", async () => {
    const root = resolve(".");
    await initializeSqlJs(new Uint8Array(await readFile(join(root, "node_modules", "sql.js", "dist", "sql-wasm.wasm"))));
    const library = join(root, "local-input", "bible");
    const paths = [
      "bibles.sqlite", "bibles.manifest.json",
      "sources/CUVS/CUVS.txt", "sources/KJV/KJV.txt",
    ];
    const before = await Promise.all(paths.map(async (path) => digest(await readFile(join(library, path)))));
    const entries = (await readdir(library)).sort();
    const origin = await serve(root);
    const nativeFetch = fetch;
    vi.stubGlobal("fetch", (path: string, options?: RequestInit) => nativeFetch(origin + path, options));
    const runtime = await openDevelopmentBibleLibrary();
    try {
      expect((await runtime.repository.getWorks()).map((work) => work.code))
        .toEqual(expect.arrayContaining(["CUVS", "KJV"]));
      const cuvs = await runtime.repository.getVerses("CUVS", 43, 1);
      const kjv = await runtime.repository.getVerses("KJV", 43, 1);
      expect(cuvs[0].workCode).toBe("CUVS");
      expect(kjv[0].workCode).toBe("KJV");
      expect(cuvs[0].text).not.toBe(kjv[0].text);
      expect(cuvs[0].text.length).toBeGreaterThan(0);
      expect(kjv[0].text.length).toBeGreaterThan(0);
    } finally { await runtime.dispose(); }
    expect((await readdir(library)).sort()).toEqual(entries);
    expect(await Promise.all(paths.map(async (path) => digest(await readFile(join(library, path))))))
      .toEqual(before);
  }, 60_000);

  it("rejects traversal and unrelated paths at the development server boundary", async () => {
    const origin = await serve(resolve("."));
    for (const path of [
      "../package.json", "%2e%2e/package.json", "sources/KJV/../CUVS.txt",
      "sources/KJV/KJV.txt/other", "package.json", "C:/package.json", "sources/%4bJV/KJV.txt",
    ]) {
      expect(await rawStatus(origin, "/__brm_dev_bible/" + path), path).toBe(403);
    }
  });

  it("reports a missing development default rather than picking a folder", async () => {
    const temp = await mkdtemp(join(tmpdir(), "brm-dev-library-"));
    try {
      const origin = await serve(temp);
      const nativeFetch = fetch;
      vi.stubGlobal("fetch", (path: string, options?: RequestInit) => nativeFetch(origin + path, options));
      await expect(openDevelopmentBibleLibrary()).rejects.toThrow();
    } finally {
      await rm(temp, { recursive: true, force: true });
    }
  });
});
