import type {
  TransformGraph,
  TransformGraphAnalysis,
  TransformGraphAnalyzerOptions,
} from "./TransformGraph.js";
import type { TransformEdge } from "./TransformEdge.js";
import type {
  TransformConvergence,
  TransformCycle,
  TransformPath,
  TransformPathStep,
} from "./TransformPath.js";
import type { TransformNodeId } from "./TransformNode.js";

interface SearchLimits {
  readonly maxDepth: number;
  readonly maxPaths: number;
}

interface SearchState {
  exploredTransitions: number;
  maxObservedDepth: number;
  halted: boolean;
}

function validateLimits(limits: SearchLimits): void {
  if (!Number.isInteger(limits.maxDepth) || limits.maxDepth < 0) {
    throw new RangeError("maxDepth must be a non-negative integer.");
  }
  if (!Number.isInteger(limits.maxPaths) || limits.maxPaths < 1) {
    throw new RangeError("maxPaths must be a positive integer.");
  }
}

function getAdjacency(graph: TransformGraph): ReadonlyMap<TransformNodeId, readonly TransformEdge[]> {
  const mutableAdjacency = new Map<TransformNodeId, TransformEdge[]>();
  for (const nodeId of graph.nodes.keys()) {
    mutableAdjacency.set(nodeId, []);
  }
  for (const edge of graph.edges) {
    const outgoing = mutableAdjacency.get(edge.sourceNodeId);
    if (outgoing) {
      outgoing.push(edge);
    }
  }
  return mutableAdjacency;
}

function edgeToStep(edge: TransformEdge): TransformPathStep {
  const sourceAbsoluteChapter = Number(edge.sourceNodeId.slice("chapter:".length));
  const targetAbsoluteChapter = Number(edge.targetNodeId.slice("chapter:".length));

  return {
    edgeId: edge.id,
    transform: edge.transform,
    sourceAbsoluteChapter,
    targetAbsoluteChapter,
  };
}

function createPath(
  startNodeId: TransformNodeId,
  endNodeId: TransformNodeId,
  steps: readonly TransformPathStep[],
): TransformPath {
  return {
    startNodeId,
    endNodeId,
    steps,
    depth: steps.length,
  };
}

function pathKey(path: TransformPath): string {
  return path.steps.map((step) => step.edgeId).join("|");
}

function enumerateRootPaths(
  graph: TransformGraph,
  limits: SearchLimits,
): { paths: TransformPath[]; state: SearchState } {
  validateLimits(limits);
  const adjacency = getAdjacency(graph);
  const paths: TransformPath[] = [];
  const state: SearchState = {
    exploredTransitions: 0,
    maxObservedDepth: 0,
    halted: false,
  };

  const visit = (
    nodeId: TransformNodeId,
    steps: TransformPathStep[],
  ): void => {
    if (state.halted) {
      return;
    }
    state.maxObservedDepth = Math.max(state.maxObservedDepth, steps.length);
    if (steps.length > 0) {
      paths.push(createPath(graph.rootNodeId, nodeId, [...steps]));
    }
    if (steps.length >= limits.maxDepth) {
      return;
    }

    for (const edge of adjacency.get(nodeId) ?? []) {
      if (state.exploredTransitions >= limits.maxPaths) {
        state.halted = true;
        return;
      }
      state.exploredTransitions += 1;
      steps.push(edgeToStep(edge));
      visit(edge.targetNodeId, steps);
      steps.pop();
      if (state.halted) {
        return;
      }
    }
  };

  visit(graph.rootNodeId, []);
  return { paths, state };
}

function canonicalCycle(steps: readonly TransformPathStep[]): TransformCycle {
  // Directed cycles are deduplicated by their lexicographically smallest edge-ID rotation.
  let rotationIndex = 0;
  for (let index = 1; index < steps.length; index += 1) {
    const candidate = steps
      .slice(index)
      .concat(steps.slice(0, index))
      .map((step) => step.edgeId)
      .join("|");
    const current = steps
      .slice(rotationIndex)
      .concat(steps.slice(0, rotationIndex))
      .map((step) => step.edgeId)
      .join("|");
    if (candidate < current) {
      rotationIndex = index;
    }
  }

  const orderedSteps = steps
    .slice(rotationIndex)
    .concat(steps.slice(0, rotationIndex));
  return {
    startNodeId: `chapter:${orderedSteps[0].sourceAbsoluteChapter}`,
    steps: orderedSteps,
    length: orderedSteps.length,
    signature: orderedSteps.map((step) => step.transform),
  };
}

export class TransformGraphAnalyzer {
  // Every search is bounded by both depth and explored path transitions.
  findPaths(
    graph: TransformGraph,
    startNodeId: TransformNodeId,
    endNodeId: TransformNodeId,
    limits: SearchLimits,
  ): readonly TransformPath[] {
    validateLimits(limits);
    if (!graph.nodes.has(startNodeId) || !graph.nodes.has(endNodeId)) {
      return [];
    }

    const adjacency = getAdjacency(graph);
    const paths: TransformPath[] = [];
    const state: SearchState = {
      exploredTransitions: 0,
      maxObservedDepth: 0,
      halted: false,
    };

    const visit = (
      nodeId: TransformNodeId,
      steps: TransformPathStep[],
    ): void => {
      if (state.halted) {
        return;
      }
      state.maxObservedDepth = Math.max(state.maxObservedDepth, steps.length);
      if (nodeId === endNodeId) {
        if (paths.length < limits.maxPaths) {
          paths.push(createPath(startNodeId, endNodeId, [...steps]));
        }
        return;
      }
      if (steps.length >= limits.maxDepth) {
        return;
      }

      for (const edge of adjacency.get(nodeId) ?? []) {
        if (state.exploredTransitions >= limits.maxPaths) {
          state.halted = true;
          return;
        }
        state.exploredTransitions += 1;
        steps.push(edgeToStep(edge));
        visit(edge.targetNodeId, steps);
        steps.pop();
        if (state.halted || paths.length >= limits.maxPaths) {
          return;
        }
      }
    };

    visit(startNodeId, []);
    return paths;
  }

  findCycles(
    graph: TransformGraph,
    limits: SearchLimits,
  ): readonly TransformCycle[] {
    validateLimits(limits);
    const adjacency = getAdjacency(graph);
    const nodeIds = [...graph.nodes.keys()];
    const cycles = new Map<string, TransformCycle>();
    const state: SearchState = {
      exploredTransitions: 0,
      maxObservedDepth: 0,
      halted: false,
    };

    for (const startNodeId of nodeIds) {
      if (state.halted) {
        break;
      }
      const visit = (
        nodeId: TransformNodeId,
        steps: TransformPathStep[],
        visited: Set<TransformNodeId>,
      ): void => {
        if (state.halted || steps.length >= limits.maxDepth) {
          return;
        }

        for (const edge of adjacency.get(nodeId) ?? []) {
          if (state.exploredTransitions >= limits.maxPaths) {
            state.halted = true;
            return;
          }
          state.exploredTransitions += 1;
          const step = edgeToStep(edge);
          steps.push(step);
          state.maxObservedDepth = Math.max(
            state.maxObservedDepth,
            steps.length,
          );

          if (edge.targetNodeId === startNodeId) {
            const cycle = canonicalCycle(steps);
            cycles.set(cycle.steps.map((item) => item.edgeId).join("|"), cycle);
          } else if (!visited.has(edge.targetNodeId)) {
            visited.add(edge.targetNodeId);
            visit(edge.targetNodeId, steps, visited);
            visited.delete(edge.targetNodeId);
          }

          steps.pop();
          if (state.halted) {
            return;
          }
        }
      };

      visit(startNodeId, [], new Set([startNodeId]));
    }

    return [...cycles.values()];
  }

  findConvergences(
    graph: TransformGraph,
    limits: SearchLimits,
  ): readonly TransformConvergence[] {
    const { paths } = enumerateRootPaths(graph, limits);
    const pathsByTarget = new Map<TransformNodeId, Map<string, TransformPath>>();

    for (const path of paths) {
      const targetPaths = pathsByTarget.get(path.endNodeId) ?? new Map();
      targetPaths.set(pathKey(path), path);
      pathsByTarget.set(path.endNodeId, targetPaths);
    }

    return [...pathsByTarget.entries()]
      .filter(([, targetPaths]) => targetPaths.size > 1)
      .map(([targetNodeId, targetPaths]) => {
        const uniquePaths = [...targetPaths.values()];
        return {
          targetNodeId,
          paths: uniquePaths,
          pathCount: uniquePaths.length,
        };
      });
  }

  analyze(
    graph: TransformGraph,
    limits: TransformGraphAnalyzerOptions,
  ): TransformGraphAnalysis {
    validateLimits(limits);
    const rootPaths = enumerateRootPaths(graph, limits);
    const convergences = this.findConvergences(graph, limits);

    return {
      cycles: this.findCycles(graph, limits),
      convergences,
      repeatedNodeIds: convergences.map(
        (convergence) => convergence.targetNodeId,
      ),
      frontierNodeIds: graph.frontierNodeIds,
      maxObservedDepth: rootPaths.state.maxObservedDepth,
    };
  }
}

export const transformGraphAnalyzer = new TransformGraphAnalyzer();

export function findPaths(
  graph: TransformGraph,
  startNodeId: TransformNodeId,
  endNodeId: TransformNodeId,
  limits: SearchLimits,
): readonly TransformPath[] {
  return transformGraphAnalyzer.findPaths(graph, startNodeId, endNodeId, limits);
}

export function findCycles(
  graph: TransformGraph,
  limits: SearchLimits,
): readonly TransformCycle[] {
  return transformGraphAnalyzer.findCycles(graph, limits);
}

export function findConvergences(
  graph: TransformGraph,
  limits: SearchLimits,
): readonly TransformConvergence[] {
  return transformGraphAnalyzer.findConvergences(graph, limits);
}

export function analyze(
  graph: TransformGraph,
  limits: TransformGraphAnalyzerOptions,
): TransformGraphAnalysis {
  return transformGraphAnalyzer.analyze(graph, limits);
}

export type { TransformGraphAnalyzerOptions };
