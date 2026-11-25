/** @vitest-environment jsdom */
import { describe, expect, it, vi } from "vitest";
import {
  CUSTOM_CANDIDATE_ROUTES_STORAGE_KEY,
  LocalStorageCustomCandidateRouteStore,
} from "../../../src/platform/browser/LocalStorageCustomCandidateRouteStore.js";
import { loadStoredCustomCandidateRoutes } from "../../../src/application/custom-candidate-routes/CustomCandidateRouteStore.js";

class FakeStorage {
  readonly values = new Map<string, string>();
  readonly getItem = vi.fn((key: string) => this.values.get(key) ?? null);
  readonly setItem = vi.fn((key: string, value: string) => {
    this.values.set(key, value);
  });
  readonly removeItem = vi.fn((key: string) => {
    this.values.delete(key);
  });
  readonly clear = vi.fn(() => this.values.clear());
  readonly key = vi.fn((index: number) => [...this.values.keys()][index] ?? null);
  get length(): number {
    return this.values.size;
  }
}

describe("LocalStorageCustomCandidateRouteStore", () => {
  it("returns an empty array for missing data", () => {
    const storage = new FakeStorage();
    const store = new LocalStorageCustomCandidateRouteStore(
      storage as unknown as Storage,
    );
    expect(store.load()).toEqual([]);
  });

  it("reads a normal V1 snapshot", () => {
    const storage = new FakeStorage();
    storage.values.set(
      CUSTOM_CANDIDATE_ROUTES_STORAGE_KEY,
      JSON.stringify({
        format: "BibleResearchCustomCandidateRoutes",
        version: 1,
        formulas: ["n+10", "n-5"],
      }),
    );
    const store = new LocalStorageCustomCandidateRouteStore(
      storage as unknown as Storage,
    );
    expect(store.load()).toEqual(["n+10", "n-5"]);
  });

  it.each([
    ["invalid JSON", "{"],
    ["null", "null"],
  ])("returns empty for %s", (_name, raw) => {
    const storage = new FakeStorage();
    storage.values.set(CUSTOM_CANDIDATE_ROUTES_STORAGE_KEY, raw);
    const store = new LocalStorageCustomCandidateRouteStore(
      storage as unknown as Storage,
    );
    expect(store.load()).toEqual([]);
  });

  it("returns empty for an invalid format", () => {
    expect(loadStoredCustomCandidateRoutes({
      format: "Other",
      version: 1,
      formulas: ["n+10"],
    })).toEqual({ status: "empty" });
  });

  it("loads known version 1 and filters, deduplicates and caps formulas", () => {
    const loaded = loadStoredCustomCandidateRoutes({
      format: "BibleResearchCustomCandidateRoutes",
      version: 1,
      formulas: [
        "n + 10",
        "+10",
        "n",
        "n+0",
        "0+n",
        "+0",
        "1200-n",
        "644+n",
        "n+447",
        "n-1",
        "n+2",
        "n+3",
        "n+4",
        "n+5",
        "n+6",
      ],
    });
    expect(loaded).toEqual({
      status: "loaded",
      formulas: ["n+10", "n-1", "n+2", "n+3", "n+4", "n+5"],
    });
  });

  it("does not load or overwrite an unknown future version", () => {
    const storage = new FakeStorage();
    const original = JSON.stringify({
      format: "BibleResearchCustomCandidateRoutes",
      version: 2,
      formulas: ["n+99"],
    });
    storage.values.set(CUSTOM_CANDIDATE_ROUTES_STORAGE_KEY, original);
    const store = new LocalStorageCustomCandidateRouteStore(
      storage as unknown as Storage,
    );
    expect(store.load()).toEqual([]);
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(storage.values.get(CUSTOM_CANDIDATE_ROUTES_STORAGE_KEY)).toBe(original);
  });

  it("filters non-arrays and non-string elements", () => {
    expect(loadStoredCustomCandidateRoutes({
      format: "BibleResearchCustomCandidateRoutes",
      version: 1,
      formulas: "n+10",
    })).toEqual({ status: "empty" });
    expect(loadStoredCustomCandidateRoutes({
      format: "BibleResearchCustomCandidateRoutes",
      version: 1,
      formulas: ["n+10", 10, null, "n^2"],
    })).toEqual({
      status: "loaded",
      formulas: ["n+10"],
    });
  });

  it("returns empty when getItem throws", () => {
    const storage = new FakeStorage();
    storage.getItem.mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    const store = new LocalStorageCustomCandidateRouteStore(
      storage as unknown as Storage,
    );
    expect(store.load()).toEqual([]);
  });

  it("returns a controlled failure when setItem throws", () => {
    const storage = new FakeStorage();
    storage.setItem.mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    const store = new LocalStorageCustomCandidateRouteStore(
      storage as unknown as Storage,
    );
    expect(store.save(["n+10"])).toEqual({
      ok: false,
      error: "SecurityError: blocked",
    });
  });

  it("writes stable V1 JSON bytes", () => {
    const storage = new FakeStorage();
    const store = new LocalStorageCustomCandidateRouteStore(
      storage as unknown as Storage,
    );
    expect(store.save(["n+10", "n-5"])).toEqual({ ok: true });
    expect(storage.values.get(CUSTOM_CANDIDATE_ROUTES_STORAGE_KEY)).toBe(
      '{"format":"BibleResearchCustomCandidateRoutes","version":1,"formulas":["n+10","n-5"]}',
    );
  });
});
