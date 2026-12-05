import { useEffect, useState } from "react";
import type {
  FormulaChapterPairCapability,
  FormulaChapterPairDetail,
  FormulaChapterPairEvaluation,
} from "../../application/formulaThemeChain/FormulaChapterPairCapability.js";
import type { FormulaIndexCapability } from "../../application/formulaThemeChain/FormulaIndexCapability.js";
import type { FormulaScripturePreviewCapability } from "../../application/formulaThemeChain/FormulaScripturePreviewCapability.js";
import type { ReviewedThemeChainReader } from "../../application/reviewedThemeChain/ReviewedThemeChainReader.js";
import type { ThemeFormula } from "../../core/formulaThemeChain/index.js";
import { CANONICAL_BOOKS } from "../../core/scripture/standardBookStructure.js";
import {
  ThemeResearchPane,
  type FormulaScriptureNavigationRequest,
} from "./ThemeResearchPane.js";

const chineseBookNames: Readonly<Record<number, string>> = Object.freeze({
  12: "列王纪下",
  41: "马可福音",
});

function chapterLabel(identity: FormulaChapterPairEvaluation["left"]): string {
  const localizedName = chineseBookNames[identity.bookNumber];
  const canonicalName = CANONICAL_BOOKS.find((book) =>
    book.bookNumber === identity.bookNumber
  )?.title;
  return `${localizedName ?? canonicalName ?? `书卷 ${identity.bookNumber}`} ${identity.chapterNumber}`;
}

export interface ThemeRelationResearchSelection {
  readonly formulaId: string;
  readonly chapterPairId: string;
  readonly selectedClaimId?: string;
}

export interface ThemeRelationResearchWorkspaceProps {
  readonly selection: ThemeRelationResearchSelection;
  readonly formulaIndexCapability: FormulaIndexCapability;
  readonly chapterPairCapability: FormulaChapterPairCapability;
  readonly reviewedThemeChainReader: ReviewedThemeChainReader;
  readonly scripturePreviewCapability?: FormulaScripturePreviewCapability;
  readonly onBackToFormulaIndex: (selection: ThemeRelationResearchSelection) => void;
  readonly onOpenReadingAndComparison: (request: FormulaScriptureNavigationRequest) => void;
}

type PairState =
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly value: FormulaChapterPairDetail }
  | { readonly status: "empty"; readonly message: string }
  | { readonly status: "error"; readonly message: string };

export function ThemeRelationResearchWorkspace({
  selection,
  formulaIndexCapability,
  chapterPairCapability,
  reviewedThemeChainReader,
  onBackToFormulaIndex,
  onOpenReadingAndComparison,
}: ThemeRelationResearchWorkspaceProps) {
  const [formulaState, setFormulaState] = useState<
    { readonly status: "loading" } |
    { readonly status: "ready"; readonly value: ThemeFormula } |
    { readonly status: "empty" } |
    { readonly status: "error"; readonly message: string }
  >({ status: "loading" });
  const [pairState, setPairState] = useState<PairState>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    setFormulaState({ status: "loading" });
    void formulaIndexCapability.listFormulas(
      { query: "", publicationStatus: "all", completeness: "all" },
      controller.signal,
    ).then((formulas) => {
      if (controller.signal.aborted) return;
      const formula = formulas.find((item) => item.id === selection.formulaId);
      setFormulaState(formula
        ? { status: "ready", value: formula }
        : { status: "empty" });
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
    void chapterPairCapability.listEvaluations(selection.formulaId, controller.signal)
      .then(async (pairs: readonly FormulaChapterPairEvaluation[]) => {
        if (controller.signal.aborted) return;
        const pair = pairs.find((item) => item.id === selection.chapterPairId);
        if (!pair) {
          setPairState({ status: "empty", message: "所选章节对暂无可用数据。" });
          return;
        }
        try {
          const detail = await chapterPairCapability.getPairDetail(pair.id, controller.signal);
          if (controller.signal.aborted) return;
          setPairState(detail
            ? { status: "ready", value: detail }
            : { status: "empty", message: "所选章节对暂无可用详情。" });
        } catch (error: unknown) {
          if (!controller.signal.aborted) {
            setPairState({
              status: "error",
              message: error instanceof Error ? error.message : "章节对读取失败。",
            });
          }
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setPairState({
            status: "error",
            message: error instanceof Error ? error.message : "章节对读取失败。",
          });
        }
      });
    return () => controller.abort();
  }, [chapterPairCapability, selection.formulaId, selection.chapterPairId]);

  const pair = pairState.status === "ready" ? pairState.value : null;
  const formula = formulaState.status === "ready" ? formulaState.value : null;

  return (
    <section className="theme-relation-research" aria-label="主题关系研究工作区">
      <header className="theme-relation-research-header">
        <div>
          <h1 id="theme-relation-research-title">主题关系研究</h1>
          <p>候选章节对、主题观察与证据复核</p>
        </div>
        <div className="theme-relation-research-header-actions">
          <button type="button" onClick={() => onBackToFormulaIndex(selection)}>
            返回公式索引
          </button>
          {pair && (
            <button
              type="button"
              onClick={() => onOpenReadingAndComparison({
                left: {
                  workCode: pair.evaluation.left.workCode,
                  absoluteChapterNumber: pair.evaluation.left.absoluteChapterNumber,
                  requestedVerseRange: null,
                },
                right: {
                  workCode: pair.evaluation.right.workCode,
                  absoluteChapterNumber: pair.evaluation.right.absoluteChapterNumber,
                  requestedVerseRange: null,
                },
              })}
            >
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
        <p role="status" className="theme-relation-research-empty">
          {pairState.status === "empty" ? pairState.message : "所选 Formula 或章节对暂无可用数据。"}
        </p>
      ) : (
        <>
          <section className="theme-relation-research-lead" aria-label="候选章节对概览">
            <h2>{chapterLabel(pair.evaluation.left)} ↔ {chapterLabel(pair.evaluation.right)}</h2>
            <div>
              <span>译本：{pair.evaluation.left.workCode} ↔ {pair.evaluation.right.workCode}</span>
              <span>Formula：{formula.expression}</span>
              <span>候选章节对：{pair.evaluation.left.absoluteChapterNumber} ↔ {pair.evaluation.right.absoluteChapterNumber}</span>
            </div>
          </section>
          <ThemeResearchPane
            pair={pair}
            reviewedThemeChainReader={reviewedThemeChainReader}
            onOpenReadingAndComparison={onOpenReadingAndComparison}
          />
        </>
      )}
    </section>
  );
}
