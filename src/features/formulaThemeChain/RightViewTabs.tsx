import type { KeyboardEvent } from "react";
import type { ThemeResearchRightView } from "../../application/formulaThemeChain/FormulaWorkspaceSession.js";

export interface RightViewTabsProps {
  readonly value: ThemeResearchRightView;
  readonly onChange: (value: ThemeResearchRightView) => void;
}

export function RightViewTabs({ value, onChange }: RightViewTabsProps) {
  const tabs: readonly { readonly id: ThemeResearchRightView; readonly label: string }[] = [
    { id: "step-detail", label: "步骤详情" },
    { id: "parallel-passage", label: "平行经文" },
  ];

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const current = event.currentTarget.dataset.view as ThemeResearchRightView;
    let next: ThemeResearchRightView | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      next = current === "step-detail" ? "parallel-passage" : "step-detail";
    } else if (event.key === "Home") {
      next = "step-detail";
    } else if (event.key === "End") {
      next = "parallel-passage";
    }
    if (next) {
      event.preventDefault();
      onChange(next);
      document.getElementById(`theme-right-tab-${next}`)?.focus();
    }
  };

  return (
    <div className="theme-right-view-tabs" role="tablist" aria-label="步骤右栏视图">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          id={`theme-right-tab-${tab.id}`}
          type="button"
          role="tab"
          data-view={tab.id}
          aria-selected={value === tab.id}
          aria-controls={`theme-right-panel-${tab.id}`}
          tabIndex={value === tab.id ? 0 : -1}
          onClick={() => onChange(tab.id)}
          onKeyDown={handleKeyDown}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
