import { afterEach, describe, expect, it, vi } from "vitest";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { openBundledBibleLibrary } from "../../../src/platform/browser/openBundledBibleLibrary.js";
import { initializeSqlJs } from "../../../src/platform/sqlite/initializeSqlJs.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("bundled Bible library browser startup", () => {
  it("rejects a missing index instead of falling back to another source", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("Not found", {
      status: 404,
      headers: { "content-type": "text/plain" },
    })));
    await expect(openBundledBibleLibrary()).rejects.toThrow(/HTTP 404/);
  });

  it("rejects an SPA HTML fallback for the index", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<!doctype html><title>SPA</title>", {
      status: 200,
      headers: { "content-type": "text/html" },
    })));
    await expect(openBundledBibleLibrary()).rejects.toThrow(/non-JSON/i);
  });

  it("reports AbortError for an aborted startup", async () => {
    const controller = new AbortController();
    vi.stubGlobal("fetch", vi.fn(async (_url: string, options?: RequestInit) => {
      return await new Promise<Response>((_resolve, reject) => {
        options?.signal?.addEventListener("abort", () => {
          reject(new DOMException("Aborted", "AbortError"));
        }, { once: true });
      });
    }));
    const opening = openBundledBibleLibrary(controller.signal);
    controller.abort();
    await expect(opening).rejects.toMatchObject({ name: "AbortError" });
  });

  it("reads real CUVS and KJV Scripture from the shared B5.2 LFS package", async () => {
    const root = join(process.cwd(), "macos-build-assets", "m2b1-b5-light", "assets", "bible");
    vi.stubGlobal("fetch", vi.fn(async (input: string | URL | Request) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const prefix = "/assets/bible/";
      if (!url.startsWith(prefix)) throw new Error(`Unexpected bundled resource URL: ${url}`);
      const relativePath = url.slice(prefix.length);
      const bytes = await readFile(join(root, ...relativePath.split("/")));
      const contentType = relativePath.endsWith(".json")
        ? "application/json"
        : relativePath.endsWith(".txt")
          ? "text/plain"
          : "application/octet-stream";
      return new Response(Uint8Array.from(bytes), {
        status: 200,
        headers: { "content-type": contentType },
      });
    }));

    await initializeSqlJs(new Uint8Array(await readFile(
      join(process.cwd(), "node_modules", "sql.js", "dist", "sql-wasm.wasm"),
    )));
    const runtime = await openBundledBibleLibrary();
    try {
      expect((await runtime.repository.getWorks()).map((work) => work.code)).toEqual(["CUVS", "KJV"]);
      const [cuvs, kjv] = await Promise.all([
        runtime.repository.getVerses("CUVS", 1, 1),
        runtime.repository.getVerses("KJV", 1, 1),
      ]);
      expect(cuvs[0]).toMatchObject({ workCode: "CUVS", bookNumber: 1, chapterNumber: 1, verseNumber: 1 });
      expect(kjv[0]).toMatchObject({ workCode: "KJV", bookNumber: 1, chapterNumber: 1, verseNumber: 1 });
      expect(cuvs[0]?.text).toBeTruthy();
      expect(kjv[0]?.text).toBeTruthy();
      expect(cuvs[0]?.text).not.toBe(kjv[0]?.text);
    } finally {
      await runtime.dispose();
    }
  });
});
