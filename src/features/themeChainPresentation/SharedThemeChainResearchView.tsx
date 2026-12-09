import { useId } from "react";
import type {
  ThemeChainNavigationPresentation,
  ThemeChainStepPresentation,
} from "../../application/themeChainPresentation/ThemeChainPresentationModel.js";
import { ThemeChainBranchList } from "./ThemeChainBranchList.js";
import { ThemeChainComparisonView } from "./ThemeChainComparisonView.js";
import { ThemeChainDetailSections } from "./ThemeChainDetailSections.js";
import { ThemeChainNavigationList } from "./ThemeChainNavigationList.js";
import { ThemeChainPresentationState, type ThemeChainPresentationViewState } from "./ThemeChainPresentationState.js";
import {
  ThemeChainBadges,
  ThemeChainDisclosureView,
  ThemeChainMetadataList,
  ThemeChainProvenanceDisclosure,
} from "./ThemeChainPresentationContent.js";
import { ThemeChainScriptureGroups } from "./ThemeChainScriptureGroups.js";
import { ThemeChainStepList } from "./ThemeChainStepList.js";
import "./themeChainPresentation.css";

export interface SharedThemeChainResearchViewProps {
  readonly state: ThemeChainPresentationViewState;
  readonly selectedNavigationItemId: string | null;
  readonly selectedStepId: string | null;
  readonly onSelectNavigationItem?: (id: string) => void;
  readonly onSelectStep?: (id: string) => void;
}

function SummaryView({
  model,
}: {
  readonly model: Extract<ThemeChainPresentationViewState, { readonly kind: "ready" }>["model"];
}) {
  return (
    <header className="theme-chain-presentation-summary">
      <h2>{model.summary.title}</h2>
      {model.summary.subtitle && <p>{model.summary.subtitle}</p>}
      <p className="theme-chain-presentation-source">{model.summary.sourceLabel}</p>
      {model.summary.revisionLabel && <p>{model.summary.revisionLabel}</p>}
      <ThemeChainBadges badges={model.summary.badges} />
      <ThemeChainMetadataList metadata={model.summary.metadata} />
      <ThemeChainProvenanceDisclosure provenance={model.summary.provenance} />
      {model.disclosures.map((disclosure) => (
        <ThemeChainDisclosureView key={disclosure.id} disclosure={disclosure} />
      ))}
    </header>
  );
}

function TransitionList({
  direction,
  transitions,
}: {
  readonly direction: "Incoming" | "Outgoing";
  readonly transitions: ThemeChainNavigationPresentation["incomingTransitions"];
}) {
  if (transitions.length === 0) return null;
  return (
    <section aria-label={`${direction} transitions`}>
      <h4>{direction}</h4>
      <ol>
        {transitions.map((transition) => (
          <li key={`${direction}:${transition.id}`}>
            <strong>{transition.fromLabel} → {transition.toLabel}: {transition.label}</strong>
            {transition.explanation && <p>{transition.explanation}</p>}
            {transition.strengthLabel && <p>{transition.strengthLabel}</p>}
            <ThemeChainProvenanceDisclosure provenance={transition.provenance} />
          </li>
        ))}
      </ol>
    </section>
  );
}

function NavigationDetails({
  item,
  onSelectNavigationItem,
  onSelectStep,
}: {
  readonly item: ThemeChainNavigationPresentation;
  readonly onSelectNavigationItem?: (id: string) => void;
  readonly onSelectStep?: (id: string) => void;
}) {
  const hasTransitions = item.incomingTransitions.length > 0 || item.outgoingTransitions.length > 0;
  return (
    <div className="theme-chain-presentation-navigation-details">
      <ThemeChainDetailSections sections={item.detailSections} />
      {item.disclosures.map((disclosure) => (
        <ThemeChainDisclosureView key={disclosure.id} disclosure={disclosure} />
      ))}
      {hasTransitions && (
        <section aria-label="Transitions">
          <h3>Transitions</h3>
          <TransitionList direction="Incoming" transitions={item.incomingTransitions} />
          <TransitionList direction="Outgoing" transitions={item.outgoingTransitions} />
        </section>
      )}
      {item.memberProjections.length > 0 && (
        <section aria-label="Member projections">
          <h3>Member projections</h3>
          {item.memberProjections.map((projection) => (
            <section key={projection.memberId} aria-label={projection.memberLabel}>
              <h4>{projection.memberLabel}</h4>
              <ThemeChainScriptureGroups groups={projection.scriptureGroups} />
              <ThemeChainDetailSections sections={projection.detailSections} />
              <ThemeChainProvenanceDisclosure provenance={projection.provenance} />
            </section>
          ))}
        </section>
      )}
      <ThemeChainBranchList
        branches={item.branches}
        onSelectNavigationItem={onSelectNavigationItem}
        onSelectStep={onSelectStep}
      />
      {item.comparisons.map((comparison) => (
        <ThemeChainComparisonView key={comparison.id} comparison={comparison} />
      ))}
    </div>
  );
}

function StepDetail({
  step,
  onSelectNavigationItem,
  onSelectStep,
}: {
  readonly step: ThemeChainStepPresentation;
  readonly onSelectNavigationItem?: (id: string) => void;
  readonly onSelectStep?: (id: string) => void;
}) {
  return (
    <article className="theme-chain-presentation-step-detail">
      <h3>{step.number !== null ? `Step ${step.number}. ${step.title}` : step.title}</h3>
      {step.typeLabel && <p>{step.typeLabel}</p>}
      <ThemeChainBadges badges={step.badges} />
      <ThemeChainMetadataList metadata={step.metadata} />
      <ThemeChainScriptureGroups groups={step.scriptureGroups} />
      <ThemeChainDetailSections sections={step.detailSections} />
      {step.disclosures.map((disclosure) => (
        <ThemeChainDisclosureView key={disclosure.id} disclosure={disclosure} />
      ))}
      {step.memberProjections.length > 0 && (
        <section aria-label="Step member projections">
          <h4>Member projections</h4>
          {step.memberProjections.map((projection) => (
            <section key={projection.memberId} aria-label={projection.memberLabel}>
              <h5>{projection.memberLabel}</h5>
              <ThemeChainScriptureGroups groups={projection.scriptureGroups} />
              <ThemeChainDetailSections sections={projection.detailSections} />
              <ThemeChainProvenanceDisclosure provenance={projection.provenance} />
            </section>
          ))}
        </section>
      )}
      <ThemeChainBranchList
        branches={step.branches}
        onSelectNavigationItem={onSelectNavigationItem}
        onSelectStep={onSelectStep}
      />
      {step.comparison && <ThemeChainComparisonView comparison={step.comparison} />}
      <ThemeChainProvenanceDisclosure provenance={step.provenance} />
    </article>
  );
}

export function SharedThemeChainResearchView({
  state,
  selectedNavigationItemId,
  selectedStepId,
  onSelectNavigationItem,
  onSelectStep,
}: SharedThemeChainResearchViewProps) {
  const headingId = useId();
  const model = state.kind === "ready" ? state.model : null;
  const selectedNavigation = model?.navigationItems.find(
    (item) => item.id === selectedNavigationItemId,
  );
  const selectedStep = selectedNavigation?.steps.find((step) => step.id === selectedStepId);

  return (
    <section className="theme-chain-presentation-workspace" aria-labelledby={headingId}>
      <h1 id={headingId}>Theme Chain research workspace</h1>
      <div className="theme-chain-presentation-columns">
        <aside role="region" aria-label="Theme Chain summary and navigation">
          {model ? (
            <>
              <SummaryView model={model} />
              <section aria-label="Navigation">
                <h2>Navigation</h2>
                <ThemeChainNavigationList
                  items={model.navigationItems}
                  selectedId={selectedNavigationItemId}
                  onSelect={onSelectNavigationItem}
                />
              </section>
            </>
          ) : (
            <>
              <h2>Theme Chain</h2>
              <h3>Navigation</h3>
            </>
          )}
        </aside>
        <section aria-label="Theme Chain steps">
          <h2>Steps</h2>
          {model ? (
            selectedNavigation ? (
              <>
                <ThemeChainStepList
                  steps={selectedNavigation.steps}
                  selectedId={selectedStepId}
                  onSelect={onSelectStep}
                />
                <NavigationDetails
                  item={selectedNavigation}
                  onSelectNavigationItem={onSelectNavigationItem}
                  onSelectStep={onSelectStep}
                />
              </>
            ) : <p>Select a navigation item to view its steps.</p>
          ) : state.kind !== "ready" ? <ThemeChainPresentationState state={state} /> : null}
        </section>
        <aside role="region" aria-label="Selected Theme Chain detail">
          <h2>Selected detail</h2>
          {selectedStep ? (
            <StepDetail
              step={selectedStep}
              onSelectNavigationItem={onSelectNavigationItem}
              onSelectStep={onSelectStep}
            />
          ) : (
            <p>Select a step to view its details.</p>
          )}
        </aside>
      </div>
    </section>
  );
}

