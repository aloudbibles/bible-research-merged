import { absoluteChapterToBookChapter } from "../scripture/chapterCoordinates.js";

export type TransformNodeId = `chapter:${number}`;

export interface TransformNode {
  readonly id: TransformNodeId;
  readonly absoluteChapterNumber: number;
  readonly bookNumber: number;
  readonly chapterNumber: number;
}

export function createTransformNode(
  absoluteChapterNumber: number,
): TransformNode {
  const location = absoluteChapterToBookChapter(absoluteChapterNumber);
  if (!location.valid) {
    throw new RangeError(location.error);
  }

  return {
    id: `chapter:${absoluteChapterNumber}`,
    absoluteChapterNumber,
    bookNumber: location.value.bookNumber,
    chapterNumber: location.value.chapterNumber,
  };
}
