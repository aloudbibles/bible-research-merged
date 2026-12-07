import type { ReviewedThemeChainReader } from "../../application/reviewedThemeChain/ReviewedThemeChainReader.js";
import { ReviewedThemeChainError } from "../../core/reviewedThemeChain/ReviewedThemeChainErrors.js";
import { SqliteReviewedThemeChainReader } from "../sqlite/SqliteReviewedThemeChainReader.js";
import { reviewedThemeChainAssets } from "./reviewedThemeChainAssets.js";

export interface BrowserReviewedThemeChainRuntime {
  readonly reader: ReviewedThemeChainReader;
  dispose(): Promise<void>;
}

export function createBrowserReviewedThemeChainRuntime(): BrowserReviewedThemeChainRuntime {
  let disposed = false;
  let initialization: Promise<readonly SqliteReviewedThemeChainReader[]> | undefined;

  function assertOpen(): void {
    if (disposed) {
      throw new ReviewedThemeChainError(
        "THEME_CHAIN_INTEGRITY_CHECK_FAILED",
        "Reviewed Theme Chain runtime is disposed.",
      );
    }
  }

  async function openAsset(
    asset: (typeof reviewedThemeChainAssets)[number],
  ): Promise<SqliteReviewedThemeChainReader> {
    const manifestResponse = await fetch(asset.manifestUrl);
    if (!manifestResponse.ok) {
      throw new ReviewedThemeChainError(
        "THEME_CHAIN_MANIFEST_INVALID",
        `Manifest could not be loaded (HTTP ${manifestResponse.status}).`,
      );
    }
    let manifest: unknown;
    try {
      manifest = await manifestResponse.json();
    } catch (error) {
      throw new ReviewedThemeChainError(
        "THEME_CHAIN_MANIFEST_INVALID",
        "Manifest is not valid JSON.",
        { cause: error },
      );
    }

    const sqliteResponse = await fetch(asset.sqliteUrl);
    if (!sqliteResponse.ok) {
      throw new ReviewedThemeChainError(
        "THEME_CHAIN_ASSET_HASH_MISMATCH",
        `SQLite asset could not be loaded (HTTP ${sqliteResponse.status}).`,
      );
    }
    const databaseBytes = new Uint8Array(await sqliteResponse.arrayBuffer());
    return SqliteReviewedThemeChainReader.open({ manifest, databaseBytes });
  }

  function getInitialization(): Promise<readonly SqliteReviewedThemeChainReader[]> {
    if (!initialization) {
      initialization = Promise.all(reviewedThemeChainAssets.map(openAsset)).then(
        async (opened) => {
          const datasetIds = new Set<string>();
          for (const reader of opened) {
            const datasets = await reader.listDatasets();
            for (const dataset of datasets) {
              if (datasetIds.has(dataset.datasetId)) {
                throw new ReviewedThemeChainError(
                  "THEME_CHAIN_INTEGRITY_CHECK_FAILED",
                  `Duplicate Reviewed Theme Chain datasetId: ${dataset.datasetId}`,
                );
              }
              datasetIds.add(dataset.datasetId);
            }
          }
          return Object.freeze([...opened]);
        },
      ).catch((error: unknown) => {
        initialization = undefined;
        throw error;
      });
    }
    return initialization;
  }

  async function findReader(
    datasetId: string,
  ): Promise<SqliteReviewedThemeChainReader | null> {
    const opened = await getInitialization();
    for (const reader of opened) {
      const datasets = await reader.listDatasets();
      if (datasets.some((dataset) => dataset.datasetId === datasetId)) {
        return reader;
      }
    }
    return null;
  }

  const reader: ReviewedThemeChainReader = Object.freeze({
    async listDatasets() {
      assertOpen();
      const opened = await getInitialization();
      assertOpen();
      const datasets = [];
      for (const assetReader of opened) {
        datasets.push(...await assetReader.listDatasets());
      }
      return Object.freeze(datasets);
    },
    async loadOverview(datasetId: string) {
      assertOpen();
      const assetReader = await findReader(datasetId);
      assertOpen();
      return assetReader ? assetReader.loadOverview(datasetId) : null;
    },
    async loadChapter(datasetId: string, sequenceNo: number) {
      assertOpen();
      const assetReader = await findReader(datasetId);
      assertOpen();
      return assetReader ? assetReader.loadChapter(datasetId, sequenceNo) : null;
    },
    async listNotes(datasetId: string, chapterThemeId?: string) {
      assertOpen();
      const assetReader = await findReader(datasetId);
      assertOpen();
      return assetReader
        ? assetReader.listNotes(datasetId, chapterThemeId)
        : [];
    },
  });

  return Object.freeze({
    reader,
    async dispose() {
      disposed = true;
      if (initialization) {
        const opened = await initialization.catch(() => null);
        if (opened) {
          await Promise.all(opened.map((assetReader) => assetReader.dispose()));
        }
      }
    },
  });
}
