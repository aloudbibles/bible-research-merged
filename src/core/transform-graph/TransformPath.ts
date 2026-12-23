import type { CandidateTransformLabel } from "../scripture/candidateChapterTransforms.js";
import type { TransformEdgeId } from "./TransformEdge.js";
import type { TransformNodeId } from "./TransformNode.js";

export interface TransformPathStep {
  readonly edgeId: TransformEdgeId;
  readonly transform: CandidateTransformLabel;
  readonly sourceAbsoluteChapter: number;
  readonly targetAbsoluteChapter: number;
}

export interface TransformPath {
  readonly startNodeId: TransformNodeId;
  readonly endNodeId: TransformNodeId;
  readonly steps: readonly TransformPathStep[];
  readonly depth: number;
}

export interface TransformCycle {
  readonly startNodeId: TransformNodeId;
  readonly steps: readonly TransformPathStep[];
  readonly length: number;
  readonly signature: readonly CandidateTransformLabel[];
}

export interface TransformConvergence {
  readonly targetNodeId: TransformNodeId;
  readonly paths: readonly TransformPath[];
  readonly pathCount: number;
}
