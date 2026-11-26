import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import assetUrl from "../../../assets/fingerprint/cuvs/brm-fingerprint-cuvs.sqlite?url";
import kjvUrl from "../../../assets/fingerprint/kjv/brm-fingerprint-kjv.sqlite?url";
import kjvManifest from "../../../assets/fingerprint/kjv/brm-fingerprint-kjv.manifest.json";
import { createBrowserPassageFingerprintRuntime } from "../../../src/platform/browser/createBrowserPassageFingerprintRuntime.js";
import { nativeFingerprintAsset } from "../../../src/platform/browser/nativeFingerprintAssets.js";
import { KJV_TO_JND_PROJECTION_ASSET } from "../../../src/platform/browser/kjvToJndProjectionAsset.js";
import type {
  FingerprintPassageQuery, FingerprintRevision,
} from "../../../src/core/fingerprint/FingerprintPersistence.js";
import { fingerprintFixture } from "../sqlite/fingerprintFixture.js";

const mocks = vi.hoisted(() => {
  const listRevisionsForPassage = vi.fn(async (
    _query: FingerprintPassageQuery,
  ): Promise<readonly FingerprintRevision[]> => []);
  const dispose = vi.fn(async () => {});
  return {
    listRevisionsForPassage, dispose,
    open: vi.fn(async (_options: { readonly databaseBytes: Uint8Array }) => ({ listRevisionsForPassage, dispose })),
    digest: vi.fn(async (value: Uint8Array): Promise<string> =>
      value.byteLength === 289927168
        ? "cfa51a982789f14477f7f35ff69951d32a6aae55b414015f9875ebf6be36627f"
        : value.byteLength === KJV_TO_JND_PROJECTION_ASSET.byteLength
          ? KJV_TO_JND_PROJECTION_ASSET.sha256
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
const johnOneRevision: FingerprintRevision = (() => {
  const draft = fingerprintFixture("runtime-john-1");
  const passageId = "runtime-john-1-passage";
  const ranges = [[1, 18], [19, 28], [29, 34], [35, 42], [43, 51]] as const;
  return {
    ...draft,
    revisionId: "runtime-john-1-revision",
    revisionNumber: 1,
    artifact: {
      artifactId: "runtime-john-1-artifact",
      passageId,
      artifactType: "PASSAGE_FINGERPRINT",
      artifactKey: "runtime-john-1",
      createdAt: draft.createdAt,
    },
    passage: {
      ...draft.passage,
      bookCode: "John",
      startChapter: 1,
      startVerse: 1,
      endChapter: 1,
      endVerse: 51,
      canonicalLabel: "John.1.1-John.1.51",
      passageId,
    },
    witness: {
      ...draft.witness,
      workCode: "KJV",
      witnessRefId: "runtime-john-1-witness",
      passageId,
    },
    vocabulary: {
      ...draft.vocabulary,
      snapshotId: "runtime-john-1-vocabulary",
      contentHash: "runtime-vocabulary-hash",
    },
    steps: ranges.map(([start, end], index) => ({
      ...draft.steps[index % draft.steps.length]!,
      stepId: `runtime-john-1-step-${index + 1}`,
      stepOrder: index + 1,
      stepLabel: `S0${index + 1}`,
      sourceRange: `John 1:${start}-${end}`,
    })),
  };
})();
const bytes = new Uint8Array(289927168);
const kjvBytes = new Uint8Array(kjvManifest.byteLength);
const guideBytes = new Uint8Array(readFileSync(
  "assets\\fingerprint-projection\\kjv-to-jnd\\KJV-TO-JND-FINGERPRINT-PROJECTION-GUIDE-V1.json",
));
const fetchAsset = vi.fn(async (url: string) => ({
  ok: true, status: 200, arrayBuffer: async () =>
    url === kjvUrl ? kjvBytes.buffer :
      url === KJV_TO_JND_PROJECTION_ASSET.url
        ? guideBytes.buffer.slice(guideBytes.byteOffset, guideBytes.byteOffset + guideBytes.byteLength)
        : bytes.buffer,
}));
beforeEach(() => {
  vi.clearAllMocks();
  fetchAsset.mockImplementation(async (url: string) => ({
    ok: true, status: 200, arrayBuffer: async () =>
      url === kjvUrl ? kjvBytes.buffer :
        url === KJV_TO_JND_PROJECTION_ASSET.url
          ? guideBytes.buffer.slice(guideBytes.byteOffset, guideBytes.byteOffset + guideBytes.byteLength)
          : bytes.buffer,
  }));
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

  it("returns reviewed John 1 Steps for JND and retains native KJV routing", async () => {
    mocks.listRevisionsForPassage.mockResolvedValue([johnOneRevision]);
    const runtime = createBrowserPassageFingerprintRuntime();
    const johnOne = {
      bookCode: "John", startChapter: 1, startVerse: 1, endChapter: 1, endVerse: 52,
    };
    const targetVerses = Array.from({ length: 52 }, (_, index) => index + 1);
    const result = await runtime.capability.getForPassage(
      { workCode: "JND", passage: johnOne }, targetVerses,
    );
    expect(result.workCode).toBe("KJV");
    expect("projection" in result).toBe(true);
    if (!("projection" in result)) throw new Error("Expected JND projection.");
    expect(result.projection.steps.map((step) => step.visibleTargetFragments)).toEqual([
      [{ startVerse: 1, endVerse: 18 }],
      [{ startVerse: 19, endVerse: 28 }],
      [{ startVerse: 29, endVerse: 34 }],
      [{ startVerse: 35, endVerse: 42 }],
      [{ startVerse: 43, endVerse: 51 }],
    ]);
    expect(result.fingerprints[0]?.revisions[0]?.steps.map((step) => step.stepLabel))
      .toEqual(["S01", "S02", "S03", "S04", "S05"]);
    expect(mocks.listRevisionsForPassage).toHaveBeenCalledWith({
      workCode: "KJV", passage: johnOne,
    });
    expect(fetchAsset).toHaveBeenCalledWith(KJV_TO_JND_PROJECTION_ASSET.url);
    expect(fetchAsset).toHaveBeenCalledWith(kjvUrl);
    const nativeKjv = await runtime.capability.getForPassage({ workCode: "KJV", passage: johnOne });
    expect(nativeKjv.fingerprints[0]?.revisions[0]?.witness.workCode).toBe("KJV");
    expect(nativeKjv.fingerprints[0]?.revisions[0]?.steps).toHaveLength(5);
    expect("projection" in nativeKjv).toBe(false);
    expect(await runtime.capability.getForPassage({ workCode: "OTHER", passage: johnOne }, [1]))
      .toEqual({ workCode: "OTHER", passage: johnOne, fingerprints: [] });
    await runtime.dispose();
  });

  it("keeps JND unprojected when the reviewed guide cannot be verified", async () => {
    mocks.digest.mockResolvedValueOnce("0".repeat(64));
    const runtime = createBrowserPassageFingerprintRuntime();
    await expect(runtime.capability.getForPassage(
      { ...query, workCode: "JND" }, [1, 2],
    )).rejects.toThrow("integrity verification failed");
    expect(mocks.open).not.toHaveBeenCalled();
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

  it("does not start a native KJV read after disposal during JND guide initialization", async () => {
    let finish!: () => void;
    const pending = new Promise<void>((resolve) => { finish = resolve; });
    fetchAsset.mockImplementationOnce(async () => {
      await pending;
      return {
        ok: true, status: 200,
        arrayBuffer: async () => guideBytes.buffer.slice(
          guideBytes.byteOffset, guideBytes.byteOffset + guideBytes.byteLength,
        ),
      };
    });
    const runtime = createBrowserPassageFingerprintRuntime();
    const read = runtime.capability.getForPassage({ ...query, workCode: "JND" }, [1]);
    const rejected = expect(read).rejects.toMatchObject({ kind: "disposed" });
    await runtime.dispose();
    finish();
    await rejected;
    expect(mocks.open).not.toHaveBeenCalled();
  });
});
