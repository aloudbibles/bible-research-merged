import { useId, type ReactNode } from "react";
import type { ThemeResearchRightView } from "../../application/formulaThemeChain/FormulaWorkspaceSession.js";
import { RightViewTabs } from "./RightViewTabs.js";
import { useThemeResearchLayoutState } from "./ResizableThemeResearchLayout.js";

interface ChainSummary {
  readonly chainTitle: string;
  readonly chainMetadata: readonly string[];
  readonly interactiveChainHeader?: { readonly selected: boolean; readonly onSelect: () => void };
}

export function ThemeChainSummaryCard({ chainTitle, chainMetadata, interactiveChainHeader }: ChainSummary) {
  const titleId = useId();
  return (
    <div className="theme-chain-card">
      <strong id={titleId}>{chainTitle}</strong>
      {chainMetadata.map((text, index) => <span key={index}>{text}</span>)}
      {interactiveChainHeader && (
        <button
          type="button"
          className="theme-chain-card-action"
          aria-labelledby={titleId}
          aria-current={interactiveChainHeader.selected ? "true" : undefined}
          onClick={interactiveChainHeader.onSelect}
        />
      )}
    </div>
  );
}

interface NavigationProps {
  readonly chains: readonly (ChainSummary & { readonly id: string })[];
  readonly themes: readonly { readonly id: string; readonly sequenceNo: number; readonly label: string; readonly subtitle?: string | null }[];
  readonly selectedThemeId: string | null;
  readonly onThemeChange: (id: string) => void;
  readonly status?: ReactNode;
}

export function ThemeResearchNavigationColumn({ chains, themes, selectedThemeId, onThemeChange, status }: NavigationProps) {
  return (
    <aside className="theme-research-left-column" aria-label="主题链与主题导航">
      <section className="theme-chain-list-panel" aria-label="Theme Chain 列表">
        <h2>Theme Chain</h2>
        {chains.length > 0 ? (
          <ol role="list" className="theme-chain-list" aria-label="主题链目录">
            {chains.map((chain) => <li key={chain.id}><ThemeChainSummaryCard {...chain} /></li>)}
          </ol>
        ) : <p className="theme-relation-research-empty">暂无可用 Theme Chain。</p>}
      </section>
      <section className="theme-list-panel" aria-label="主题列表">
        <section aria-label="全部章节主题">
          <h2>全部章节主题</h2>
          {status}
          {themes.length > 0 && (
            <ol role="list" className="theme-relation-research-theme-list" aria-label="章节主题目录">
              {themes.map((theme) => (
                <li key={theme.id}>
                  <button type="button" aria-current={theme.id === selectedThemeId ? "true" : undefined} onClick={() => onThemeChange(theme.id)}>
                    <strong>{String(theme.sequenceNo).padStart(2, "0")} {theme.label}</strong>
                    {theme.subtitle && theme.subtitle !== theme.label && <span>{theme.subtitle}</span>}
                  </button>
                </li>
              ))}
            </ol>
          )}
        </section>
      </section>
    </aside>
  );
}

interface StepSummary {
  readonly number: number | null;
  readonly type: string;
  readonly title: string;
}

interface StepButtonProps {
  readonly step: StepSummary;
  readonly selected: boolean;
  readonly extras?: string;
  readonly onSelect: () => void;
}

export function ThemeResearchStepButton({ step, selected, extras, onSelect }: StepButtonProps) {
  return (
    <button type="button" className="theme-research-step-button" aria-current={selected ? "true" : undefined} onClick={onSelect}>
      <strong>{step.title}</strong>
      <span className="theme-research-step-meta">类型：{step.type} · 步骤号：{step.number ?? "未登记"}</span>
      <small className="theme-research-step-extras" hidden={!extras}>{extras}</small>
    </button>
  );
}

interface StepsColumnProps {
  readonly theme: { readonly number: number; readonly title: string; readonly question: string | null; readonly status: string } | null;
  readonly steps: readonly (StepButtonProps & { readonly id: string })[];
  readonly status?: ReactNode;
  readonly extensions?: ReactNode;
}

export function ThemeResearchStepsColumn({ theme, steps, status, extensions }: StepsColumnProps) {
  return (
    <section className="theme-research-center-column" aria-label="主题研究与 Step">
      <h2>研究步骤与来源记录</h2>
      {theme && (
        <header className="theme-research-theme-header">
          <p>当前主题 {String(theme.number).padStart(2, "0")}</p>
          <h3>{theme.title}</h3>
          <p className="theme-research-common-question"><strong>共同问题：</strong>{theme.question || "未登记"}</p>
          <p><strong>研究状态：</strong>{theme.status}</p>
        </header>
      )}
      <section aria-label="主题步骤">
        <h3>当前主题研究步骤</h3>
        {status}
        {steps.length > 0 && (
          <ol role="list" className="theme-research-step-list" aria-label="当前主题研究步骤">
            {steps.map((step) => <li key={step.id}><ThemeResearchStepButton {...step} /></li>)}
          </ol>
        )}
      </section>
      {extensions && <div className="theme-research-extensions">{extensions}</div>}
    </section>
  );
}

interface DetailColumnProps {
  readonly view: ThemeResearchRightView;
  readonly onViewChange: (view: ThemeResearchRightView) => void;
  readonly step: (StepSummary & { readonly correspondence: string | null }) | null;
  readonly scriptureContent: ReactNode;
  readonly comparisonContent: ReactNode;
  readonly stepSummaryExtras?: ReactNode;
  readonly openAction?: ReactNode;
}

export function ThemeResearchDetailColumn({
  view, onViewChange, step, scriptureContent, comparisonContent, stepSummaryExtras, openAction,
}: DetailColumnProps) {
  const sharedState = useThemeResearchLayoutState();
  const activeView = sharedState?.rightPanelView ?? view;
  const handleViewChange = sharedState?.onRightPanelViewChange ?? onViewChange;
  return (
    <aside className="theme-research-right-column" role="region" aria-label="当前步骤详情">
      <h2>当前步骤详情</h2>
      <RightViewTabs value={activeView} onChange={handleViewChange} />
      <div className="theme-right-panel">
        {step && (
          <header className="theme-research-step-summary" key={`${step.number}:${step.type}:${step.title}`}>
            <p>Step {step.number ?? "—"} · 类型：{step.type}</p>
            <h3>{step.title}</h3>
            <p className="theme-research-correspondence"><strong>对应关系：</strong>{step.correspondence || "未登记"}</p>
            {stepSummaryExtras && <details><summary>研究判断</summary>{stepSummaryExtras}</details>}
          </header>
        )}
        {openAction && <div className="theme-research-open-action">{openAction}</div>}
        <section
          id="theme-right-panel-step-detail"
          role="tabpanel"
          aria-labelledby="theme-right-tab-step-detail"
          hidden={activeView !== "step-detail"}
        >
          {scriptureContent}
        </section>
        <section
          id="theme-right-panel-parallel-passage"
          role="tabpanel"
          aria-labelledby="theme-right-tab-parallel-passage"
          hidden={activeView !== "parallel-passage"}
        >
          {comparisonContent}
        </section>
      </div>
    </aside>
  );
}
