import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import assetUrl from "../../../assets/reviewed-theme-chain/mark-2kings-1-16/brm-reviewed-theme-chain.sqlite?url";
import manifestUrl from "../../../assets/reviewed-theme-chain/mark-2kings-1-16/brm-reviewed-theme-chain.manifest.json?url&no-inline";
import { createBrowserReviewedThemeChainRuntime } from "../../../src/platform/browser/createBrowserReviewedThemeChainRuntime.js";
import { reviewedThemeChainAsset } from "../../../src/platform/browser/reviewedThemeChainAssets.js";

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
  it("fetches manifest before SQLite bytes and opens only the isolated reader", async () => {
    const manifest = JSON.parse(await readFile(resolve("assets/reviewed-theme-chain/mark-2kings-1-16/brm-reviewed-theme-chain.manifest.json"), "utf8"));
    const sqliteBytes = new Uint8Array(await readFile(resolve("assets/reviewed-theme-chain/mark-2kings-1-16/brm-reviewed-theme-chain.sqlite")));
    const order: string[] = [];
    const fetchAsset = vi.fn(async (url: string) => {
      order.push(url);
      if (url === manifestUrl) return { ok: true, status: 200, json: async () => manifest };
      return { ok: true, status: 200, arrayBuffer: async () => sqliteBytes.buffer };
    });
    vi.stubGlobal("fetch", fetchAsset);
    const runtime = createBrowserReviewedThemeChainRuntime();
    expect(fetchAsset).not.toHaveBeenCalled();
    await runtime.reader.listDatasets();
    await runtime.reader.loadOverview("dataset:mark-2kings-1-16");
    expect(order).toEqual([manifestUrl, assetUrl]);
    expect(reviewedThemeChainAsset.manifestUrl).toBe(manifestUrl);
    expect(reviewedThemeChainAsset.sqliteUrl).toBe(assetUrl);
    expect(mocks.open).toHaveBeenCalledTimes(1);
    await runtime.dispose();
    expect(mocks.dispose).toHaveBeenCalledTimes(1);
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

  it("has no Excel parser or writer surface", async () => {
    const runtime = createBrowserReviewedThemeChainRuntime();
    expect(Object.keys(runtime.reader).sort()).toEqual(["listDatasets", "listNotes", "loadChapter", "loadOverview"]);
    expect(Object.keys(runtime.reader).some((key) => /^(save|create|update|delete|publish|import)/u.test(key))).toBe(false);
  });
});
