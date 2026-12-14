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
  ThemeChainDetailSectionPresentation,
  ThemeChainMemberProjectionPresentation,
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

function memberMetadata(
  memberId: string,
  memberKey: string,
  workCode: string,
  bookCode: string,
  bookLabel: string,
  startChapter: number,
  endChapter: number,
  displayOrder: number,
  provenance: ThemeChainFieldProvenance,
): ThemeChainDetailSectionPresentation {
  const items: ThemeChainMetadataPresentation[] = [
    metadata(`${memberId}:member-key`, "Member key", memberKey, provenance),
    metadata(`${memberId}:display-order`, "Display order", String(displayOrder), provenance),
    metadata(`${memberId}:work`, "Work", workCode, provenance),
    metadata(`${memberId}:book`, "Book", `${bookLabel} (${bookCode})`, provenance),
    metadata(`${memberId}:chapter-range`, "Chapter range", `${startChapter}-${endChapter}`, provenance),
  ];
  return {
    id: `${memberId}:member-information`,
    title: "Member information",
    tone: "default",
    body: { kind: "metadata", items },
    provenance,
  };
}

function detailParagraph(
  id: string,
  title: string,
  value: string | null,
  provenance: ThemeChainFieldProvenance,
): ThemeChainDetailSectionPresentation | null {
  if (value === null || value.trim().length === 0) return null;
  return {
    id,
    title,
    tone: "default",
    body: { kind: "paragraphs", paragraphs: [value] },
    provenance,
  };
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
  const members = [...input.members].sort((left, right) =>
    left.canonicalOrder - right.canonicalOrder ||
    compareText(left.memberId, right.memberId),
  );
  const memberById = new Map(members.map((member) => [member.memberId, member]));
  const chapterMembers = input.chapterMembers ?? input.chapters.flatMap((chapter) =>
    chapter.memberContent ?? [],
  );
  const stepMembers = input.stepMembers ?? input.chapters.flatMap((chapter) =>
    (chapter.steps ?? []).flatMap((step) => step.memberContent ?? []),
  );

  const navigationItems = chapters.map((chapter) => {
    const chapterSteps = steps
      .filter((step) => step.chapterThemeId === chapter.chapterThemeId)
      .sort((left, right) =>
        left.displayOrder - right.displayOrder ||
        (left.stepNo ?? Number.MAX_SAFE_INTEGER) - (right.stepNo ?? Number.MAX_SAFE_INTEGER) ||
        compareText(left.themeStepId, right.themeStepId),
      );
    const chapterMemberRelations = chapterMembers
      .filter((relation) => relation.chapterThemeId === chapter.chapterThemeId)
      .sort((left, right) =>
        (memberById.get(left.memberId)?.canonicalOrder ?? Number.MAX_SAFE_INTEGER) -
          (memberById.get(right.memberId)?.canonicalOrder ?? Number.MAX_SAFE_INTEGER) ||
        compareText(left.memberId, right.memberId),
      );
    const chapterMemberIds = new Set<string>();
    const projectedChapterMembers: ThemeChainMemberProjectionPresentation[] =
      chapterMemberRelations.map((relation) => {
        if (chapterMemberIds.has(relation.memberId)) {
          throw new ThemeChainPresentationError(
            "THEME_CHAIN_IDENTITY_CONFLICT",
            "Duplicate Chapter Member projection.",
            `$.chapterMembers.${relation.chapterMemberId}`,
          );
        }
        chapterMemberIds.add(relation.memberId);
        const member = memberById.get(relation.memberId);
        if (!member) {
          throw new ThemeChainPresentationError(
            "THEME_CHAIN_PRESENTATION_MAPPING_FAILED",
            "Chapter Member references an unknown Member.",
            `$.chapterMembers.${relation.chapterMemberId}.memberId`,
          );
        }
        if (!Number.isSafeInteger(relation.chapterNumber) || relation.chapterNumber < 1) {
          throw new ThemeChainPresentationError(
            "THEME_CHAIN_PRESENTATION_MAPPING_FAILED",
            "Chapter Member chapterNumber must be a positive integer.",
            `$.chapterMembers.${relation.chapterMemberId}.chapterNumber`,
          );
        }
        const sections: ThemeChainDetailSectionPresentation[] = [
          memberMetadata(
            member.memberId,
            member.memberKey,
            member.workCode,
            member.bookCode,
            member.bookLabel,
            member.startChapter,
            member.endChapter,
            member.canonicalOrder,
            provenance,
          ),
          detailParagraph(
            `${relation.chapterMemberId}:chapter`,
            "Chapter",
            String(relation.chapterNumber),
            provenance,
          ),
          detailParagraph(
            `${relation.chapterMemberId}:summary`,
            "Member summary",
            relation.summary,
            provenance,
          ),
          detailParagraph(
            `${relation.chapterMemberId}:action-chain`,
            "Action chain",
            relation.actionChain,
            provenance,
          ),
        ].filter((section): section is ThemeChainDetailSectionPresentation => section !== null);
        return {
          memberId: member.memberId,
          memberLabel: member.bookLabel,
          scriptureGroups: [],
          detailSections: sections,
          provenance,
        };
      });

    const projectedSteps: ThemeChainStepPresentation[] = chapterSteps.map((step) => {
      const stepRelationMembers = stepMembers
        .filter((relation) => relation.stepThemeId === step.themeStepId)
        .sort((left, right) =>
          (memberById.get(left.memberId)?.canonicalOrder ?? Number.MAX_SAFE_INTEGER) -
            (memberById.get(right.memberId)?.canonicalOrder ?? Number.MAX_SAFE_INTEGER) ||
          compareText(left.memberId, right.memberId),
        );
      const stepMemberIds = new Set<string>();
      const projectedStepMembers: ThemeChainMemberProjectionPresentation[] =
        stepRelationMembers.map((relation) => {
          if (stepMemberIds.has(relation.memberId)) {
            throw new ThemeChainPresentationError(
              "THEME_CHAIN_IDENTITY_CONFLICT",
              "Duplicate Step Member projection.",
              `$.stepMembers.${relation.stepMemberId}`,
            );
          }
          stepMemberIds.add(relation.memberId);
          const member = memberById.get(relation.memberId);
          if (!member) {
            throw new ThemeChainPresentationError(
              "THEME_CHAIN_PRESENTATION_MAPPING_FAILED",
              "Step Member references an unknown Member.",
              `$.stepMembers.${relation.stepMemberId}.memberId`,
            );
          }
          const sections: ThemeChainDetailSectionPresentation[] = [
            memberMetadata(
              member.memberId,
              member.memberKey,
              member.workCode,
              member.bookCode,
              member.bookLabel,
              member.startChapter,
              member.endChapter,
              member.canonicalOrder,
              provenance,
            ),
            detailParagraph(
              `${relation.stepMemberId}:observation`,
              "Observation",
              relation.observation,
              provenance,
            ),
          ].filter((section): section is ThemeChainDetailSectionPresentation => section !== null);
          return {
            memberId: member.memberId,
            memberLabel: member.bookLabel,
            scriptureGroups: [],
            detailSections: sections,
            provenance,
          };
        });

      return {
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
        memberProjections: projectedStepMembers,
        branches: [],
        comparison: null,
        provenance,
      };
    });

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
      memberProjections: projectedChapterMembers,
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
          "PROJECTED: Formula, Dataset and Revision identity; Chapter identity, sequence, title and display order; Step identity, Chapter ownership, display order, number, focus and correspondence; Member identity, key, label, canonical order, Work, Book and chapter range; Chapter-Member summary/action and Step-Member observation.",
          "INTENTIONALLY_OUT_OF_SCOPE: Anchors, Transitions and Notes.",
          "UNSUPPORTED: Revision and parent-Chapter relationships, Step-member source reference content and ReferenceKind, and opaque *Specific or formula-specific payloads. Unknown ReferenceKind values are not converted to NONE.",
          "SEMANTIC_CONFLICT: Research status, research confidence, questions, counterevidence and publication status are not projected as judgment, evidence strength, Scripture interpretation or formal publication.",
          "This probe does not establish complete Future Theme Chain compatibility.",
        ],
      },
      defaultOpen: false,
      provenance,
    }],
  });
}
