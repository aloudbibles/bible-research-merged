import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import kjvUrl from "../../../macos-build-assets/m2b1-b5-light/assets/brm-fingerprint-kjv.sqlite?url";
import kjvManifest from "../../../assets/fingerprint/kjv/brm-fingerprint-kjv.manifest.json";
import { createBrowserPassageFingerprintRuntime } from "../../../src/platform/browser/createBrowserPassageFingerprintRuntime.js";
import { nativeFingerprintAsset } from "../../../src/platform/browser/nativeFingerprintAssetsLight.js";
import { KJV_TO_JND_PROJECTION_ASSET } from "../../../src/platform/browser/kjvToJndProjectionAsset.js";
import type { FingerprintPassageQuery, FingerprintRevision } from "../../../src/core/fingerprint/FingerprintPersistence.js";
import { fingerprintFixture } from "../sqlite/fingerprintFixture.js";

const mocks = vi.hoisted(() => {
  const listRevisionsForPassage = vi.fn(async (_query: FingerprintPassageQuery): Promise<readonly FingerprintRevision[]> => []);
  const dispose = vi.fn(async () => {});
  return {
    listRevisionsForPassage,
    dispose,
    open: vi.fn(async (_options: { readonly databaseBytes: Uint8Array }) => ({ listRevisionsForPassage, dispose })),
    digest: vi.fn(async (value: Uint8Array): Promise<string> =>
      value.byteLength === KJV_TO_JND_PROJECTION_ASSET.byteLength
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

const kjvQuery = {
  workCode: "KJV",
  passage: { bookCode: "Gen", startChapter: 1, startVerse: 1, endChapter: 1, endVerse: 1 },
};
const cuvsQuery = { workCode: "CUVS", passage: kjvQuery.passage };
const kjvBytes = new Uint8Array(kjvManifest.byteLength);
const guideBytes = new Uint8Array(readFileSync(
  "assets\\fingerprint-projection\\kjv-to-jnd\\KJV-TO-JND-FINGERPRINT-PROJECTION-GUIDE-V1.json",
));
const fetchAsset = vi.fn(async (url: string) => ({
  ok: true,
  status: 200,
  arrayBuffer: async () => url === kjvUrl
    ? kjvBytes.buffer
    : guideBytes.buffer.slice(guideBytes.byteOffset, guideBytes.byteOffset + guideBytes.byteLength),
}));

beforeEach(() => {
  vi.clearAllMocks();
  fetchAsset.mockImplementation(async (url: string) => ({
    ok: true,
    status: 200,
    arrayBuffer: async () => url === kjvUrl
      ? kjvBytes.buffer
      : guideBytes.buffer.slice(guideBytes.byteOffset, guideBytes.byteOffset + guideBytes.byteLength),
  }));
  vi.stubGlobal("fetch", fetchAsset);
});
afterEach(() => vi.unstubAllGlobals());

describe("light Passage Fingerprint runtime", () => {
  it("loads only native KJV and exposes only Application read action", async () => {
    const runtime = createBrowserPassageFingerprintRuntime();
    expect(fetchAsset).not.toHaveBeenCalled();
    expect(Object.keys(runtime.capability)).toEqual(["getForPassage"]);
    const [first, second] = await Promise.all([
      runtime.capability.getForPassage(kjvQuery),
      runtime.capability.getForPassage(kjvQuery),
    ]);
    expect(first).toEqual({ ...kjvQuery, fingerprints: [] });
    expect(second).toEqual(first);
    expect(nativeFingerprintAsset("KJV")?.url).toBe(kjvUrl);
    expect(fetchAsset).toHaveBeenCalledExactlyOnceWith(kjvUrl);
    expect(mocks.open).toHaveBeenCalledTimes(1);
    expect(mocks.listRevisionsForPassage).toHaveBeenCalledWith(kjvQuery);
    await runtime.dispose();
  });

  it("returns CUVS as uncovered and never registers formal CUVS", async () => {
    const runtime = createBrowserPassageFingerprintRuntime();
    expect(nativeFingerprintAsset("CUVS")).toBeUndefined();
    expect(await runtime.capability.getForPassage(cuvsQuery)).toEqual({ ...cuvsQuery, fingerprints: [] });
    expect(fetchAsset).not.toHaveBeenCalled();
    expect(mocks.open).not.toHaveBeenCalled();
    await runtime.dispose();
  });

  it("registers exact native KJV and rejects lowercase work codes", () => {
    expect(nativeFingerprintAsset("KJV")?.url).toBe(kjvUrl);
    expect(nativeFingerprintAsset("kjv")).toBeUndefined();
  });

  it("keeps initialization failures explicit and permits retry", async () => {
    mocks.open.mockRejectedValueOnce(new Error("synthetic schema failure"));
    const runtime = createBrowserPassageFingerprintRuntime();
    await expect(runtime.capability.getForPassage(kjvQuery)).rejects.toThrow("synthetic schema failure");
    await expect(runtime.capability.getForPassage(kjvQuery)).resolves.toEqual({ ...kjvQuery, fingerprints: [] });
    await runtime.dispose();
  });

  it("rejects incorrect KJV asset length before repository construction", async () => {
    fetchAsset.mockResolvedValueOnce({
      ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(16),
    });
    const runtime = createBrowserPassageFingerprintRuntime();
    await expect(runtime.capability.getForPassage(kjvQuery)).rejects.toThrow("integrity");
    expect(mocks.open).not.toHaveBeenCalled();
    await runtime.dispose();
  });

  it("projects KJV to JND without loading CUVS native", async () => {
    const draft = fingerprintFixture("runtime-john-1");
    const revision: FingerprintRevision = {
      ...draft,
      revisionId: "runtime-john-1-revision",
      revisionNumber: 1,
      artifact: {
        artifactId: "runtime-john-1-artifact",
        passageId: "runtime-john-1-passage",
        artifactType: "PASSAGE_FINGERPRINT",
        artifactKey: "runtime-john-1",
        createdAt: draft.createdAt,
      },
      witness: { ...draft.witness, workCode: "KJV", witnessRefId: "runtime-john-1-witness" },
      passage: {
        ...draft.passage,
        bookCode: "John", startChapter: 1, startVerse: 1, endChapter: 1, endVerse: 51,
        canonicalLabel: "John.1.1-John.1.51",
      },
      steps: Array.from({ length: 5 }, (_, index) => ({
        ...draft.steps[index % draft.steps.length]!,
        stepId: `runtime-john-1-step-${index + 1}`,
        stepOrder: index + 1,
        stepLabel: `S0${index + 1}`,
        sourceRange: `John 1:${[1, 19, 29, 35, 43][index]}-${[18, 28, 34, 42, 51][index]}`,
      })),
    };
    mocks.listRevisionsForPassage.mockResolvedValue([revision]);
    const runtime = createBrowserPassageFingerprintRuntime();
    const result = await runtime.capability.getForPassage({
      workCode: "JND",
      passage: { bookCode: "John", startChapter: 1, startVerse: 1, endChapter: 1, endVerse: 52 },
    }, Array.from({ length: 52 }, (_, index) => index + 1));
    expect(result.workCode).toBe("KJV");
    expect("projection" in result).toBe(true);
    expect(fetchAsset).toHaveBeenCalledWith(kjvUrl);
    await runtime.dispose();
  });
});
