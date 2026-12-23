import { useEffect, useMemo, useRef, useState } from "react";
import type { BibleRepository } from "../../core/repository/BibleRepository.js";
import type {
  ReviewedThemeChainOverview,
  ReviewedThemeStep,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import {
  createParallelPassageReadCapability,
  planParallelPassageRequests,
  type ParallelPassageRequest,
  type ParallelPassageReadResult,
} from "../../application/formulaThemeChain/ParallelPassageReadModel.js";

interface ReviewedStepScriptureViewProps {
  readonly step: ReviewedThemeStep;
  readonly overview: ReviewedThemeChainOverview;
  readonly repository?: BibleRepository;
  readonly leftWorkCode?: string | null;
  readonly rightWorkCode?: string | null;
}

interface AnchorReadState {
  readonly status: "loading" | "ready" | "unmapped";
  readonly request?: ParallelPassageRequest;
  readonly result?: ParallelPassageReadResult;
  readonly message?: string;
}

export function ReviewedStepScriptureView({
  step,
  overview,
  repository,
  leftWorkCode,
  rightWorkCode,
}: ReviewedStepScriptureViewProps) {
  const [states, setStates] = useState<readonly AnchorReadState[]>([]);
  const generation = useRef(0);
  const readCapability = useMemo(
    () => repository ? createParallelPassageReadCapability(repository) : null,
    [repository],
  );

  useEffect(() => {
    const currentGeneration = ++generation.current;
    if (!readCapability) {
      setStates([{
        status: "unmapped",
        message: "当前运行环境没有只读经文 Repository 能力。",
      }]);
      return;
    }

    const plannedReads: { readonly request: ParallelPassageRequest; readonly stateIndex: number }[] = [];
    const initialStates: AnchorReadState[] = [];
    for (let index = 0; index < overview.members.length; index += 1) {
      const member = overview.members[index]!;
      const fallback = index === 0 ? leftWorkCode : rightWorkCode;
      const memberWorkCode = member.workCode ?? fallback ?? null;
      const plan = planParallelPassageRequests(step, member, memberWorkCode);
      if (plan.status === "ready") {
        plan.requests.forEach((request) => {
          plannedReads.push({ request, stateIndex: initialStates.length });
          initialStates.push({ status: "loading" });
        });
      } else if (plan.status === "none") {
        initialStates.push({ status: "unmapped", message: "此成员没有可读取的经文锚点。" });
      } else if (plan.status === "unmapped") {
        initialStates.push({ status: "unmapped", message: plan.reason });
      } else {
        initialStates.push({ status: "unmapped", message: plan.reason });
      }
    }
    setStates(initialStates);

    void (async () => {
      const nextStates = [...initialStates];
      for (const { request, stateIndex } of plannedReads) {
        try {
          const result = await readCapability.read(request);
          if (generation.current !== currentGeneration) return;
          nextStates[stateIndex] = { status: "ready", request, result };
        } catch (error: unknown) {
          if (generation.current !== currentGeneration) return;
          nextStates[stateIndex] = {
            status: "unmapped",
            message: error instanceof Error ? `经文读取失败：${error.message}` : "经文读取失败。",
          };
        }
      }
      if (generation.current === currentGeneration) setStates(nextStates);
    })();
  }, [step.themeStepId, overview, readCapability, leftWorkCode, rightWorkCode]);

  return (
    <section aria-label="当前Step真实Anchor经文">
      <h3>经文</h3>
      {states.length === 0 ? (
        <p role="status" className="reviewed-theme-read-status">正在读取当前Step锚点经文…</p>
      ) : states.map((state, index) => (
        <article key={`${step.themeStepId}:anchor:${index}`} className="reviewed-step-scripture-anchor">
          {state.status === "loading" && <p role="status">正在读取锚点经文…</p>}
          {state.status === "unmapped" && <p role="alert" className="reviewed-theme-read-error">{state.message}</p>}
          {state.status === "ready" && state.request && state.result && (
            <>
              <h4>{state.request.bookCode} 第{state.request.startChapter}章
                {state.request.startVerse !== null
                  ? ` 第${state.request.startVerse}${state.request.endVerse !== null ? `–${state.request.endVerse}` : ""}节`
                  : " 全章"}
              </h4>
              <p>译本：{state.request.workCode} · 来源：{state.request.sourceReference}</p>
              {state.result.status === "available" && state.result.verses.length > 0 ? (
                <ol>
                  {state.result.verses.map((verse) => (
                    <li key={`${verse.workCode}:${verse.bookNumber}:${verse.chapterNumber}:${verse.verseNumber}`}>
                      <span>{verse.verseNumber}</span> {verse.text}
                    </li>
                  ))}
                </ol>
              ) : state.result.status === "chapter-unavailable" ? (
                <p role="alert">指定章节不可用。</p>
              ) : state.result.status === "work-unavailable" ? (
                <p role="alert">指定译本不可用。</p>
              ) : state.result.status === "verse-unavailable" ? (
                <p role="alert">经节 {state.result.requestedVerseNumber} 不可用。</p>
              ) : state.result.status === "invalid-request" ? (
                <p role="alert">{state.result.reason}</p>
              ) : (
                <p role="status">Repository未返回本范围经文。</p>
              )}
            </>
          )}
        </article>
      ))}
    </section>
  );
}
