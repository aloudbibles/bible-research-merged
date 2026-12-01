/** @vitest-environment jsdom */
import { describe, expect, it, vi } from "vitest";
import {
  deduplicateSearchHistory,
  normalizeSearchRegexFlags,
  SCRIPTURE_SEARCH_HISTORY_STORAGE_KEY,
} from "../../../src/application/scripture-search/ScriptureSearchHistoryStore.js";
import { LocalStorageScriptureSearchHistoryStore } from "../../../src/platform/browser/LocalStorageScriptureSearchHistoryStore.js";

class FakeStorage {
  readonly values = new Map<string, string>();
  getItem = vi.fn((key: string) => this.values.get(key) ?? null);
  setItem = vi.fn((key: string, value: string) => {
    this.values.set(key, value);
  });
}

describe("Scripture search history", () => {
  it("loads empty and falls back on malformed or wrong-schema data", () => {
    const storage = new FakeStorage();
    const store = new LocalStorageScriptureSearchHistoryStore(storage as unknown as Storage);
    expect(store.load().entries).toEqual([]);
    storage.values.set(SCRIPTURE_SEARCH_HISTORY_STORAGE_KEY, "{");
    expect(store.load().entries).toEqual([]);
    storage.values.set(
      SCRIPTURE_SEARCH_HISTORY_STORAGE_KEY,
      JSON.stringify({ schema: "other", entries: [] }),
    );
    expect(store.load().entries).toEqual([]);
  });

  it("deduplicates complete query definitions and moves identical entries to front", () => {
    const original = {
      query: "God",
      mode: "regex" as const,
      workCode: "CUVS",
      caseSensitive: false,
      regexFlags: "gmsi",
    };
    const moved = deduplicateSearchHistory([
      { ...original, query: "other" },
      original,
    ], original);
    expect(moved).toHaveLength(2);
    expect(moved[0]).toMatchObject({ query: "God", workCode: "CUVS" });
  });

  it("normalizes flags and prevents Work or mode collisions", () => {
    expect(normalizeSearchRegexFlags("sgim")).toBe("ims");
    expect(deduplicateSearchHistory([
      { query: "A", mode: "literal", workCode: "CUVS", caseSensitive: true, regexFlags: "" },
      { query: "A", mode: "regex", workCode: "KJV", caseSensitive: true, regexFlags: "iu" },
    ], {
      query: "A",
      mode: "literal",
      workCode: "KJV",
      caseSensitive: true,
      regexFlags: "",
    })).toHaveLength(3);
  });

  it("enforces the history size and persists valid data", () => {
    const storage = new FakeStorage();
    const store = new LocalStorageScriptureSearchHistoryStore(storage as unknown as Storage);
    const entries = Array.from({ length: 60 }, (_, index) => ({
      query: `q${index}`,
      mode: "literal" as const,
      workCode: "CUVS",
      caseSensitive: true,
      regexFlags: "",
    }));
    expect(store.save(entries)).toBe(true);
    expect(store.load().entries).toHaveLength(50);
  });

  it("returns empty instead of throwing on storage read/write failure", () => {
    const storage = {
      getItem: vi.fn(() => { throw new Error("unavailable"); }),
      setItem: vi.fn(() => { throw new Error("full"); }),
    } as unknown as Storage;
    const store = new LocalStorageScriptureSearchHistoryStore(storage);
    expect(store.load().entries).toEqual([]);
    expect(store.save([])).toBe(false);
  });
});
