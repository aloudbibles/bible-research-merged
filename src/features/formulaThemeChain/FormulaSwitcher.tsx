import { useEffect, useRef } from "react";
import type { ThemeFormula } from "../../core/formulaThemeChain/index.js";
import { useInterfaceLanguage } from "../../i18n/InterfaceLanguageProvider.js";

export interface FormulaSwitcherProps {
  readonly formulas: readonly ThemeFormula[];
  readonly activeFormulaId: string | null;
  readonly onFormulaChange: (formulaId: string) => void;
  readonly busy?: boolean;
  readonly disabledFormulaIds?: ReadonlySet<string>;
}

export function FormulaSwitcher({
  formulas,
  activeFormulaId,
  onFormulaChange,
  busy = false,
  disabledFormulaIds,
}: FormulaSwitcherProps) {
  const { t } = useInterfaceLanguage();
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const firstAvailableFormulaId =
    formulas.find((formula) => disabledFormulaIds?.has(formula.id) !== true)?.id ?? null;
  const effectiveActiveFormulaId =
    activeFormulaId && disabledFormulaIds?.has(activeFormulaId) !== true
      ? activeFormulaId
      : firstAvailableFormulaId;
  const selectedIndex = formulas.findIndex((formula) => formula.id === effectiveActiveFormulaId);
  const rovingIndex = selectedIndex >= 0 ? selectedIndex : 0;
  const isDisabled = (index: number) =>
    busy || disabledFormulaIds?.has(formulas[index]?.id ?? "") === true;
  const nextAvailableIndex = (startIndex: number, direction: 1 | -1) => {
    for (let offset = 0; offset < formulas.length; offset += 1) {
      const index = (startIndex + direction * offset + formulas.length) % formulas.length;
      if (!isDisabled(index)) return index;
    }
    return null;
  };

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
    if (!formula || disabledFormulaIds?.has(formula.id)) return;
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
            tabIndex={index === rovingIndex && !isDisabled(index) ? 0 : -1}
            disabled={busy || disabledFormulaIds?.has(formula.id) === true}
            className={effectiveActiveFormulaId === formula.id ? "formula-switcher-option active" : "formula-switcher-option"}
            onClick={() => chooseAt(index)}
            onKeyDown={(event) => {
              if (busy) return;
              let nextIndex: number | null = null;
              if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
                nextIndex = nextAvailableIndex(index - 1, -1);
              }
              if (event.key === "ArrowRight" || event.key === "ArrowDown") {
                nextIndex = nextAvailableIndex(index + 1, 1);
              }
              if (event.key === "Home") nextIndex = nextAvailableIndex(0, 1);
              if (event.key === "End") nextIndex = nextAvailableIndex(formulas.length - 1, -1);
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
