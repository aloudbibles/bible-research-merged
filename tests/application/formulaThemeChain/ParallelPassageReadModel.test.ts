import { describe, expect, it } from "vitest";
import {
  createParallelPassageReadCapability,
  planParallelPassageRequests,
  stableRequestKey,
} from "../../../src/application/formulaThemeChain/ParallelPassageReadModel.js";
import type { ReviewedThemeMember, ReviewedThemeStep } from "../../../src/core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import type { BibleRepository } from "../../../src/core/repository/BibleRepository.js";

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
  it("uses CUVS with the Mark anchor for a 2:1-5 Repository request", () => {
    const step: ReviewedThemeStep = {
      themeStepId: "step-mark",
      rowType: "STEP",
      sourceRowType: "STEP",
      stepNo: 1,
      focus: "Mark",
      correspondence: null,
      strengthCode: null,
      strengthLabel: null,
      anomaly: null,
      interpretation: null,
      displayOrder: 1,
      memberContent: [{
        stepMemberId: "step-member-mark",
        memberId: "mark",
        sourceReference: "可2:1–5",
        observation: null,
        referenceKind: "VERSE_RANGE",
        anchors: [{
          anchorId: "anchor-mark",
          anchorOrder: 1,
          workCode: "Mark",
          bookCode: "Mark",
          startChapter: 2,
          startVerse: 1,
          endChapter: 2,
          endVerse: 5,
          sourceReference: "可2:1–5",
        }],
      }],
    };
    const plan = planParallelPassageRequests(step, member("mark", "Mark"), "CUVS");
    expect(plan.status).toBe("ready");
    if (plan.status !== "ready") return;
    expect(plan.requests).toHaveLength(1);
    expect(plan.requests[0]).toMatchObject({
      workCode: "CUVS",
      bookCode: "Mark",
      startChapter: 2,
      endChapter: 2,
      startVerse: 1,
      endVerse: 5,
    });
  });

  it("uses CUVS with the 2Kgs anchor for a 2:1-6 Repository request", () => {
    const step: ReviewedThemeStep = {
      themeStepId: "step-2kings",
      rowType: "STEP",
      sourceRowType: "STEP",
      stepNo: 1,
      focus: "2 Kings",
      correspondence: null,
      strengthCode: null,
      strengthLabel: null,
      anomaly: null,
      interpretation: null,
      displayOrder: 1,
      memberContent: [{
        stepMemberId: "step-member-2kings",
        memberId: "2kings",
        sourceReference: "王下2:1–6",
        observation: null,
        referenceKind: "VERSE_RANGE",
        anchors: [{
          anchorId: "anchor-2kings",
          anchorOrder: 1,
          workCode: "2Kgs",
          bookCode: "2Kgs",
          startChapter: 2,
          startVerse: 1,
          endChapter: 2,
          endVerse: 6,
          sourceReference: "王下2:1–6",
        }],
      }],
    };
    const plan = planParallelPassageRequests(step, member("2kings", "2Kgs"), "CUVS");
    expect(plan.status).toBe("ready");
    if (plan.status !== "ready") return;
    expect(plan.requests).toHaveLength(1);
    expect(plan.requests[0]).toMatchObject({
      workCode: "CUVS",
      bookCode: "2Kgs",
      startChapter: 2,
      endChapter: 2,
      startVerse: 1,
      endVerse: 6,
    });
  });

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

  it("does not infer CUVS when neither the anchor nor member has a formal WorkCode", () => {
    const step: ReviewedThemeStep = {
      themeStepId: "step-unmapped",
      rowType: "STEP",
      sourceRowType: "STEP",
      stepNo: null,
      focus: "unmapped",
      correspondence: null,
      strengthCode: null,
      strengthLabel: null,
      anomaly: null,
      interpretation: null,
      displayOrder: 1,
      memberContent: [{
        stepMemberId: "step-member-unmapped",
        memberId: "left",
        sourceReference: "2Kgs 2:1-6",
        observation: null,
        referenceKind: "VERSE_RANGE",
        anchors: [{
          anchorId: "anchor-unmapped",
          anchorOrder: 1,
          workCode: null,
          bookCode: "2Kgs",
          startChapter: 2,
          startVerse: 1,
          endChapter: 2,
          endVerse: 6,
          sourceReference: "王下2:1–6",
        }],
      }],
    };
    expect(planParallelPassageRequests(step, member("left", null))).toEqual({
      status: "unmapped",
      reason: "锚点和正式成员均未登记 WorkCode。",
    });
  });

  it("returns work-unavailable when CUVS is truly absent", async () => {
    const repository = {
      getWork: async () => null,
    } as unknown as BibleRepository;
    const capability = createParallelPassageReadCapability(repository);
    const result = await capability.read({
      themeStepId: "step-mark",
      memberId: "mark",
      anchorId: "anchor-mark",
      workCode: "CUVS",
      bookCode: "Mark",
      startChapter: 2,
      endChapter: 2,
      startAbsoluteChapter: 959,
      endAbsoluteChapter: 959,
      startVerse: 1,
      endVerse: 5,
      sourceReference: "可2:1–5",
    });
    expect(result).toEqual({ status: "work-unavailable" });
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
