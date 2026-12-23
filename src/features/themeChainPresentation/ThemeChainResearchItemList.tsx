import type {
  ThemeChainResearchCandidatePresentation,
  ThemeChainStepPresentation,
} from "../../application/themeChainPresentation/ThemeChainPresentationModel.js";
import {
  toResearchDisplayItem,
  type ThemeChainResearchDisplayItem,
} from "../../application/themeChainPresentation/ThemeChainResearchDisplayItem.js";

export interface ThemeChainResearchItemListProps {
  readonly steps: readonly ThemeChainStepPresentation[];
  readonly candidates: readonly ThemeChainResearchCandidatePresentation[];
  readonly selectedStepId: string | null;
  readonly selectedCandidateId: string | null;
  readonly onSelectStep?: (id: string) => void;
  readonly onSelectCandidate?: (id: string) => void;
}

export interface ThemeChainResearchItemCardProps {
  readonly item: ThemeChainResearchDisplayItem;
  readonly selected: boolean;
  readonly onSelect?: (id: string) => void;
}

export function ThemeChainResearchItemCard({
  item,
  selected,
  onSelect,
}: ThemeChainResearchItemCardProps) {
  const content = (
    <>
      <span className="theme-chain-presentation-research-item-first-line">
        <strong>{item.number}</strong>
        <span>{item.title}</span>
      </span>
      <small>
        <span>{item.scriptureSummary ?? "经文摘要未提供"}</span>
        <span className="theme-chain-presentation-research-item-evidence">
          证据强度：{item.evidenceStrength ?? "未提供"}
        </span>
      </small>
    </>
  );
  if (!onSelect) {
    return (
      <div
        className="theme-chain-presentation-research-item-card"
        data-research-kind={item.kind}
        data-research-id={item.id}
        aria-current={selected ? "true" : undefined}
      >
        {content}
      </div>
    );
  }
  return (
    <button
      className="theme-chain-presentation-research-item-card"
      type="button"
      data-research-kind={item.kind}
      data-research-id={item.id}
      {...(item.kind === "step"
        ? { "data-step-id": item.id }
        : { "data-candidate-id": item.id })}
      aria-label={`${item.number} ${item.title}`}
      aria-current={selected ? "true" : undefined}
      onClick={() => onSelect(item.id)}
    >
      {content}
    </button>
  );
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
    ...steps.map((step) => toResearchDisplayItem(step)),
    ...candidates.map((candidate) => toResearchDisplayItem(candidate)),
  ];

  if (items.length === 0) {
    return <p role="status">No research items are available.</p>;
  }

  return (
    <ol className="theme-chain-presentation-research-items" aria-label="Research items">
      {items.map((item) => {
        const selected = item.kind === "step"
          ? item.id === selectedStepId
          : item.id === selectedCandidateId;
        return (
          <li key={item.id}>
            <ThemeChainResearchItemCard
              item={item}
              selected={selected}
              onSelect={item.kind === "step" ? onSelectStep : onSelectCandidate}
            />
          </li>
        );
      })}
    </ol>
  );
}
