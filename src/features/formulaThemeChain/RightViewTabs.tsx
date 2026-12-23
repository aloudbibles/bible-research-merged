import type { KeyboardEvent } from "react";
import type { ThemeResearchRightView } from "../../application/formulaThemeChain/FormulaWorkspaceSession.js";
import { useInterfaceLanguage } from "../../i18n/InterfaceLanguageProvider.js";

export interface RightViewTabsProps {
  readonly value: ThemeResearchRightView;
  readonly onChange: (value: ThemeResearchRightView) => void;
}

export function RightViewTabs({ value, onChange }: RightViewTabsProps) {
  const { t } = useInterfaceLanguage();
  const tabs: readonly { readonly id: ThemeResearchRightView; readonly label: string }[] = [
    { id: "step-detail", label: t("themeChain.tabScripture") },
    { id: "parallel-passage", label: t("themeChain.tabComparison") },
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
    <div className="theme-right-view-tabs" role="tablist" aria-label={t("themeChain.tabAria")}>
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
