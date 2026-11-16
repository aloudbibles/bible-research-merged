import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, it } from "vitest";
import manifest from "../../../assets/fingerprint/kjv/brm-fingerprint-kjv.manifest.json";
import { getFingerprintsForPassage } from "../../../src/application/fingerprint/getFingerprintsForPassage.js";
import { CANONICAL_BOOKS } from "../../../src/core/scripture/standardBookStructure.js";
import { SqliteFingerprintRepository } from "../../../src/platform/sqlite/SqliteFingerprintRepository.js";

it("reads native KJV Fingerprints from the published hash-bound asset across canonical divisions", async () => {
  const bytes = await readFile(join(process.cwd(), "assets", "fingerprint", "kjv", manifest.assetFileName));
  expect(bytes.byteLength).toBe(manifest.byteLength);
  expect(createHash("sha256").update(bytes).digest("hex")).toBe(manifest.sha256);
  expect(manifest).toMatchObject({
    workCode: "KJV", locale: "en-UK", chapterCount: 1189, stepCount: 5361,
    schemaVersion: 2, validation: "PASS",
  });
  const reader = await SqliteFingerprintRepository.open({
    databaseBytes: bytes,
    wasmBinary: await readFile(join(process.cwd(), "node_modules", "sql.js", "dist", "sql-wasm.wasm")),
  });
  try {
    let chapters = 0;
    let steps = 0;
    for (const { osisId: bookCode, chapterCount } of CANONICAL_BOOKS) {
      const model = await getFingerprintsForPassage(reader, {
        workCode: "KJV",
        passage: { bookCode, startChapter: 1, startVerse: 1,
          endChapter: chapterCount, endVerse: Number.MAX_SAFE_INTEGER },
      });
      expect(model.fingerprints).toHaveLength(chapterCount);
      chapters += model.fingerprints.length;
      steps += model.fingerprints.reduce((total, item) => total + item.revisions[0]!.steps.length, 0);
      if (["Gen", "Josh", "Ps", "Isa", "Matt", "Acts", "Rom", "Rev"].includes(bookCode)) {
        const first = model.fingerprints[0]!.revisions[0]!;
        expect(first.witness.workCode).toBe("KJV");
        expect(first.steps[0]!.sourceSummary).toBeTruthy();
        expect(first.steps[0]!.actorObservation).toBeTruthy();
      }
    }
    expect([chapters, steps]).toEqual([1189, 5361]);
    const cuvs = await getFingerprintsForPassage(reader, {
      workCode: "CUVS", passage: { bookCode: "Gen", startChapter: 1, startVerse: 1, endChapter: 1, endVerse: 1 },
    });
    expect(cuvs.fingerprints).toEqual([]);
  } finally { await reader.dispose(); }
}, 120_000);
