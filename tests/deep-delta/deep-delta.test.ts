import { describe, expect, it } from "vitest";
import { compare, dateComparator, numericComparator } from "../../src/core/deep-delta/index.js";

describe("DeepDelta-TS", () => {
  it("compares nested objects with default normalization", () => {
    expect(compare(
      { ID: 1, name: "  John " },
      { id: 1, NAME: "john" },
    )).toEqual([]);
  });

  it("reports a stable path", () => {
    expect(compare({ verse: { text: "A" } }, { verse: { text: "B" } })).toEqual([
      { path: ["verse", "text"], left: "A", right: "B", kind: "changed" },
    ]);
  });

  it("aligns arrays by id", () => {
    expect(compare(
      [{ id: "John.3.1", text: "A" }, { id: "John.3.2", text: "B" }],
      [{ id: "John.3.2", text: "C" }, { id: "John.3.1", text: "A" }],
    )).toEqual([
      { path: ["John.3.2", "text"], left: "B", right: "C", kind: "changed" },
    ]);
  });

  it("supports excluded paths", () => {
    expect(compare(
      { text: "A", metadata: { updatedAt: 1 } },
      { text: "A", metadata: { updatedAt: 2 } },
      { excludedPaths: ["metadata.updatedAt"] },
    )).toEqual([]);
  });

  it("supports named comparators", () => {
    expect(compare(
      { chapter: "03" },
      { chapter: 3 },
      { namedComparators: { chapter: numericComparator() } },
    )).toEqual([]);
  });

  it("supports runtime type comparators", () => {
    expect(compare(
      { at: "2026-10-26T00:00:00Z" },
      { at: new Date("2026-10-26T00:00:00Z") },
      { typeComparators: { "string:date": dateComparator } },
    )).toEqual([]);
  });
});
