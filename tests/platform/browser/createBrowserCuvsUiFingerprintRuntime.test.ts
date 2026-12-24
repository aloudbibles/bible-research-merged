import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import type {
  FingerprintPassageQuery,
  FingerprintRevision,
} from "../../../src/core/fingerprint/FingerprintPersistence.js";

const mocks = vi.hoisted(() => {
  const listRevisionsForPassage = vi.fn(async (
    _query: FingerprintPassageQuery,
  ): Promise<readonly FingerprintRevision[]> => []);
  const readerDispose = vi.fn(async () => {});
  const nativeDispose = vi.fn(async () => {});
  const nativeGet = vi.fn(async (input: FingerprintPassageQuery) => ({
    ...input,
    fingerprints: Object.freeze([]),
  }));
  return {
    listRevisionsForPassage,
    readerDispose,
    nativeDispose,
    nativeGet,
    open: vi.fn(async (_options: { readonly databaseBytes: Uint8Array }) => ({
      listRevisionsForPassage,
      dispose: readerDispose,
    })),
  };
});

vi.mock("../../../src/platform/sqlite/CuvsUiFingerprintReader.js", () => ({
  CuvsUiFingerprintReader: { open: mocks.open },
}));
vi.mock("../../../src/platform/crypto/WebCryptoSha256Provider.js", () => ({
  WebCryptoSha256Provider: class {
    async digest(_value: Uint8Array) {
      return "29698e86d86fc23ea3da722c235d4b8ea92b0a9e1b8739db87420411f28b9d15";
    }
  },
}));
vi.mock("../../../src/platform/browser/createBrowserPassageFingerprintRuntime.js", () => ({
  createBrowserPassageFingerprintRuntime: () => ({
    capability: {
      getForPassage: mocks.nativeGet,
    },
    dispose: mocks.nativeDispose,
  }),
}));

import { createBrowserCuvsUiFingerprintRuntime } from "../../../src/platform/browser/createBrowserCuvsUiFingerprintRuntime.js";

const cuvsQuery: FingerprintPassageQuery = {
  workCode: "CUVS",
  passage: {
    bookCode: "Gen",
    startChapter: 1,
    startVerse: 1,
    endChapter: 1,
    endVerse: 31,
  },
};

function candidateOptions() {
  return {
    candidateUrl: "/candidate.sqlite",
    byteLength: 17506304,
    sha256: "29698e86d86fc23ea3da722c235d4b8ea92b0a9e1b8739db87420411f28b9d15",
    applicationId: 1112692041,
    userVersion: 1,
    contract: "BRM_CUVS_FINGERPRINT_UI_V1",
    counts: Object.freeze({ ui_passage: 1189 }),
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});
afterEach(() => vi.unstubAllGlobals());

describe("browser CUVS UI candidate Fingerprint runtime", () => {
  it("shares one concurrent initialization and allows independent concurrent reads", async () => {
    const bytes = new Uint8Array(17506304);
    vi.stubGlobal("fetch", vi.fn(async () => ({
      ok: true,
      status: 200,
      arrayBuffer: async () => bytes.buffer,
    })));
    const runtime = createBrowserCuvsUiFingerprintRuntime(candidateOptions());
    const first = runtime.capability.getForPassage({
      ...cuvsQuery,
      passage: { ...cuvsQuery.passage, endVerse: 1 },
    });
    const second = runtime.capability.getForPassage(cuvsQuery);
    await expect(first).resolves.toMatchObject({ workCode: "CUVS" });
    await expect(second).resolves.toMatchObject({ workCode: "CUVS" });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(mocks.open).toHaveBeenCalledTimes(1);
    await runtime.dispose();
  });

  it("does not continue a request after disposal and repeated dispose is safe", async () => {
    let finish!: () => void;
    const pending = new Promise<void>((resolve) => { finish = resolve; });
    vi.stubGlobal("fetch", vi.fn(async () => {
      await pending;
      return {
        ok: true,
        status: 200,
        arrayBuffer: async () => new ArrayBuffer(17506304),
      };
    }));
    const runtime = createBrowserCuvsUiFingerprintRuntime(candidateOptions());
    const read = runtime.capability.getForPassage(cuvsQuery);
    const rejected = expect(read).rejects.toThrow("disposal");
    const firstDispose = runtime.dispose();
    const secondDispose = runtime.dispose();
    finish();
    await Promise.all([firstDispose, secondDispose, rejected]);
    expect(mocks.nativeDispose).toHaveBeenCalledTimes(1);
    await expect(runtime.capability.getForPassage(cuvsQuery)).rejects.toThrow("disposal");
  });

  it("permits Retry after initialization failure", async () => {
    const fetchMock = vi.fn()
      .mockRejectedValueOnce(new Error("network unavailable"))
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        arrayBuffer: async () => new ArrayBuffer(17506304),
      });
    vi.stubGlobal("fetch", fetchMock);
    const runtime = createBrowserCuvsUiFingerprintRuntime(candidateOptions());
    await expect(runtime.capability.getForPassage(cuvsQuery)).rejects.toThrow("network unavailable");
    await expect(runtime.capability.getForPassage(cuvsQuery)).resolves.toMatchObject({ workCode: "CUVS" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(mocks.open).toHaveBeenCalledTimes(1);
    await runtime.dispose();
  });

  it("returns CUVS candidate HTTP failures without native CUVS fallback", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({
      ok: false,
      status: 404,
      arrayBuffer: async () => new ArrayBuffer(0),
    })));
    const runtime = createBrowserCuvsUiFingerprintRuntime(candidateOptions());
    await expect(runtime.capability.getForPassage(cuvsQuery)).rejects.toThrow("HTTP 404");
    expect(mocks.nativeGet).not.toHaveBeenCalled();
    await runtime.dispose();
  });

  it("routes KJV to the native runtime and never the CUVS candidate", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const runtime = createBrowserCuvsUiFingerprintRuntime(candidateOptions());
    await runtime.capability.getForPassage({ ...cuvsQuery, workCode: "KJV" });
    expect(mocks.nativeGet).toHaveBeenCalledTimes(1);
    expect(fetch).not.toHaveBeenCalled();
    await runtime.dispose();
  });
});
