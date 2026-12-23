import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import assetUrl from "../../../assets/reviewed-theme-chain/mark-2kings-1-16/brm-reviewed-theme-chain.sqlite?url";
import manifestUrl from "../../../assets/reviewed-theme-chain/mark-2kings-1-16/brm-reviewed-theme-chain.manifest.json?url&no-inline";
import lukeAssetUrl from "../../../assets/reviewed-theme-chain/luke-1samuel-1-21/brm-reviewed-theme-chain.sqlite?url";
import lukeManifestUrl from "../../../assets/reviewed-theme-chain/luke-1samuel-1-21/brm-reviewed-theme-chain.manifest.json?url&no-inline";
import { createBrowserReviewedThemeChainRuntime } from "../../../src/platform/browser/createBrowserReviewedThemeChainRuntime.js";
import { reviewedThemeChainAsset } from "../../../src/platform/browser/reviewedThemeChainAssets.js";
import { ReviewedThemeChainError } from "../../../src/core/reviewedThemeChain/ReviewedThemeChainErrors.js";

const mocks = vi.hoisted(() => ({
  open: vi.fn(),
  listDatasets: vi.fn(async () => []),
  loadOverview: vi.fn(async () => null),
  loadChapter: vi.fn(async () => null),
  listNotes: vi.fn(async () => []),
  dispose: vi.fn(async () => {}),
}));

vi.mock("../../../src/platform/sqlite/SqliteReviewedThemeChainReader.js", () => ({
  SqliteReviewedThemeChainReader: {
    open: mocks.open,
  },
}));

beforeEach(async () => {
  vi.clearAllMocks();
  mocks.open.mockResolvedValue({
    listDatasets: mocks.listDatasets,
    loadOverview: mocks.loadOverview,
    loadChapter: mocks.loadChapter,
    listNotes: mocks.listNotes,
    dispose: mocks.dispose,
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("browser Reviewed Theme Chain runtime", () => {
  it("fetches every registered manifest before SQLite bytes and opens isolated readers", async () => {
    const manifest = JSON.parse(await readFile(resolve("assets/reviewed-theme-chain/mark-2kings-1-16/brm-reviewed-theme-chain.manifest.json"), "utf8"));
    const sqliteBytes = new Uint8Array(await readFile(resolve("assets/reviewed-theme-chain/mark-2kings-1-16/brm-reviewed-theme-chain.sqlite")));
    const lukeManifest = JSON.parse(await readFile(resolve("assets/reviewed-theme-chain/luke-1samuel-1-21/brm-reviewed-theme-chain.manifest.json"), "utf8"));
    const lukeSqliteBytes = new Uint8Array(await readFile(resolve("assets/reviewed-theme-chain/luke-1samuel-1-21/brm-reviewed-theme-chain.sqlite")));
    const order: string[] = [];
    const fetchAsset = vi.fn(async (url: string) => {
      order.push(url);
      if (url === manifestUrl) return { ok: true, status: 200, json: async () => manifest };
      if (url === lukeManifestUrl) return { ok: true, status: 200, json: async () => lukeManifest };
      if (url === assetUrl) return { ok: true, status: 200, arrayBuffer: async () => sqliteBytes.buffer };
      if (url === lukeAssetUrl) return { ok: true, status: 200, arrayBuffer: async () => lukeSqliteBytes.buffer };
      return { ok: false, status: 404, json: async () => ({}), arrayBuffer: async () => new ArrayBuffer(0) };
    });
    vi.stubGlobal("fetch", fetchAsset);
    const runtime = createBrowserReviewedThemeChainRuntime();
    expect(fetchAsset).not.toHaveBeenCalled();
    await runtime.reader.listDatasets();
    await runtime.reader.loadOverview("dataset:mark-2kings-1-16");
    expect(order).toEqual(expect.arrayContaining([manifestUrl, lukeManifestUrl, assetUrl, lukeAssetUrl]));
    expect(reviewedThemeChainAsset.manifestUrl).toBe(manifestUrl);
    expect(reviewedThemeChainAsset.sqliteUrl).toBe(assetUrl);
    expect(mocks.open).toHaveBeenCalledTimes(2);
    await runtime.dispose();
    expect(mocks.dispose).toHaveBeenCalledTimes(2);
  });

  it("does not turn HTTP or JSON manifest failures into empty success", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => ({
      ok: false,
      status: url === manifestUrl ? 404 : 503,
      json: async () => ({}),
      arrayBuffer: async () => new ArrayBuffer(0),
    })));
    const runtime = createBrowserReviewedThemeChainRuntime();
    await expect(runtime.reader.listDatasets()).rejects.toMatchObject({ code: "THEME_CHAIN_MANIFEST_INVALID" });
    await runtime.dispose();
  });

  it("aggregates two datasets and routes overview and chapter reads by datasetId", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      if (url.includes("manifest")) {
        const datasetCode = url.includes("luke-1samuel") ? "LUKE_1SAMUEL_01_21" : "MARK_2KINGS_01_16";
        return { ok: true, status: 200, json: async () => ({ datasetCode }) };
      }
      return { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(1) };
    }));
    const markOverview = { dataset: { datasetId: "dataset:mark-2kings-1-16" } };
    const lukeOverview = { dataset: { datasetId: "dataset:luke-1samuel-1-21" } };
    mocks.open.mockImplementation(async (options: { manifest: { datasetCode: string } }) =>
      options.manifest.datasetCode === "MARK_2KINGS_01_16"
        ? {
            listDatasets: vi.fn(async () => [{
              datasetId: "dataset:mark-2kings-1-16",
              datasetCode: "MARK_2KINGS_01_16",
              title: "Mark / 2 Kings",
              currentRevision: { revisionId: "revision:mark-2kings-1-16:3" },
            }]),
            loadOverview: vi.fn(async (datasetId: string) => datasetId === "dataset:mark-2kings-1-16" ? markOverview : null),
            loadChapter: vi.fn(async (datasetId: string, sequenceNo: number) => datasetId === "dataset:mark-2kings-1-16" ? { sequenceNo } : null),
            listNotes: vi.fn(async () => []),
            dispose: vi.fn(async () => {}),
          }
        : {
            listDatasets: vi.fn(async () => [{
              datasetId: "dataset:luke-1samuel-1-21",
              datasetCode: "LUKE_1SAMUEL_01_21",
              title: "Luke / 1 Samuel",
              currentRevision: { revisionId: "revision:luke-1samuel-1-21:1" },
            }]),
            loadOverview: vi.fn(async (datasetId: string) => datasetId === "dataset:luke-1samuel-1-21" ? lukeOverview : null),
            loadChapter: vi.fn(async (datasetId: string, sequenceNo: number) => datasetId === "dataset:luke-1samuel-1-21" ? { sequenceNo } : null),
            listNotes: vi.fn(async () => []),
            dispose: vi.fn(async () => {}),
          },
    );

    const runtime = createBrowserReviewedThemeChainRuntime();
    const datasets = await runtime.reader.listDatasets();
    expect(datasets.map((dataset) => dataset.datasetId)).toEqual([
      "dataset:mark-2kings-1-16",
      "dataset:luke-1samuel-1-21",
    ]);
    expect(await runtime.reader.loadOverview("dataset:luke-1samuel-1-21")).toBe(lukeOverview);
    expect(await runtime.reader.loadChapter("dataset:mark-2kings-1-16", 5)).toMatchObject({ sequenceNo: 5 });
    await runtime.dispose();
  });

  it("fails startup when datasetIds collide across assets", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) =>
      url.includes("manifest")
        ? { ok: true, status: 200, json: async () => ({ datasetCode: "COLLISION" }) }
        : { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(1) },
    ));
    mocks.open.mockResolvedValue({
      listDatasets: vi.fn(async () => [{
        datasetId: "dataset:duplicate",
        datasetCode: "DUPLICATE",
        title: "Duplicate",
        currentRevision: { revisionId: "revision:duplicate:1" },
      }]),
      loadOverview: vi.fn(async () => null),
      loadChapter: vi.fn(async () => null),
      listNotes: vi.fn(async () => []),
      dispose: vi.fn(async () => {}),
    });
    const runtime = createBrowserReviewedThemeChainRuntime();
    await expect(runtime.reader.listDatasets()).rejects.toMatchObject({
      code: "THEME_CHAIN_INTEGRITY_CHECK_FAILED",
    });
    await runtime.dispose();
  });

  it("disposes the first reader when a later asset fails to open", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) =>
      url.includes("manifest")
        ? { ok: true, status: 200, json: async () => ({ datasetCode: "TEST" }) }
        : { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(1) },
    ));
    const disposeFirst = vi.fn(async () => {});
    mocks.open
      .mockResolvedValueOnce({
        listDatasets: vi.fn(async () => [{
          datasetId: "dataset:first",
          datasetCode: "FIRST",
          title: "First",
          currentRevision: { revisionId: "revision:first:1" },
        }]),
        loadOverview: vi.fn(async () => null),
        loadChapter: vi.fn(async () => null),
        listNotes: vi.fn(async () => []),
        dispose: disposeFirst,
      })
      .mockRejectedValueOnce(new ReviewedThemeChainError(
        "THEME_CHAIN_MANIFEST_INVALID",
        "Second asset failed.",
      ));
    const runtime = createBrowserReviewedThemeChainRuntime();
    await expect(runtime.reader.listDatasets()).rejects.toMatchObject({
      code: "THEME_CHAIN_MANIFEST_INVALID",
    });
    expect(disposeFirst).toHaveBeenCalledTimes(1);
  });

  it("lists datasets once during initialization and routes directly through the dataset map", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) =>
      url.includes("manifest")
        ? { ok: true, status: 200, json: async () => ({ datasetCode: "TEST" }) }
        : { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(1) },
    ));
    const listDatasets = vi.fn(async () => [{
      datasetId: "dataset:test",
      datasetCode: "TEST",
      title: "Test",
      currentRevision: { revisionId: "revision:test:1" },
    }]);
    const loadOverview = vi.fn(async (datasetId: string) =>
      datasetId === "dataset:test" ? { dataset: { datasetId: "dataset:test" } } : null,
    );
    const loadChapter = vi.fn(async (datasetId: string, sequenceNo: number) =>
      datasetId === "dataset:test" ? { sequenceNo } : null,
    );
    mocks.open
      .mockResolvedValueOnce({
        listDatasets: vi.fn(async () => [{
          datasetId: "dataset:test-a",
          datasetCode: "TEST_A",
          title: "Test A",
          currentRevision: { revisionId: "revision:test-a:1" },
        }]),
        loadOverview: vi.fn(async (datasetId: string) =>
          datasetId === "dataset:test-a" ? { dataset: { datasetId: "dataset:test-a" } } : null,
        ),
        loadChapter,
        listNotes: vi.fn(async () => []),
        dispose: vi.fn(async () => {}),
      })
      .mockResolvedValueOnce({
        listDatasets: vi.fn(async () => [{
          datasetId: "dataset:test-b",
          datasetCode: "TEST_B",
          title: "Test B",
          currentRevision: { revisionId: "revision:test-b:1" },
        }]),
        loadOverview: vi.fn(async (datasetId: string) =>
          datasetId === "dataset:test-b" ? { dataset: { datasetId: "dataset:test-b" } } : null,
        ),
        loadChapter,
        listNotes: vi.fn(async () => []),
        dispose: vi.fn(async () => {}),
      });
    const runtime = createBrowserReviewedThemeChainRuntime();
    await runtime.reader.listDatasets();
    await runtime.reader.loadOverview("dataset:test-a");
    await runtime.reader.loadOverview("dataset:test-a");
    await runtime.reader.loadChapter("dataset:test-a", 1);
    await runtime.reader.loadChapter("dataset:test-b", 2);
  });

  it("has no Excel parser or writer surface", async () => {
    const runtime = createBrowserReviewedThemeChainRuntime();
    expect(Object.keys(runtime.reader).sort()).toEqual(["listDatasets", "listNotes", "loadChapter", "loadOverview"]);
    expect(Object.keys(runtime.reader).some((key) => /^(save|create|update|delete|publish|import)/u.test(key))).toBe(false);
  });
});
