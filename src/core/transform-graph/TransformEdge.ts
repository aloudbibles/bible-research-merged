import type { CandidateTransformLabel } from "../scripture/candidateChapterTransforms.js";
import type { TransformNodeId } from "./TransformNode.js";

export type TransformEdgeId =
  `${TransformNodeId}:${CandidateTransformLabel}:${TransformNodeId}`;

export interface TransformEdge {
  readonly id: TransformEdgeId;
  readonly sourceNodeId: TransformNodeId;
  readonly targetNodeId: TransformNodeId;
  readonly transform: CandidateTransformLabel;
  readonly inputAbsoluteChapter: number;
  readonly rawModuloResult: number;
  readonly normalizedAbsoluteChapter: number;
}
