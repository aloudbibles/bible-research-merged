import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import assetUrl from "../../../assets/fingerprint/cuvs/brm-fingerprint-cuvs.sqlite?url";
import kjvUrl from "../../../assets/fingerprint/kjv/brm-fingerprint-kjv.sqlite?url";
import kjvManifest from "../../../assets/fingerprint/kjv/brm-fingerprint-kjv.manifest.json";
import { createBrowserPassageFingerprintRuntime } from "../../../src/platform/browser/createBrowserPassageFingerprintRuntime.js";
import { nativeFingerprintAsset } from "../../../src/platform/browser/nativeFingerprintAssets.js";

const mocks = vi.hoisted(() => {
  const listRevisionsForPassage = vi.fn(async () => []);
  const dispose = vi.fn(async () => {});
  return {
    listRevisionsForPassage, dispose,
    open: vi.fn(async (_options: { readonly databaseBytes: Uint8Array }) => ({ listRevisionsForPassage, dispose })),
    digest: vi.fn(async (value: Uint8Array): Promise<string> => value.byteLength === 289927168
      ? "cfa51a982789f14477f7f35ff69951d32a6aae55b414015f9875ebf6be36627f"
      : kjvManifest.sha256),
  };
});
vi.mock("../../../src/platform/sqlite/SqliteFingerprintRepository.js", () => ({
  SqliteFingerprintRepository: { open: mocks.open },
}));
vi.mock("../../../src/platform/crypto/WebCryptoSha256Provider.js", () => ({
  WebCryptoSha256Provider: class { digest = mocks.digest; },
}));
const query = {
  workCode: "CUVS",
  passage: { bookCode: "Gen", startChapter: 1, startVerse: 1, endChapter: 1, endVerse: 1 },
};
const bytes = new Uint8Array(289927168);
const kjvBytes = new Uint8Array(kjvManifest.byteLength);
const fetchAsset = vi.fn(async (url: string) => ({
  ok: true, status: 200, arrayBuffer: async () =>
    url === kjvUrl ? kjvBytes.buffer : bytes.buffer,
}));
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", fetchAsset);
});
afterEach(() => vi.unstubAllGlobals());

describe("lazy browser Passage Fingerprint runtime", () => {
  it("loads the Vite asset once, shares initialization and exposes only the Application read action", async () => {
    const runtime = createBrowserPassageFingerprintRuntime();
    expect(fetchAsset).not.toHaveBeenCalled();
    expect(Object.keys(runtime.capability)).toEqual(["getForPassage"]);
    expect(Object.isFrozen(runtime.capability)).toBe(true);
    const [first, second] = await Promise.all([
      runtime.capability.getForPassage(query), runtime.capability.getForPassage(query),
    ]);
    expect(first).toEqual({ ...query, fingerprints: [] });
    expect(second).toEqual(first);
    expect(Object.isFrozen(first)).toBe(true);
    expect(fetchAsset).toHaveBeenCalledExactlyOnceWith(assetUrl);
    expect(mocks.open).toHaveBeenCalledTimes(1);
    const supplied = mocks.open.mock.calls[0]![0].databaseBytes;
    expect(supplied.buffer === bytes.buffer && supplied.byteLength === bytes.byteLength).toBe(true);
    expect(mocks.listRevisionsForPassage).toHaveBeenCalledTimes(2);
    expect(mocks.listRevisionsForPassage).toHaveBeenCalledWith(query);
    await runtime.dispose();
    expect(mocks.dispose).toHaveBeenCalledTimes(1);
    await expect(runtime.capability.getForPassage(query)).rejects.toMatchObject({ kind: "disposed" });
  });

  it("keeps initialization failures explicit and permits a fresh explicit retry", async () => {
    mocks.open.mockRejectedValueOnce(new Error("synthetic schema failure"));
    const runtime = createBrowserPassageFingerprintRuntime();
    await expect(runtime.capability.getForPassage(query)).rejects.toThrow("synthetic schema failure");
    expect(mocks.listRevisionsForPassage).not.toHaveBeenCalled();
    expect(await runtime.capability.getForPassage(query)).toEqual({ ...query, fingerprints: [] });
    expect(fetchAsset).toHaveBeenCalledTimes(2);
    await runtime.dispose();
  });

  it("does not turn network/HTTP failures into empty success", async () => {
    fetchAsset.mockRejectedValueOnce(new Error("network unavailable"));
    const runtime = createBrowserPassageFingerprintRuntime();
    await expect(runtime.capability.getForPassage(query)).rejects.toThrow("network unavailable");
    fetchAsset.mockResolvedValueOnce({ ok: false, status: 404, arrayBuffer: async () => bytes.buffer });
    await expect(runtime.capability.getForPassage(query)).rejects.toThrow("HTTP 404");
    expect(mocks.open).not.toHaveBeenCalled();
    await runtime.dispose();
  });

  it.each(["length", "hash"])("rejects incorrect asset %s before repository construction", async (kind) => {
    if (kind === "length") fetchAsset.mockResolvedValueOnce({
      ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(16),
    });
    else mocks.digest.mockResolvedValueOnce("0".repeat(64));
    const runtime = createBrowserPassageFingerprintRuntime();
    await expect(runtime.capability.getForPassage(query)).rejects.toThrow("integrity");
    expect(mocks.open).not.toHaveBeenCalled();
    await runtime.dispose();
  });

  it("selects exact native CUVS and KJV assets without loading a projection guide", async () => {
    const runtime = createBrowserPassageFingerprintRuntime();
    await expect(runtime.capability.getForPassage({
      ...query, passage: { ...query.passage, startVerse: 0 },
    })).rejects.toMatchObject({ kind: "validation" });
    expect(fetchAsset).not.toHaveBeenCalled();
    expect(nativeFingerprintAsset("CUVS")?.url).toBe(assetUrl);
    expect(nativeFingerprintAsset("KJV")?.url).toBe(kjvUrl);
    expect(nativeFingerprintAsset("kjv")).toBeUndefined();
    expect(await runtime.capability.getForPassage({ ...query, workCode: "KJV" }, [1]))
      .toEqual({ ...query, workCode: "KJV", fingerprints: [] });
    expect(mocks.listRevisionsForPassage).toHaveBeenCalledWith({
      workCode: "KJV", passage: query.passage,
    });
    expect(fetchAsset).toHaveBeenCalledExactlyOnceWith(kjvUrl);
    expect(await runtime.capability.getForPassage(query))
      .toEqual({ ...query, fingerprints: [] });
    expect(fetchAsset).toHaveBeenCalledWith(assetUrl);
    expect(await runtime.capability.getForPassage({ ...query, workCode: "cuvs" }))
      .toEqual({ ...query, workCode: "cuvs", fingerprints: [] });
    expect(fetchAsset).toHaveBeenCalledTimes(2);
    expect(mocks.listRevisionsForPassage).toHaveBeenCalledTimes(2);
    await runtime.dispose();
  });

  it("fails closed on missing native KJV bytes without losing native CUVS reads", async () => {
    fetchAsset.mockImplementation(async (url: string) => ({
      ok: url !== kjvUrl, status: 404, arrayBuffer: async () => bytes.buffer,
    }));
    const runtime = createBrowserPassageFingerprintRuntime();
    await expect(runtime.capability.getForPassage({ ...query, workCode: "KJV" }, [1]))
      .rejects.toThrow("HTTP 404");
    expect((await runtime.capability.getForPassage(query)).workCode).toBe("CUVS");
    await runtime.dispose();
  });

  it("disposes an initialization still in flight without allowing a late read", async () => {
    let finish!: () => void;
    const pending = new Promise<void>((resolve) => { finish = resolve; });
    fetchAsset.mockImplementationOnce(async () => {
      await pending;
      return { ok: true, status: 200, arrayBuffer: async () => bytes.buffer };
    });
    const runtime = createBrowserPassageFingerprintRuntime();
    const read = runtime.capability.getForPassage(query);
    const rejected = expect(read).rejects.toMatchObject({ kind: "disposed" });
    const disposing = runtime.dispose();
    finish();
    await Promise.all([disposing, rejected]);
    expect(mocks.dispose).toHaveBeenCalledTimes(1);
    expect(mocks.listRevisionsForPassage).not.toHaveBeenCalled();
  });
});
