export const DATASET_CODE = "MARK_2KINGS_01_16";
export const DATASET_ID = "dataset:mark-2kings-1-16";

export function revisionId(revisionNumber: number = 1): string {
  return `revision:mark-2kings-1-16:${revisionNumber}`;
}

export function memberId(memberKey: "MARK" | "SECOND_KINGS", revisionNumber: number = 1): string {
  const suffix = revisionNumber === 1 ? "" : `:revision-${revisionNumber}`;
  return `member:mark-2kings-1-16:${memberKey === "MARK" ? "mark" : "2kings"}${suffix}`;
}

export function chapterThemeId(sequenceNo: number, revisionNumber: number = 1): string {
  const suffix = revisionNumber === 1 ? "" : `:revision-${revisionNumber}`;
  return `chapter-theme:mark-2kings-1-16:${String(sequenceNo).padStart(2, "0")}${suffix}`;
}

export function chapterMemberId(sequenceNo: number, memberKey: "MARK" | "SECOND_KINGS", revisionNumber: number = 1): string {
  const suffix = revisionNumber === 1 ? "" : `:revision-${revisionNumber}`;
  return `chapter-member:mark-2kings-1-16:${String(sequenceNo).padStart(2, "0")}:${memberKey === "MARK" ? "mark" : "2kings"}${suffix}`;
}

export function stepId(sequenceNo: number, displayOrder: number, revisionNumber: number = 1): string {
  const suffix = revisionNumber === 1 ? "" : `:revision-${revisionNumber}`;
  return `step:mark-2kings-1-16:${String(sequenceNo).padStart(2, "0")}:${String(displayOrder).padStart(3, "0")}${suffix}`;
}

export function stepMemberId(sequenceNo: number, displayOrder: number, memberKey: "MARK" | "SECOND_KINGS", revisionNumber: number = 1): string {
  const suffix = revisionNumber === 1 ? "" : `:revision-${revisionNumber}`;
  return `step-member:mark-2kings-1-16:${String(sequenceNo).padStart(2, "0")}:${String(displayOrder).padStart(3, "0")}:${memberKey === "MARK" ? "mark" : "2kings"}${suffix}`;
}

export function transitionId(fromSequence: number, toSequence: number, revisionNumber: number = 1): string {
  const suffix = revisionNumber === 1 ? "" : `:revision-${revisionNumber}`;
  return `transition:mark-2kings-1-16:${String(fromSequence).padStart(2, "0")}:${String(toSequence).padStart(2, "0")}${suffix}`;
}
