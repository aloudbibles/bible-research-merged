import {
  FutureThemeChainInputValidationError,
  validateFutureThemeChainInputV1,
} from "../../core/futureThemeChain/validateFutureThemeChainInputV1.js";
import type {
  FutureThemeChainInputV1,
} from "../../core/futureThemeChain/FutureThemeChainInputV1.js";
import {
  createFutureThemeChainPresentationKey,
  validateThemeChainPresentation,
} from "./validateThemeChainPresentation.js";
import type {
  FutureThemeChainIdentityStatus,
  ThemeChainFieldProvenance,
  ThemeChainMetadataPresentation,
  ThemeChainPresentationModel,
  ThemeChainStepPresentation,
} from "./ThemeChainPresentationModel.js";
import { ThemeChainPresentationError } from "./ThemeChainPresentationError.js";

export type FutureThemeChainPresentationIdentityStatus =
  Exclude<FutureThemeChainIdentityStatus, "VERIFIED_SOURCE_DATA">;

function compareText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function metadata(
  id: string,
  label: string,
  value: string,
  provenance: ThemeChainFieldProvenance,
): ThemeChainMetadataPresentation {
  return { id, label, value, provenance };
}

function futureSteps(input: FutureThemeChainInputV1) {
  return input.steps ?? input.chapters.flatMap((chapter) => chapter.steps ?? []);
}

export function presentFutureThemeChain(
  input: FutureThemeChainInputV1,
  identityStatus: FutureThemeChainPresentationIdentityStatus,
): ThemeChainPresentationModel {
  const validation = validateFutureThemeChainInputV1(input);
  if (!validation.valid) {
    throw new FutureThemeChainInputValidationError(validation.issues);
  }
  if (identityStatus !== "SYNTHETIC_TEST_DATA" &&
      identityStatus !== "UNVERIFIED_SOURCE_DATA") {
    throw new ThemeChainPresentationError(
      "THEME_CHAIN_IDENTITY_CONFLICT",
      "Future presentation cannot claim verified source data.",
      "$.entryContext.identityStatus",
    );
  }

  const { formula, dataset, revision } = input;
  const provenance: ThemeChainFieldProvenance = {
    authority: "FUTURE",
    sourceId: formula.id,
    revisionId: revision.revisionId,
    datasetId: dataset.datasetId,
  };
  const steps = futureSteps(input);
  const chapters = [...input.chapters].sort((left, right) =>
    left.sequenceNo - right.sequenceNo ||
    left.displayOrder - right.displayOrder ||
    compareText(left.chapterThemeId, right.chapterThemeId),
  );
  const navigationItems = chapters.map((chapter) => {
    const chapterSteps = steps
      .filter((step) => step.chapterThemeId === chapter.chapterThemeId)
      .sort((left, right) =>
        left.displayOrder - right.displayOrder ||
        (left.stepNo ?? Number.MAX_SAFE_INTEGER) - (right.stepNo ?? Number.MAX_SAFE_INTEGER) ||
        compareText(left.themeStepId, right.themeStepId),
      );
    const projectedSteps: ThemeChainStepPresentation[] = chapterSteps.map((step) => ({
      id: step.themeStepId,
      number: step.stepNo,
      title: step.focus,
      typeLabel: null,
      badges: [],
      metadata: [
        metadata(
          `${step.themeStepId}:display-order`,
          "Display order",
          String(step.displayOrder),
          provenance,
        ),
      ],
      scriptureGroups: [],
      detailSections: step.correspondence === null
        ? []
        : [{
            id: `${step.themeStepId}:correspondence`,
            title: "Correspondence",
            tone: "default",
            body: { kind: "paragraphs", paragraphs: [step.correspondence] },
            provenance,
          }],
      disclosures: [],
      memberProjections: [],
      branches: [],
      comparison: null,
      provenance,
    }));

    return {
      id: chapter.chapterThemeId,
      order: chapter.sequenceNo,
      title: chapter.themeName,
      subtitle: chapter.themeShortLabel,
      badges: [],
      metadata: [
        metadata(
          `${chapter.chapterThemeId}:display-order`,
          "Display order",
          String(chapter.displayOrder),
          provenance,
        ),
      ],
      detailSections: [],
      disclosures: [],
      incomingTransitions: [],
      outgoingTransitions: [],
      branches: [],
      comparisons: [],
      memberProjections: [],
      steps: projectedSteps,
      provenance,
    };
  });

  return validateThemeChainPresentation({
    version: 1,
    identity: {
      presentationKey: createFutureThemeChainPresentationKey(
        formula.id,
        dataset.datasetId,
        revision.revisionId,
      ),
      sourceId: formula.id,
      revisionId: revision.revisionId,
      datasetId: dataset.datasetId,
    },
    sourceKind: "FUTURE_THEME_CHAIN",
    entryContext: {
      kind: "FUTURE_THEME_CHAIN",
      formulaId: formula.id,
      datasetId: dataset.datasetId,
      revisionId: revision.revisionId,
      identityStatus,
    },
    summary: {
      title: dataset.title,
      subtitle: formula.expression,
      sourceLabel: "Future Theme Chain",
      revisionLabel: `Revision ${revision.revisionNumber}`,
      badges: [],
      metadata: [
        metadata("formula-expression", "Formula", formula.expression, provenance),
        metadata("dataset-code", "Dataset code", dataset.datasetCode, provenance),
        metadata("identity-status", "Identity status", identityStatus, provenance),
      ],
      provenance,
    },
    navigationItems,
    disclosures: [{
      id: "future-compatibility-scope",
      title: "Future Theme Chain compatibility scope",
      body: {
        kind: "items",
        items: [
          "PROJECTED: Formula, Dataset and Revision identity; Chapter identity, sequence, title and display order; Step identity, Chapter ownership, display order, number, focus and correspondence.",
          "INTENTIONALLY_OUT_OF_SCOPE: Member and Member-content presentation, Anchors, Transitions and Notes.",
          "UNSUPPORTED: Revision and parent-Chapter relationships, Step-member reference content and ReferenceKind, and opaque *Specific or formula-specific payloads. Unknown ReferenceKind values are not converted to NONE.",
          "SEMANTIC_CONFLICT: Research status, research confidence, questions, counterevidence and publication status are not projected as judgment, evidence strength, Scripture interpretation or formal publication.",
          "This probe does not establish complete Future Theme Chain compatibility.",
        ],
      },
      defaultOpen: false,
      provenance,
    }],
  });
}
