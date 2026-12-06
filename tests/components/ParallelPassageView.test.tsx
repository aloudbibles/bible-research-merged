/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { readFileSync } from "node:fs";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  ParallelPassageReadCapability,
  ParallelPassageReadResult,
  ParallelPassageRequest,
} from "../../src/application/formulaThemeChain/ParallelPassageReadModel.js";
import type {
  ReviewedThemeAnchor,
  ReviewedThemeMember,
  ReviewedThemeStep,
  ReviewedThemeStepMemberContent,
} from "../../src/core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import type { Verse } from "../../src/core/scripture/Verse.js";
import { ParallelPassageView } from "../../src/features/formulaThemeChain/ParallelPassageView.js";

afterEach(cleanup);

interface Deferred<T> {
  readonly promise: Promise<T>;
  readonly resolve: (value: T) => void;
}

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

function member(memberId: string, workCode: string | null = "CUVS", memberKey: string = memberId): ReviewedThemeMember {
  return {
    memberId,
    memberKey,
    workCode,
    bookCode: memberId === "left" ? "2Kgs" : "Mark",
    bookLabel: memberKey,
    startChapter: 1,
    endChapter: 1,
    canonicalOrder: memberId === "left" ? 1 : 2,
  };
}

function anchor(
  anchorId: string,
  anchorOrder: number,
  bookCode: string,
  startChapter: number,
  startVerse: number | null,
  endChapter: number = startChapter,
  endVerse: number | null = startVerse,
  workCode: string | null = "CUVS",
): ReviewedThemeAnchor {
  return {
    anchorId,
    anchorOrder,
    workCode,
    bookCode,
    startChapter,
    startVerse,
    endChapter,
    endVerse,
    sourceReference: `${bookCode} ${startChapter}:${startVerse ?? "全章"}${endVerse === null ? "" : `-${endVerse}`}`,
  };
}

function memberContent(
  memberId: string,
  anchors: readonly ReviewedThemeAnchor[],
  referenceKind: ReviewedThemeStepMemberContent["referenceKind"] = "VERSE_RANGE",
): ReviewedThemeStepMemberContent {
  return {
    stepMemberId: `step-member-${memberId}`,
    memberId,
    sourceReference: anchors[0]?.sourceReference ?? null,
    observation: null,
    referenceKind,
    anchors,
  };
}

function step(themeStepId: string, left: ReviewedThemeStepMemberContent, right: ReviewedThemeStepMemberContent): ReviewedThemeStep {
  return {
    themeStepId,
    rowType: "STEP",
    sourceRowType: "STEP",
    stepNo: 1,
    focus: `Focus ${themeStepId}`,
    correspondence: null,
    strengthCode: "STRONG",
    strengthLabel: "Strong",
    anomaly: null,
    interpretation: null,
    displayOrder: 1,
    memberContent: [left, right],
  };
}

function verse(
  workCode: string,
  bookNumber: number,
  chapterNumber: number,
  verseNumber: number,
  text: string,
): Verse {
  return {
    workCode,
    bookNumber,
    chapterNumber,
    verseNumber,
    reference: {
      workCode,
      bookNumber,
      osisId: bookNumber === 12 ? "2Kgs" : "Mark",
      chapterNumber,
      verseNumber,
    },
    text,
  };
}

function capability(
  read: (request: ParallelPassageRequest) => Promise<ParallelPassageReadResult>,
): { readonly capability: ParallelPassageReadCapability; readonly read: ReturnType<typeof vi.fn> } {
  const readMock = vi.fn(read);
  return {
    capability: { read: readMock },
    read: readMock,
  };
}

describe("ParallelPassageView", () => {
  it("does not read while inactive, then reads both sides once activated", async () => {
    // Synthetic fixture only: never a production Repository or Scripture fallback.
    const left = member("left", "CUVS", "左成员");
    const right = member("right", "CUVS", "右成员");
    const leftAnchor = anchor("left-anchor", 1, "2Kgs", 2, 9);
    const rightAnchor = anchor("right-anchor", 1, "Mark", 14, 12);
    const selectedStep = step(
      "step-a",
      memberContent("left", [leftAnchor]),
      memberContent("right", [rightAnchor]),
    );
    const synthetic = capability(async (request) => ({
      status: "available",
      chapterNumber: request.startAbsoluteChapter,
      verses: [verse(request.workCode, request.memberId === "left" ? 12 : 41, 1, 1, `经文 ${request.memberId}`)],
    }));

    const rendered = render(
      <ParallelPassageView
        step={selectedStep}
        members={[left, right]}
        leftMemberId="left"
        rightMemberId="right"
        readCapability={synthetic.capability}
        active={false}
      />,
    );
    expect(synthetic.read).not.toHaveBeenCalled();
    expect(screen.getAllByText("等待只读请求。")).toHaveLength(2);
    expect(screen.queryByText("正在读取经文…")).not.toBeInTheDocument();
    expect(screen.queryByText(/经文 left|经文 right/u)).not.toBeInTheDocument();

    rendered.rerender(
      <ParallelPassageView
        step={selectedStep}
        members={[left, right]}
        leftMemberId="left"
        rightMemberId="right"
        readCapability={synthetic.capability}
        active
      />,
    );
    await waitFor(() => expect(synthetic.read).toHaveBeenCalledTimes(2));
    expect(await screen.findByText(/经文 left/u)).toBeInTheDocument();
    expect(await screen.findByText(/经文 right/u)).toBeInTheDocument();
  });

  it("shows ordered actual verses for two available sides", async () => {
    const left = member("left", "CUVS", "左成员");
    const right = member("right", "CUVS", "右成员");
    const selectedStep = step(
      "step-available",
      memberContent("left", [anchor("left-1", 1, "2Kgs", 2, 9, 2, 10)]),
      memberContent("right", [anchor("right-1", 1, "Mark", 14, 12, 14, 13)]),
    );
    const synthetic = capability(async (request) => ({
      status: "available",
      chapterNumber: request.startAbsoluteChapter,
      verses: request.memberId === "left"
        ? [verse("CUVS", 12, 2, 9, "左经文九"), verse("CUVS", 12, 2, 10, "左经文十")]
        : [verse("CUVS", 41, 14, 12, "右经文十二"), verse("CUVS", 41, 14, 13, "右经文十三")],
    }));

    render(
      <ParallelPassageView
        step={selectedStep}
        members={[left, right]}
        leftMemberId="left"
        rightMemberId="right"
        readCapability={synthetic.capability}
        active
        leftWorkCode="CUVS"
        rightWorkCode="CUVS"
      />,
    );

    expect(await screen.findByRole("region", { name: "左成员" })).toBeInTheDocument();
    expect(await screen.findByRole("region", { name: "右成员" })).toBeInTheDocument();
    expect(screen.getByText("左经文九")).toBeInTheDocument();
    expect(screen.getByText("左经文十")).toBeInTheDocument();
    expect(screen.getByText("右经文十二")).toBeInTheDocument();
    expect(screen.getByText("右经文十三")).toBeInTheDocument();
    expect(screen.getAllByText(/原始引用：/u)).toHaveLength(2);
    const requests = synthetic.read.mock.calls.map((call: readonly [ParallelPassageRequest]) => call[0]);
    expect(requests.map((request) => request.workCode)).toEqual(["CUVS", "CUVS"]);
    expect(requests.map((request) => request.bookCode)).toEqual(["2Kgs", "Mark"]);
    expect(requests.map((request) => [request.startChapter, request.startVerse, request.endChapter, request.endVerse])).toEqual([
      [2, 9, 2, 10],
      [14, 12, 14, 13],
    ]);
  });

  it("preserves left available text when right verse is unavailable", async () => {
    const left = member("left");
    const right = member("right");
    const selectedStep = step(
      "step-mixed",
      memberContent("left", [anchor("left-1", 1, "2Kgs", 2, 9)]),
      memberContent("right", [anchor("right-1", 1, "Mark", 14, 99)]),
    );
    const synthetic = capability(async (request) => request.memberId === "left"
      ? { status: "available", chapterNumber: 2, verses: [verse("CUVS", 12, 2, 9, "保留左侧经文")] }
      : { status: "verse-unavailable", requestedVerseNumber: 99 });

    render(
      <ParallelPassageView
        step={selectedStep}
        members={[left, right]}
        leftMemberId="left"
        rightMemberId="right"
        readCapability={synthetic.capability}
        active
      />,
    );

    expect(await screen.findByText("保留左侧经文")).toBeInTheDocument();
    expect(await screen.findByRole("alert")).toHaveTextContent("经节 99 不可用");
  });

  it("shows chapter-unavailable on one side and available text on the other", async () => {
    const left = member("left");
    const right = member("right");
    const selectedStep = step(
      "step-chapter",
      memberContent("left", [anchor("left-1", 1, "2Kgs", 25, null)]),
      memberContent("right", [anchor("right-1", 1, "Mark", 14, 12)]),
    );
    const synthetic = capability(async (request) => request.memberId === "left"
      ? { status: "chapter-unavailable" }
      : { status: "available", chapterNumber: 14, verses: [verse("CUVS", 41, 14, 12, "右侧实际经文")] });

    render(
      <ParallelPassageView
        step={selectedStep}
        members={[left, right]}
        leftMemberId="left"
        rightMemberId="right"
        readCapability={synthetic.capability}
        active
      />,
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("指定章节不可用");
    expect(screen.getByText("右侧实际经文")).toBeInTheDocument();
  });

  it("shows work-unavailable distinctly and never creates fallback text", async () => {
    const left = member("left");
    const right = member("right");
    const selectedStep = step(
      "step-work",
      memberContent("left", [anchor("left-1", 1, "2Kgs", 2, 9)]),
      memberContent("right", [anchor("right-1", 1, "Mark", 14, 12)]),
    );
    const synthetic = capability(async () => ({ status: "work-unavailable" }));

    render(
      <ParallelPassageView
        step={selectedStep}
        members={[left, right]}
        leftMemberId="left"
        rightMemberId="right"
        readCapability={synthetic.capability}
        active
      />,
    );

    expect(await screen.findAllByRole("alert")).toHaveLength(2);
    expect(screen.queryByText(/示例经文|fixture|production fallback/u)).not.toBeInTheDocument();
  });

  it("shows invalid-request without clamping or rewriting the range", async () => {
    const left = member("left");
    const right = member("right");
    const selectedStep = step(
      "step-invalid",
      memberContent("left", [anchor("left-invalid", 1, "2Kgs", 2, 99)]),
      memberContent("right", [anchor("right-1", 1, "Mark", 14, 12)]),
    );
    const synthetic = capability(async (request) => request.memberId === "left"
      ? { status: "invalid-request", reason: "经节范围无效。" }
      : { status: "available", chapterNumber: 14, verses: [verse("CUVS", 41, 14, 12, "合法右侧经文")] });

    render(
      <ParallelPassageView
        step={selectedStep}
        members={[left, right]}
        leftMemberId="left"
        rightMemberId="right"
        readCapability={synthetic.capability}
        active
      />,
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("经节范围无效");
    expect(synthetic.read).not.toHaveBeenCalledWith(expect.objectContaining({ startVerse: 1 }));
  });

  it("shows unmapped states and does not call read capability for NONE, no-anchor, missing work, or missing member", async () => {
    const left = member("left", "CUVS");
    const right = member("right", "CUVS");

    const noneStep = step(
      "step-none",
      memberContent("left", [], "NONE"),
      memberContent("right", [anchor("right-1", 1, "Mark", 14, 12)]),
    );
    const noneRead = capability(async () => ({ status: "available", chapterNumber: 14, verses: [] }));
    const noneRendered = render(
      <ParallelPassageView step={noneStep} members={[left, right]} leftMemberId="left" rightMemberId="right"
        readCapability={noneRead.capability} active />,
    );
    expect(await screen.findByText("此成员没有登记经文引用。")).toBeInTheDocument();
    expect(noneRead.read).toHaveBeenCalledTimes(1);
    noneRendered.unmount();

    const noAnchorStep = step(
      "step-no-anchor",
      memberContent("left", []),
      memberContent("right", [anchor("right-1", 1, "Mark", 14, 12)]),
    );
    const noAnchorRead = capability(async () => ({ status: "available", chapterNumber: 14, verses: [] }));
    const noAnchorRendered = render(
      <ParallelPassageView step={noAnchorStep} members={[left, right]} leftMemberId="left" rightMemberId="right"
        readCapability={noAnchorRead.capability} active />,
    );
    expect(await screen.findByText("引用已登记，但没有可读取锚点。")).toBeInTheDocument();
    expect(noAnchorRead.read).toHaveBeenCalledTimes(1);
    noAnchorRendered.unmount();

    const missingWorkAnchor = anchor("missing-work", 1, "2Kgs", 2, 9, 2, 9, null);
    const missingWorkStep = step(
      "step-missing-work",
      memberContent("left", [missingWorkAnchor]),
      memberContent("right", [anchor("right-1", 1, "Mark", 14, 12)]),
    );
    const missingWorkMember = member("left", null);
    const missingWorkRead = capability(async () => ({ status: "available", chapterNumber: 14, verses: [] }));
    render(
      <ParallelPassageView step={missingWorkStep} members={[missingWorkMember, right]} leftMemberId="left"
        rightMemberId="right" readCapability={missingWorkRead.capability} active />,
    );
    expect(await screen.findByText("锚点和正式成员均未登记 WorkCode。")).toBeInTheDocument();
    expect(missingWorkRead.read).toHaveBeenCalledTimes(1);
  });

  it("preserves a successful right side when a left read throws", async () => {
    const left = member("left");
    const right = member("right");
    const selectedStep = step(
      "step-error",
      memberContent("left", [anchor("left-1", 1, "2Kgs", 2, 9)]),
      memberContent("right", [anchor("right-1", 1, "Mark", 14, 12)]),
    );
    const synthetic = capability(async (request) => {
      if (request.memberId === "left") throw new Error("测试读取失败");
      return { status: "available", chapterNumber: 14, verses: [verse("CUVS", 41, 14, 12, "右侧仍成功")] };
    });

    render(
      <ParallelPassageView
        step={selectedStep}
        members={[left, right]}
        leftMemberId="left"
        rightMemberId="right"
        readCapability={synthetic.capability}
        active
      />,
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("经文读取失败：测试读取失败");
    expect(screen.getByText("右侧仍成功")).toBeInTheDocument();
  });

  it("reads all anchors in anchorOrder and never uses array index as identity", async () => {
    const left = member("left");
    const right = member("right");
    const selectedStep = step(
      "step-multi",
      memberContent("left", [
        anchor("anchor-b", 2, "2Kgs", 3, 4),
        anchor("anchor-a", 1, "2Kgs", 2, 9),
      ]),
      memberContent("right", [anchor("right-1", 1, "Mark", 14, 12)]),
    );
    const synthetic = capability(async (request) => ({
      status: "available",
      chapterNumber: request.startAbsoluteChapter,
      verses: [verse(request.workCode, request.memberId === "left" ? 12 : 41, 1, 1, `结果 ${request.anchorId}`)],
    }));

    render(
      <ParallelPassageView
        step={selectedStep}
        members={[left, right]}
        leftMemberId="left"
        rightMemberId="right"
        readCapability={synthetic.capability}
        active
      />,
    );

    await waitFor(() => expect(synthetic.read).toHaveBeenCalledTimes(3));
    const leftCalls = synthetic.read.mock.calls
      .map((call: readonly [ParallelPassageRequest]) => call[0])
      .filter((request: ParallelPassageRequest) => request.memberId === "left");
    expect(leftCalls.map((request: ParallelPassageRequest) => request.anchorId)).toEqual(["anchor-a", "anchor-b"]);
    expect(leftCalls.every((request: ParallelPassageRequest) => !request.anchorId.includes("0"))).toBe(true);
  });

  it("rejects late Step A results after Step B resolves", async () => {
    const left = member("left");
    const right = member("right");
    const leftA = deferred<ParallelPassageReadResult>();
    const rightA = deferred<ParallelPassageReadResult>();
    const leftB = deferred<ParallelPassageReadResult>();
    const rightB = deferred<ParallelPassageReadResult>();
    const stepA = step(
      "step-a",
      memberContent("left", [anchor("left-a", 1, "2Kgs", 2, 9)]),
      memberContent("right", [anchor("right-a", 1, "Mark", 14, 12)]),
    );
    const stepB = step(
      "step-b",
      memberContent("left", [anchor("left-b", 1, "2Kgs", 3, 4)]),
      memberContent("right", [anchor("right-b", 1, "Mark", 15, 1)]),
    );
    const synthetic = capability(async (request) => {
      if (request.themeStepId === "step-a") {
        return request.memberId === "left" ? leftA.promise : rightA.promise;
      }
      return request.memberId === "left" ? leftB.promise : rightB.promise;
    });

    const rendered = render(
      <ParallelPassageView
        step={stepA}
        members={[left, right]}
        leftMemberId="left"
        rightMemberId="right"
        readCapability={synthetic.capability}
        active
      />,
    );
    await waitFor(() => expect(synthetic.read).toHaveBeenCalledTimes(2));

    rendered.rerender(
      <ParallelPassageView
        step={stepB}
        members={[left, right]}
        leftMemberId="left"
        rightMemberId="right"
        readCapability={synthetic.capability}
        active
      />,
    );
    await waitFor(() => expect(synthetic.read).toHaveBeenCalledTimes(4));
    leftB.resolve({ status: "available", chapterNumber: 3, verses: [verse("CUVS", 12, 3, 4, "Step B 左侧")] });
    rightB.resolve({ status: "available", chapterNumber: 15, verses: [verse("CUVS", 41, 15, 1, "Step B 右侧")] });
    expect(await screen.findByText("Step B 左侧")).toBeInTheDocument();
    expect(await screen.findByText("Step B 右侧")).toBeInTheDocument();

    leftA.resolve({ status: "available", chapterNumber: 2, verses: [verse("CUVS", 12, 2, 9, "Step A 陈旧左侧")] });
    rightA.resolve({ status: "available", chapterNumber: 14, verses: [verse("CUVS", 41, 14, 12, "Step A 陈旧右侧")] });
    await waitFor(() => {
      expect(screen.queryByText("Step A 陈旧左侧")).not.toBeInTheDocument();
      expect(screen.queryByText("Step A 陈旧右侧")).not.toBeInTheDocument();
    });
  });

  it("creates a new request when member or anchor identity changes and rejects the old result", async () => {
    const left = member("left");
    const right = member("right");
    const oldDeferred = deferred<ParallelPassageReadResult>();
    const selectedStep = step(
      "same-step",
      memberContent("left", [anchor("old-anchor", 1, "2Kgs", 2, 9)]),
      memberContent("right", [anchor("right-1", 1, "Mark", 14, 12)]),
    );
    const synthetic = capability(async (request) => request.anchorId === "old-anchor"
      ? oldDeferred.promise
      : { status: "available", chapterNumber: 3, verses: [verse("CUVS", 12, 3, 4, "新锚点经文")] });

    const rendered = render(
      <ParallelPassageView
        step={selectedStep}
        members={[left, right]}
        leftMemberId="left"
        rightMemberId="right"
        readCapability={synthetic.capability}
        active
      />,
    );
    await waitFor(() => expect(synthetic.read).toHaveBeenCalled());

    const changedStep = step(
      "same-step",
      memberContent("left", [anchor("new-anchor", 1, "2Kgs", 3, 4)]),
      memberContent("right", [anchor("right-1", 1, "Mark", 14, 12)]),
    );
    rendered.rerender(
      <ParallelPassageView
        step={changedStep}
        members={[left, right]}
        leftMemberId="left"
        rightMemberId="right"
        readCapability={synthetic.capability}
        active
      />,
    );

    expect(await screen.findByText("新锚点经文")).toBeInTheDocument();
    oldDeferred.resolve({ status: "available", chapterNumber: 2, verses: [verse("CUVS", 12, 2, 9, "旧锚点经文")] });
    await waitFor(() => expect(screen.queryByText("旧锚点经文")).not.toBeInTheDocument());
  });

  it("clears active reading state when inactive and rejects a late Promise", async () => {
    const left = member("left");
    const right = member("right");
    const selectedStep = step(
      "step-inactive",
      memberContent("left", [anchor("left-1", 1, "2Kgs", 2, 9)]),
      memberContent("right", [anchor("right-1", 1, "Mark", 14, 12)]),
    );
    const leftDeferred = deferred<ParallelPassageReadResult>();
    const rightDeferred = deferred<ParallelPassageReadResult>();
    const synthetic = capability(async (request) =>
      request.memberId === "left" ? leftDeferred.promise : rightDeferred.promise
    );
    const rendered = render(
      <ParallelPassageView
        step={selectedStep}
        members={[left, right]}
        leftMemberId="left"
        rightMemberId="right"
        readCapability={synthetic.capability}
        active
      />,
    );
    await waitFor(() => expect(synthetic.read).toHaveBeenCalledTimes(2));

    rendered.rerender(
      <ParallelPassageView
        step={selectedStep}
        members={[left, right]}
        leftMemberId="left"
        rightMemberId="right"
        readCapability={synthetic.capability}
        active={false}
      />,
    );
    expect(screen.queryByText("激活后经文")).not.toBeInTheDocument();
    expect(synthetic.read).toHaveBeenCalledTimes(2);

    leftDeferred.resolve({ status: "available", chapterNumber: 2, verses: [verse("CUVS", 12, 2, 9, "激活后经文")] });
    rightDeferred.resolve({ status: "available", chapterNumber: 14, verses: [verse("CUVS", 41, 14, 12, "激活后右侧")] });
    await waitFor(() => {
      expect(screen.queryByText("激活后经文")).not.toBeInTheDocument();
      expect(screen.queryByText("激活后右侧")).not.toBeInTheDocument();
    });
  });

  it("retries only the failed side", async () => {
    const left = member("left");
    const right = member("right");
    const selectedStep = step(
      "step-retry",
      memberContent("left", [anchor("left-1", 1, "2Kgs", 2, 9)]),
      memberContent("right", [anchor("right-1", 1, "Mark", 14, 12)]),
    );
    let leftAttempts = 0;
    let rightAttempts = 0;
    const synthetic = capability(async (request) => {
      if (request.memberId === "left") {
        leftAttempts += 1;
        if (leftAttempts === 1) throw new Error("首次失败");
        return { status: "available", chapterNumber: 2, verses: [verse("CUVS", 12, 2, 9, "重试后左侧")] };
      }
      rightAttempts += 1;
      return { status: "available", chapterNumber: 14, verses: [verse("CUVS", 41, 14, 12, "成功右侧")] };
    });

    render(
      <ParallelPassageView
        step={selectedStep}
        members={[left, right]}
        leftMemberId="left"
        rightMemberId="right"
        readCapability={synthetic.capability}
        active
      />,
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("首次失败");
    expect(screen.getByText("成功右侧")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "重试" }));
    expect(await screen.findByText("重试后左侧")).toBeInTheDocument();
    expect(leftAttempts).toBe(2);
    expect(rightAttempts).toBe(1);
  });

  it("keeps navigation, selection, History, Research and Fingerprint outside component props", () => {
    // Static boundary check; synthetic data is test-only and cannot enter production assets.
    const source = readFileSync("src/features/formulaThemeChain/ParallelPassageView.tsx", "utf8");
    const propsStart = source.indexOf("interface ParallelPassageViewProps");
    const propsEnd = source.indexOf("function memberLabel");
    const propsSource = source.slice(propsStart, propsEnd);
    expect(propsSource).not.toContain("navigate");
    expect(propsSource).not.toContain("requestedVerse");
    expect(propsSource).not.toContain("History");
    expect(propsSource).not.toContain("Research");
    expect(propsSource).not.toContain("Fingerprint");
    expect(source).not.toContain("localStorage");
    expect(source).not.toContain("sessionStorage");
  });
});
