import { useEffect, useRef } from "react";
import type { ThemeFormula } from "../../core/formulaThemeChain/index.js";
import { useInterfaceLanguage } from "../../i18n/InterfaceLanguageProvider.js";

export interface FormulaSwitcherProps {
  readonly formulas: readonly ThemeFormula[];
  readonly activeFormulaId: string | null;
  readonly onFormulaChange: (formulaId: string) => void;
  readonly busy?: boolean;
}

export function FormulaSwitcher({
  formulas,
  activeFormulaId,
  onFormulaChange,
  busy = false,
}: FormulaSwitcherProps) {
  const { t } = useInterfaceLanguage();
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const effectiveActiveFormulaId = activeFormulaId
    ?? formulas[0]?.id
    ?? null;
  const selectedIndex = formulas.findIndex((formula) => formula.id === effectiveActiveFormulaId);
  const rovingIndex = selectedIndex >= 0 ? selectedIndex : 0;

  useEffect(() => {
    optionRefs.current.length = formulas.length;
  }, [formulas.length]);

  if (formulas.length === 0) {
    return (
      <nav className="formula-switcher" aria-label={t("formula.switchAria")} aria-busy={busy}>
        <span className="formula-switcher-label">{t("formula.switchLabel")}</span>
        <p role="status" className="formula-switcher-empty">{t("formula.empty")}</p>
      </nav>
    );
  }

  const chooseAt = (index: number) => {
    if (busy) return;
    const formula = formulas[index];
    if (!formula) return;
    onFormulaChange(formula.id);
    optionRefs.current[index]?.focus();
  };

  return (
    <nav className="formula-switcher" aria-label={t("formula.switchAria")} aria-busy={busy}>
      <span className="formula-switcher-label">{t("formula.switchLabel")}</span>
      <div className="formula-switcher-options" role="radiogroup" aria-label={t("formula.optionsAria")}>
        {formulas.map((formula, index) => (
          <button
            key={formula.id}
            ref={(element) => {
              optionRefs.current[index] = element;
            }}
            type="button"
            role="radio"
            aria-checked={effectiveActiveFormulaId === formula.id}
            tabIndex={index === rovingIndex ? 0 : -1}
            disabled={busy}
            className={effectiveActiveFormulaId === formula.id ? "formula-switcher-option active" : "formula-switcher-option"}
            onClick={() => chooseAt(index)}
            onKeyDown={(event) => {
              if (busy) return;
              let nextIndex: number | null = null;
              if (event.key === "ArrowLeft") nextIndex = (index - 1 + formulas.length) % formulas.length;
              if (event.key === "ArrowRight") nextIndex = (index + 1) % formulas.length;
              if (event.key === "ArrowUp") nextIndex = (index - 1 + formulas.length) % formulas.length;
              if (event.key === "ArrowDown") nextIndex = (index + 1) % formulas.length;
              if (event.key === "Home") nextIndex = 0;
              if (event.key === "End") nextIndex = formulas.length - 1;
              if (nextIndex === null) return;
              event.preventDefault();
              chooseAt(nextIndex);
            }}
          >
            {formula.expression}
          </button>
        ))}
      </div>
    </nav>
  );
}
