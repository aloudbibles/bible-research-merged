import { useEffect, useMemo, useRef, useState } from "react";
import type {
  FormulaChapterPairCapability,
  FormulaChapterPairDetail,
  FormulaChapterPairEvaluation,
} from "../../application/formulaThemeChain/FormulaChapterPairCapability.js";
import type { FormulaIndexCapability } from "../../application/formulaThemeChain/FormulaIndexCapability.js";
import type {
  FormulaScripturePreviewCapability,
  FormulaChapterPreview,
} from "../../application/formulaThemeChain/FormulaScripturePreviewCapability.js";
import type { ThemeFormula } from "../../core/formulaThemeChain/index.js";
import type {
  ReviewedThemeAnchor,
  ReviewedThemeStep,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import { CANONICAL_BOOKS } from "../../core/scripture/standardBookStructure.js";
import type { RequestedVerseRange } from "../../core/comparison-history/index.js";

export interface ThemeRelationResearchSelection {
  readonly formulaId: string;
  readonly chapterPairId: string;
  readonly selectedClaimId?: string;
}

export interface FormulaScriptureNavigationRequest {
  readonly left: {
    readonly workCode: string;
    readonly absoluteChapterNumber: number;
    readonly requestedVerseRange: RequestedVerseRange | null;
  };
  readonly right: {
    readonly workCode: string;
    readonly absoluteChapterNumber: number;
    readonly requestedVerseRange: RequestedVerseRange | null;
  };
}

export interface ThemeRelationResearchWorkspaceProps {
  readonly selection: ThemeRelationResearchSelection;
  readonly formulaIndexCapability: FormulaIndexCapability;
  readonly chapterPairCapability: FormulaChapterPairCapability;
  readonly scripturePreviewCapability?: FormulaScripturePreviewCapability;
  readonly onBackToFormulaIndex: (selection: ThemeRelationResearchSelection) => void;
  readonly onOpenReadingAndComparison: (request: FormulaScriptureNavigationRequest) => void;
}

type LoadState<T> =
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly value: T }
  | { readonly status: "empty" }
  | { readonly status: "error"; readonly message: string };

type NarrowStep = "overview" | "claims" | "detail";

function chapterLabel(bookNumber: number, chapterNumber: number): string {
  const names: Readonly<Record<number, string>> = {
    12: "列王纪下",
    41: "马可福音",
  };
  const name = names[bookNumber] ??
    CANONICAL_BOOKS.find((book) => book.bookNumber === bookNumber)?.title ??
    `书卷 ${bookNumber}`;
  return `${name} ${chapterNumber}`;
}

function memberSide(step: ReviewedThemeStep, memberKey: "2kings" | "mark") {
  return step.memberContent.find((member) =>
    member.memberId.endsWith(`:${memberKey}`) ||
    member.memberId.includes(`:${memberKey}:`)
  ) ?? null;
}

function verseRangeFromAnchors(anchors: readonly ReviewedThemeAnchor[]): RequestedVerseRange | null {
  const verseAnchor = anchors.find((anchor) =>
    anchor.startVerse !== null && anchor.endVerse !== null
  );
  if (!verseAnchor?.startVerse || !verseAnchor.endVerse) return null;
  return {
    verseStart: verseAnchor.startVerse,
    verseEnd: verseAnchor.endVerse,
  };
}

export function ThemeRelationResearchWorkspace({
  selection,
  formulaIndexCapability,
  chapterPairCapability,
  scripturePreviewCapability,
  onBackToFormulaIndex,
  onOpenReadingAndComparison,
}: ThemeRelationResearchWorkspaceProps) {
  const [narrowStep, setNarrowStep] = useState<NarrowStep>("overview");
  const [formulaState, setFormulaState] = useState<LoadState<ThemeFormula>>({ status: "loading" });
  const [pairState, setPairState] = useState<LoadState<FormulaChapterPairDetail>>({ status: "loading" });
  const [selectedClaimId, setSelectedClaimId] = useState(selection.selectedClaimId);
  const [leftPreview, setLeftPreview] = useState<FormulaChapterPreview | null>(null);
  const [rightPreview, setRightPreview] = useState<FormulaChapterPreview | null>(null);
  const overviewHeadingRef = useRef<HTMLHeadingElement>(null);
  const claimsHeadingRef = useRef<HTMLHeadingElement>(null);
  const detailHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    setFormulaState({ status: "loading" });
    void formulaIndexCapability.listFormulas(
      { query: "", publicationStatus: "all", completeness: "all" },
      controller.signal,
    ).then((formulas) => {
      if (controller.signal.aborted) return;
      const formula = formulas.find((item) => item.id === selection.formulaId);
      setFormulaState(formula ? { status: "ready", value: formula } : { status: "empty" });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) {
        setFormulaState({
          status: "error",
          message: error instanceof Error ? error.message : "Formula读取失败。",
        });
      }
    });
    return () => controller.abort();
  }, [formulaIndexCapability, selection.formulaId]);

  useEffect(() => {
    const controller = new AbortController();
    setPairState({ status: "loading" });
    void chapterPairCapability.listEvaluations(selection.formulaId, controller.signal).then(async (pairs) => {
      if (controller.signal.aborted) return;
      const pair = pairs.find((item) => item.id === selection.chapterPairId);
      if (!pair) {
        setPairState({ status: "empty" });
        return;
      }
      try {
        const detail = await chapterPairCapability.getPairDetail(pair.id, controller.signal);
        if (!controller.signal.aborted) {
          setPairState(detail ? { status: "ready", value: detail } : { status: "empty" });
        }
      } catch (error: unknown) {
        if (!controller.signal.aborted) {
          setPairState({
            status: "error",
            message: error instanceof Error ? error.message : "章节对读取失败。",
          });
        }
      }
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) {
        setPairState({
          status: "error",
          message: error instanceof Error ? error.message : "章节对读取失败。",
        });
      }
    });
    return () => controller.abort();
  }, [chapterPairCapability, selection.formulaId, selection.chapterPairId]);

  useEffect(() => {
    setSelectedClaimId(selection.selectedClaimId);
  }, [selection.selectedClaimId]);

  const pair = pairState.status === "ready" ? pairState.value.evaluation : null;
  const detail = pairState.status === "ready" ? pairState.value.chapterDetail : null;
  const steps = useMemo(
    () => detail ? [...detail.steps].sort((left, right) => left.displayOrder - right.displayOrder) : [],
    [detail],
  );
  const selectedStep = steps.find((step) => step.themeStepId === selectedClaimId) ??
    steps[0] ??
    null;

  useEffect(() => {
    if (!scripturePreviewCapability || !pair || !selectedStep) {
      setLeftPreview(null);
      setRightPreview(null);
      return;
    }
    const controller = new AbortController();
    const leftMember = memberSide(selectedStep, "2kings");
    const rightMember = memberSide(selectedStep, "mark");
    const leftRange = verseRangeFromAnchors(leftMember?.anchors ?? []);
    const rightRange = verseRangeFromAnchors(rightMember?.anchors ?? []);
    setLeftPreview(null);
    setRightPreview(null);

    if (leftRange) {
      void scripturePreviewCapability.loadChapter({
        workCode: pair.left.workCode,
        bookNumber: pair.left.bookNumber,
        chapterNumber: pair.left.chapterNumber,
        absoluteChapterNumber: pair.left.absoluteChapterNumber,
        verseStart: leftRange.verseStart,
        verseEnd: leftRange.verseEnd,
      }, controller.signal).then((preview) => {
        if (!controller.signal.aborted) setLeftPreview(preview);
      }).catch(() => undefined);
    }
    if (rightRange) {
      void scripturePreviewCapability.loadChapter({
        workCode: pair.right.workCode,
        bookNumber: pair.right.bookNumber,
        chapterNumber: pair.right.chapterNumber,
        absoluteChapterNumber: pair.right.absoluteChapterNumber,
        verseStart: rightRange.verseStart,
        verseEnd: rightRange.verseEnd,
      }, controller.signal).then((preview) => {
        if (!controller.signal.aborted) setRightPreview(preview);
      }).catch(() => undefined);
    }
    return () => controller.abort();
  }, [pair, selectedStep, scripturePreviewCapability]);

  const selectNarrowStep = (step: NarrowStep, focusHeading = true) => {
    setNarrowStep(step);
    if (focusHeading) {
      window.requestAnimationFrame(() => {
        const heading = step === "overview"
          ? overviewHeadingRef.current
          : step === "claims"
            ? claimsHeadingRef.current
            : detailHeadingRef.current;
        heading?.focus({ preventScroll: true });
      });
    }
  };

  const leftMember = selectedStep ? memberSide(selectedStep, "2kings") : null;
  const rightMember = selectedStep ? memberSide(selectedStep, "mark") : null;
  const leftReference = leftMember?.anchors.find((anchor) => anchor.sourceReference)?.sourceReference ??
    leftMember?.sourceReference ??
    "经文引用未登记";
  const rightReference = rightMember?.anchors.find((anchor) => anchor.sourceReference)?.sourceReference ??
    rightMember?.sourceReference ??
    "经文引用未登记";
  const hasVerseEvidence = Boolean(
    leftMember && ["VERSE", "VERSE_RANGE", "MULTI_RANGE"].includes(leftMember.referenceKind)
    || rightMember && ["VERSE", "VERSE_RANGE", "MULTI_RANGE"].includes(rightMember.referenceKind)
  );

  const openReading = () => {
    if (!pair) return;
    const leftRange = verseRangeFromAnchors(leftMember?.anchors ?? []);
    const rightRange = verseRangeFromAnchors(rightMember?.anchors ?? []);
    onOpenReadingAndComparison({
      left: {
        workCode: pair.left.workCode,
        absoluteChapterNumber: pair.left.absoluteChapterNumber,
        requestedVerseRange: leftRange,
      },
      right: {
        workCode: pair.right.workCode,
        absoluteChapterNumber: pair.right.absoluteChapterNumber,
        requestedVerseRange: rightRange,
      },
    });
  };

  const formula = formulaState.status === "ready" ? formulaState.value : null;
  const subtitle = "候选章节对、主题观察与证据复核";

  return (
    <section className="theme-relation-research" aria-label="主题关系研究工作区">
      <header className="theme-relation-research-header">
        <div>
          <h1 id="theme-relation-research-title">主题关系研究</h1>
          <p aria-describedby="theme-relation-research-title">{subtitle}</p>
        </div>
        <div className="theme-relation-research-header-actions">
          <button type="button" onClick={() => onBackToFormulaIndex({
            ...selection,
            selectedClaimId: selectedStep?.themeStepId,
          })}>
            返回公式索引
          </button>
          {pair && (
            <button type="button" onClick={openReading}>
              在阅读与比较中打开
            </button>
          )}
        </div>
      </header>

      {formulaState.status === "loading" || pairState.status === "loading" ? (
        <p role="status">正在读取主题关系研究数据…</p>
      ) : formulaState.status === "error" ? (
        <p role="alert" className="theme-relation-research-error">{formulaState.message}</p>
      ) : pairState.status === "error" ? (
        <p role="alert" className="theme-relation-research-error">{pairState.message}</p>
      ) : formulaState.status === "empty" || pairState.status === "empty" || !pair || !formula ? (
        <p className="theme-relation-research-empty">所选 Formula 或章节对暂无可用数据。</p>
      ) : (
        <>
          <nav className="theme-relation-research-narrow-nav" aria-label="主题关系研究步骤">
            {([
              ["overview", "章节对概览"],
              ["claims", "候选主张"],
              ["detail", "经文与比较"],
            ] as const).map(([step, label]) => (
              <button
                key={step}
                type="button"
                aria-current={narrowStep === step ? "step" : undefined}
                aria-pressed={narrowStep === step}
                onClick={() => selectNarrowStep(step)}
              >
                {label}
              </button>
            ))}
          </nav>

          <section className="theme-relation-research-lead" aria-label="候选章节对概览">
            <h2>{chapterLabel(pair.left.bookNumber, pair.left.chapterNumber)} ↔ {chapterLabel(pair.right.bookNumber, pair.right.chapterNumber)}</h2>
            <div>
              <span>Work：{pair.left.workCode} ↔ {pair.right.workCode}</span>
              <span className="theme-relation-research-risk">数学定位不构成释经证据</span>
            </div>
          </section>

          <div className="theme-relation-research-grid">
            <section
              className={`theme-relation-research-panel theme-relation-research-overview${narrowStep === "overview" ? " mobile-active" : ""}`}
              aria-label="研究对象"
              hidden={false}
            >
              <h2 ref={overviewHeadingRef} tabIndex={-1}>研究对象</h2>
              <dl>
                <dt>Formula</dt><dd>{formula.expression}</dd>
                <dt>章节对</dt><dd>{chapterLabel(pair.left.bookNumber, pair.left.chapterNumber)} ↔ {chapterLabel(pair.right.bookNumber, pair.right.chapterNumber)}</dd>
                <dt>WorkCode</dt><dd>{pair.left.workCode} ↔ {pair.right.workCode}</dd>
                <dt>候选性质</dt><dd>系统候选</dd>
                <dt>研究进度</dt><dd>已记录初步主题观察</dd>
                <dt>证据判断</dt><dd>证据不足以确认互文或正典结构</dd>
                <dt>候选主张数量</dt><dd>{steps.length}</dd>
              </dl>
              <details>
                <summary>来源与技术详情</summary>
                <p>Formula：{formula.expression}</p>
                <p>绝对章：{pair.left.absoluteChapterNumber} ↔ {pair.right.absoluteChapterNumber}</p>
                <p>旧产品决定：effective</p>
                <p>原始来源状态：{pair.sourceThemeChainStatus}</p>
                <p>以上字段来自现有来源记录，不代表当前研究结论、证据强度或人工复核结果。</p>
              </details>
            </section>

            <section
              className={`theme-relation-research-panel theme-relation-research-claims${narrowStep === "claims" ? " mobile-active" : ""}`}
              aria-label="候选主题关系主张"
            >
              <h2 ref={claimsHeadingRef} tabIndex={-1}>候选主题关系主张</h2>
              {steps.length === 0 ? (
                <p className="theme-relation-research-empty">此章节对暂无待检查主题主张。</p>
              ) : (
                <ol aria-label="待检查主题关系主张">
                  {steps.map((step) => (
                    <li key={step.themeStepId}>
                      <button
                        type="button"
                        aria-current={selectedStep?.themeStepId === step.themeStepId ? "true" : undefined}
                        onClick={() => {
                          setSelectedClaimId(step.themeStepId);
                          setNarrowStep("detail");
                        }}
                      >
                        <strong>{step.focus}</strong>
                        <span>待检查主张</span>
                        {step.correspondence && <span>{step.correspondence}</span>}
                      </button>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            <section
              className={`theme-relation-research-panel theme-relation-research-detail${narrowStep === "detail" ? " mobile-active" : ""}`}
              aria-label="当前主张详情"
            >
              <h2 ref={detailHeadingRef} tabIndex={-1} className="theme-relation-research-detail-heading">当前主张详情</h2>
              {selectedStep ? (
                <article aria-label="当前待检查主张">
                  <p className="theme-relation-research-claim-kind">待检查主张</p>
                  <h3>{selectedStep.focus}</h3>
                  {selectedStep.correspondence && <p>{selectedStep.correspondence}</p>}
                  <section aria-label={`${chapterLabel(pair.left.bookNumber, pair.left.chapterNumber)}侧引用或观察`}>
                    <h4>{chapterLabel(pair.left.bookNumber, pair.left.chapterNumber)}侧引用或观察</h4>
                    <p>{leftMember?.observation ?? "未提供来源观察。"}</p>
                    <p>经文引用：{leftReference}</p>
                    {leftPreview && (
                      <blockquote>
                        {leftPreview.verses.map((verse) => (
                          <span key={verse.verseNumber}>{verse.verseNumber}. {verse.text}</span>
                        ))}
                      </blockquote>
                    )}
                  </section>
                  <section aria-label={`${chapterLabel(pair.right.bookNumber, pair.right.chapterNumber)}侧引用或观察`}>
                    <h4>{chapterLabel(pair.right.bookNumber, pair.right.chapterNumber)}侧引用或观察</h4>
                    <p>{rightMember?.observation ?? "未提供来源观察。"}</p>
                    <p>经文引用：{rightReference}</p>
                    {rightPreview && (
                      <blockquote>
                        {rightPreview.verses.map((verse) => (
                          <span key={verse.verseNumber}>{verse.verseNumber}. {verse.text}</span>
                        ))}
                      </blockquote>
                    )}
                  </section>
                  {selectedStep.interpretation && <p><strong>比较说明：</strong>{selectedStep.interpretation}</p>}
                  {selectedStep.anomaly && <p><strong>限制或反证：</strong>{selectedStep.anomaly}</p>}
                  {!hasVerseEvidence && <p>经节级证据尚未登记</p>}
                  <p>来源限定：候选主张来自现有 Reviewed Theme Chain；不得据此直接形成研究结论。</p>
                  <details>
                    <summary>来源与技术信息</summary>
                    {selectedStep.strengthLabel && (
                      <p>{selectedStep.sourceRowType} · {selectedStep.strengthLabel}</p>
                    )}
                    {detail?.sourceSheet && <p>来源工作表：{detail.sourceSheet}</p>}
                    {detail?.sourceRow !== null && detail?.sourceRow !== undefined && (
                      <p>来源行：{detail.sourceRow}</p>
                    )}
                  </details>
                </article>
              ) : (
                <p className="theme-relation-research-empty">此章节对暂无待检查主题主张。</p>
              )}
            </section>
          </div>
        </>
      )}
    </section>
  );
}
