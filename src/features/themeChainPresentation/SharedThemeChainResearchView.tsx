import { useEffect, useId, useMemo, useState } from "react";
import type {
  ThemeChainNavigationPresentation,
  ThemeChainResearchCandidatePresentation,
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
  ThemeChainStepAssessmentView,
} from "./ThemeChainPresentationContent.js";
import {
  ThemeChainScriptureGroups,
  ThemeChainScriptureNavigationFeedbackContext,
  type ThemeChainScriptureNavigationHandler,
} from "./ThemeChainScriptureGroups.js";
import { ThemeChainStepList } from "./ThemeChainStepList.js";
import "./themeChainPresentation.css";

export interface SharedThemeChainResearchViewProps {
  readonly state: ThemeChainPresentationViewState;
  readonly selectedNavigationItemId: string | null;
  readonly selectedStepId: string | null;
  readonly selectedCandidateId?: string | null;
  readonly onSelectNavigationItem?: (id: string) => void;
  readonly onSelectStep?: (id: string) => void;
  readonly onSelectCandidate?: (id: string) => void;
  readonly onOpenScriptureReference?: ThemeChainScriptureNavigationHandler;
  readonly onRetry?: () => void;
}

function candidatePresentationFields(candidate: ThemeChainResearchCandidatePresentation) {
  const extension = candidate.extensionJson && typeof candidate.extensionJson === "object"
    ? candidate.extensionJson as Record<string, unknown>
    : null;
  const rawFields = extension?.rawFields && typeof extension.rawFields === "object"
    ? extension.rawFields as Record<string, unknown>
    : null;
  return {
    researchQuestion: candidate.researchQuestion
      ?? (typeof rawFields?.["A提出的问题/观察"] === "string"
        ? rawFields["A提出的问题/观察"].trim()
        : candidate.observations[0] ?? ""),
    referenceA: typeof rawFields?.["经文A"] === "string"
      ? rawFields["经文A"].trim()
      : "",
    referenceB: typeof rawFields?.["经文B"] === "string"
      ? rawFields["经文B"].trim()
      : "",
  };
}

function CandidateDetail({
  candidate,
  onOpenScriptureReference,
}: {
  readonly candidate: ThemeChainResearchCandidatePresentation;
  readonly onOpenScriptureReference?: ThemeChainScriptureNavigationHandler;
}) {
  const extension = candidate.extensionJson && typeof candidate.extensionJson === "object"
    ? candidate.extensionJson as Record<string, unknown>
    : null;
  const rawFields = extension?.rawFields && typeof extension.rawFields === "object"
    ? extension.rawFields as Record<string, unknown>
    : null;
  const referenceA = typeof rawFields?.["经文A"] === "string"
    ? rawFields["经文A"].trim()
    : "";
  const referenceB = typeof rawFields?.["经文B"] === "string"
    ? rawFields["经文B"].trim()
    : "";
  const researchQuestion = candidate.researchQuestion
    ?? (typeof rawFields?.["A提出的问题/观察"] === "string"
      ? rawFields["A提出的问题/观察"].trim()
      : candidate.observations[0] ?? null);
  const scriptureAObservation = candidate.scriptureAObservation
    ?? researchQuestion;
  const scriptureBObservation = candidate.scriptureBObservation
    ?? (typeof rawFields?.["B观察事实"] === "string"
      ? rawFields["B观察事实"].trim()
      : candidate.observations[1] ?? null);
  const evidenceNature = candidate.evidenceNature
    ?? (typeof rawFields?.["证据性质"] === "string"
      ? rawFields["证据性质"].trim()
      : null);
  const sourceRecordId = candidate.sourceRecordId
    ?? (typeof rawFields?.["来源记录ID"] === "string"
      ? rawFields["来源记录ID"].trim()
      : null);

  return (
    <article className="theme-chain-presentation-candidate-detail" data-candidate-id={candidate.id}>
      <h3>{candidate.candidateNumber}</h3>
      {researchQuestion && (
        <section aria-label="研究问题">
          <h4>研究问题</h4>
          <p>{researchQuestion}</p>
        </section>
      )}
      {referenceA && (
        <section aria-label="经文A">
          <h4>经文A</h4>
          <p>{referenceA}</p>
        </section>
      )}
      {scriptureAObservation && (
        <section aria-label="A观察或提出的问题">
          <h4>A观察或提出的问题</h4>
          <p>{scriptureAObservation}</p>
        </section>
      )}
      {referenceB && (
        <section aria-label="经文B">
          <h4>经文B</h4>
          <p>{referenceB}</p>
        </section>
      )}
      {scriptureBObservation && (
        <section aria-label="B观察事实">
          <h4>B观察事实</h4>
          <p>{scriptureBObservation}</p>
        </section>
      )}
      <ThemeChainMetadataList metadata={[{
        id: `${candidate.id}:correspondence-level`,
        label: "对应等级",
        value: candidate.evidenceStrength ?? "未提供",
        provenance: candidate.provenance,
      }]} />
      {evidenceNature && (
        <section aria-label="证据性质">
          <h4>证据性质</h4>
          <p>{evidenceNature}</p>
        </section>
      )}
      <ThemeChainScriptureGroups
        groups={candidate.scriptureGroups}
        onOpenScriptureReference={onOpenScriptureReference}
      />
      {candidate.counterevidence.length > 0 && (
        <section aria-label="反证与限制">
          <h4>反证</h4>
          <ul>{candidate.counterevidence.map((item, index) => <li key={index}>{item}</li>)}</ul>
        </section>
      )}
      {candidate.limitations.length > 0 && (
        <section aria-label="限制与待核查">
          <h4>限制与待核查</h4>
          <ul>{candidate.limitations.map((item, index) => <li key={index}>{item}</li>)}</ul>
        </section>
      )}
      <ThemeChainMetadataList metadata={[{
        id: `${candidate.id}:research-status`,
        label: "研究状态",
        value: candidate.status,
        provenance: candidate.provenance,
      }]} />
      <details className="theme-chain-presentation-candidate-metadata">
        <summary>候选元数据</summary>
        <ThemeChainMetadataList metadata={[
          {
            id: `${candidate.id}:candidate-id`,
            label: "Candidate ID",
            value: candidate.id,
            provenance: candidate.provenance,
          },
          ...(sourceRecordId ? [{
            id: `${candidate.id}:source-record-id`,
            label: "来源记录ID",
            value: sourceRecordId,
            provenance: candidate.provenance,
          }] : []),
          {
            id: `${candidate.id}:candidate-class`,
            label: "Candidate Class",
            value: candidate.candidateClass,
            provenance: candidate.provenance,
          },
          {
            id: `${candidate.id}:formal-step-class`,
            label: "Formal Step Class",
            value: candidate.formalStepClass,
            provenance: candidate.provenance,
          },
          {
            id: `${candidate.id}:dataset-id`,
            label: "Dataset ID",
            value: candidate.provenance.datasetId ?? "未提供",
            provenance: candidate.provenance,
          },
          {
            id: `${candidate.id}:revision`,
            label: "Revision",
            value: candidate.provenance.revisionId ?? "未提供",
            provenance: candidate.provenance,
          },
          ...(candidate.sourceReference ? [{
            id: `${candidate.id}:source-reference`,
            label: "Provenance",
            value: candidate.sourceReference,
            provenance: candidate.provenance,
          }] : []),
        ]} />
        <ThemeChainProvenanceDisclosure provenance={candidate.provenance} />
      </details>
    </article>
  );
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

function NavigationDetails({
  item,
  onSelectNavigationItem,
  onSelectStep,
  onOpenScriptureReference,
}: {
  readonly item: ThemeChainNavigationPresentation;
  readonly onSelectNavigationItem?: (id: string) => void;
  readonly onSelectStep?: (id: string) => void;
  readonly onOpenScriptureReference?: ThemeChainScriptureNavigationHandler;
}) {
  const transitions = [
    ...item.incomingTransitions.map((transition) => ({
      key: `incoming:${transition.id}`,
      transition,
    })),
    ...item.outgoingTransitions.map((transition) => ({
      key: `outgoing:${transition.id}`,
      transition,
    })),
  ];
  return (
    <div className="theme-chain-presentation-navigation-details">
      <ThemeChainDetailSections sections={item.detailSections} />
      {item.disclosures.map((disclosure) => (
        <ThemeChainDisclosureView key={disclosure.id} disclosure={disclosure} />
      ))}
      {transitions.length > 0 && (
        <section aria-label="Transitions">
          <h3>Transitions</h3>
          <ol>
            {transitions.map(({ key, transition }) => (
              <li key={key}>
                <strong>{transition.fromLabel} → {transition.toLabel}: {transition.label}</strong>
                {transition.explanation && <p>{transition.explanation}</p>}
                {transition.strengthLabel && <p>{transition.strengthLabel}</p>}
                <ThemeChainProvenanceDisclosure provenance={transition.provenance} />
              </li>
            ))}
          </ol>
        </section>
      )}
      {item.memberProjections.length > 0 && (
        <section aria-label="Member projections">
          <h3>Member projections</h3>
          {item.memberProjections.map((projection) => (
            <section key={projection.memberId} aria-label={projection.memberLabel}>
              <h4>{projection.memberLabel}</h4>
              <ThemeChainScriptureGroups
                groups={projection.scriptureGroups}
                onOpenScriptureReference={onOpenScriptureReference}
              />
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
        onOpenScriptureReference={onOpenScriptureReference}
      />
      {item.comparisons.map((comparison) => (
        <ThemeChainComparisonView
          key={comparison.id}
          comparison={comparison}
          onOpenScriptureReference={onOpenScriptureReference}
        />
      ))}
    </div>
  );
}

function StepDetail({
  step,
  onSelectNavigationItem,
  onSelectStep,
  onOpenScriptureReference,
}: {
  readonly step: ThemeChainStepPresentation;
  readonly onSelectNavigationItem?: (id: string) => void;
  readonly onSelectStep?: (id: string) => void;
  readonly onOpenScriptureReference?: ThemeChainScriptureNavigationHandler;
}) {
  return (
    <article className="theme-chain-presentation-step-detail">
      <h3>{step.number !== null ? `Step ${step.number}. ${step.title}` : step.title}</h3>
      {step.typeLabel && <p>{step.typeLabel}</p>}
      <ThemeChainBadges badges={step.badges} />
      <ThemeChainScriptureGroups
        groups={step.scriptureGroups}
        onOpenScriptureReference={onOpenScriptureReference}
      />
      <ThemeChainStepAssessmentView assessment={step.assessment} />
      <ThemeChainDetailSections sections={step.detailSections} />
      <ThemeChainMetadataList metadata={step.metadata} />
      {step.disclosures.map((disclosure) => (
        <ThemeChainDisclosureView key={disclosure.id} disclosure={disclosure} />
      ))}
      {step.memberProjections.length > 0 && (
        <section aria-label="Step member projections">
          <h4>Member projections</h4>
          {step.memberProjections.map((projection) => (
            <section key={projection.memberId} aria-label={projection.memberLabel}>
              <h5>{projection.memberLabel}</h5>
              <ThemeChainScriptureGroups
                groups={projection.scriptureGroups}
                onOpenScriptureReference={onOpenScriptureReference}
              />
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
        onOpenScriptureReference={onOpenScriptureReference}
      />
      {step.comparison && (
        <ThemeChainComparisonView
          comparison={step.comparison}
          onOpenScriptureReference={onOpenScriptureReference}
        />
      )}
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
  onOpenScriptureReference,
  onRetry,
  selectedCandidateId,
  onSelectCandidate,
}: SharedThemeChainResearchViewProps) {
  const headingId = useId();
  const model = state.kind === "ready" ? state.model : null;
  const [internalCandidateId, setInternalCandidateId] = useState<string | null>(null);
  const effectiveCandidateId = selectedCandidateId === undefined
    ? internalCandidateId
    : selectedCandidateId;
  const selectedNavigation = model?.navigationItems.find(
    (item) => item.id === selectedNavigationItemId,
  );
  const selectedStep = selectedNavigation?.steps.find((step) => step.id === selectedStepId);
  const formalSteps = model?.navigationItems.flatMap((item) => item.steps) ?? [];
  const hasFormalSteps = formalSteps.length > 0;
  const candidates = model?.researchCandidates ?? [];
  const chapterCandidates = selectedNavigation
    ? candidates.filter((candidate) => candidate.chapterThemeId === selectedNavigation.id)
    : candidates;
  const selectedCandidate = chapterCandidates.find((candidate) => candidate.id === effectiveCandidateId)
    ?? chapterCandidates[0]
    ?? null;
  const candidateMode = model !== null &&
    formalSteps.length === 0 &&
    candidates.length > 0 &&
    chapterCandidates.length > 0;
  useEffect(() => {
    if (selectedCandidateId !== undefined) return;
    if (selectedCandidate && internalCandidateId !== selectedCandidate.id) {
      setInternalCandidateId(selectedCandidate.id);
    }
  }, [selectedCandidate, selectedCandidateId, internalCandidateId]);
  const selectCandidate = (id: string) => {
    if (selectedCandidateId === undefined) setInternalCandidateId(id);
    onSelectCandidate?.(id);
  };
  const feedbackScope = useMemo(
    () => ({}),
    [model, selectedNavigationItemId, selectedStepId],
  );
  const [storedFeedback, setStoredFeedback] = useState<{
    readonly scope: object;
    readonly sequence: number;
    readonly message: string;
  } | null>(null);
  const feedbackContext = useMemo(
    () => ({
      scope: feedbackScope,
      onFeedback: (message: string) => {
        setStoredFeedback((current) => ({
          scope: feedbackScope,
          sequence: (current?.sequence ?? 0) + 1,
          message,
        }));
      },
    }),
    [feedbackScope],
  );
  const feedback = storedFeedback?.scope === feedbackScope ? storedFeedback : null;
  return (
    <ThemeChainScriptureNavigationFeedbackContext.Provider value={feedbackContext}>
      <section className="theme-chain-presentation-workspace" aria-labelledby={headingId}>
        <h1 id={headingId}>Theme Chain research workspace</h1>
        {feedback && (
          <p
            key={feedback.sequence}
            className="theme-chain-presentation-scripture-feedback"
            role="status"
          >
            {feedback.message}
          </p>
        )}
        <div className="theme-chain-presentation-columns">
          <aside role="region" aria-label="Theme Chain summary and navigation">
            {model ? (
              <>
                {candidateMode ? (
                  <section aria-label="Navigation">
                    <h2>Navigation</h2>
                    <ThemeChainNavigationList
                      items={model.navigationItems}
                      selectedId={selectedNavigationItemId}
                      onSelect={onSelectNavigationItem}
                    />
                  </section>
                ) : null}
                <SummaryView model={model} />
                {!candidateMode ? (
                  <section aria-label="Navigation">
                    <h2>Navigation</h2>
                    <ThemeChainNavigationList
                      items={model.navigationItems}
                      selectedId={selectedNavigationItemId}
                      onSelect={onSelectNavigationItem}
                    />
                  </section>
                ) : null}
                {hasFormalSteps && candidates.length > 0 && (
                  <section aria-label="Research candidates">
                    <h2>Research candidates</h2>
                    <ol>
                      {candidates.map((candidate) => (
                        (() => {
                          const fields = candidatePresentationFields(candidate);
                          return (
                            <li key={candidate.id} data-candidate-id={candidate.id}>
                              <strong>{candidate.candidateNumber}</strong>
                              {fields.researchQuestion && <p>{fields.researchQuestion}</p>}
                              {fields.referenceA && <p>经文A：{fields.referenceA}</p>}
                              {fields.referenceB && <p>经文B：{fields.referenceB}</p>}
                              {candidate.evidenceStrength && <p>对应等级：{candidate.evidenceStrength}</p>}
                              <ThemeChainScriptureGroups
                                groups={candidate.scriptureGroups}
                                onOpenScriptureReference={onOpenScriptureReference}
                              />
                            </li>
                          );
                        })()
                      ))}
                    </ol>
                  </section>
                )}
              </>
            ) : (
              <>
                <h2>Theme Chain</h2>
                <h3>Navigation</h3>
              </>
            )}
          </aside>
          <section role="region" aria-label={candidateMode ? "Research Candidates" : "Theme Chain steps"}>
            {hasFormalSteps && <h2>Steps</h2>}
            {model ? (
              selectedNavigation ? (
                hasFormalSteps ? (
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
                      onOpenScriptureReference={onOpenScriptureReference}
                    />
                  </>
                ) : chapterCandidates.length > 0 ? (
                  <>
                    <h2>Research Candidates</h2>
                    <ol className="theme-chain-presentation-candidates">
                      {chapterCandidates.map((candidate) => (
                        <li key={candidate.id}>
                          {(() => {
                            const fields = candidatePresentationFields(candidate);
                            return (
                              <button
                                type="button"
                                data-candidate-id={candidate.id}
                                aria-current={candidate.id === selectedCandidate?.id ? "true" : undefined}
                                onClick={() => selectCandidate(candidate.id)}
                              >
                                <strong>{candidate.candidateNumber}</strong>
                                {fields.researchQuestion && <span>{fields.researchQuestion}</span>}
                                {(fields.referenceA || fields.referenceB) && (
                                  <small>
                                    {[fields.referenceA && `经文A：${fields.referenceA}`,
                                      fields.referenceB && `经文B：${fields.referenceB}`]
                                      .filter(Boolean)
                                      .join("；")}
                                  </small>
                                )}
                                <small>对应等级：{candidate.evidenceStrength ?? "未提供"}</small>
                              </button>
                            );
                          })()}
                        </li>
                      ))}
                    </ol>
                  </>
                ) : null
              ) : <p>Select a navigation item to view its steps.</p>
            ) : state.kind !== "ready" ? (
              <ThemeChainPresentationState state={state} onRetry={onRetry} />
            ) : null}
          </section>
          <aside role="region" aria-label="Selected Theme Chain detail">
            <h2>Selected detail</h2>
            {selectedCandidate && !hasFormalSteps ? (
              <CandidateDetail
                candidate={selectedCandidate}
                onOpenScriptureReference={onOpenScriptureReference}
              />
            ) : selectedStep ? (
              <StepDetail
                step={selectedStep}
                onSelectNavigationItem={onSelectNavigationItem}
                onSelectStep={onSelectStep}
                onOpenScriptureReference={onOpenScriptureReference}
              />
            ) : hasFormalSteps ? (
              <p>Select a step to view its details.</p>
            ) : null}
          </aside>
        </div>
      </section>
    </ThemeChainScriptureNavigationFeedbackContext.Provider>
  );
}

