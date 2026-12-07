import { useEffect, useMemo, useRef, useState } from "react";
import type { ReviewedThemeMember, ReviewedThemeStep } from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import {
  planParallelPassageRequests,
  stableRequestKey,
  type ParallelPassageReadCapability,
  type ParallelPassagePlan,
  type PassageBlock,
  type ParallelPassageReadResult,
} from "../../application/formulaThemeChain/ParallelPassageReadModel.js";

export type PassageSideState =
  | { readonly status: "idle" }
  | { readonly status: "loading"; readonly requestKey: string }
  | { readonly status: "available"; readonly requestKey: string; readonly passages: readonly PassageBlock[] }
  | { readonly status: "verse-unavailable"; readonly requestKey: string; readonly passages: readonly PassageBlock[]; readonly requestedVerseNumber: number }
  | { readonly status: "chapter-unavailable"; readonly requestKey: string; readonly passages: readonly PassageBlock[] }
  | { readonly status: "work-unavailable"; readonly requestKey: string; readonly passages: readonly PassageBlock[] }
  | { readonly status: "invalid-request"; readonly requestKey: string; readonly message: string }
  | { readonly status: "unmapped"; readonly reason: string }
  | { readonly status: "error"; readonly requestKey: string; readonly message: string };

interface ParallelPassageViewProps {
  readonly step: ReviewedThemeStep;
  readonly members: readonly ReviewedThemeMember[];
  readonly leftMemberId: string;
  readonly rightMemberId: string;
  readonly readCapability: ParallelPassageReadCapability | null;
  readonly active: boolean;
  readonly leftWorkCode?: string | null;
  readonly rightWorkCode?: string | null;
}

function memberLabel(member: ReviewedThemeMember): string {
  return member.memberKey || member.memberId;
}

function passageRangeLabel(request: ParallelPassageRequestLike & { readonly bookCode: string }): string {
  const chapter = request.startChapter === request.endChapter
    ? String(request.startChapter)
    : `${request.startChapter}-${request.endChapter}`;
  if (request.startVerse === null && request.endVerse === null) return `${chapter}章全章`;
  if (request.startVerse === null) return `${chapter}章至经节${request.endVerse}`;
  if (request.endVerse === null) return `${chapter}章经节${request.startVerse}起`;
  return `${chapter}章${request.startVerse}-${request.endVerse}节`;
}

interface ParallelPassageRequestLike {
  readonly bookCode: string;
  readonly startChapter: number;
  readonly endChapter: number;
  readonly startAbsoluteChapter: number;
  readonly endAbsoluteChapter: number;
  readonly startVerse: number | null;
  readonly endVerse: number | null;
}

function Side({
  step,
  member,
  readCapability,
  active,
  workCodeOverride,
}: {
  readonly step: ReviewedThemeStep;
  readonly member: ReviewedThemeMember | null;
  readonly readCapability: ParallelPassageReadCapability | null;
  readonly active: boolean;
  readonly workCodeOverride?: string | null;
}) {
  const [retryVersion, setRetryVersion] = useState(0);
  const [state, setState] = useState<PassageSideState>({ status: "idle" });
  const generation = useRef(0);
  const memberId = member?.memberId ?? null;
  const memberContent = member
    ? step.memberContent.find((content) => content.memberId === member.memberId) ?? null
    : null;
  const memberObservation =
    step.correspondence?.trim() ||
    memberContent?.observation?.trim() ||
    step.memberContent
      .map((content) => content.observation?.trim() ?? "")
      .filter((observation) => observation.length > 0)
      .join("；") ||
    step.focus;

  const plan = useMemo<ParallelPassagePlan>(
    () => member ? planParallelPassageRequests(step, member, workCodeOverride) : { status: "none" as const, reason: "no-member" as const },
    [step.themeStepId, member?.memberId, member?.workCode, member?.bookCode, workCodeOverride, step.memberContent, member],
  );
  const planKey = plan.status === "ready"
    ? plan.requests.map(stableRequestKey).join("|")
    : `${plan.status}:${"reason" in plan ? plan.reason : ""}`;

  useEffect(() => {
    const currentGeneration = ++generation.current;
    if (!active) {
      setState({ status: "idle" });
      return;
    }
    if (!member) {
      setState({ status: "unmapped", reason: "正式成员身份未登记。" });
      return;
    }
    if (!readCapability) {
      setState({ status: "unmapped", reason: "当前运行环境没有只读经文 Repository 能力。" });
      return;
    }
    if (plan.status === "none") {
      if (plan.reason === "none-reference") setState({ status: "unmapped", reason: "此成员没有登记经文引用。" });
      else if (plan.reason === "no-anchor") setState({ status: "unmapped", reason: "引用已登记，但没有可读取锚点。" });
      else setState({ status: "unmapped", reason: "当前 Step 没有此正式成员的成员内容。" });
      return;
    }
    if (plan.status === "unmapped") {
      setState({ status: "unmapped", reason: plan.reason });
      return;
    }
    if (plan.status === "invalid-request") {
      setState({ status: "invalid-request", requestKey: `${step.themeStepId}:${memberId}:invalid`, message: plan.reason });
      return;
    }

    const requestKey = plan.requests.map(stableRequestKey).join("|");
    setState({ status: "loading", requestKey });
    void (async () => {
      const passages: PassageBlock[] = [];
      let firstIssue: ParallelPassageReadResult | null = null;
      for (const request of plan.requests) {
        try {
          const result = await readCapability.read(request);
          if (generation.current !== currentGeneration) return;
          if (result.status === "available") {
            passages.push({
              request,
              chapterNumber: result.chapterNumber,
              verses: result.verses,
            });
          } else if (!firstIssue) {
            firstIssue = result;
          }
        } catch (error: unknown) {
          if (generation.current !== currentGeneration) return;
          setState({
            status: "error",
            requestKey,
            message: error instanceof Error ? error.message : "经文读取失败。",
          });
          return;
        }
      }
      if (generation.current !== currentGeneration) return;
      if (!firstIssue) {
        setState({ status: "available", requestKey, passages });
      } else if (firstIssue.status === "work-unavailable") {
        setState({ status: "work-unavailable", requestKey, passages });
      } else if (firstIssue.status === "chapter-unavailable") {
        setState({ status: "chapter-unavailable", requestKey, passages });
      } else if (firstIssue.status === "verse-unavailable") {
        setState({ status: "verse-unavailable", requestKey, passages, requestedVerseNumber: firstIssue.requestedVerseNumber });
      } else {
        setState({ status: "invalid-request", requestKey, message: firstIssue.reason });
      }
    })();
  }, [step.themeStepId, memberId, planKey, readCapability, retryVersion, active]);

  return (
    <section className="parallel-passage-side" aria-label={member ? memberLabel(member) : "未登记成员"}>
      <h3>{member ? memberLabel(member) : "未登记成员"}</h3>
      {member && (
        <p className="parallel-passage-member-meta">
          成员：{member.memberId} · Work：{workCodeOverride ?? member.workCode ?? "未登记"}
        </p>
      )}
      {member && (
        <>
          <p><strong>observation：</strong>{memberObservation}</p>
          {memberContent?.sourceReference && (
            <p><strong>sourceReference：</strong>{memberContent.sourceReference}</p>
          )}
          <p>evidenceStrength：{step.evidenceStrength} · supportAssessment：{step.supportAssessment}</p>
        </>
      )}
      {state.status === "idle" && <p role="status">等待只读请求。</p>}
      {state.status === "loading" && <p role="status">正在读取经文…</p>}
      {state.status === "unmapped" && <p className="theme-relation-research-empty">{state.reason}</p>}
      {state.status === "invalid-request" && <p role="alert" className="theme-relation-research-error">{state.message}</p>}
      {state.status === "work-unavailable" && <p role="alert" className="theme-relation-research-error">指定 Work 不可用。</p>}
      {state.status === "chapter-unavailable" && <p role="alert" className="theme-relation-research-error">指定章节不可用。</p>}
      {state.status === "verse-unavailable" && <p role="alert" className="theme-relation-research-error">经节 {state.requestedVerseNumber} 不可用。</p>}
      {state.status === "error" && (
        <div role="alert">
          <p className="theme-relation-research-error">经文读取失败：{state.message}</p>
          <button type="button" onClick={() => setRetryVersion((value) => value + 1)}>重试</button>
        </div>
      )}
      {(state.status === "available" || state.status === "verse-unavailable" ||
        state.status === "chapter-unavailable" || state.status === "work-unavailable") &&
        state.passages.map((passage) => (
          <section key={`${passage.request.anchorId}:${passage.request.startAbsoluteChapter}:${passage.request.startVerse ?? "x"}-${passage.request.endVerse ?? "x"}`} className="parallel-passage-block">
            <p className="parallel-passage-reference">
              版本：{passage.request.workCode} · 书卷：{passage.request.bookCode} · 范围：{passageRangeLabel(passage.request)}
            </p>
            <p className="parallel-passage-reference">
              原始引用：{passage.request.sourceReference}
            </p>
            {passage.verses.length > 0 ? (
              <ol>
                {passage.verses.map((verse) => (
                  <li key={`${verse.workCode}:${verse.bookNumber}:${verse.chapterNumber}:${verse.verseNumber}`}>
                    <span>{verse.verseNumber}</span> {verse.text}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="theme-relation-research-empty">Repository 未返回本范围经文。</p>
            )}
          </section>
        ))}
    </section>
  );
}

export function ParallelPassageView({
  step,
  members,
  leftMemberId,
  rightMemberId,
  readCapability,
  active,
  leftWorkCode,
  rightWorkCode,
}: ParallelPassageViewProps) {
  const leftMember = members.find((member) => member.memberId === leftMemberId) ?? null;
  const rightMember = members.find((member) => member.memberId === rightMemberId) ?? null;
  return (
    <div className="parallel-passage-view">
      <Side step={step} member={leftMember} readCapability={readCapability} active={active} workCodeOverride={leftWorkCode} />
      <Side step={step} member={rightMember} readCapability={readCapability} active={active} workCodeOverride={rightWorkCode} />
    </div>
  );
}
