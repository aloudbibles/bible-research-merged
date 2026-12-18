import type {
  ThemeChainNavigationPresentation,
  ThemeChainResearchCandidatePresentation,
  ThemeChainStepPresentation,
} from "../../application/themeChainPresentation/ThemeChainPresentationModel.js";
import type { BibleRepository } from "../../core/repository/BibleRepository.js";
import { ThemeChainBranchList } from "./ThemeChainBranchList.js";
import { ThemeChainComparisonView } from "./ThemeChainComparisonView.js";
import { ThemeChainDetailSections } from "./ThemeChainDetailSections.js";
import {
  ThemeChainBadges,
  ThemeChainDisclosureView,
  ThemeChainMetadataList,
  ThemeChainProvenanceDisclosure,
  ThemeChainStepAssessmentView,
} from "./ThemeChainPresentationContent.js";
import { ThemeChainScriptureGroups, type ThemeChainScriptureNavigationHandler } from "./ThemeChainScriptureGroups.js";

export interface ThemeChainResearchDetailProps {
  readonly step?: ThemeChainStepPresentation | null;
  readonly candidate?: ThemeChainResearchCandidatePresentation | null;
  readonly navigationItem?: ThemeChainNavigationPresentation | null;
  readonly repository?: BibleRepository;
  readonly onSelectNavigationItem?: (id: string) => void;
  readonly onSelectStep?: (id: string) => void;
  readonly onOpenScriptureReference?: ThemeChainScriptureNavigationHandler;
}

function candidateFields(candidate: ThemeChainResearchCandidatePresentation) {
  const extension = candidate.extensionJson && typeof candidate.extensionJson === "object"
    ? candidate.extensionJson as Record<string, unknown>
    : null;
  const rawFields = extension?.rawFields && typeof extension.rawFields === "object"
    ? extension.rawFields as Record<string, unknown>
    : null;
  return {
    referenceA: typeof rawFields?.["经文A"] === "string"
      ? rawFields["经文A"].trim()
      : "",
    referenceB: typeof rawFields?.["经文B"] === "string"
      ? rawFields["经文B"].trim()
      : "",
    researchQuestion: candidate.researchQuestion
      ?? (typeof rawFields?.["A提出的问题/观察"] === "string"
        ? rawFields["A提出的问题/观察"].trim()
        : candidate.observations[0] ?? null),
    scriptureAObservation: candidate.scriptureAObservation
      ?? (typeof rawFields?.["A提出的问题/观察"] === "string"
        ? rawFields["A提出的问题/观察"].trim()
        : candidate.observations[0] ?? null),
    scriptureBObservation: candidate.scriptureBObservation
      ?? (typeof rawFields?.["B观察事实"] === "string"
        ? rawFields["B观察事实"].trim()
        : candidate.observations[1] ?? null),
    evidenceNature: candidate.evidenceNature
      ?? (typeof rawFields?.["证据性质"] === "string"
        ? rawFields["证据性质"].trim()
        : null),
  };
}

export function ThemeChainResearchDetail({
  step,
  candidate,
  navigationItem,
  repository,
  onSelectNavigationItem,
  onSelectStep,
  onOpenScriptureReference,
}: ThemeChainResearchDetailProps) {
  if (candidate) {
    const fields = candidateFields(candidate);
    return (
      <article className="theme-chain-presentation-research-detail" data-research-kind="candidate" data-candidate-id={candidate.id}>
        <h3>{candidate.candidateNumber}</h3>
        <ThemeChainBadges badges={[{
          id: `${candidate.id}:candidate`,
          label: "Research Candidate · Not a formal Step",
          tone: "neutral",
          provenance: candidate.provenance,
        }]} />
        {fields.researchQuestion && (
          <section aria-label="研究焦点/问题">
            <h4>研究焦点/问题</h4>
            <p>{fields.researchQuestion}</p>
          </section>
        )}
        {(fields.referenceA || fields.referenceB) && (
          <section aria-label="经文引用摘要">
            <h4>经文引用摘要</h4>
            {fields.referenceA && <p>经文A：{fields.referenceA}</p>}
            {fields.referenceB && <p>经文B：{fields.referenceB}</p>}
          </section>
        )}
        <ThemeChainScriptureGroups
          groups={candidate.scriptureGroups}
          repository={repository}
          onOpenScriptureReference={onOpenScriptureReference}
        />
        {fields.scriptureAObservation && (
          <section aria-label="经文观察A">
            <h4>经文观察A</h4>
            <p>{fields.scriptureAObservation}</p>
          </section>
        )}
        {fields.scriptureBObservation && (
          <section aria-label="经文观察B">
            <h4>经文观察B</h4>
            <p>{fields.scriptureBObservation}</p>
          </section>
        )}
        <section aria-label="证据评价">
          <h4>证据评价</h4>
          <p>证据强度：{candidate.evidenceStrength ?? "未提供"}</p>
          {fields.evidenceNature && <p>证据性质：{fields.evidenceNature}</p>}
          <p>研究状态：{candidate.status}</p>
        </section>
        {(candidate.counterevidence.length > 0 || candidate.limitations.length > 0) && (
          <section aria-label="反证与限制">
            <h4>反证与限制</h4>
            {candidate.counterevidence.length > 0 && (
              <ul>{candidate.counterevidence.map((item, index) => <li key={`counter:${index}`}>{item}</li>)}</ul>
            )}
            {candidate.limitations.length > 0 && (
              <ul>{candidate.limitations.map((item, index) => <li key={`limit:${index}`}>{item}</li>)}</ul>
            )}
          </section>
        )}
        <details className="theme-chain-presentation-research-metadata">
          <summary>来源元数据</summary>
          <ThemeChainMetadataList metadata={[
            { id: `${candidate.id}:candidate-id`, label: "Candidate ID", value: candidate.id, provenance: candidate.provenance },
            { id: `${candidate.id}:candidate-number`, label: "Candidate Number", value: candidate.candidateNumber, provenance: candidate.provenance },
            { id: `${candidate.id}:candidate-class`, label: "Candidate Class", value: candidate.candidateClass, provenance: candidate.provenance },
            { id: `${candidate.id}:formal-step-class`, label: "Formal Step Class", value: candidate.formalStepClass, provenance: candidate.provenance },
            ...(candidate.sourceRecordId
              ? [{ id: `${candidate.id}:source-record-id`, label: "来源记录ID", value: candidate.sourceRecordId, provenance: candidate.provenance }]
              : []),
            { id: `${candidate.id}:dataset-id`, label: "Dataset ID", value: candidate.provenance.datasetId ?? "未提供", provenance: candidate.provenance },
            { id: `${candidate.id}:revision`, label: "Revision", value: candidate.provenance.revisionId ?? "未提供", provenance: candidate.provenance },
            ...(candidate.sourceReference
              ? [{ id: `${candidate.id}:source-reference`, label: "Provenance", value: candidate.sourceReference, provenance: candidate.provenance }]
              : []),
          ]} />
          <ThemeChainProvenanceDisclosure provenance={candidate.provenance} />
        </details>
      </article>
    );
  }

  if (step) {
    return (
      <article className="theme-chain-presentation-research-detail" data-research-kind="step" data-step-id={step.id}>
        <h3>{step.number !== null ? `Step ${step.number}. ${step.title}` : step.title}</h3>
        {step.typeLabel && <p>{step.typeLabel}</p>}
        <ThemeChainBadges badges={step.badges} />
        <section aria-label="研究焦点/问题">
          <h4>研究焦点/问题</h4>
          <p>{step.title}</p>
        </section>
        <ThemeChainScriptureGroups
          groups={step.scriptureGroups}
          repository={repository}
          onOpenScriptureReference={onOpenScriptureReference}
        />
        <section aria-label="经文观察">
          <h4>经文观察</h4>
          <ThemeChainDetailSections sections={step.detailSections} />
        </section>
        {step.assessment && (
          <section aria-label="证据评价">
            <h4>证据评价</h4>
            <ThemeChainStepAssessmentView assessment={step.assessment} />
          </section>
        )}
        {step.disclosures.length > 0 && (
          <section aria-label="反证与限制">
            <h4>反证与限制</h4>
            {step.disclosures.map((disclosure) => (
              <ThemeChainDisclosureView key={disclosure.id} disclosure={disclosure} />
            ))}
          </section>
        )}
        {step.memberProjections.length > 0 && (
          <section aria-label="Step member projections">
            {step.memberProjections.map((projection) => (
              <section key={projection.memberId}>
                <h5>{projection.memberLabel}</h5>
                <ThemeChainScriptureGroups
                  groups={projection.scriptureGroups}
                  repository={repository}
                  onOpenScriptureReference={onOpenScriptureReference}
                />
                <ThemeChainDetailSections sections={projection.detailSections} />
              </section>
            ))}
          </section>
        )}
        <ThemeChainMetadataList metadata={step.metadata} />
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
        <details className="theme-chain-presentation-research-metadata">
          <summary>来源元数据</summary>
          <ThemeChainProvenanceDisclosure provenance={step.provenance} />
        </details>
      </article>
    );
  }

  if (navigationItem) {
    return (
      <article className="theme-chain-presentation-research-detail" data-research-kind="navigation">
        <h3>{navigationItem.title}</h3>
        {navigationItem.subtitle && <p>{navigationItem.subtitle}</p>}
        <ThemeChainDetailSections sections={navigationItem.detailSections} />
        <details className="theme-chain-presentation-research-metadata">
          <summary>来源元数据</summary>
          <ThemeChainMetadataList metadata={navigationItem.metadata} />
          <ThemeChainProvenanceDisclosure provenance={navigationItem.provenance} />
        </details>
      </article>
    );
  }
  return null;
}
