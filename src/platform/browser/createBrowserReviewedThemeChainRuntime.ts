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
  let initialization:
    | Promise<{
        readonly readers: readonly SqliteReviewedThemeChainReader[];
        readonly datasets: readonly import("../../core/reviewedThemeChain/ReviewedThemeChainTypes.js").ReviewedThemeDatasetSummary[];
        readonly readersByDatasetId: ReadonlyMap<string, SqliteReviewedThemeChainReader>;
      }>
    | undefined;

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

  async function disposeReaders(
    readers: readonly SqliteReviewedThemeChainReader[],
  ): Promise<void> {
    await Promise.allSettled(readers.map((reader) => reader.dispose()));
  }

  function getInitialization() {
    if (!initialization) {
      initialization = (async () => {
        const opened: SqliteReviewedThemeChainReader[] = [];
        const readersByDatasetId = new Map<string, SqliteReviewedThemeChainReader>();
        const datasets: import("../../core/reviewedThemeChain/ReviewedThemeChainTypes.js").ReviewedThemeDatasetSummary[] = [];
        try {
          for (const asset of reviewedThemeChainAssets) {
            const reader = await openAsset(asset);
            opened.push(reader);
            const assetDatasets = await reader.listDatasets();
            for (const dataset of assetDatasets) {
              if (readersByDatasetId.has(dataset.datasetId)) {
                throw new ReviewedThemeChainError(
                  "THEME_CHAIN_INTEGRITY_CHECK_FAILED",
                  `Duplicate Reviewed Theme Chain datasetId: ${dataset.datasetId}`,
                );
              }
              readersByDatasetId.set(dataset.datasetId, reader);
              datasets.push(dataset);
            }
          }
          return Object.freeze({
            readers: Object.freeze([...opened]),
            datasets: Object.freeze([...datasets]),
            readersByDatasetId: new Map(readersByDatasetId),
          });
        } catch (error) {
          await disposeReaders(opened);
          throw error;
        }
      })().catch((error: unknown) => {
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
      return opened.datasets;
    },
    async loadOverview(datasetId: string) {
      assertOpen();
      const opened = await getInitialization();
      const assetReader = opened.readersByDatasetId.get(datasetId) ?? null;
      assertOpen();
      return assetReader ? assetReader.loadOverview(datasetId) : null;
    },
    async loadChapter(datasetId: string, sequenceNo: number) {
      assertOpen();
      const opened = await getInitialization();
      const assetReader = opened.readersByDatasetId.get(datasetId) ?? null;
      assertOpen();
      return assetReader ? assetReader.loadChapter(datasetId, sequenceNo) : null;
    },
    async listNotes(datasetId: string, chapterThemeId?: string) {
      assertOpen();
      const opened = await getInitialization();
      const assetReader = opened.readersByDatasetId.get(datasetId) ?? null;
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
          await disposeReaders(opened.readers);
        }
      }
    },
  });
}
