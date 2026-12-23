import { createHash } from "node:crypto";
import { copyFile, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { DatabaseSync } from "node:sqlite";
import { beforeAll, describe, expect, it } from "vitest";
import { CANONICAL_BOOKS } from "../../../src/core/scripture/standardBookStructure.js";
import { CuvsLegacySqliteEvidence } from "../../../scripts/scripture/CuvsLegacySqliteEvidence.js";

const directory = process.env.BRM_CUVS_EVIDENCE_DIRECTORY;
const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const names = ["CUVS.txt", "CUVS.db", "CUVS.manifest.json", "bibles.json"] as const;
const expected = [
  "55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3",
  "d7f2605809d06717035258e606cb4743f9952fb5327c80538624ffeece514dc3",
  "148bc7eb64eca753984d93ca110d35b46ae34ad57f4059d08e72a3167b960d2e",
  "0f6b1779a0fd4ef9583370aba35971643a78f6258ff3925ab3ce31eecfefc331",
];

describe.skipIf(!directory)("Authorized external CUVS read-only evidence acceptance", () => {
  let evidence: CuvsLegacySqliteEvidence;
  let before: string[];
  let listing: string[];
  beforeAll(async () => {
    before = await Promise.all(names.map(async (name) => hash(await readFile(join(directory!, name)))));
    listing = await readdir(directory!);
    evidence = await CuvsLegacySqliteEvidence.open(directory!);
  }, 30000);

  it("verifies frozen identities and resolves all 66/1189/31100 canonical records", () => {
    expect(before).toEqual(expected);
    expect(evidence.identity).toMatchObject({ profile: { id: "CUVS_LEGACY_BASELINE_V1", version: 1 }, workCode: "CUVS" });
    expect(JSON.stringify(evidence.identity)).not.toContain(directory);
    expect(evidence.resolveWork()).toMatchObject({ chapterCount: 1189, verseCount: 31100 });
    expect(evidence.resolveWork().books).toHaveLength(66);
    let chapters = 0;
    let verses = 0;
    for (const book of CANONICAL_BOOKS) {
      for (let chapter = 1; chapter <= book.chapterCount; chapter++) {
        const resolved = evidence.resolveChapter(book.osisId, chapter);
        expect(resolved).toMatchObject({ workCode: "CUVS", bookCode: book.osisId, chapter });
        const identities = evidence.listVerseIdentities(book.osisId, chapter);
        expect(identities.map(({ verse }) => verse)).toEqual(Array.from({ length: resolved.verseCount }, (_, i) => i + 1));
        chapters++;
        verses += resolved.verseCount;
      }
    }
    expect({ chapters, verses }).toEqual({ chapters: 1189, verses: 31100 });
    expect(Object.isFrozen(evidence.readChapter("Gen", 1).verses[0])).toBe(true);
  });

  it("retains exactly 69 present-empty identities and fails explicitly for missing lookups", () => {
    let empty = 0;
    for (const book of CANONICAL_BOOKS) {
      for (let chapter = 1; chapter <= book.chapterCount; chapter++) {
        empty += evidence.readChapter(book.osisId, chapter).verses.filter((verse) => verse.state === "PRESENT_EMPTY").length;
      }
    }
    expect(empty).toBe(69);
    for (const [book, chapter, verse] of [
      ["Gen", 24, 30], ["Exod", 38, 15], ["Lev", 3, 15], ["Num", 1, 21],
      ["Deut", 4, 33], ["Josh", 3, 11], ["Luke", 1, 2], ["Eph", 6, 3],
    ] as const) {
      expect(evidence.readVerseText(book, chapter, verse)).toMatchObject({
        identity: { workCode: "CUVS", bookCode: book, chapter, verse }, state: "PRESENT_EMPTY", text: "",
      });
    }
    expect(evidence.readVerseText("Gen", 1, 1)).toMatchObject({ state: "PRESENT_TEXT" });
    expect(() => evidence.readVerseText("Gen", 24, 999)).toThrow("SCRIPTURE_VERSE_MISSING");
    expect(() => evidence.readChapter("Gen", 51)).toThrow("SCRIPTURE_CHAPTER_MISSING");
  });

  it("independently reconstructs every chapter and verifies exact raw UTF-8 slice hashes", async () => {
    const bytes = await readFile(join(directory!, "CUVS.txt"));
    const database = new DatabaseSync(join(directory!, "CUVS.db"), { readOnly: true });
    try {
      const chapters = database.prepare(
        "SELECT b.book, c.chapter, c.bStart, c.bLength FROM chapters c JOIN books b ON b._id = c.bookId ORDER BY b.book, c.chapter",
      ).all();
      expect(chapters).toHaveLength(1189);
      for (const row of chapters) {
        const book = CANONICAL_BOOKS[Number(row.book) - 1]!;
        const chapter = Number(row.chapter);
        const rawSlice = bytes.subarray(Number(row.bStart), Number(row.bStart) + Number(row.bLength));
        const resolved = evidence.readChapter(book.osisId, chapter);
        expect(resolved.verses.map((verse) => verse.text).join("")).toBe(new TextDecoder("utf-8", { fatal: true }).decode(rawSlice));
        expect(evidence.chapterContentHash(book.osisId, chapter)).toBe(hash(rawSlice));
      }
    } finally { database.close(); }
  });

  it.each(names)("rejects a same-length raw mutation of %s using only disposable external temporary copies", async (name) => {
    const temporary = await mkdtemp(join(tmpdir(), "brm-cuvs-evidence-"));
    try {
      await Promise.all(names.map((file) => copyFile(join(directory!, file), join(temporary, file))));
      const bytes = await readFile(join(temporary, name));
      bytes[bytes.length - 1] = bytes[bytes.length - 1]! ^ 1;
      await writeFile(join(temporary, name), bytes);
      await expect(CuvsLegacySqliteEvidence.open(temporary)).rejects.toThrow("SCRIPTURE_EVIDENCE_IDENTITY_MISMATCH");
    } finally { await rm(temporary, { recursive: true, force: true }); }
  });

  it("leaves all four external files byte-identical with no sidecars or outputs", async () => {
    expect(await Promise.all(names.map(async (name) => hash(await readFile(join(directory!, name)))))).toEqual(before);
    expect((await readdir(directory!)).sort()).toEqual([...listing].sort());
  });
});
