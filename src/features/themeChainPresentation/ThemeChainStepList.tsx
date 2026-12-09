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
  if (steps.length === 0) return <p>No steps are available.</p>;
  return (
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
  );
}

