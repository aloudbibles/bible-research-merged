export const DATASET_CODE = "MARK_2KINGS_01_16";
export const DATASET_ID = "dataset:mark-2kings-1-16";

export function revisionId(): string {
  return "revision:mark-2kings-1-16:1";
}

export function memberId(memberKey: "MARK" | "SECOND_KINGS"): string {
  return `member:mark-2kings-1-16:${memberKey === "MARK" ? "mark" : "2kings"}`;
}

export function chapterThemeId(sequenceNo: number): string {
  return `chapter-theme:mark-2kings-1-16:${String(sequenceNo).padStart(2, "0")}`;
}

export function chapterMemberId(sequenceNo: number, memberKey: "MARK" | "SECOND_KINGS"): string {
  return `chapter-member:mark-2kings-1-16:${String(sequenceNo).padStart(2, "0")}:${memberKey === "MARK" ? "mark" : "2kings"}`;
}

export function stepId(sequenceNo: number, displayOrder: number): string {
  return `step:mark-2kings-1-16:${String(sequenceNo).padStart(2, "0")}:${String(displayOrder).padStart(3, "0")}`;
}

export function stepMemberId(sequenceNo: number, displayOrder: number, memberKey: "MARK" | "SECOND_KINGS"): string {
  return `step-member:mark-2kings-1-16:${String(sequenceNo).padStart(2, "0")}:${String(displayOrder).padStart(3, "0")}:${memberKey === "MARK" ? "mark" : "2kings"}`;
}

export function transitionId(fromSequence: number, toSequence: number): string {
  return `transition:mark-2kings-1-16:${String(fromSequence).padStart(2, "0")}:${String(toSequence).padStart(2, "0")}`;
}
