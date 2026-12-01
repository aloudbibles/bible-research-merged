import { describe, expect, it, vi } from "vitest";
import {
  createScriptureSearchCapability,
  normalizeRegexFlags,
} from "../../../src/application/scripture-search/ScriptureSearchCapability.js";

const snapshot = {
  workCode: "CUVS",
  wholeText: "在起初 神创造天地。",
  verseSpans: [
    {
      workCode: "CUVS",
      storageId: "verse-1",
      bookNumber: 1,
      chapterNumber: 1,
      absoluteChapterNumber: 1,
      verseNumber: 1,
      osisId: "Gen.1.1",
      characterStart: 0,
      characterLength: 10,
    },
  ],
};

describe("ScriptureSearchCapability", () => {
  it("enumerates only runtime 66/1189 Works", async () => {
    const capability = createScriptureSearchCapability({
      repository: {
        getWorks: vi.fn(async () => [
          { code: "CUVS", name: "Chinese Union", compatibility: "66/1189" as const },
          { code: "TEST", name: "Test", compatibility: "unsupported" as const },
        ]),
      },
      getSearchSnapshot: vi.fn(async () => snapshot),
    });
    await expect(capability.listWorks()).resolves.toEqual([
      { code: "CUVS", name: "Chinese Union", compatibility: "66/1189" },
    ]);
  });

  it("uses literal search and rejects unknown Work", async () => {
    const getSearchSnapshot = vi.fn(async (workCode: string) =>
      workCode === "CUVS" ? snapshot : null
    );
    const capability = createScriptureSearchCapability({
      repository: { getWorks: vi.fn(async () => []) },
      getSearchSnapshot,
    });
    await expect(capability.search({
      workCode: "CUVS",
      mode: "literal",
      query: "起初",
      caseSensitive: true,
      regexFlags: "",
    })).resolves.toMatchObject({
      kind: "success",
      results: [{ span: { verseNumber: 1 }, verseText: "在起初 神创造天地。" }],
    });
    await expect(capability.search({
      workCode: "MISSING",
      mode: "literal",
      query: "test",
      caseSensitive: true,
      regexFlags: "",
    })).resolves.toEqual({ kind: "work-not-found", workCode: "MISSING" });
  });

  it("distinguishes invalid Regex and returns no wholeText payload", async () => {
    const capability = createScriptureSearchCapability({
      repository: { getWorks: vi.fn(async () => []) },
      getSearchSnapshot: vi.fn(async () => snapshot),
    });
    await expect(capability.search({
      workCode: "CUVS",
      mode: "regex",
      query: "[",
      caseSensitive: true,
      regexFlags: "",
    })).resolves.toMatchObject({ kind: "invalid-regex" });
    const result = await capability.search({
      workCode: "CUVS",
      mode: "regex",
      query: "起初",
      caseSensitive: true,
      regexFlags: "u",
    });
    expect(result).toMatchObject({ kind: "success" });
    expect(JSON.stringify(result)).not.toContain("wholeText");
    expect(JSON.stringify(result)).not.toContain("verseSpans");
  });

  it("normalizes supported flags and excludes duplicate g", () => {
    expect(normalizeRegexFlags("gmsi", true)).toBe("ms");
  });
});
