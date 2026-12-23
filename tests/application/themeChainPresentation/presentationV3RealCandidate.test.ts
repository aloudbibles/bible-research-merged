/// <reference types="node" />
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  presentReviewedThemeChainV3,
  validateThemeChainPresentation,
} from "../../../src/application/themeChainPresentation/index.js";
import { SqliteReviewedThemeChainV3Reader } from "../../../src/platform/sqlite/SqliteReviewedThemeChainV3Reader.js";
import type { ReviewedThemeChainV3ProfileId } from "../../../src/core/reviewedThemeChainV3/index.js";

const root = resolve(process.cwd());

async function wasmBinary(): Promise<Uint8Array> {
  const require = createRequire(import.meta.url);
  return new Uint8Array(await readFile(require.resolve("sql.js/dist/sql-wasm.wasm")));
}

async function readCandidate(profileId: ReviewedThemeChainV3ProfileId) {
  const directory = profileId === "MARK_2KINGS_LEGACY_V2"
    ? "MARK_2KINGS_LEGACY_V2"
    : "LUKE_1SAMUEL_V2";
  const manifestBytes = new Uint8Array(await readFile(join(
    root,
    "local-input",
    "reviewed-theme-chain-v3",
    directory,
    "candidate.manifest.json",
  )));
  const databaseBytes = new Uint8Array(await readFile(join(
    root,
    "local-input",
    "reviewed-theme-chain-v3",
    directory,
    "candidate.sqlite",
  )));
  return SqliteReviewedThemeChainV3Reader.open({
    expectedProfileId: profileId,
    manifestBytes,
    databaseBytes,
    wasmBinary: await wasmBinary(),
  });
}

describe("v3 Presentation real Candidate dataset notes", () => {
  it.each([
    ["MARK_2KINGS_LEGACY_V2", 51, 51],
    ["LUKE_1SAMUEL_V2", 1, 24],
  ] as const)(
    "renders the complete %s Dataset/Chapter Note split",
    async (profileId, expectedDatasetNotes, expectedTotalNotes) => {
      const reader = await readCandidate(profileId);
      try {
        const snapshot = reader.read();
        const model = validateThemeChainPresentation(presentReviewedThemeChainV3(snapshot));
        const revisionId = snapshot.candidate.currentRevisionId;
        const allNotes = snapshot.businessRecords.reviewed_theme_note.filter(
          (note) => note.fields.revision_id === revisionId,
        );
        const datasetNotes = allNotes.filter((note) => note.fields.chapter_theme_id === null);
        const chapterNotes = allNotes.filter((note) =>
          typeof note.fields.chapter_theme_id === "string");
        const datasetDisclosures = model.disclosures.filter((disclosure) =>
          disclosure.id.startsWith("dataset-note:"));
        const presentedIds = datasetDisclosures.map((disclosure) =>
          disclosure.body.kind === "items"
            ? disclosure.body.items.find((item) => item.startsWith("Note ID: "))
            : null);

        expect(allNotes).toHaveLength(expectedTotalNotes);
        expect(datasetNotes).toHaveLength(expectedDatasetNotes);
        expect(datasetDisclosures).toHaveLength(expectedDatasetNotes);
        expect(chapterNotes).toHaveLength(
          profileId === "LUKE_1SAMUEL_V2" ? 23 : expectedTotalNotes - expectedDatasetNotes,
        );
        expect(new Set(presentedIds).size).toBe(expectedDatasetNotes);
        expect(presentedIds).toEqual(
          datasetNotes.map((note) => `Note ID: ${note.recordId}`).sort(),
        );

        for (const note of datasetNotes) {
          const disclosure = datasetDisclosures.find((item) =>
            item.id === `dataset-note:${note.recordId}`);
          expect(disclosure).toBeDefined();
          expect(disclosure!.body.kind).toBe("items");
          if (disclosure!.body.kind !== "items") throw new Error("Dataset Note disclosure is not items.");
          expect(disclosure!.body.items).toContain(`Note ID: ${note.recordId}`);
          expect(disclosure!.body.items).toContain(`Title: ${String(note.fields.title ?? "")}`);
          expect(disclosure!.body.items).toContain(`Content: ${String(note.fields.content ?? "")}`);
          expect(disclosure!.body.items).toContain(`Revision: ${revisionId}`);
          expect(disclosure!.body.items).toContain("Parent Scope: DATASET");
          expect(disclosure!.body.items).toContain(
            `display_order: ${String(note.fields.display_order ?? "")}`,
          );
          expect(disclosure!.body.items).toContain(`Note Type: ${String(note.fields.note_type ?? "")}`);
          expect(disclosure!.provenance).toMatchObject({
            authority: "REVIEWED",
            sourceId: snapshot.candidate.datasetId,
            revisionId,
            datasetId: snapshot.candidate.datasetId,
          });
        }

        const chapterDetailNoteIds = model.navigationItems.flatMap((item) =>
          item.detailSections
            .filter((section) => section.title === "Notes")
            .flatMap((section) =>
              section.body.kind === "items"
                ? section.body.items.map((item) => item.split(" | ", 1)[0])
                : []));
        expect(new Set(chapterDetailNoteIds).size).toBe(chapterDetailNoteIds.length);
        expect(chapterDetailNoteIds).not.toEqual(
          expect.arrayContaining(datasetNotes.map((note) => note.recordId)),
        );
      } finally {
        reader.dispose();
      }
    },
    60000,
  );

  it("rejects mismatched reviewed Dataset provenance", async () => {
    const reader = await readCandidate("LUKE_1SAMUEL_V2");
    try {
      const model = presentReviewedThemeChainV3(reader.read());
      expect(() => validateThemeChainPresentation({
        ...model,
        disclosures: model.disclosures.map((disclosure) => ({
          ...disclosure,
          provenance: {
            ...disclosure.provenance,
            datasetId: "dataset:wrong",
            sourceId: "dataset:wrong",
          },
        })),
      })).toThrowError(expect.objectContaining({
        code: "THEME_CHAIN_IDENTITY_CONFLICT",
      }));
    } finally {
      reader.dispose();
    }
  }, 60000);
});
