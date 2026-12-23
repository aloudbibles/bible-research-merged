import {
  applyCandidateChapterTransform,
  CANDIDATE_TRANSFORM_LABELS,
  type CandidateTransformLabel,
} from "../scripture/candidateChapterTransforms.js";
import {
  absoluteChapterToBookChapter,
} from "../scripture/chapterCoordinates.js";
import { TOTAL_CHAPTERS } from "../scripture/standardBookStructure.js";
import type { TransformEdge, TransformEdgeId } from "./TransformEdge.js";
import type {
  TransformCandidate,
  TransformExpansion,
  TransformGraph,
  TransformGraphBuildInput,
} from "./TransformGraph.js";
import { createTransformNode, type TransformNode, type TransformNodeId } from "./TransformNode.js";

export const DEFAULT_TRANSFORMS: readonly CandidateTransformLabel[] =
  CANDIDATE_TRANSFORM_LABELS;

export function expandTransformNode(
  source: TransformNode,
): TransformExpansion {
  const candidates: TransformCandidate[] = [];

  for (const transform of CANDIDATE_TRANSFORM_LABELS) {
    const result = applyCandidateChapterTransform(
      transform,
      source.absoluteChapterNumber,
    );
    if (!result.valid) {
      throw new RangeError(result.error);
    }

    candidates.push({
      transform,
      sourceAbsoluteChapter: source.absoluteChapterNumber,
      rawModuloResult: result.value.rawModuloResult,
      targetAbsoluteChapter: result.value.normalizedAbsoluteChapter,
      targetBookNumber: result.value.resolvedChapter.bookNumber,
      targetChapterNumber: result.value.resolvedChapter.chapterNumber,
    });
  }

  return { source, candidates };
}

function isCandidateTransformLabel(
  transform: string,
): transform is CandidateTransformLabel {
  return CANDIDATE_TRANSFORM_LABELS.some((label) => label === transform);
}

function validateOptions(options: TransformGraphBuildInput): void {
  const root = absoluteChapterToBookChapter(options.rootAbsoluteChapter);
  if (!root.valid) {
    throw new RangeError(root.error);
  }
  if (!Number.isInteger(options.maxDepth) || options.maxDepth < 0) {
    throw new RangeError("maxDepth must be a non-negative integer.");
  }

  for (const transform of options.transforms ?? DEFAULT_TRANSFORMS) {
    if (!isCandidateTransformLabel(transform)) {
      throw new RangeError(`Unknown candidate transform: ${String(transform)}`);
    }
  }
}

function createEdge(
  source: TransformNode,
  candidate: TransformCandidate,
): TransformEdge {
  const targetNodeId: TransformNodeId =
    `chapter:${candidate.targetAbsoluteChapter}`;
  const id: TransformEdgeId =
    `${source.id}:${candidate.transform}:${targetNodeId}`;

  return {
    id,
    sourceNodeId: source.id,
    targetNodeId,
    transform: candidate.transform,
    inputAbsoluteChapter: candidate.sourceAbsoluteChapter,
    rawModuloResult: candidate.rawModuloResult,
    normalizedAbsoluteChapter: candidate.targetAbsoluteChapter,
  };
}

export function buildTransformGraph(
  options: TransformGraphBuildInput,
): TransformGraph {
  validateOptions(options);
  const transforms = options.transforms ?? DEFAULT_TRANSFORMS;
  const root = createTransformNode(options.rootAbsoluteChapter);
  const nodes = new Map<TransformNodeId, TransformNode>([[root.id, root]]);
  const depths = new Map<TransformNodeId, number>([[root.id, 0]]);
  const queue: TransformNodeId[] = [root.id];
  const edges: TransformEdge[] = [];
  const edgeIds = new Set<TransformEdgeId>();
  const frontierNodeIds: TransformNodeId[] = [];

  for (let queueIndex = 0; queueIndex < queue.length; queueIndex += 1) {
    const sourceNodeId = queue[queueIndex];
    const source = nodes.get(sourceNodeId);
    const sourceDepth = depths.get(sourceNodeId);
    if (!source || sourceDepth === undefined) {
      throw new Error("Transform graph queue is inconsistent.");
    }

    if (sourceDepth >= options.maxDepth) {
      frontierNodeIds.push(sourceNodeId);
      continue;
    }

    const candidates = expandTransformNode(source).candidates;
    for (const candidate of candidates) {
      if (!transforms.includes(candidate.transform)) {
        continue;
      }

      const edge = createEdge(source, candidate);
      if (!edgeIds.has(edge.id)) {
        edgeIds.add(edge.id);
        edges.push(edge);
      }

      if (!nodes.has(edge.targetNodeId)) {
        const targetNode = createTransformNode(
          candidate.targetAbsoluteChapter,
        );
        nodes.set(targetNode.id, targetNode);
        depths.set(targetNode.id, sourceDepth + 1);
        queue.push(targetNode.id);
      }
    }
  }

  return {
    coordinateSystem: "66/1189",
    totalChapters: TOTAL_CHAPTERS,
    rootNodeId: root.id,
    nodes,
    edges,
    maxDepth: options.maxDepth,
    frontierNodeIds,
  };
}
