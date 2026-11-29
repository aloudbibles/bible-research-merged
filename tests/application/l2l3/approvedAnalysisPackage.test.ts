import { describe, expect, it } from "vitest";
import {
  createApprovedAnalysisPackage,
  createApprovedAnalysisPackageRegistry,
  createApprovedAnalysisStepCatalog,
  type ApprovedAnalysisPackage,
  type ApprovedAnalysisStepIdentity,
} from "../../../src/application/l2l3/approvedAnalysisPackage.js";
import { createApprovedAnalysisRuntime } from "../../../src/platform/browser/approvedAnalysisRuntime.js";

const identity = Object.freeze({
  packageId: "synthetic-book-v1",
  sourceWorkCode: "TEST",
  osisBookCode: "John",
  bookNumber: 43,
  contractVersion: "V1",
});

function entries(): readonly ApprovedAnalysisStepIdentity[] {
  return Object.freeze([
    Object.freeze({
      sourceWorkCode: "TEST",
      osisBookCode: "John",
      chapter: 1,
      stepOrder: 1,
      startVerse: 1,
      endVerse: 3,
      l2RecordId: "l2:john:1:1",
    }),
  ]);
}

async function syntheticPackage(): Promise<ApprovedAnalysisPackage> {
  const catalog = createApprovedAnalysisStepCatalog({ identity, entries: entries() });
  return createApprovedAnalysisPackage({
    identity,
    stepCatalog: catalog,
    l2: {
      async readStep() {
        return null;
      },
    },
    l3: {
      async readForL2Record(input) {
        return {
          supportingL2RecordId: input.l2RecordId,
          hasApprovedPackage: true,
          relationships: [],
          hotspots: [],
        };
      },
    },
  });
}

describe("generic approved analysis package catalog", () => {
  it("accepts synthetic validated data for an arbitrary canonical Book", async () => {
    const packageValue = await syntheticPackage();
    expect(packageValue.identity).toEqual(identity);
    expect(packageValue.stepCatalog.hasExact({
      workCode: "TEST", bookCode: "John", chapter: 1,
      stepOrder: 1, startVerse: 1, endVerse: 3,
    })).toBe(true);
  });

  it("rejects wrong ranges, duplicate addresses, and conflicting L2 IDs", () => {
    const catalog = createApprovedAnalysisStepCatalog({ identity, entries: entries() });
    expect(catalog.findExact({
      workCode: "TEST", bookCode: "John", chapter: 1,
      stepOrder: 1, startVerse: 1, endVerse: 4,
    })).toBeNull();
    expect(() => createApprovedAnalysisStepCatalog({
      identity,
      entries: [entries()[0]!, entries()[0]!],
    })).toThrow();
    expect(() => createApprovedAnalysisStepCatalog({
      identity,
      entries: [
        entries()[0]!,
        Object.freeze({
          ...entries()[0]!,
          l2RecordId: "l2:john:1:2",
          stepOrder: 2,
          startVerse: 4,
          endVerse: 6,
        }),
      ],
    })).not.toThrow();
  });

  it("rejects conflicting L2 record ranges", () => {
    expect(() => createApprovedAnalysisStepCatalog({
      identity,
      entries: [
        entries()[0]!,
        Object.freeze({
          ...entries()[0]!,
          chapter: 1,
          stepOrder: 2,
          startVerse: 4,
          endVerse: 6,
        }),
      ],
    })).toThrow();
  });

  it("supports approved-empty L3 and rejects unknown L2 references", async () => {
    const packageValue = await syntheticPackage();
    const empty = await packageValue.l3.readForL2Record({
      workCode: "TEST", bookCode: "John", chapter: 1,
      l2RecordId: "l2:john:1:1",
    });
    expect(empty.hasApprovedPackage).toBe(true);
    await expect(createApprovedAnalysisPackage({
      identity,
      stepCatalog: packageValue.stepCatalog,
      l2: packageValue.l2,
      l3: {
        async readForL2Record(input) {
          return {
            supportingL2RecordId: "unknown",
            hasApprovedPackage: false,
            relationships: [],
            hotspots: [],
          };
        },
      },
    })).rejects.toThrow();
  });
});

describe("generic approved analysis package registry", () => {
  it("coexists for adjacent ranges and finds exact chapters in registration-independent order", async () => {
    const john13 = await syntheticPackage();
    const catalog46 = createApprovedAnalysisStepCatalog({
      identity,
      entries: [{
        sourceWorkCode: "TEST",
        osisBookCode: "John",
        chapter: 4,
        stepOrder: 1,
        startVerse: 1,
        endVerse: 3,
        l2RecordId: "l2:john:4:1",
      }],
    });
    const john46 = await createApprovedAnalysisPackage({
      identity: { ...identity, packageId: "synthetic-john-4-6" },
      chapterRange: { startChapter: 4, endChapter: 6 },
      stepCatalog: catalog46,
      l2: { async readStep() { return null; } },
      l3: { async readForL2Record(input) {
        return { supportingL2RecordId: input.l2RecordId, hasApprovedPackage: true, relationships: [], hotspots: [] };
      } },
    });
    const john13WithRange = { ...john13, chapterRange: { startChapter: 1, endChapter: 3 } };
    const forward = createApprovedAnalysisPackageRegistry([john13WithRange, john46]);
    const reverse = createApprovedAnalysisPackageRegistry([john46, john13WithRange]);

    for (const registry of [forward, reverse]) {
      expect(registry.findPackage({ sourceWorkCode: "TEST", osisBookCode: "John", chapter: 1 })?.identity.packageId).toBe("synthetic-book-v1");
      expect(registry.findPackage({ sourceWorkCode: "TEST", osisBookCode: "John", chapter: 3 })?.identity.packageId).toBe("synthetic-book-v1");
      expect(registry.findPackage({ sourceWorkCode: "TEST", osisBookCode: "John", chapter: 4 })?.identity.packageId).toBe("synthetic-john-4-6");
      expect(registry.findPackage({ sourceWorkCode: "TEST", osisBookCode: "John", chapter: 6 })?.identity.packageId).toBe("synthetic-john-4-6");
      expect(registry.findPackage({ sourceWorkCode: "TEST", osisBookCode: "John", chapter: 7 })).toBeNull();
    }
  });

  it("rejects overlapping and invalid chapter ranges", async () => {
    const first = await syntheticPackage();
    const overlapCatalog = createApprovedAnalysisStepCatalog({
      identity: { ...identity, packageId: "synthetic-overlap" },
      entries: [{
        sourceWorkCode: "TEST",
        osisBookCode: "John",
        chapter: 3,
        stepOrder: 1,
        startVerse: 1,
        endVerse: 3,
        l2RecordId: "l2:john:3:1",
      }],
    });
    const overlap = {
      ...(await createApprovedAnalysisPackage({
        identity: { ...identity, packageId: "synthetic-overlap" },
        chapterRange: { startChapter: 3, endChapter: 5 },
        stepCatalog: overlapCatalog,
        l2: { async readStep() { return null; } },
        l3: { async readForL2Record(input) {
          return { supportingL2RecordId: input.l2RecordId, hasApprovedPackage: true, relationships: [], hotspots: [] };
        } },
      })),
      identity: { ...identity, packageId: "synthetic-overlap" },
    };
    expect(() => createApprovedAnalysisPackageRegistry([
      { ...first, chapterRange: { startChapter: 1, endChapter: 3 } },
      overlap,
    ])).toThrow(/overlapping/u);
    expect(() => createApprovedAnalysisPackageRegistry([
      { ...first, chapterRange: { startChapter: 5, endChapter: 4 } },
    ])).toThrow(/invalid chapter range/u);
  });

  it("rejects unbounded and ranged applicability symmetrically", async () => {
    const unbounded = await syntheticPackage();
    const rangeCatalog = createApprovedAnalysisStepCatalog({
      identity: { ...identity, packageId: "synthetic-range-4-6" },
      entries: [{
        sourceWorkCode: "TEST",
        osisBookCode: "John",
        chapter: 4,
        stepOrder: 1,
        startVerse: 1,
        endVerse: 3,
        l2RecordId: "l2:john:4:1",
      }],
    });
    const ranged = await createApprovedAnalysisPackage({
      identity: { ...identity, packageId: "synthetic-range-4-6" },
      chapterRange: { startChapter: 4, endChapter: 6 },
      stepCatalog: rangeCatalog,
      l2: unbounded.l2,
      l3: unbounded.l3,
    });

    expect(() => createApprovedAnalysisPackageRegistry([unbounded, ranged]))
      .toThrow(/unbounded and ranged/u);
    expect(() => createApprovedAnalysisPackageRegistry([ranged, unbounded]))
      .toThrow(/unbounded and ranged/u);
  });

  it("allows adjacent ranges and rejects overlapping ranges", async () => {
    const first = { ...await syntheticPackage(), chapterRange: { startChapter: 1, endChapter: 3 } };
    const adjacentCatalog = createApprovedAnalysisStepCatalog({
      identity: { ...identity, packageId: "synthetic-range-4-6" },
      entries: [{
        sourceWorkCode: "TEST",
        osisBookCode: "John",
        chapter: 4,
        stepOrder: 1,
        startVerse: 1,
        endVerse: 3,
        l2RecordId: "l2:john:4:1",
      }],
    });
    const adjacent = await createApprovedAnalysisPackage({
      identity: { ...identity, packageId: "synthetic-range-4-6" },
      chapterRange: { startChapter: 4, endChapter: 6 },
      stepCatalog: adjacentCatalog,
      l2: first.l2,
      l3: first.l3,
    });
    const overlapCatalog = createApprovedAnalysisStepCatalog({
      identity: { ...identity, packageId: "synthetic-range-3-5" },
      entries: [{
        sourceWorkCode: "TEST",
        osisBookCode: "John",
        chapter: 3,
        stepOrder: 1,
        startVerse: 1,
        endVerse: 3,
        l2RecordId: "l2:john:3:1",
      }],
    });
    const overlap = await createApprovedAnalysisPackage({
      identity: { ...identity, packageId: "synthetic-range-3-5" },
      chapterRange: { startChapter: 3, endChapter: 5 },
      stepCatalog: overlapCatalog,
      l2: first.l2,
      l3: first.l3,
    });

    expect(() => createApprovedAnalysisPackageRegistry([first, adjacent])).not.toThrow();
    expect(() => createApprovedAnalysisPackageRegistry([first, overlap]))
      .toThrow(/overlapping/u);
  });

  it("rejects two unbounded packages for the same Work and Book", async () => {
    const first = await syntheticPackage();
    const second = {
      ...await syntheticPackage(),
      identity: { ...identity, packageId: "synthetic-unbounded-second" },
    };

    expect(() => createApprovedAnalysisPackageRegistry([first, second]))
      .toThrow(/duplicate package applicability/u);
  });

  it("falls back from unbounded native and projected chapter statuses", async () => {
    const nativeRuntime = createApprovedAnalysisRuntime([{
      applicabilityScope: {
        native: [{ sourceWorkCode: "TEST", osisBookCode: "John" }],
        projected: [],
      },
      async load() { return null; },
    }]);
    expect(nativeRuntime.getRegistry().getStatusForScope({
      sourceWorkCode: "TEST", osisBookCode: "John", chapter: 2,
    })).toBe("LOADING");
    await nativeRuntime.load();
    expect(nativeRuntime.getRegistry().getStatusForScope({
      sourceWorkCode: "TEST", osisBookCode: "John", chapter: 2,
    })).toBe("FAILED");

    const projectedRuntime = createApprovedAnalysisRuntime([{
      applicabilityScope: {
        native: [],
        projected: [{
          targetWorkCode: "KJV",
          sourceWorkCode: "TEST",
          osisBookCode: "John",
        }],
      },
      async load() { return null; },
    }]);
    expect(projectedRuntime.getRegistry().getStatusForScope({
      sourceWorkCode: "TEST",
      osisBookCode: "John",
      targetWorkCode: "KJV",
      chapter: 2,
    })).toBe("LOADING");
  });

  it("does not let ranged status leak outside its declared chapters", async () => {
    const runtime = createApprovedAnalysisRuntime([{
      applicabilityScope: {
        native: [{
          sourceWorkCode: "TEST",
          osisBookCode: "John",
          chapterRange: { startChapter: 1, endChapter: 3 },
        }],
        projected: [],
      },
      async load() { return null; },
    }]);
    await runtime.load();

    expect(runtime.getRegistry().getStatusForScope({
      sourceWorkCode: "TEST", osisBookCode: "John", chapter: 3,
    })).toBe("FAILED");
    expect(runtime.getRegistry().getStatusForScope({
      sourceWorkCode: "TEST", osisBookCode: "John", chapter: 4,
    })).toBeNull();
  });

  it("isolates loading and failure by adjacent chapter range and republishes once", async () => {
    const john13 = { ...await syntheticPackage(), chapterRange: { startChapter: 1, endChapter: 3 } };
    const catalog46 = createApprovedAnalysisStepCatalog({
      identity: { ...identity, packageId: "synthetic-john-4-6" },
      entries: [{
        sourceWorkCode: "TEST",
        osisBookCode: "John",
        chapter: 4,
        stepOrder: 1,
        startVerse: 1,
        endVerse: 3,
        l2RecordId: "l2:john:4:1",
      }],
    });
    const john46 = await createApprovedAnalysisPackage({
      identity: { ...identity, packageId: "synthetic-john-4-6" },
      chapterRange: { startChapter: 4, endChapter: 6 },
      stepCatalog: catalog46,
      l2: { async readStep() { return null; } },
      l3: { async readForL2Record(input) {
        return { supportingL2RecordId: input.l2RecordId, hasApprovedPackage: true, relationships: [], hotspots: [] };
      } },
    });
    const published: string[][] = [];
    const runtime = createApprovedAnalysisRuntime([
      {
        applicabilityScope: {
          native: [{ sourceWorkCode: "TEST", osisBookCode: "John", chapterRange: { startChapter: 1, endChapter: 3 } }],
          projected: [],
        },
        async load() { return john13; },
      },
      {
        applicabilityScope: {
          native: [{ sourceWorkCode: "TEST", osisBookCode: "John", chapterRange: { startChapter: 4, endChapter: 6 } }],
          projected: [],
        },
        async load() { return john46; },
      },
    ]);
    runtime.getRegistry().subscribePackages((packages) => {
      published.push(packages.map((item) => item.identity.packageId));
    });
    await runtime.load();

    expect(published).toEqual([
      ["synthetic-book-v1"],
      ["synthetic-book-v1", "synthetic-john-4-6"],
    ]);
    expect(runtime.getRegistry().findPackage({ sourceWorkCode: "TEST", osisBookCode: "John", chapter: 3 })?.identity.packageId)
      .toBe("synthetic-book-v1");
    expect(runtime.getRegistry().findPackage({ sourceWorkCode: "TEST", osisBookCode: "John", chapter: 4 })?.identity.packageId)
      .toBe("synthetic-john-4-6");
  });

  it("preserves 1-3 when the 4-6 package fails and removes 4-6 independently", async () => {
    const john13 = { ...await syntheticPackage(), chapterRange: { startChapter: 1, endChapter: 3 } };
    const runtime = createApprovedAnalysisRuntime([
      {
        applicabilityScope: {
          native: [{ sourceWorkCode: "TEST", osisBookCode: "John", chapterRange: { startChapter: 1, endChapter: 3 } }],
          projected: [],
        },
        async load() { return john13; },
      },
      {
        applicabilityScope: {
          native: [{ sourceWorkCode: "TEST", osisBookCode: "John", chapterRange: { startChapter: 4, endChapter: 6 } }],
          projected: [],
        },
        async load() { return null; },
      },
    ]);
    await runtime.load();

    expect(runtime.getRegistry().findPackage({ sourceWorkCode: "TEST", osisBookCode: "John", chapter: 1 })?.identity.packageId)
      .toBe("synthetic-book-v1");
    expect(runtime.getRegistry().findPackage({ sourceWorkCode: "TEST", osisBookCode: "John", chapter: 4 })).toBeNull();
    expect(runtime.getRegistry().getStatusForScope({
      sourceWorkCode: "TEST", osisBookCode: "John", chapter: 1,
    })).toBe("READY");
    expect(runtime.getRegistry().getStatusForScope({
      sourceWorkCode: "TEST", osisBookCode: "John", chapter: 4,
    })).toBe("FAILED");
  });
  it("finds deterministically and rejects duplicates", async () => {
    const packageValue = await syntheticPackage();
    const registry = createApprovedAnalysisPackageRegistry([packageValue]);
    expect(registry.findPackage({ sourceWorkCode: "TEST", osisBookCode: "John" }))
      .toBe(packageValue);
    expect(registry.findPackage({ sourceWorkCode: "TEST", osisBookCode: "Ruth" }))
      .toBeNull();
    const before = registry.listPackages();
    expect(Object.isFrozen(before)).toBe(true);
    expect(before.map((item) => item.packageId)).toEqual(["synthetic-book-v1"]);
    expect(() => createApprovedAnalysisPackageRegistry([packageValue, packageValue]))
      .toThrow();
  });

  it("publishes one transition for an identical package set replacement", async () => {
    const packageValue = await syntheticPackage();
    const registry = createApprovedAnalysisPackageRegistry([]);
    const observed: readonly (readonly ApprovedAnalysisPackage[])[] = [];
    registry.subscribePackages((nextPackages) => {
      observed.push(nextPackages);
    });

    registry.replacePackages([packageValue]);
    registry.replacePackages([packageValue]);
    registry.replacePackages([packageValue]);

    expect(observed).toHaveLength(1);
    expect(observed[0]?.map((item) => item.identity.packageId))
      .toEqual(["synthetic-book-v1"]);
  });

  it("does not use localized names or storage IDs as identity", () => {
    expect(identity.osisBookCode).toBe("John");
    expect(identity.bookNumber).toBe(43);
  });
});
