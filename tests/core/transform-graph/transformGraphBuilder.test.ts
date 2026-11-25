import { describe, expect, it } from "vitest";
import {
  applyCandidateChapterTransform,
  CANDIDATE_TRANSFORM_LABELS,
} from "../../../src/core/scripture/candidateChapterTransforms.js";
import {
  buildTransformGraph,
  expandTransformNode,
} from "../../../src/core/transform-graph/TransformGraphBuilder.js";
import { createTransformNode } from "../../../src/core/transform-graph/TransformNode.js";

describe("TransformGraphBuilder", () => {
  it("creates only the root node at depth zero", () => {
    const graph = buildTransformGraph({
      rootAbsoluteChapter: 1010,
      maxDepth: 0,
    });

    expect([...graph.nodes.keys()]).toEqual(["chapter:1010"]);
    expect(graph.edges).toEqual([]);
    expect(graph.frontierNodeIds).toEqual(["chapter:1010"]);
  });

  it("creates the root and all direct candidate targets at depth one", () => {
    const graph = buildTransformGraph({
      rootAbsoluteChapter: 1010,
      maxDepth: 1,
    });

    expect(graph.nodes.size).toBe(7);
    expect(graph.edges).toHaveLength(6);
    expect(graph.frontierNodeIds).toHaveLength(6);
    expect(graph.edges.map((edge) => edge.transform)).toEqual(
      CANDIDATE_TRANSFORM_LABELS,
    );
  });

  it("expands each non-frontier node through all labeled edges by default", () => {
    const graph = buildTransformGraph({
      rootAbsoluteChapter: 1010,
      maxDepth: 2,
    });
    const expandedNodes = [...graph.nodes.keys()].filter(
      (nodeId) => !graph.frontierNodeIds.includes(nodeId),
    );

    for (const nodeId of expandedNodes) {
      expect(
        graph.edges.filter((edge) => edge.sourceNodeId === nodeId),
      ).toHaveLength(CANDIDATE_TRANSFORM_LABELS.length);
    }
  });

  it("keeps all node coordinates inside 1..1189", () => {
    const graph = buildTransformGraph({
      rootAbsoluteChapter: 1010,
      maxDepth: 4,
    });

    for (const node of graph.nodes.values()) {
      expect(node.absoluteChapterNumber).toBeGreaterThanOrEqual(1);
      expect(node.absoluteChapterNumber).toBeLessThanOrEqual(1189);
    }
  });

  it("keeps every edge endpoint in the node map", () => {
    const graph = buildTransformGraph({
      rootAbsoluteChapter: 1010,
      maxDepth: 3,
    });

    for (const edge of graph.edges) {
      expect(graph.nodes.has(edge.sourceNodeId)).toBe(true);
      expect(graph.nodes.has(edge.targetNodeId)).toBe(true);
    }
  });

  it("matches every edge result to the frozen Core transform", () => {
    const graph = buildTransformGraph({
      rootAbsoluteChapter: 1010,
      maxDepth: 3,
    });

    for (const edge of graph.edges) {
      const result = applyCandidateChapterTransform(
        edge.transform,
        edge.inputAbsoluteChapter,
      );
      expect(result.valid).toBe(true);
      if (result.valid) {
        expect(edge.rawModuloResult).toBe(result.value.rawModuloResult);
        expect(edge.normalizedAbsoluteChapter).toBe(
          result.value.normalizedAbsoluteChapter,
        );
      }
    }
  });

  it("matches the specified direct candidates for chapter 1010", () => {
    const graph = buildTransformGraph({
      rootAbsoluteChapter: 1010,
      maxDepth: 1,
    });

    expect(
      graph.edges.map(
        ({ transform, normalizedAbsoluteChapter }) => [
          transform,
          normalizedAbsoluteChapter,
        ],
      ),
    ).toEqual([
      ["1176-n", 166],
      ["1162-n", 152],
      ["1190-n", 180],
      ["1200-n", 190],
      ["447+n", 268],
      [CANDIDATE_TRANSFORM_LABELS[5], 465],
    ]);
  });

  it("reuses one node when different paths reach the same chapter", () => {
    const graph = buildTransformGraph({
      rootAbsoluteChapter: 1010,
      maxDepth: 2,
    });
    const targetsById = new Map<string, number>();

    for (const edge of graph.edges) {
      targetsById.set(
        edge.targetNodeId,
        (targetsById.get(edge.targetNodeId) ?? 0) + 1,
      );
    }

    expect([...targetsById.values()].some((count) => count > 1)).toBe(true);
    for (const nodeId of graph.nodes.keys()) {
      expect(
        [...graph.nodes.keys()].filter((candidate) => candidate === nodeId),
      ).toHaveLength(1);
    }
  });

  it("preserves distinct transform edges that share a target", () => {
    let graph: ReturnType<typeof buildTransformGraph> | undefined;
    let sharedTarget: number | undefined;
    for (let root = 1; root <= 1189 && !graph; root += 1) {
      const candidateGraph = buildTransformGraph({
        rootAbsoluteChapter: root,
        maxDepth: 1,
      });
      const targets = new Map<number, number>();
      for (const edge of candidateGraph.edges) {
        targets.set(
          edge.normalizedAbsoluteChapter,
          (targets.get(edge.normalizedAbsoluteChapter) ?? 0) + 1,
        );
      }
      const matchingTarget = [...targets.entries()].find(
        ([, count]) => count > 1,
      );
      if (matchingTarget) {
        graph = candidateGraph;
        sharedTarget = matchingTarget[0];
      }
    }

    expect(graph).toBeDefined();
    const matchingEdges = graph?.edges.filter(
      (edge) => edge.normalizedAbsoluteChapter === sharedTarget,
    );
    expect(matchingEdges).toHaveLength(2);
    expect(new Set(matchingEdges?.map((edge) => edge.transform)).size).toBe(2);
    expect(new Set(matchingEdges?.map((edge) => edge.id)).size).toBe(2);
  });

  it("deduplicates repeated configured transform labels", () => {
    const graph = buildTransformGraph({
      rootAbsoluteChapter: 1010,
      maxDepth: 1,
      transforms: ["1176-n", "1176-n"],
    });

    expect(graph.edges).toHaveLength(1);
    expect(new Set(graph.edges.map((edge) => edge.id)).size).toBe(1);
  });

  it.each([0, 1190, 2.5, Number.NaN])(
    "rejects invalid root chapter %s without clamping",
    (rootAbsoluteChapter) => {
      expect(() =>
        buildTransformGraph({ rootAbsoluteChapter, maxDepth: 1 }),
      ).toThrow(RangeError);
    },
  );

  it.each([-1, 1.5, Number.NaN])(
    "rejects invalid maxDepth %s",
    (maxDepth) => {
      expect(() =>
        buildTransformGraph({ rootAbsoluteChapter: 1010, maxDepth }),
      ).toThrow(RangeError);
    },
  );

  it("rejects unknown runtime transform labels", () => {
    expect(() =>
      buildTransformGraph({
        rootAbsoluteChapter: 1010,
        maxDepth: 1,
        transforms: ["unknown" as never],
      }),
    ).toThrow("Unknown candidate transform");
  });

  it("builds the same ordered graph for the same options", () => {
    const options = { rootAbsoluteChapter: 1010, maxDepth: 3 } as const;
    const first = buildTransformGraph(options);
    const second = buildTransformGraph(options);

    expect([...first.nodes.entries()]).toEqual([...second.nodes.entries()]);
    expect(first.edges).toEqual(second.edges);
    expect(first.frontierNodeIds).toEqual(second.frontierNodeIds);
  });

  it("expands a node in the frozen transform order", () => {
    const expansion = expandTransformNode(createTransformNode(1010));

    expect(expansion.candidates.map((candidate) => candidate.transform)).toEqual(
      CANDIDATE_TRANSFORM_LABELS,
    );
  });
});
