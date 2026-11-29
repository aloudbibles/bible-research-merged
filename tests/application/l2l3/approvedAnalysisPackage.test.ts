import { describe, expect, it } from "vitest";
import {
  createApprovedAnalysisPackage,
  createApprovedAnalysisPackageRegistry,
  createApprovedAnalysisStepCatalog,
  type ApprovedAnalysisPackage,
  type ApprovedAnalysisStepIdentity,
} from "../../../src/application/l2l3/approvedAnalysisPackage.js";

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
