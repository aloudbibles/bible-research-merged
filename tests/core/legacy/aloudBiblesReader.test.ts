import { describe, expect, it, vi } from "vitest";
import {
  AloudBiblesReader,
  type AloudBiblesReadInput,
} from "../../../src/core/legacy/AloudBiblesReader.js";
import type { LegacyContentIdentity } from "../../../src/core/legacy/LegacyContentIdentity.js";
import type { LegacyContentVerification } from "../../../src/core/legacy/LegacyContentVerification.js";
import { DefaultLegacyContentVerifier } from "../../../src/core/legacy/LegacyContentVerifier.js";
import type {
  LegacyBookRecord,
  LegacyChapterRecord,
  LegacyVerseRecord,
  LegacyWorkRecord,
} from "../../../src/core/legacy/LegacyRecords.js";
import { WebCryptoSha256Provider } from "../../../src/platform/crypto/WebCryptoSha256Provider.js";
import { TextDecoderLegacyTextDecoder } from "../../../src/platform/encoding/TextDecoderLegacyTextDecoder.js";
import {
  CANONICAL_BOOKS,
  TOTAL_CHAPTERS,
} from "../../../src/core/scripture/standardBookStructure.js";

const encoder = new TextEncoder();
const content = encoder.encode("AéZ");
const hashProvider = new WebCryptoSha256Provider();
const textDecoder = new TextDecoderLegacyTextDecoder();

async function createIdentity(bytes: Uint8Array): Promise<LegacyContentIdentity> {
  return {
    fileName: "synthetic.txt",
    byteLength: bytes.byteLength,
    hashAlgorithm: "SHA-256",
    sha256: await hashProvider.digest(bytes),
  };
}

async function createInput(
  overrides: Partial<AloudBiblesReadInput> = {},
): Promise<AloudBiblesReadInput> {
  const chapters: LegacyChapterRecord[] = [];
  const books: LegacyBookRecord[] = CANONICAL_BOOKS.map((canonical) => {
    const bookId = `book-${canonical.bookNumber}`;
    const bookChapters: LegacyChapterRecord[] = Array.from(
      { length: canonical.chapterCount },
      (_, index) => {
        const chapterNumber = index + 1;
        const absoluteChapterNumber =
          canonical.chaptersOffset + chapterNumber;
        const hasVerse = absoluteChapterNumber === 998;
        const chapter: LegacyChapterRecord = {
          storageId: `chapter-${absoluteChapterNumber}`,
          bookId,
          chapterNumber,
          sectionsOffset: 0,
          versesOffset: 0,
          sectionCount: 0,
          verseCount: hasVerse ? 1 : 0,
          byteStart: 0,
          byteLength: content.byteLength,
          characterStart: 0,
          characterLength: "AéZ".length,
        };
        chapters.push(chapter);
        return chapter;
      },
    );
    return {
      storageId: bookId,
      workCode: "synthetic",
      bookNumber: canonical.bookNumber,
      title: canonical.title,
      abbreviation: canonical.abbreviation,
      metaData: "",
      chaptersOffset: canonical.chaptersOffset,
      chapterCount: canonical.chapterCount,
      sectionCount: 0,
      verseCount: bookChapters.reduce(
        (count, chapter) => count + chapter.verseCount,
        0,
      ),
      byteStart: 0,
      byteLength: content.byteLength,
      characterStart: 0,
      characterLength: "AéZ".length,
    };
  });
  const verse: LegacyVerseRecord = {
    storageId: "verse-john-1-1",
    chapterId: "chapter-998",
    verseNumber: 1,
    byteStart: 1,
    byteLength: 2,
    characterStart: 1,
    characterLength: 1,
  };
  const work: LegacyWorkRecord = {
    code: "synthetic",
    work: "Synthetic fixture",
    version: "test",
    charset: "utf-8",
    locale: "en",
    content: "synthetic.txt",
    description: "",
    metaData: "",
    booksOffset: 0,
    chaptersOffset: 0,
    sectionsOffset: 0,
    versesOffset: 0,
    bookCount: 66,
    chapterCount: TOTAL_CHAPTERS,
    sectionCount: 0,
    verseCount: 1,
    byteLength: content.byteLength,
    characterLength: "AéZ".length,
  };
  const identity = await createIdentity(content);
  return {
    work,
    identity,
    contentBytes: new Uint8Array(content),
    books,
    chapters,
    sections: [],
    verses: [verse],
    ...overrides,
  };
}

function createReader(
  decoder = textDecoder,
): AloudBiblesReader {
  return new AloudBiblesReader(
    new DefaultLegacyContentVerifier(hashProvider),
    decoder,
  );
}

describe("AloudBiblesReader", () => {
  it("rejects snapshot exposure when any Verse byte/character slice differs", async () => {
    const input = await createInput({
      verses: [
        {
          storageId: "verse-john-1-1",
          chapterId: "chapter-998",
          verseNumber: 1,
          byteStart: 1,
          byteLength: 2,
          characterStart: 0,
          characterLength: 1,
        },
      ],
    });

    const opened = await createReader().open(input);

    expect(opened.status).toBe("offset-mismatch");
    if (opened.status === "offset-mismatch") {
      expect(opened.verseStorageId).toBe("verse-john-1-1");
      expect(opened.byteDerivedText).toBe("é");
      expect(opened.characterDerivedText).toBe("A");
    }
  });

  it("constructs and caches one immutable snapshot with production Verse slices", async () => {
    const input = await createInput();
    const opened = await createReader().open(input);

    expect(opened.status).toBe("opened");
    if (opened.status !== "opened") return;

    const first = opened.session.getSearchSnapshot();
    const repeated = opened.session.getSearchSnapshot();

    expect(repeated).toBe(first);
    expect(Object.isFrozen(first)).toBe(true);
    expect(Object.isFrozen(first.verseSpans)).toBe(true);
    expect(first.verseSpans).toHaveLength(1);
    const span = first.verseSpans[0];
    const slicedText = first.wholeText.slice(
      span.characterStart,
      span.characterStart + span.characterLength,
    );
    const read = opened.session.readVerse(span.storageId);

    expect(span.characterStart).toBe(1);
    expect(span.characterLength).toBe(1);
    expect(slicedText).toBe("é");
    expect(read.status).toBe("verse-read");
    if (read.status === "verse-read") {
      expect(read.verse.text).toBe(slicedText);
      expect(read.verse.record.byteStart).toBe(1);
      expect(read.verse.record.byteLength).toBe(2);
      expect(read.verse.record.characterStart).toBe(span.characterStart);
      expect(read.verse.record.characterLength).toBe(span.characterLength);
    }
  });

  it("blocks offset extraction when content is not verified", async () => {
    const input = await createInput();
    const decode = vi.fn(textDecoder.decode.bind(textDecoder));
    const unverified: LegacyContentVerification = {
      status: "hash-mismatch",
      identity: input.identity,
      expectedSha256: input.identity.sha256,
      actualSha256: "0".repeat(64),
      actualByteLength: input.contentBytes.byteLength,
    };
    const reader = new AloudBiblesReader(
      { verify: async () => unverified },
      { decode },
    );

    const result = await reader.read(input);

    expect(result.status).toBe("content-verification-failed");
    expect(decode).not.toHaveBeenCalled();
  });

  it("stops on a SHA-256 mismatch before decoding or reading offsets", async () => {
    const input = await createInput();
    const changedBytes = new Uint8Array(input.contentBytes);
    changedBytes[0] ^= 1;
    const decode = vi.fn(textDecoder.decode.bind(textDecoder));

    const result = await createReader({ decode }).read({
      ...input,
      contentBytes: changedBytes,
    });

    expect(result.status).toBe("content-verification-failed");
    expect(decode).not.toHaveBeenCalled();
  });

  it("returns decode-error for malformed UTF-8 instead of replacing bytes", async () => {
    const input = await createInput();
    const malformedBytes = new Uint8Array([0xc3, 0x28]);

    const result = await createReader().read({
      ...input,
      identity: await createIdentity(malformedBytes),
      contentBytes: malformedBytes,
      work: {
        ...input.work,
        byteLength: malformedBytes.byteLength,
        characterLength: 2,
      },
    });

    expect(result.status).toBe("decode-error");
    if (result.status === "decode-error") {
      expect(result.stage).toBe("whole-content");
    }
  });

  it("returns decode-error for an unsupported charset label", async () => {
    const input = await createInput();

    const result = await createReader().read({
      ...input,
      work: { ...input.work, charset: "x-unsupported-charset" },
    });

    expect(result.status).toBe("decode-error");
    if (result.status === "decode-error") {
      expect(result.charset).toBe("x-unsupported-charset");
      expect(result.stage).toBe("whole-content");
    }
  });

  it("does not accept replacement-character output from a decoder", async () => {
    const input = await createInput();
    const replacementDecoder = {
      decode: vi.fn(() => "\uFFFD"),
    };

    const result = await createReader(replacementDecoder).read(input);

    expect(result.status).toBe("decode-error");
    expect(replacementDecoder.decode).toHaveBeenCalledTimes(1);
  });

  it("extracts verse text from verified bytes and matches the character range", async () => {
    const input = await createInput();
    const decodedRanges: number[][] = [];
    const decoder = {
      decode(bytes: Uint8Array, charset: string): string {
        decodedRanges.push([...bytes]);
        return textDecoder.decode(bytes, charset);
      },
    };
    const result = await createReader(decoder).read(input);

    expect(result.status).toBe("read");
    expect(decodedRanges.at(-1)).toEqual([0xc3, 0xa9]);
    if (result.status === "read") {
      expect(result.verses[0].text).toBe("é");
      expect(result.verses[0].bookNumber).toBe(43);
      expect(result.verses[0].chapterNumber).toBe(1);
      expect(result.verses[0].absoluteChapterNumber).toBe(998);
    }
  });

  it("preserves a decoded BOM while hashing the original bytes", async () => {
    const bytes = new Uint8Array([0xef, 0xbb, 0xbf, 0x41]);

    expect(textDecoder.decode(bytes, "utf-8")).toBe("\uFEFFA");
    expect(await hashProvider.digest(bytes)).not.toBe(
      await hashProvider.digest(new Uint8Array([0x41])),
    );
  });

  it("reports byte/character extraction mismatches without repairing offsets", async () => {
    const input = await createInput({
      verses: [
        {
          storageId: "verse-john-1-1",
          chapterId: "chapter-998",
          verseNumber: 1,
          byteStart: 1,
          byteLength: 2,
          characterStart: 0,
          characterLength: 1,
        },
      ],
    });

    const result = await createReader().read(input);

    expect(result.status).toBe("offset-mismatch");
    if (result.status === "offset-mismatch") {
      expect(result.byteDerivedText).toBe("é");
      expect(result.characterDerivedText).toBe("A");
    }
  });

  it.each([
    ["negative byte offset", { byteStart: -1 }, "byte"],
    ["negative byte length", { byteLength: -1 }, "byte"],
    ["byte range beyond content", { byteStart: 3, byteLength: 2 }, "byte"],
    ["negative character offset", { characterStart: -1 }, "character"],
    ["negative character length", { characterLength: -1 }, "character"],
    [
      "character range beyond decoded content",
      { characterStart: 3, characterLength: 1 },
      "character",
    ],
  ] as const)(
    "rejects %s",
    async (_description, override, coordinate) => {
      const input = await createInput({
        verses: [{ ...inputVerse(), ...override }],
      });

      const result = await createReader().read(input);

      expect(result.status).toBe("invalid-offset");
      if (result.status === "invalid-offset") {
        expect(result.coordinate).toBe(coordinate);
      }
    },
  );

  it("rejects a Work that does not match the canonical 66/1189 structure", async () => {
    const input = await createInput();

    const result = await createReader().read({
      ...input,
      books: input.books.slice(1),
    });

    expect(result.status).toBe("unsupported-structure");
  });

  it("accepts a canonical Work with no sections", async () => {
    const input = await createInput();
    const result = await createReader().read(input);

    expect(result.status).toBe("read");
    if (result.status === "read") {
      expect(result.sections).toEqual([]);
      expect(result.work.sectionCount).toBe(0);
    }
  });

  it.each([
    [1, 1, 1],
    [2, 1, 51],
    [43, 1, 998],
    [43, 21, 1018],
    [66, 22, 1189],
  ])(
    "resolves book %i chapter %i to absolute chapter %i",
    async (bookNumber, chapterNumber, absoluteChapterNumber) => {
      const input = await createInput();

      const result = await createReader().read(input);

      expect(result.status).toBe("read");
      if (result.status === "read") {
        const located = result.chapters.find(
          (chapter) =>
            chapter.bookNumber === bookNumber &&
            chapter.record.chapterNumber === chapterNumber,
        );
        expect(located?.absoluteChapterNumber).toBe(absoluteChapterNumber);
      }
    },
  );

  it("rejects a mutation to the original content bytes before any extraction", async () => {
    const input = await createInput();
    const changedBytes = new Uint8Array(input.contentBytes);
    changedBytes[1] ^= 1;
    const decode = vi.fn(textDecoder.decode.bind(textDecoder));

    const result = await createReader({ decode }).read({
      ...input,
      contentBytes: changedBytes,
    });

    expect(result.status).toBe("content-verification-failed");
    expect(decode).not.toHaveBeenCalled();
  });
});

function inputVerse(): LegacyVerseRecord {
  return {
    storageId: "verse-john-1-1",
    chapterId: "chapter-998",
    verseNumber: 1,
    byteStart: 1,
    byteLength: 2,
    characterStart: 1,
    characterLength: 1,
  };
}
