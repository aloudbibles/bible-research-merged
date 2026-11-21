import type { ReviewedThemeChainReader } from "../../application/reviewedThemeChain/ReviewedThemeChainReader.js";
import { ReviewedThemeChainError } from "../../core/reviewedThemeChain/ReviewedThemeChainErrors.js";
import { SqliteReviewedThemeChainReader } from "../sqlite/SqliteReviewedThemeChainReader.js";
import { reviewedThemeChainAsset } from "./reviewedThemeChainAssets.js";

export interface BrowserReviewedThemeChainRuntime {
  readonly reader: ReviewedThemeChainReader;
  dispose(): Promise<void>;
}

export function createBrowserReviewedThemeChainRuntime(): BrowserReviewedThemeChainRuntime {
  let disposed = false;
  let initialization: Promise<SqliteReviewedThemeChainReader> | undefined;

  function assertOpen(): void {
    if (disposed) {
      throw new ReviewedThemeChainError("THEME_CHAIN_INTEGRITY_CHECK_FAILED", "Reviewed Theme Chain runtime is disposed.");
    }
  }

  async function openAsset(): Promise<SqliteReviewedThemeChainReader> {
    const manifestResponse = await fetch(reviewedThemeChainAsset.manifestUrl);
    if (!manifestResponse.ok) {
      throw new ReviewedThemeChainError("THEME_CHAIN_MANIFEST_INVALID", `Manifest could not be loaded (HTTP ${manifestResponse.status}).`);
    }
    let manifest: unknown;
    try {
      manifest = await manifestResponse.json();
    } catch (error) {
      throw new ReviewedThemeChainError("THEME_CHAIN_MANIFEST_INVALID", "Manifest is not valid JSON.", { cause: error });
    }

    const sqliteResponse = await fetch(reviewedThemeChainAsset.sqliteUrl);
    if (!sqliteResponse.ok) {
      throw new ReviewedThemeChainError("THEME_CHAIN_ASSET_HASH_MISMATCH", `SQLite asset could not be loaded (HTTP ${sqliteResponse.status}).`);
    }
    const databaseBytes = new Uint8Array(await sqliteResponse.arrayBuffer());
    return SqliteReviewedThemeChainReader.open({ manifest, databaseBytes });
  }

  function getInitialization(): Promise<SqliteReviewedThemeChainReader> {
    if (!initialization) {
      initialization = openAsset().catch((error: unknown) => {
        initialization = undefined;
        throw error;
      });
    }
    return initialization;
  }

  const reader: ReviewedThemeChainReader = Object.freeze({
    async listDatasets() {
      assertOpen();
      const opened = await getInitialization();
      assertOpen();
      return opened.listDatasets();
    },
    async loadOverview(datasetId: string) {
      assertOpen();
      const opened = await getInitialization();
      assertOpen();
      return opened.loadOverview(datasetId);
    },
    async loadChapter(datasetId: string, sequenceNo: number) {
      assertOpen();
      const opened = await getInitialization();
      assertOpen();
      return opened.loadChapter(datasetId, sequenceNo);
    },
    async listNotes(datasetId: string, chapterThemeId?: string) {
      assertOpen();
      const opened = await getInitialization();
      assertOpen();
      return opened.listNotes(datasetId, chapterThemeId);
    },
  });

  return Object.freeze({
    reader,
    async dispose() {
      disposed = true;
      if (initialization) {
        await (await initialization).dispose();
      }
    },
  });
}
