import fs from "node:fs";
import { describe, expect, it } from "vitest";
import initSqlJs from "sql.js";
import { CuvsUiFingerprintReader } from "../../../src/platform/sqlite/CuvsUiFingerprintReader.js";
import { getFingerprintsForPassage } from "../../../src/application/fingerprint/getFingerprintsForPassage.js";

const candidatePath = "macos-build-assets/m2b1-b5-light/fingerprint-candidates/cuvs-ui-v1/BRM_CUVS_FINGERPRINT_UI_V1.sqlite";
const candidateSha256 = "29698e86d86fc23ea3da722c235d4b8ea92b0a9e1b8739db87420411f28b9d15";

async function openCandidate(): Promise<CuvsUiFingerprintReader> {
  const bytes = fs.readFileSync(candidatePath);
  const wasm = fs.readFileSync("node_modules/sql.js/dist/sql-wasm.wasm");
  return CuvsUiFingerprintReader.open({
    databaseBytes: new Uint8Array(bytes),
    wasmBinary: new Uint8Array(wasm),
    expectedSha256: candidateSha256,
    expectedSize: 17506304,
    expectedApplicationId: 1112692041,
    expectedUserVersion: 1,
    expectedContract: "BRM_CUVS_FINGERPRINT_UI_V1",
    expectedCounts: {
      ui_passage: 1189,
      ui_witness: 1189,
      ui_vocabulary: 1,
      ui_artifact: 1189,
      ui_revision: 1189,
      ui_step: 5588,
      ui_resolution: 27940,
      ui_resolution_alternative: 0,
      ui_proposal: 0,
      ui_review_decision: 0,
    },
  });
}

describe("CUVS UI candidate independent read-only adapter", () => {
  it("validates identity and reconstructs the existing Application read model", async () => {
    const reader = await openCandidate();
    try {
      const model = await getFingerprintsForPassage(reader, {
        workCode: "CUVS",
        passage: { bookCode: "Gen", startChapter: 1, startVerse: 1, endChapter: 1, endVerse: 31 },
      });
      expect(model.workCode).toBe("CUVS");
      expect(model.fingerprints).toHaveLength(1);
      expect(model.fingerprints[0]?.artifactKey).toBeTruthy();
      expect(model.fingerprints[0]?.revisions[0]?.steps.length).toBeGreaterThan(0);
      expect(model.fingerprints[0]?.revisions[0]?.witness.workCode).toBe("CUVS");

      const unknown = await getFingerprintsForPassage(reader, {
        workCode: "OTHER",
        passage: { bookCode: "Gen", startChapter: 1, startVerse: 1, endChapter: 1, endVerse: 31 },
      });
      expect(unknown.fingerprints).toEqual([]);
    } finally {
      await Promise.all([reader.dispose(), reader.dispose()]);
      await expect(reader.listRevisionsForPassage({
        workCode: "CUVS",
        passage: { bookCode: "Gen", startChapter: 1, startVerse: 1, endChapter: 1, endVerse: 31 },
      })).rejects.toMatchObject({ kind: "disposed" });
    }
  });

  it("rejects a changed candidate byte copy before repository construction", async () => {
    const bytes = fs.readFileSync(candidatePath);
    bytes[0] ^= 1;
    await expect(CuvsUiFingerprintReader.open({
      databaseBytes: new Uint8Array(bytes),
      wasmBinary: new Uint8Array(fs.readFileSync("node_modules/sql.js/dist/sql-wasm.wasm")),
      expectedSha256: candidateSha256,
      expectedSize: 17506304,
      expectedApplicationId: 1112692041,
      expectedUserVersion: 1,
      expectedContract: "BRM_CUVS_FINGERPRINT_UI_V1",
    })).rejects.toMatchObject({ kind: "schema-initialization" });
  });

  it("can initialize sql.js independently from the schema-v2 candidate", async () => {
    const runtime = await initSqlJs({
      wasmBinary: fs.readFileSync("node_modules/sql.js/dist/sql-wasm.wasm").buffer,
    });
    const db = new runtime.Database();
    expect(db.exec("SELECT 1 AS n")[0]?.values[0]?.[0]).toBe(1);
    db.close();
  });
});
