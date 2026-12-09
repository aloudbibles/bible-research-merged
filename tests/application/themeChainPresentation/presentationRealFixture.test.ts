/// <reference types="node" />
// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { presentReviewedThemeChain } from "../../../src/application/themeChainPresentation/index.js";
import { SharedThemeChainResearchView } from "../../../src/features/themeChainPresentation/index.js";
import { SqliteReviewedThemeChainReader } from "../../../src/platform/sqlite/SqliteReviewedThemeChainReader.js";

const root = process.cwd();
const databasePath = resolve(
  root,
  "assets/reviewed-theme-chain/mark-2kings-1-16/brm-reviewed-theme-chain.sqlite",
);
const manifestPath = resolve(
  root,
  "assets/reviewed-theme-chain/mark-2kings-1-16/brm-reviewed-theme-chain.manifest.json",
);
const wasmPath = resolve(root, "node_modules/sql.js/dist/sql-wasm.wasm");

afterEach(cleanup);

async function sha256(path: string): Promise<string> {
  const bytes = await readFile(path);
  return createHash("sha256").update(bytes).digest("hex");
}

describe("Theme Chain Presentation real Reviewed fixture", () => {
  it("maps read-only Revision 3 data through the pure adapter without changing the asset", async () => {
    const assetHashBefore = await sha256(databasePath);
    const manifest = JSON.parse(await readFile(manifestPath, "utf8")) as unknown;
    const databaseBytes = new Uint8Array(await readFile(databasePath));
    const wasmBinary = new Uint8Array(await readFile(wasmPath));
    const reader = await SqliteReviewedThemeChainReader.open({
      manifest,
      databaseBytes,
      wasmBinary,
    });

    try {
      const [dataset] = await reader.listDatasets();
      expect(dataset).toBeDefined();
      const overview = await reader.loadOverview(dataset!.datasetId);
      expect(overview).not.toBeNull();
      const chapters = [];
      for (const chapter of overview!.chapters) {
        const detail = await reader.loadChapter(dataset!.datasetId, chapter.sequenceNo);
        if (detail) chapters.push(detail);
      }
      const notes = await reader.listNotes(dataset!.datasetId);
      const input = {
        overview: overview!,
        chapterDetailsRevisionId: overview!.dataset.currentRevision.revisionId,
        chapters,
        notes,
      };
      const inputSnapshot = JSON.stringify(input);
      const model = presentReviewedThemeChain(input);

      expect(model.identity).toMatchObject({
        sourceId: dataset!.datasetId,
        revisionId: dataset!.currentRevision.revisionId,
        datasetId: dataset!.datasetId,
      });
      expect(model.navigationItems).toHaveLength(overview!.chapters.length);
      expect(model.navigationItems.map((item) => item.order)).toEqual(
        overview!.chapters.map((item) => item.sequenceNo),
      );
      expect(model.navigationItems.reduce((count, item) => count + item.steps.length, 0)).toBeGreaterThan(0);
      expect(model.navigationItems.flatMap((item) => item.steps).every(
        (step) => step.provenance.authority === "REVIEWED",
      )).toBe(true);
      expect(model.disclosures.every((disclosure) => !disclosure.defaultOpen)).toBe(true);
      expect(JSON.stringify(input)).toBe(inputSnapshot);

      const firstNavigation = model.navigationItems[0];
      if (!firstNavigation) throw new Error("The real Reviewed fixture has no navigation items.");
      render(createElement(SharedThemeChainResearchView, {
        state: { kind: "ready", model },
        selectedNavigationItemId: firstNavigation.id,
        selectedStepId: firstNavigation.steps[0]?.id ?? null,
      }));
      expect(screen.getByRole("heading", { name: model.summary.title })).toBeVisible();
      expect(screen.getByRole("region", { name: "Theme Chain steps" })).toBeVisible();
    } finally {
      await reader.dispose();
    }

    expect(await sha256(databasePath)).toBe(assetHashBefore);
  });
});
