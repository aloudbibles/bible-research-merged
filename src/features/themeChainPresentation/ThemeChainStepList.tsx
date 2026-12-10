import type { ThemeChainStepPresentation } from "../../application/themeChainPresentation/ThemeChainPresentationModel.js";
import { ThemeChainBadges } from "./ThemeChainPresentationContent.js";

export function ThemeChainStepList({
  steps,
  selectedId,
  onSelect,
}: {
  readonly steps: readonly ThemeChainStepPresentation[];
  readonly selectedId: string | null;
  readonly onSelect?: (id: string) => void;
}) {
  if (steps.length === 0) {
    return <p role="status">No steps are available.</p>;
  }
  const selectedIndex = steps.findIndex((step) => step.id === selectedId);
  const previousStep = selectedIndex > 0 ? steps[selectedIndex - 1] : undefined;
  const nextStep = selectedIndex >= 0 ? steps[selectedIndex + 1] : undefined;
  const selectAdjacentStep = (step: ThemeChainStepPresentation | undefined) => {
    if (!step || !onSelect) return;
    onSelect(step.id);
  };

  return (
    <>
      {onSelect && steps.length > 1 && (
        <nav className="theme-chain-presentation-sequence-controls" aria-label="Browse steps">
          <button
            type="button"
            disabled={!previousStep}
            onClick={() => selectAdjacentStep(previousStep)}
          >
            Previous step
          </button>
          <span>
            {selectedIndex >= 0
              ? `Step ${selectedIndex + 1} of ${steps.length}`
              : "Select a step"}
          </span>
          <button
            type="button"
            disabled={!nextStep}
            onClick={() => selectAdjacentStep(nextStep)}
          >
            Next step
          </button>
        </nav>
      )}
      <ol className="theme-chain-presentation-steps" aria-label="Theme Chain steps">
        {steps.map((step) => (
          <li key={step.id}>
            {onSelect ? (
              <button
                type="button"
                data-step-id={step.id}
                aria-current={step.id === selectedId ? "true" : undefined}
                onClick={() => onSelect(step.id)}
              >
                <span>{step.number !== null ? `Step ${step.number}. ` : ""}{step.title}</span>
                {step.typeLabel && <small>{step.typeLabel}</small>}
              </button>
            ) : (
              <div aria-current={step.id === selectedId ? "true" : undefined}>
                <span>{step.number !== null ? `Step ${step.number}. ` : ""}{step.title}</span>
                {step.typeLabel && <small>{step.typeLabel}</small>}
              </div>
            )}
            <ThemeChainBadges badges={step.badges} />
          </li>
        ))}
      </ol>
    </>
  );
}

