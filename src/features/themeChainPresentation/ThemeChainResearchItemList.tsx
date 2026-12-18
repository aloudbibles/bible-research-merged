import type {
  ThemeChainResearchCandidatePresentation,
  ThemeChainStepPresentation,
} from "../../application/themeChainPresentation/ThemeChainPresentationModel.js";
import { ThemeChainBadges } from "./ThemeChainPresentationContent.js";

export interface ThemeChainResearchItemListProps {
  readonly steps: readonly ThemeChainStepPresentation[];
  readonly candidates: readonly ThemeChainResearchCandidatePresentation[];
  readonly selectedStepId: string | null;
  readonly selectedCandidateId: string | null;
  readonly onSelectStep?: (id: string) => void;
  readonly onSelectCandidate?: (id: string) => void;
}

function candidateFields(candidate: ThemeChainResearchCandidatePresentation) {
  const extension = candidate.extensionJson && typeof candidate.extensionJson === "object"
    ? candidate.extensionJson as Record<string, unknown>
    : null;
  const rawFields = extension?.rawFields && typeof extension.rawFields === "object"
    ? extension.rawFields as Record<string, unknown>
    : null;
  return {
    question: candidate.researchQuestion
      ?? (typeof rawFields?.["A提出的问题/观察"] === "string"
        ? rawFields["A提出的问题/观察"].trim()
        : candidate.observations[0] ?? "研究焦点未提供"),
    referenceA: typeof rawFields?.["经文A"] === "string"
      ? rawFields["经文A"].trim()
      : "",
    referenceB: typeof rawFields?.["经文B"] === "string"
      ? rawFields["经文B"].trim()
      : "",
  };
}

export function ThemeChainResearchItemList({
  steps,
  candidates,
  selectedStepId,
  selectedCandidateId,
  onSelectStep,
  onSelectCandidate,
}: ThemeChainResearchItemListProps) {
  const items = [
    ...steps.map((step) => ({
      kind: "step" as const,
      id: step.id,
      number: step.number !== null ? `Step ${step.number}.` : "Formal Step",
      question: step.title,
      reference: null,
      evidence: step.assessment?.evidenceStrength?.value
        ?? step.assessment?.supportAssessment?.value
        ?? "未提供",
      status: "Formal Step",
      badges: step.badges,
    })),
    ...candidates.map((candidate) => {
      const fields = candidateFields(candidate);
      return {
        kind: "candidate" as const,
        id: candidate.id,
        number: candidate.candidateNumber,
        question: fields.question,
        reference: [fields.referenceA && `经文A：${fields.referenceA}`,
          fields.referenceB && `经文B：${fields.referenceB}`].filter(Boolean).join("；") || null,
        evidence: candidate.evidenceStrength ?? "未提供",
        status: candidate.status,
        badges: [{
          id: `${candidate.id}:candidate`,
          label: "Research Candidate · Not a formal Step",
          tone: "neutral" as const,
          provenance: candidate.provenance,
        }],
      };
    }),
  ];

  if (items.length === 0) {
    return <p role="status">No research items are available.</p>;
  }
  const selectedIndex = items.findIndex((item) =>
    item.kind === "step"
      ? item.id === selectedStepId
      : item.id === selectedCandidateId,
  );
  const previousItem = selectedIndex > 0 ? items[selectedIndex - 1] : undefined;
  const nextItem = selectedIndex >= 0 ? items[selectedIndex + 1] : undefined;
  const hasFormalSteps = items.some((item) => item.kind === "step");
  const browseLabel = hasFormalSteps ? "Browse research items" : "Browse research candidates";

  return (
    <>
      {items.length > 1 && (onSelectStep || onSelectCandidate) && (
        <nav className="theme-chain-presentation-sequence-controls" aria-label={browseLabel}>
          <button
            type="button"
            disabled={!previousItem}
            onClick={() => previousItem?.kind === "step"
              ? onSelectStep?.(previousItem.id)
              : onSelectCandidate?.(previousItem!.id)}
            aria-label={hasFormalSteps ? "Previous step" : "Previous candidate"}
          >
            {hasFormalSteps ? "Previous step" : "Previous candidate"}
          </button>
          <span>
            {selectedIndex >= 0
              ? `${selectedIndex + 1} of ${items.length}`
              : "Select a research item"}
          </span>
          <button
            type="button"
            disabled={!nextItem}
            onClick={() => nextItem?.kind === "step"
              ? onSelectStep?.(nextItem.id)
              : onSelectCandidate?.(nextItem!.id)}
            aria-label={hasFormalSteps ? "Next step" : "Next candidate"}
          >
            {hasFormalSteps ? "Next step" : "Next candidate"}
          </button>
        </nav>
      )}
    <ol className="theme-chain-presentation-research-items" aria-label="Research items">
      {items.map((item) => {
        const selected = item.kind === "step"
          ? item.id === selectedStepId
          : item.id === selectedCandidateId;
        const select = () => item.kind === "step"
          ? onSelectStep?.(item.id)
          : onSelectCandidate?.(item.id);
        return (
          <li key={item.id}>
            {(item.kind === "step" ? onSelectStep : onSelectCandidate) ? (
              <button
                type="button"
                data-research-kind={item.kind}
                {...(item.kind === "step"
                  ? { "data-step-id": item.id }
                  : { "data-candidate-id": item.id })}
                aria-label={item.kind === "step"
                  ? `${item.number} ${item.question}`
                  : `${item.number} ${item.question}`}
                aria-current={selected ? "true" : undefined}
                onClick={select}
              >
                <strong>{item.number}</strong>
                <span>{item.question}</span>
                {item.reference && <small>{item.reference}</small>}
                <small>证据强度：{item.evidence}</small>
                <small>研究状态：{item.status}</small>
                <ThemeChainBadges badges={item.badges} />
              </button>
            ) : (
              <div
                data-research-kind={item.kind}
                {...(item.kind === "step"
                  ? { "data-step-id": item.id }
                  : { "data-candidate-id": item.id })}
                aria-current={selected ? "true" : undefined}
              >
                <strong>{item.number}</strong>
                <span>{item.question}</span>
                {item.reference && <small>{item.reference}</small>}
                <small>证据强度：{item.evidence}</small>
                <small>研究状态：{item.status}</small>
                <ThemeChainBadges badges={item.badges} />
              </div>
            )}
          </li>
        );
      })}
    </ol>
    </>
  );
}
