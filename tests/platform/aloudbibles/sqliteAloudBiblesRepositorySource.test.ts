import { describe, expect, it } from "vitest";
import { parseLegacyContentManifest } from "../../../src/platform/aloudbibles/LegacyContentManifestParser.js";
import { SqliteAloudBiblesRepositorySource } from "../../../src/platform/aloudbibles/SqliteAloudBiblesRepositorySource.js";
import { createPhysicalFixture, FIXTURE_CONTENT } from "./physicalFixture.js";

describe("Legacy content manifest", () => {
  const identity = {
    fileName: "synthetic.txt",
    byteLength: 4,
    hashAlgorithm: "SHA-256",
    sha256: "a".repeat(64),
  };

  it("accepts only the frozen content-identity shape", () => {
    const bytes = new TextEncoder().encode(
      JSON.stringify({
        format: "AloudBiblesContentIdentity",
        version: 1,
        works: { [identity.fileName]: identity },
      }),
    );

    const result = parseLegacyContentManifest(bytes);
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.works.get(identity.fileName)).toEqual(identity);
    }
  });

  it.each([
    {
      name: "extra manifest metadata",
      manifest: {
        format: "AloudBiblesContentIdentity",
        version: 1,
        characterLength: FIXTURE_CONTENT.length,
        works: { [identity.fileName]: identity },
      },
    },
    {
      name: "extra Scripture metadata",
      manifest: {
        format: "AloudBiblesContentIdentity",
        version: 1,
        works: {
          [identity.fileName]: { ...identity, chapterCount: 1189 },
        },
      },
    },
    {
      name: "key and fileName mismatch",
      manifest: {
        format: "AloudBiblesContentIdentity",
        version: 1,
        works: { "other.txt": identity },
      },
    },
    {
      name: "non-lowercase digest",
      manifest: {
        format: "AloudBiblesContentIdentity",
        version: 1,
        works: {
          [identity.fileName]: { ...identity, sha256: "A".repeat(64) },
        },
      },
    },
  ])("rejects $name", ({ manifest }) => {
    const result = parseLegacyContentManifest(
      new TextEncoder().encode(JSON.stringify(manifest)),
    );
    expect(result.valid).toBe(false);
  });

  it("rejects malformed UTF-8 rather than replacing bytes", () => {
    const result = parseLegacyContentManifest(
      new Uint8Array([0x7b, 0x22, 0xff, 0x22, 0x3a, 0x31, 0x7d]),
    );
    expect(result).toMatchObject({ valid: false });
  });
});

describe("SqliteAloudBiblesRepositorySource physical SQLite adapter", () => {
  it("maps canonical legacy records and preserves exact content bytes", async () => {
    const fixture = await createPhysicalFixture();
    const source = new SqliteAloudBiblesRepositorySource(fixture.files, {
      databaseFileName: fixture.databaseFileName,
      manifestFileName: fixture.manifestFileName,
    });

    try {
      expect(await source.listWorkCodes()).toEqual(["synthetic"]);
      const input = await source.loadWork("synthetic");
      expect(input.work.byteLength).toBe(fixture.contentBytes.byteLength);
      expect(input.work.characterLength).toBe(FIXTURE_CONTENT.length);
      expect(input.contentBytes).toEqual(fixture.contentBytes);
      expect(input.books).toHaveLength(66);
      expect(input.chapters).toHaveLength(1189);
      expect(input.books.map((book) => book.bookNumber)).toEqual(
        Array.from({ length: 66 }, (_, index) => index + 1),
      );
      expect(input.books[0]).toMatchObject({
        storageId: "1001",
        byteStart: 0,
        byteLength: fixture.contentBytes.byteLength,
        characterStart: 0,
        characterLength: FIXTURE_CONTENT.length,
        sectionCount: 0,
      });
      expect(input.chapters.find((chapter) => chapter.chapterNumber === 1 && chapter.bookId === "1043"))
        .toMatchObject({
          storageId: "10998",
          chapterNumber: 1,
          sectionsOffset: 0,
          versesOffset: 0,
          byteLength: fixture.contentBytes.byteLength,
          characterLength: FIXTURE_CONTENT.length,
          sectionCount: 1,
          verseCount: 2,
        });
      expect(input.sections).toEqual([
        {
          storageId: "70001",
          chapterId: "10998",
          sectionNumber: 1,
          title: "Synthetic section",
          versesOffset: 0,
          verseCount: 2,
        },
      ]);
      expect(input.verses.map((verse) => verse.verseNumber)).toEqual([1, 2]);
      expect(input.verses[1]).toMatchObject({
        storageId: "90002",
        byteStart: 1,
        byteLength: 2,
        characterStart: 1,
        characterLength: 1,
      });
    } finally {
      await source.dispose();
      await fixture.dispose();
    }
  });

  it.each([
    {
      options: { nullWorkSectionCount: true },
      field: "works.sectionCount",
    },
    {
      options: { nullBookSectionCount: true },
      field: "books.sectionCount",
    },
    {
      options: { nullChapterSectionCount: true },
      field: "chapters.sectionCount",
    },
  ])("rejects NULL $field instead of converting it to zero", async ({ options, field }) => {
    const fixture = await createPhysicalFixture(options);
    const source = new SqliteAloudBiblesRepositorySource(fixture.files, {
      databaseFileName: fixture.databaseFileName,
      manifestFileName: fixture.manifestFileName,
    });

    try {
      await expect(source.loadWork("synthetic")).rejects.toThrow(
        `${field} must not be NULL`,
      );
    } finally {
      await source.dispose();
      await fixture.dispose();
    }
  });

  it("requires SQLite, manifest, and physical content byte lengths to agree", async () => {
    const cases = [
      {
        options: { workByteLengthAdjustment: 1 },
        expectedMessage: "SQLite Work bLength",
      },
      {
        options: { manifestByteLengthAdjustment: 1 },
        expectedMessage: "SQLite Work bLength",
      },
      {
        options: { appendContentByte: true },
        expectedMessage: "actual content byte length",
      },
    ] as const;

    for (const testCase of cases) {
      const fixture = await createPhysicalFixture(testCase.options);
      const source = new SqliteAloudBiblesRepositorySource(fixture.files, {
        databaseFileName: fixture.databaseFileName,
        manifestFileName: fixture.manifestFileName,
      });
      try {
        await expect(source.loadWork("synthetic")).rejects.toThrow(
          testCase.expectedMessage,
        );
      } finally {
        await source.dispose();
        await fixture.dispose();
      }
    }
  });

  it("requires SQLite Work content to match the manifest filename", async () => {
    const fixture = await createPhysicalFixture({
      workContentName: "different.txt",
    });
    const source = new SqliteAloudBiblesRepositorySource(fixture.files, {
      databaseFileName: fixture.databaseFileName,
      manifestFileName: fixture.manifestFileName,
    });
    try {
      await expect(source.loadWork("synthetic")).rejects.toThrow(
        'Manifest has no identity entry for Work content "different.txt"',
      );
    } finally {
      await source.dispose();
      await fixture.dispose();
    }
  });

  it("uses bound Work parameters and can be explicitly disposed", async () => {
    const fixture = await createPhysicalFixture();
    const source = new SqliteAloudBiblesRepositorySource(fixture.files, {
      databaseFileName: fixture.databaseFileName,
      manifestFileName: fixture.manifestFileName,
    });
    try {
      await expect(
        source.loadWork(`synthetic' OR '1'='1`),
      ).rejects.toThrow("Expected exactly one SQLite Work row");
    } finally {
      await source.dispose();
      await expect(source.listWorkCodes()).rejects.toThrow("has been disposed");
      await fixture.dispose();
    }
  });
});
