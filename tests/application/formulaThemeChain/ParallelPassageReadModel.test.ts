import { describe, expect, it } from "vitest";
import { planParallelPassageRequests, stableRequestKey } from "../../../src/application/formulaThemeChain/ParallelPassageReadModel.js";
import type { ReviewedThemeMember, ReviewedThemeStep } from "../../../src/core/reviewedThemeChain/ReviewedThemeChainTypes.js";

function member(memberId: string, workCode: string | null = "CUVS"): ReviewedThemeMember {
  return {
    memberId,
    memberKey: memberId,
    workCode,
    bookCode: memberId === "left" ? "2Kgs" : "Mark",
    bookLabel: memberId,
    startChapter: 1,
    endChapter: 1,
    canonicalOrder: memberId === "left" ? 1 : 2,
  };
}

describe("planParallelPassageRequests", () => {
  it("plans ordered anchors deterministically and deduplicates exact requests", () => {
    const step: ReviewedThemeStep = {
      themeStepId: "step-a",
      rowType: "STEP",
      sourceRowType: "STEP",
      stepNo: 1,
      focus: "test",
      correspondence: null,
      strengthCode: null,
      strengthLabel: null,
      anomaly: null,
      interpretation: null,
      displayOrder: 1,
      memberContent: [{
        stepMemberId: "sm-left",
        memberId: "left",
        sourceReference: "2 Kings 2",
        observation: null,
        referenceKind: "VERSE_RANGE",
        anchors: [
          {
            anchorId: "anchor-b",
            anchorOrder: 2,
            workCode: "CUVS",
            bookCode: "2Kgs",
            startChapter: 3,
            endChapter: 3,
            startVerse: 4,
            endVerse: 6,
            sourceReference: "2 Kings 3:4-6",
          },
          {
            anchorId: "anchor-a",
            anchorOrder: 1,
            workCode: "CUVS",
            bookCode: "2Kgs",
            startChapter: 2,
            endChapter: 2,
            startVerse: 9,
            endVerse: 11,
            sourceReference: "2 Kings 2:9-11",
          },
        ],
      }],
    };

    const plan = planParallelPassageRequests(step, member("left"));
    expect(plan.status).toBe("ready");
    if (plan.status !== "ready") return;
    expect(plan.requests.map((request) => request.anchorId)).toEqual(["anchor-a", "anchor-b"]);
    expect(plan.requests.every((request, index) => stableRequestKey(request).includes("step-a:left") &&
      (index === 0 || stableRequestKey(request) !== stableRequestKey(plan.requests[index - 1])))).toBe(true);
  });

  it("returns NONE and missing-anchor states without guessing", () => {
    const noneStep: ReviewedThemeStep = {
      themeStepId: "step-none",
      rowType: "STEP",
      sourceRowType: "STEP",
      stepNo: null,
      focus: "none",
      correspondence: null,
      strengthCode: null,
      strengthLabel: null,
      anomaly: null,
      interpretation: null,
      displayOrder: 1,
      memberContent: [{
        stepMemberId: "sm",
        memberId: "left",
        sourceReference: null,
        observation: null,
        referenceKind: "NONE",
        anchors: [],
      }],
    };
    expect(planParallelPassageRequests(noneStep, member("left")).status).toBe("none");

    const missing: ReviewedThemeStep = {
      ...noneStep,
      themeStepId: "step-missing",
      memberContent: [{
        ...noneStep.memberContent[0],
        referenceKind: "VERSE",
        anchors: [],
      }],
    };
    expect(planParallelPassageRequests(missing, member("left"))).toEqual({
      status: "none",
      reason: "no-anchor",
    });
  });

  it("splits cross-chapter anchors without clamping invalid ranges", () => {
    const step: ReviewedThemeStep = {
      themeStepId: "step-cross",
      rowType: "STEP",
      sourceRowType: "STEP",
      stepNo: null,
      focus: "cross",
      correspondence: null,
      strengthCode: null,
      strengthLabel: null,
      anomaly: null,
      interpretation: null,
      displayOrder: 1,
      memberContent: [{
        stepMemberId: "sm",
        memberId: "left",
        sourceReference: "Mark 14-15",
        observation: null,
        referenceKind: "VERSE_RANGE",
        anchors: [{
          anchorId: "cross",
          anchorOrder: 1,
          workCode: "CUVS",
          bookCode: "Mark",
          startChapter: 15,
          endChapter: 14,
          startVerse: 12,
          endVerse: 5,
          sourceReference: "Mark 14:12-15:5",
        }],
      }],
    };
    const plan = planParallelPassageRequests(step, member("left"));
    expect(plan.status).toBe("invalid-request");
  });
});
