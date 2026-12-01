import { describe, expect, it, vi } from "vitest";
import {
  AloudBiblesRepository,
  AloudBiblesRepositoryReadError,
} from "../../../src/platform/aloudbibles/AloudBiblesRepository.js";
import type { AloudBiblesRepositorySource } from "../../../src/platform/aloudbibles/AloudBiblesRepositorySource.js";
import {
  AloudBiblesReader,
  type AloudBiblesReadInput,
} from "../../../src/core/legacy/AloudBiblesReader.js";
import { DefaultLegacyContentVerifier } from "../../../src/core/legacy/LegacyContentVerifier.js";
import type { LegacyContentIdentity } from "../../../src/core/legacy/LegacyContentIdentity.js";
import type {
  LegacyBookRecord,
  LegacyChapterRecord,
  LegacyVerseRecord,
} from "../../../src/core/legacy/LegacyRecords.js";
import { CANONICAL_BOOKS, TOTAL_CHAPTERS } from "../../../src/core/scripture/standardBookStructure.js";
import { WebCryptoSha256Provider } from "../../../src/platform/crypto/WebCryptoSha256Provider.js";
import { TextDecoderLegacyTextDecoder } from "../../../src/platform/encoding/TextDecoderLegacyTextDecoder.js";

const hashProvider = new WebCryptoSha256Provider();
const defaultDecoder = new TextDecoderLegacyTextDecoder();

interface FixtureOptions {
  readonly workCode?: string;
  readonly hashMismatch?: boolean;
  readonly structuralMismatch?: boolean;
  readonly offsetMismatch?: boolean;
}

async function createInput(options: FixtureOptions = {}): Promise<AloudBiblesReadInput> {
  const workCode = options.workCode ?? "SYN";
  const content = "three|one|two|";
  const contentBytes = new TextEncoder().encode(content);
  const verseTexts = [
    { verseNumber: 2, text: "one" },
    { verseNumber: 1, text: "three" },
  ];
  const chapters: LegacyChapterRecord[] = [];
  const books: LegacyBookRecord[] = CANONICAL_BOOKS.map((canonical) => {
    const bookId = `${workCode}-book-${canonical.bookNumber}`;
    const bookChapters = Array.from({ length: canonical.chapterCount }, (_, index) => {
      const chapterNumber = index + 1;
      const isGenesisOne = canonical.bookNumber === 1 && chapterNumber === 1;
      const chapter: LegacyChapterRecord = {
        storageId: `${workCode}-chapter-${canonical.chaptersOffset + chapterNumber}`,
        bookId,
        chapterNumber,
        sectionsOffset: 0,
        versesOffset: 0,
        sectionCount: 0,
        verseCount: isGenesisOne ? verseTexts.length : 0,
        byteStart: 0,
        byteLength: contentBytes.byteLength,
        characterStart: 0,
        characterLength: content.length,
      };
      chapters.push(chapter);
      return chapter;
    });
    return {
      storageId: bookId,
      workCode,
      bookNumber: canonical.bookNumber,
      title: canonical.title,
      abbreviation: canonical.abbreviation,
      metaData: "",
      chaptersOffset: canonical.chaptersOffset,
      chapterCount:
        options.structuralMismatch && canonical.bookNumber === 1
          ? canonical.chapterCount - 1
          : canonical.chapterCount,
      sectionCount: 0,
      verseCount: canonical.bookNumber === 1 ? verseTexts.length : 0,
      byteStart: 0,
      byteLength: contentBytes.byteLength,
      characterStart: 0,
      characterLength: content.length,
    };
  });
  const verses: LegacyVerseRecord[] = verseTexts.map(({ verseNumber, text }) => {
    const byteStart = content.indexOf(text);
    return {
      storageId: `${workCode}-verse-${verseNumber}`,
      chapterId: `${workCode}-chapter-1`,
      verseNumber,
      byteStart,
      byteLength: new TextEncoder().encode(text).byteLength,
      characterStart:
        options.offsetMismatch && verseNumber === 1
          ? byteStart + 1
          : byteStart,
      characterLength: text.length,
    };
  });
  const identity: LegacyContentIdentity = {
    fileName: `${workCode}.txt`,
    byteLength: contentBytes.byteLength,
    hashAlgorithm: "SHA-256",
    sha256: await hashProvider.digest(contentBytes),
  };
  return {
    work: {
      code: workCode,
      work: `${workCode} synthetic`,
      version: "fixture",
      charset: "utf-8",
      locale: "en",
      content: `${workCode}.txt`,
      description: "",
      metaData: "",
      booksOffset: 0,
      chaptersOffset: 0,
      sectionsOffset: 0,
      versesOffset: 0,
      bookCount: 66,
      chapterCount: TOTAL_CHAPTERS,
      sectionCount: 0,
      verseCount: verseTexts.length,
      byteLength: contentBytes.byteLength,
      characterLength: content.length,
    },
    identity: options.hashMismatch
      ? { ...identity, sha256: "0".repeat(64) }
      : identity,
    contentBytes,
    books: [...books].reverse(),
    chapters: [...chapters].reverse(),
    sections: [],
    verses,
  };
}

function createRepository(
  inputs: readonly AloudBiblesReadInput[],
  reader = new AloudBiblesReader(
    new DefaultLegacyContentVerifier(hashProvider),
    defaultDecoder,
  ),
  loadFailureCodes: readonly string[] = [],
): AloudBiblesRepository {
  const byCode = new Map(inputs.map((input) => [input.work.code, input]));
  const source: AloudBiblesRepositorySource = {
    listWorkCodes: async () => inputs.map((input) => input.work.code),
    loadWork: async (workCode) => {
      if (loadFailureCodes.includes(workCode)) {
        throw new Error(`Synthetic source failure for ${workCode}.`);
      }
      const input = byCode.get(workCode);
      if (!input) {
        throw new Error(`Unknown synthetic Work ${workCode}.`);
      }
      return input;
    },
  };
  return new AloudBiblesRepository(source, reader);
}

describe("AloudBiblesRepository", () => {
  it("exposes an immutable decoded-work search snapshot without changing BibleRepository reads", async () => {
    const input = await createInput();
    const repository = createRepository([input]);

    const snapshot = await repository.getSearchSnapshot("SYN");
    const repeatedSnapshot = await repository.getSearchSnapshot("SYN");

    expect(snapshot).not.toBeNull();
    expect(repeatedSnapshot).toBe(snapshot);
    expect(snapshot).toMatchObject({
      workCode: "SYN",
      wholeText: "three|one|two|",
    });
    expect(Object.isFrozen(snapshot)).toBe(true);
    expect(Object.isFrozen(snapshot?.verseSpans)).toBe(true);
    expect(snapshot?.verseSpans.map((span) => [
      span.absoluteChapterNumber,
      span.verseNumber,
      span.characterStart,
      span.characterLength,
    ])).toEqual([
      [1, 1, 0, 5],
      [1, 2, 6, 3],
    ]);
  });

  it("exposes a Work only after content verification and structure validation", async () => {
    const input = await createInput();
    const digest = vi.spyOn(hashProvider, "digest");
    const repository = createRepository([input]);

    const works = await repository.getWorks();

    expect(digest).toHaveBeenCalledTimes(1);
    expect(works).toHaveLength(1);
    expect(works[0]).toMatchObject({
      code: "SYN",
      name: "SYN synthetic",
      compatibility: "66/1189",
    });
    expect(works[0]).not.toHaveProperty("storageId");
    digest.mockRestore();
  });

  it("does not expose a Work whose raw content fails SHA-256 verification", async () => {
    const input = await createInput({ hashMismatch: true });
    const repository = createRepository([input]);

    expect(await repository.getWorks()).toEqual([]);
    expect(await repository.getWork("SYN")).toBeNull();
    expect((await repository.getWorkFailures())[0].readerFailure?.status).toBe(
      "content-verification-failed",
    );
  });

  it("does not expose a Work with a non-canonical structure", async () => {
    const input = await createInput({ structuralMismatch: true });
    const repository = createRepository([input]);

    expect(await repository.getWorks()).toEqual([]);
    expect((await repository.getWorkFailures())[0].readerFailure?.status).toBe(
      "unsupported-structure",
    );
  });

  it("isolates failed Works from valid Works", async () => {
    const [workA, workB, workC] = await Promise.all([
      createInput({ workCode: "A" }),
      createInput({ workCode: "B", hashMismatch: true }),
      createInput({ workCode: "C" }),
    ]);
    const repository = createRepository([workA, workB, workC]);

    expect((await repository.getWorks()).map((work) => work.code)).toEqual([
      "A",
      "C",
    ]);
    expect(await repository.getWork("B")).toBeNull();
    expect(await repository.getBook("A", 1)).not.toBeNull();
    expect(await repository.getBook("C", 66)).not.toBeNull();
  });

  it("orders Books canonically, independent of legacy row order", async () => {
    const repository = createRepository([await createInput()]);

    const books = await repository.getBooks("SYN");

    expect(books.map((book) => book.bookNumber)).toEqual(
      Array.from({ length: 66 }, (_, index) => index + 1),
    );
  });

  it("uses the Core absolute chapter locator for canonical chapter lookup", async () => {
    const repository = createRepository([await createInput()]);

    await expect(repository.getChapterByAbsoluteNumber("SYN", 998)).resolves
      .toMatchObject({
        bookNumber: 43,
        chapterNumber: 1,
        absoluteChapterNumber: 998,
      });
    await expect(repository.getChapterByAbsoluteNumber("SYN", 1190)).resolves.toBeNull();
  });

  it("does not decode Verse text until requested and caches extracted text", async () => {
    const input = await createInput();
    const decode = vi.fn(defaultDecoder.decode.bind(defaultDecoder));
    const digest = vi.spyOn(hashProvider, "digest");
    const reader = new AloudBiblesReader(
      new DefaultLegacyContentVerifier(hashProvider),
      { decode },
    );
    const repository = createRepository([input], reader);

    await repository.getBooks("SYN");
    expect(decode).toHaveBeenCalledTimes(1);
    expect(digest).toHaveBeenCalledTimes(1);

    expect(await repository.getVerse("SYN", 1, 1, 1)).toMatchObject({
      verseNumber: 1,
      text: "three",
    });
    expect(decode).toHaveBeenCalledTimes(2);
    expect(await repository.getVerse("SYN", 1, 1, 1)).toMatchObject({
      verseNumber: 1,
      text: "three",
    });
    expect(decode).toHaveBeenCalledTimes(2);
    expect(await repository.getVerse("SYN", 1, 1, 2)).toMatchObject({
      verseNumber: 2,
      text: "one",
    });
    expect(decode).toHaveBeenCalledTimes(3);
    expect(digest).toHaveBeenCalledTimes(1);
    digest.mockRestore();
  });

  it("keeps the opened byte and record snapshot stable after source mutation", async () => {
    const input = await createInput();
    const repository = createRepository([input]);

    await repository.getBooks("SYN");
    input.contentBytes.fill(0);

    await expect(repository.getVerse("SYN", 1, 1, 1)).resolves.toMatchObject({
      verseNumber: 1,
      text: "three",
    });
  });

  it("returns exact Reader text in ascending Verse order despite source row order", async () => {
    const repository = createRepository([await createInput()]);

    const verses = await repository.getVerses("SYN", 1, 1);

    expect(verses.map((verse) => [verse.verseNumber, verse.text])).toEqual([
      [1, "three"],
      [2, "one"],
    ]);
  });

  it("resolves available, unavailable, work-unavailable, and invalid requests without clamping", async () => {
    const repository = createRepository([await createInput()]);

    await expect(
      repository.resolveVerse({
        workCode: "SYN",
        absoluteChapterNumber: 1,
        requestedVerseNumber: 2,
      }),
    ).resolves.toMatchObject({
      status: "available",
      verse: { verseNumber: 2, text: "one" },
    });

    await expect(
      repository.resolveVerse({
        workCode: "SYN",
        absoluteChapterNumber: 1,
        requestedVerseNumber: 99,
      }),
    ).resolves.toMatchObject({
      status: "verse-unavailable",
      requestedVerseNumber: 99,
      request: { requestedVerseNumber: 99 },
    });

    await expect(
      repository.resolveVerse({
        workCode: "UNKNOWN",
        absoluteChapterNumber: 1,
        requestedVerseNumber: 99,
      }),
    ).resolves.toMatchObject({ status: "work-unavailable" });

    await expect(
      repository.resolveVerse({
        workCode: "SYN",
        absoluteChapterNumber: 1,
        requestedVerseNumber: 0,
      }),
    ).resolves.toMatchObject({ status: "invalid-request" });
  });

  it("surfaces Reader offset failures instead of returning empty Scripture", async () => {
    const repository = createRepository([await createInput({ offsetMismatch: true })]);

    await expect(repository.getVerses("SYN", 1, 1)).rejects.toBeInstanceOf(
      AloudBiblesRepositoryReadError,
    );
    await expect(repository.getVerses("SYN", 1, 1)).rejects.toMatchObject({
      readerFailure: { status: "offset-mismatch" },
    });
  });

  it("records source loading failures without hiding another valid Work", async () => {
    const valid = await createInput({ workCode: "GOOD" });
    const unavailable = await createInput({ workCode: "SOURCE-FAIL" });
    const repository = createRepository(
      [valid, unavailable],
      undefined,
      ["SOURCE-FAIL"],
    );

    expect((await repository.getWorks()).map((work) => work.code)).toEqual(["GOOD"]);
    expect(await repository.getWorkFailures()).toMatchObject([
      {
        workCode: "SOURCE-FAIL",
        reason: "Synthetic source failure for SOURCE-FAIL.",
      },
    ]);
  });
});
