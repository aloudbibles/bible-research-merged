import type {
  ThemeChainNavigationPresentation,
  ThemeChainResearchCandidatePresentation,
  ThemeChainStepPresentation,
} from "../../application/themeChainPresentation/ThemeChainPresentationModel.js";
import type { ThemeChainResearchDisplayItem } from "../../application/themeChainPresentation/ThemeChainResearchDisplayItem.js";
import { toResearchDisplayItem } from "../../application/themeChainPresentation/ThemeChainResearchDisplayItem.js";
import type { BibleRepository } from "../../core/repository/BibleRepository.js";
import {
  ThemeChainMetadataList,
  ThemeChainProvenanceDisclosure,
  ThemeChainBadges,
  ThemeChainStepAssessmentView,
} from "./ThemeChainPresentationContent.js";
import { ThemeChainDetailSections } from "./ThemeChainDetailSections.js";
import { ThemeChainBranchList } from "./ThemeChainBranchList.js";
import { ThemeChainComparisonView } from "./ThemeChainComparisonView.js";
import { ThemeChainScriptureGroups, type ThemeChainScriptureNavigationHandler } from "./ThemeChainScriptureGroups.js";
import type { FormulaScriptureNavigationRequest } from "../formulaThemeChain/ThemeResearchPane.js";
import { useInterfaceLanguage } from "../../i18n/InterfaceLanguageProvider.js";

export interface ThemeChainResearchDetailProps {
  readonly item?: ThemeChainResearchDisplayItem | null;
  readonly step?: ThemeChainStepPresentation | null;
  readonly candidate?: ThemeChainResearchCandidatePresentation | null;
  readonly navigationItem?: ThemeChainNavigationPresentation | null;
  readonly repository?: BibleRepository;
  readonly onSelectNavigationItem?: (id: string) => void;
  readonly onSelectStep?: (id: string) => void;
  readonly onOpenScriptureReference?: ThemeChainScriptureNavigationHandler;
  readonly onOpenReadingAndComparison?: (request: FormulaScriptureNavigationRequest) => void;
}

export function ThemeChainResearchDetail({
  item,
  step,
  candidate,
  navigationItem,
  repository,
  onSelectNavigationItem,
  onSelectStep,
  onOpenScriptureReference,
  onOpenReadingAndComparison,
}: ThemeChainResearchDetailProps) {
  const { t } = useInterfaceLanguage();
  const displayItem = item
    ?? (step ? toResearchDisplayItem(step)
      : candidate ? toResearchDisplayItem(candidate)
        : null);
  if (displayItem) {
    const supportedPassages = displayItem.scriptureGroups
      .flatMap((group) => [...group.passages])
      .filter((passage) => passage.navigation.kind === "supported");
    const sideAGroup = displayItem.scriptureGroups.find((group) => /经文A|A$/iu.test(group.label ?? ""));
    const sideBGroup = displayItem.scriptureGroups.find((group) => /经文B|B$/iu.test(group.label ?? ""));
    const leftPassage = sideAGroup?.passages.find((passage) => passage.navigation.kind === "supported")
      ?? supportedPassages[0];
    const rightPassage = sideBGroup?.passages.find((passage) =>
      passage !== leftPassage && passage.navigation.kind === "supported")
      ?? supportedPassages.find((passage) => passage !== leftPassage);
    const navigationRequest: FormulaScriptureNavigationRequest | null =
      leftPassage && rightPassage
      && leftPassage.navigation.kind === "supported"
      && rightPassage.navigation.kind === "supported"
        ? {
            left: {
              workCode: leftPassage.workCode,
              absoluteChapterNumber: leftPassage.absoluteChapterNumber,
              requestedVerseRange: leftPassage.verseStart !== null && leftPassage.verseEnd !== null
                ? { verseStart: leftPassage.verseStart, verseEnd: leftPassage.verseEnd }
                : null,
            },
            right: {
              workCode: rightPassage.workCode,
              absoluteChapterNumber: rightPassage.absoluteChapterNumber,
              requestedVerseRange: rightPassage.verseStart !== null && rightPassage.verseEnd !== null
                ? { verseStart: rightPassage.verseStart, verseEnd: rightPassage.verseEnd }
                : null,
            },
          }
        : null;
    const metadata = displayItem.source.kind === "candidate"
      ? [
          { id: `${displayItem.id}:candidate-id`, label: "Candidate ID", value: displayItem.source.candidate.id, provenance: displayItem.provenance },
          { id: `${displayItem.id}:candidate-number`, label: "Candidate Number", value: displayItem.source.candidate.candidateNumber, provenance: displayItem.provenance },
          { id: `${displayItem.id}:candidate-class`, label: "Candidate Class", value: displayItem.source.candidate.candidateClass, provenance: displayItem.provenance },
          { id: `${displayItem.id}:formal-step-class`, label: "Formal Step Class", value: displayItem.source.candidate.formalStepClass, provenance: displayItem.provenance },
          ...(displayItem.source.candidate.sourceRecordId
            ? [{ id: `${displayItem.id}:source-record-id`, label: "来源记录ID", value: displayItem.source.candidate.sourceRecordId, provenance: displayItem.provenance }]
            : []),
          ...(displayItem.source.candidate.sourceReference
            ? [{ id: `${displayItem.id}:source-reference`, label: "来源引用", value: displayItem.source.candidate.sourceReference, provenance: displayItem.provenance }]
            : []),
        ]
      : [
          { id: `${displayItem.id}:step-id`, label: "Step ID", value: displayItem.source.step.id, provenance: displayItem.provenance },
          { id: `${displayItem.id}:step-number`, label: "Step Number", value: displayItem.number, provenance: displayItem.provenance },
        ];
    return (
      <article
        className="theme-chain-presentation-research-detail"
        data-research-kind={displayItem.kind}
        data-research-id={displayItem.id}
        {...(displayItem.kind === "step"
          ? { "data-step-id": displayItem.id }
          : { "data-candidate-id": displayItem.id })}
      >
        <h3>
          {displayItem.source.kind === "step"
            ? `${displayItem.number} ${displayItem.title}`
            : displayItem.number}
        </h3>
        {navigationRequest && onOpenReadingAndComparison && (
          <button
            type="button"
            className="theme-chain-presentation-open-comparison"
            onClick={() => onOpenReadingAndComparison(navigationRequest)}
          >
            {t("themeChain.openComparison")}
          </button>
        )}
        {displayItem.source.kind === "step" && (
          <>
            {displayItem.source.step.typeLabel && <p>{displayItem.source.step.typeLabel}</p>}
            <ThemeChainBadges badges={displayItem.source.step.badges} />
          </>
        )}
        <section aria-label={t("themeChain.researchFocus")}>
          <h4>{t("themeChain.researchFocus")}</h4>
          <p>{displayItem.title}</p>
        </section>
        {displayItem.scriptureGroups.length > 0 ? (
          <ThemeChainScriptureGroups
            groups={displayItem.scriptureGroups}
            repository={repository}
            observationByGroupId={displayItem.kind === "candidate"
              ? Object.fromEntries(displayItem.scriptureGroups.map((group) => [
                  group.id,
                  /经文A|A$/u.test(group.label ?? "")
                    ? (displayItem.scriptureAObservation &&
                        displayItem.scriptureAObservation !== displayItem.title
                      ? displayItem.scriptureAObservation
                      : "")
                    : /经文B|B$/u.test(group.label ?? "")
                      ? displayItem.scriptureBObservation
                      : "",
                ]).filter((entry): entry is [string, string] => Boolean(entry[1])))
              : undefined}
            onOpenScriptureReference={onOpenScriptureReference}
          />
        ) : displayItem.kind === "candidate" && (
          <section className="theme-chain-presentation-candidate-scripture-fallback" aria-label={t("themeChain.scriptureAndObservation")}>
            {displayItem.scriptureSummary && (
              <>
                <h4>{t("themeChain.scriptureReference")}</h4>
                <p>{displayItem.scriptureSummary}</p>
              </>
            )}
            {displayItem.scriptureAObservation &&
              displayItem.scriptureAObservation !== displayItem.title && (
              <section aria-label={t("themeChain.scriptureAObservation")}>
                <h5>{t("themeChain.scriptureAObservation")}</h5>
                <p>{displayItem.scriptureAObservation}</p>
              </section>
            )}
            {displayItem.scriptureBObservation && (
              <section aria-label={t("themeChain.scriptureBObservation")}>
                <h5>{t("themeChain.scriptureBObservation")}</h5>
                <p>{displayItem.scriptureBObservation}</p>
              </section>
            )}
          </section>
        )}
        {displayItem.source.kind === "step" && displayItem.source.step.detailSections.length > 0 ? (
          <section aria-label={t("themeChain.observations")}>
            <h4>{t("themeChain.observations")}</h4>
            <ThemeChainDetailSections sections={displayItem.source.step.detailSections} />
          </section>
        ) : displayItem.observations.length > 0 && (
          <section aria-label={t("themeChain.observations")}>
            <h4>{t("themeChain.observations")}</h4>
            <ul>{displayItem.observations.map((observation, index) =>
              <li key={`observation:${index}`}>{observation}</li>)}</ul>
          </section>
        )}
        {displayItem.source.kind === "step" && displayItem.source.step.memberProjections.length > 0 && (
          <section aria-label="Step member projections">
            {displayItem.source.step.memberProjections.map((projection) => (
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
        {displayItem.source.kind === "step" && displayItem.source.step.branches.length > 0 && (
          <ThemeChainBranchList
            branches={displayItem.source.step.branches}
            onSelectNavigationItem={onSelectNavigationItem}
            onSelectStep={onSelectStep}
            onOpenScriptureReference={onOpenScriptureReference}
          />
        )}
        {displayItem.source.kind === "step" && displayItem.source.step.comparison && (
          <ThemeChainComparisonView
            comparison={displayItem.source.step.comparison}
            onOpenScriptureReference={onOpenScriptureReference}
          />
        )}
        <section aria-label={t("themeChain.evidenceAssessment")}>
          <h4>{t("themeChain.evidenceAssessment")}</h4>
          {displayItem.source.kind === "step" && displayItem.source.step.assessment ? (
            <ThemeChainStepAssessmentView assessment={displayItem.source.step.assessment} />
          ) : (
            <>
              {displayItem.kind === "candidate" ? (
                <p>{t("themeChain.correspondenceLevel")}：{displayItem.evidenceStrength ?? t("themeChain.notProvided")}</p>
              ) : (
                <p>{t("themeChain.evidenceStrength")}：{displayItem.evidenceStrength ?? t("themeChain.notProvided")}</p>
              )}
              {displayItem.evidenceNature && <p>{t("themeChain.evidenceNature")}：{displayItem.evidenceNature}</p>}
            </>
          )}
          <p>{t("themeChain.researchStatus")}：{displayItem.researchStatus}</p>
        </section>
        {(displayItem.counterevidence.length > 0 || displayItem.limitations.length > 0) && (
          <section aria-label={t("themeChain.counterevidenceAndLimits")}>
            <h4>{t("themeChain.counterevidenceAndLimits")}</h4>
            {displayItem.counterevidence.length > 0 && (
              <ul>{displayItem.counterevidence.map((value, index) =>
                <li key={`counter:${index}`}>{value}</li>)}</ul>
            )}
            {displayItem.limitations.length > 0 && (
              <ul>{displayItem.limitations.map((value, index) =>
                <li key={`limit:${index}`}>{value}</li>)}</ul>
            )}
          </section>
        )}
        {displayItem.source.kind === "step" && displayItem.source.step.metadata.length > 0 && (
          <ThemeChainMetadataList metadata={displayItem.source.step.metadata} />
        )}
        <details className="theme-chain-presentation-research-metadata">
          <summary>{t("themeChain.detailSourceMetadata")}</summary>
          <ThemeChainMetadataList metadata={metadata} />
          <ThemeChainProvenanceDisclosure provenance={displayItem.provenance} />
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
          <summary>{t("themeChain.detailSourceMetadata")}</summary>
          <ThemeChainMetadataList metadata={navigationItem.metadata} />
          <ThemeChainProvenanceDisclosure provenance={navigationItem.provenance} />
        </details>
      </article>
    );
  }
  return null;
}
