import { describe, expect, it } from "vitest";
import type { VerseRequest } from "../../../src/core/repository/VerseRequest.js";
import { InMemoryBibleRepository } from "../../../src/platform/memory/InMemoryBibleRepository.js";

describe("VerseResolution", () => {
  const repository = new InMemoryBibleRepository();

  it("returns available for an existing Work, Chapter, and Verse", async () => {
    const request: VerseRequest = {
      workCode: "DEMO",
      absoluteChapterNumber: 190,
      requestedVerseNumber: 3,
    };
    const result = await repository.resolveVerse(request);

    expect(result.status).toBe("available");
    if (result.status === "available") {
      expect(result.request).toEqual(request);
      expect(result.chapter.absoluteChapterNumber).toBe(190);
      expect(result.verse.verseNumber).toBe(3);
    }
  });

  it("returns verse-unavailable while preserving an absent requested verse", async () => {
    const request: VerseRequest = {
      workCode: "DEMO",
      absoluteChapterNumber: 1010,
      requestedVerseNumber: 35,
    };
    const result = await repository.resolveVerse(request);

    expect(result.status).toBe("verse-unavailable");
    if (result.status === "verse-unavailable") {
      expect(result.request).toEqual(request);
      expect(result.requestedVerseNumber).toBe(35);
      expect(result.chapter.verseCount).toBe(30);
      expect(result).not.toHaveProperty("verse");
    }
  });

  it("does not clamp a request to the last Verse in the Chapter", async () => {
    const result = await repository.resolveVerse({
      workCode: "DEMO",
      absoluteChapterNumber: 1010,
      requestedVerseNumber: 35,
    });

    if (result.status !== "verse-unavailable") {
      throw new Error("Expected the requested verse to be unavailable.");
    }
    expect(result.requestedVerseNumber).toBe(35);
    expect(result.chapter.verseCount).toBe(30);
  });

  it("returns chapter-unavailable for an absent synthetic Chapter", async () => {
    const result = await repository.resolveVerse({
      workCode: "DEMO",
      absoluteChapterNumber: 1011,
      requestedVerseNumber: 3,
    });

    expect(result).toEqual({
      status: "chapter-unavailable",
      request: {
        workCode: "DEMO",
        absoluteChapterNumber: 1011,
        requestedVerseNumber: 3,
      },
      requestedVerseNumber: 3,
    });
  });

  it("returns work-unavailable for a missing Work", async () => {
    const result = await repository.resolveVerse({
      workCode: "UNKNOWN",
      absoluteChapterNumber: 190,
      requestedVerseNumber: 3,
    });

    expect(result.status).toBe("work-unavailable");
    expect(result.request.requestedVerseNumber).toBe(3);
  });

  it.each([
    {
      workCode: "",
      absoluteChapterNumber: 190,
      requestedVerseNumber: 3,
    },
    {
      workCode: "   ",
      absoluteChapterNumber: 190,
      requestedVerseNumber: 3,
    },
    {
      workCode: "DEMO",
      absoluteChapterNumber: 1.5,
      requestedVerseNumber: 3,
    },
    {
      workCode: "DEMO",
      absoluteChapterNumber: 0,
      requestedVerseNumber: 3,
    },
    {
      workCode: "DEMO",
      absoluteChapterNumber: 1190,
      requestedVerseNumber: 3,
    },
    {
      workCode: "DEMO",
      absoluteChapterNumber: 190,
      requestedVerseNumber: 0,
    },
    {
      workCode: "DEMO",
      absoluteChapterNumber: 190,
      requestedVerseNumber: 3.5,
    },
  ])("returns invalid-request without clamping: %j", async (request) => {
    const result = await repository.resolveVerse(request);

    expect(result.status).toBe("invalid-request");
    expect(result.request).toEqual(request);
  });

  it("preserves the request snapshot in the resolution result", async () => {
    const request: VerseRequest = {
      workCode: "DEMO",
      absoluteChapterNumber: 190,
      requestedVerseNumber: 3,
    };
    const result = await repository.resolveVerse(request);

    expect(result.request).toEqual(request);
    expect(result.request).not.toBe(request);
    expect(Object.isFrozen(result.request)).toBe(true);
  });
});
