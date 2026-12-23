import { describe, expect, it } from "vitest";
import { buildTransformGraph } from "../../../src/core/transform-graph/TransformGraphBuilder.js";
import { TransformGraphAnalyzer } from "../../../src/core/transform-graph/TransformGraphAnalyzer.js";

describe("TransformGraphAnalyzer", () => {
  const analyzer = new TransformGraphAnalyzer();

  it("detects a known return path as a cycle", () => {
    const graph = buildTransformGraph({
      rootAbsoluteChapter: 1010,
      maxDepth: 2,
    });
    const cycles = analyzer.findCycles(graph, {
      maxDepth: 2,
      maxPaths: 1000,
    });

    expect(
      cycles.some(
        (cycle) =>
          cycle.length === 2 &&
          cycle.signature.every((label) => label === "1176-n"),
      ),
    ).toBe(true);
  });

  it("reports a rotating cycle only once under canonical edge rotation", () => {
    const graph = buildTransformGraph({
      rootAbsoluteChapter: 1010,
      maxDepth: 2,
    });
    const cycles = analyzer.findCycles(graph, {
      maxDepth: 2,
      maxPaths: 1000,
    });
    const cycleKeys = cycles.map((cycle) =>
      cycle.steps.map((step) => step.edgeId).join("|"),
    );

    expect(new Set(cycleKeys).size).toBe(cycleKeys.length);
  });

  it("detects distinct paths that converge at a shared node", () => {
    const graph = buildTransformGraph({
      rootAbsoluteChapter: 1010,
      maxDepth: 2,
    });
    const convergences = analyzer.findConvergences(graph, {
      maxDepth: 2,
      maxPaths: 1000,
    });

    expect(convergences.length).toBeGreaterThan(0);
    for (const convergence of convergences) {
      expect(convergence.pathCount).toBe(convergence.paths.length);
      expect(new Set(convergence.paths.map((path) =>
        path.steps.map((step) => step.edgeId).join("|"),
      )).size).toBe(convergence.pathCount);
    }
  });

  it("sets path depth equal to its number of steps", () => {
    const graph = buildTransformGraph({
      rootAbsoluteChapter: 1010,
      maxDepth: 2,
    });
    const target = graph.edges[0].targetNodeId;
    const paths = analyzer.findPaths(
      graph,
      graph.rootNodeId,
      target,
      { maxDepth: 2, maxPaths: 1000 },
    );

    expect(paths.length).toBeGreaterThan(0);
    for (const path of paths) {
      expect(path.depth).toBe(path.steps.length);
    }
  });

  it("respects the maxDepth path-search limit", () => {
    const graph = buildTransformGraph({
      rootAbsoluteChapter: 1010,
      maxDepth: 3,
    });
    const target = graph.edges[0].targetNodeId;
    const paths = analyzer.findPaths(
      graph,
      graph.rootNodeId,
      target,
      { maxDepth: 1, maxPaths: 1000 },
    );

    expect(paths.every((path) => path.depth <= 1)).toBe(true);
  });

  it("respects the maxPaths path-search limit", () => {
    const graph = buildTransformGraph({
      rootAbsoluteChapter: 1010,
      maxDepth: 3,
    });
    const target = graph.edges[0].targetNodeId;
    const paths = analyzer.findPaths(
      graph,
      graph.rootNodeId,
      target,
      { maxDepth: 3, maxPaths: 1 },
    );

    expect(paths).toHaveLength(1);
  });

  it("reports the graph frontier", () => {
    const graph = buildTransformGraph({
      rootAbsoluteChapter: 1010,
      maxDepth: 1,
    });
    const analysis = analyzer.analyze(graph, {
      maxDepth: 2,
      maxPaths: 1000,
    });

    expect(analysis.frontierNodeIds).toEqual(graph.frontierNodeIds);
  });

  it("does not mutate the graph during analysis", () => {
    const graph = buildTransformGraph({
      rootAbsoluteChapter: 1010,
      maxDepth: 2,
    });
    const beforeNodes = [...graph.nodes.entries()];
    const beforeEdges = [...graph.edges];
    const beforeFrontier = [...graph.frontierNodeIds];

    analyzer.analyze(graph, { maxDepth: 3, maxPaths: 1000 });

    expect([...graph.nodes.entries()]).toEqual(beforeNodes);
    expect(graph.edges).toEqual(beforeEdges);
    expect(graph.frontierNodeIds).toEqual(beforeFrontier);
  });

  it("rejects unbounded or invalid path search limits", () => {
    const graph = buildTransformGraph({
      rootAbsoluteChapter: 1010,
      maxDepth: 1,
    });

    expect(() =>
      analyzer.findPaths(
        graph,
        graph.rootNodeId,
        graph.rootNodeId,
        { maxDepth: -1, maxPaths: 1 },
      ),
    ).toThrow(RangeError);
    expect(() =>
      analyzer.findCycles(graph, { maxDepth: 1, maxPaths: 0 }),
    ).toThrow(RangeError);
  });
});
