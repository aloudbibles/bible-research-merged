import type { CandidateTransformLabel } from "../scripture/candidateChapterTransforms.js";
import type { TransformEdge } from "./TransformEdge.js";
import type {
  TransformCycle,
  TransformConvergence,
} from "./TransformPath.js";
import type { TransformNode, TransformNodeId } from "./TransformNode.js";

export interface TransformGraph {
  readonly coordinateSystem: "66/1189";
  readonly totalChapters: number;
  readonly rootNodeId: TransformNodeId;
  readonly nodes: ReadonlyMap<TransformNodeId, TransformNode>;
  readonly edges: readonly TransformEdge[];
  readonly maxDepth: number;
  readonly frontierNodeIds: readonly TransformNodeId[];
}

export interface TransformCandidate {
  readonly transform: CandidateTransformLabel;
  readonly sourceAbsoluteChapter: number;
  readonly rawModuloResult: number;
  readonly targetAbsoluteChapter: number;
  readonly targetBookNumber: number;
  readonly targetChapterNumber: number;
}

export interface TransformExpansion {
  readonly source: TransformNode;
  readonly candidates: readonly TransformCandidate[];
}

export interface TransformGraphAnalysis {
  readonly cycles: readonly TransformCycle[];
  readonly convergences: readonly TransformConvergence[];
  readonly repeatedNodeIds: readonly TransformNodeId[];
  readonly frontierNodeIds: readonly TransformNodeId[];
  readonly maxObservedDepth: number;
}

export interface TransformGraphBuildOptions {
  readonly rootAbsoluteChapter: number;
  readonly maxDepth: number;
  readonly transforms: readonly CandidateTransformLabel[];
}

export type TransformGraphBuildInput = Omit<
  TransformGraphBuildOptions,
  "transforms"
> & {
  readonly transforms?: readonly CandidateTransformLabel[];
};

export interface TransformGraphAnalyzerOptions {
  readonly maxDepth: number;
  /** Maximum edge transitions explored by a bounded search. */
  readonly maxPaths: number;
}
