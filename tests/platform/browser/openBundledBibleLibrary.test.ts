import { afterEach, describe, expect, it, vi } from "vitest";
import { openBundledBibleLibrary } from "../../../src/platform/browser/openBundledBibleLibrary.js";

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
});
