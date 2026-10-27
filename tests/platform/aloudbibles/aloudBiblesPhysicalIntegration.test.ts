import { describe, expect, it, vi } from "vitest";
import { AloudBiblesReader } from "../../../src/core/legacy/AloudBiblesReader.js";
import { DefaultLegacyContentVerifier } from "../../../src/core/legacy/LegacyContentVerifier.js";
import type { LegacyTextDecoder } from "../../../src/core/legacy/LegacyTextDecoder.js";
import { TextDecoderLegacyTextDecoder } from "../../../src/platform/encoding/TextDecoderLegacyTextDecoder.js";
import { WebCryptoSha256Provider } from "../../../src/platform/crypto/WebCryptoSha256Provider.js";
import { AloudBiblesRepository } from "../../../src/platform/aloudbibles/AloudBiblesRepository.js";
import { SqliteAloudBiblesRepositorySource } from "../../../src/platform/aloudbibles/SqliteAloudBiblesRepositorySource.js";
import { createPhysicalFixture } from "./physicalFixture.js";

function createReader(decoder: LegacyTextDecoder = new TextDecoderLegacyTextDecoder()): AloudBiblesReader {
  return new AloudBiblesReader(
    new DefaultLegacyContentVerifier(new WebCryptoSha256Provider()),
    decoder,
  );
}

describe("V0.4-E physical BibleRepository integration", () => {
  it("serves synthetic SQLite/TXT/manifest content only through BibleRepository", async () => {
    const fixture = await createPhysicalFixture();
    const source = new SqliteAloudBiblesRepositorySource(fixture.files, {
      databaseFileName: fixture.databaseFileName,
      manifestFileName: fixture.manifestFileName,
    });
    const repository = new AloudBiblesRepository(source, createReader());

    try {
      const works = await repository.getWorks();
      expect(works).toHaveLength(1);
      expect(works[0]).toMatchObject({
        code: "synthetic",
        bookCount: 66,
        chapterCount: 1189,
        compatibility: "66/1189",
      });

      const chapter = await repository.getChapterByAbsoluteNumber(
        "synthetic",
        998,
      );
      expect(chapter).toMatchObject({
        bookNumber: 43,
        chapterNumber: 1,
        absoluteChapterNumber: 998,
        verseCount: 2,
      });
      const verses = await repository.getVerses("synthetic", 43, 1);
      expect(verses.map((verse) => [verse.verseNumber, verse.text])).toEqual([
        [1, "A"],
        [2, "é"],
      ]);
      expect(
        await repository.getVerse("synthetic", 43, 1, 2),
      ).toMatchObject({
        bookNumber: 43,
        chapterNumber: 1,
        verseNumber: 2,
        text: "é",
      });
      expect(
        await repository.resolveVerse({
          workCode: "synthetic",
          absoluteChapterNumber: 998,
          requestedVerseNumber: 2,
        }),
      ).toMatchObject({ status: "available", verse: { text: "é" } });
    } finally {
      await source.dispose();
      await fixture.dispose();
    }
  });

  it("rejects a one-byte mutation at SHA verification without decoding or exposure", async () => {
    const fixture = await createPhysicalFixture();
    await fixture.mutateContentByte(0, "X".charCodeAt(0));
    const expectedDigest = await new WebCryptoSha256Provider().digest(
      fixture.contentBytes,
    );
    const source = new SqliteAloudBiblesRepositorySource(fixture.files, {
      databaseFileName: fixture.databaseFileName,
      manifestFileName: fixture.manifestFileName,
    });
    const decoder = new TextDecoderLegacyTextDecoder();
    const decodeSpy = vi.spyOn(decoder, "decode");
    const shaProvider = new WebCryptoSha256Provider();
    const digestSpy = vi.spyOn(shaProvider, "digest");
    const repository = new AloudBiblesRepository(
      source,
      new AloudBiblesReader(
        new DefaultLegacyContentVerifier(shaProvider),
        decoder,
      ),
    );

    try {
      expect(await repository.getWorks()).toEqual([]);
      expect(decodeSpy).not.toHaveBeenCalled();
      expect(digestSpy).toHaveBeenCalledTimes(1);
      const actualDigest = await digestSpy.mock.results[0]?.value;
      expect(actualDigest).not.toBe(expectedDigest);
    } finally {
      decodeSpy.mockRestore();
      digestSpy.mockRestore();
      await source.dispose();
      await fixture.dispose();
    }
  });

  it("keeps lazy reads byte-exact at the verifier boundary", async () => {
    const fixture = await createPhysicalFixture();
    const source = new SqliteAloudBiblesRepositorySource(fixture.files, {
      databaseFileName: fixture.databaseFileName,
      manifestFileName: fixture.manifestFileName,
    });
    const shaProvider = new WebCryptoSha256Provider();
    const digestSpy = vi.spyOn(shaProvider, "digest");
    const repository = new AloudBiblesRepository(
      source,
      new AloudBiblesReader(
        new DefaultLegacyContentVerifier(shaProvider),
        new TextDecoderLegacyTextDecoder(),
      ),
    );

    try {
      await repository.getWorks();
      expect(digestSpy).toHaveBeenCalledTimes(1);
      expect(digestSpy.mock.calls[0]?.[0]).toEqual(fixture.contentBytes);
      await repository.getVerse("synthetic", 43, 1, 2);
      expect(digestSpy).toHaveBeenCalledTimes(1);
    } finally {
      digestSpy.mockRestore();
      await source.dispose();
      await fixture.dispose();
    }
  });
});
