import {
  FutureThemeChainInputValidationError,
  validateFutureThemeChainInputV1,
} from "../../core/futureThemeChain/validateFutureThemeChainInputV1.js";
import { normalizeFutureThemeChainInputV1 } from "../../core/futureThemeChain/normalizeFutureThemeChainInputV1.js";
import type {
  FutureThemeChainInputV1,
  FutureThemeChainAnchor,
  FutureThemeChainNote,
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
  ThemeChainDisclosurePresentation,
  ThemeChainMemberProjectionPresentation,
  ThemeChainPresentationModel,
  ThemeChainPassagePresentation,
  ThemeChainScriptureGroupPresentation,
  ThemeChainStepPresentation,
  ThemeChainTransitionPresentation,
} from "./ThemeChainPresentationModel.js";
import { ThemeChainPresentationError } from "./ThemeChainPresentationError.js";
import { CANONICAL_BOOKS } from "../../core/scripture/standardBookStructure.js";
import { bookChapterToAbsoluteChapter } from "../../core/scripture/chapterCoordinates.js";

export type FutureThemeChainPresentationIdentityStatus =
  Exclude<FutureThemeChainIdentityStatus, "VERIFIED_SOURCE_DATA">;

function compareText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function requiredFutureText(
  value: unknown,
  path: string,
  fieldName: string,
): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new ThemeChainPresentationError(
      "THEME_CHAIN_PRESENTATION_MAPPING_FAILED",
      `Future ${fieldName} must be a non-empty string.`,
      path,
    );
  }
  return value;
}

function nullableFutureText(
  value: unknown,
  path: string,
  fieldName: string,
): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new ThemeChainPresentationError(
      "THEME_CHAIN_PRESENTATION_MAPPING_FAILED",
      `Future ${fieldName} must be a string or null.`,
      path,
    );
  }
  return value;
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

const FUTURE_THEME_CHAIN_NOTE_TYPES = new Set([
  "METHOD",
  "DISPLAY_GUIDANCE",
  "FIELD_GUIDANCE",
  "STEP_SUMMARY",
  "LIMITATION",
  "CROSS_CHAPTER_CHAIN",
  "SOURCE",
  "OTHER",
]);

function projectFutureNote(
  note: FutureThemeChainNote,
  scope: "CHAPTER" | "DATASET",
  ownerId: string,
  provenance: ThemeChainFieldProvenance,
): ThemeChainDisclosurePresentation {
  const noteId = requiredFutureText(
    note.noteId,
    `$.notes.${note.noteId}.noteId`,
    "noteId",
  );
  if (!FUTURE_THEME_CHAIN_NOTE_TYPES.has(note.noteType)) {
    throw new ThemeChainPresentationError(
      "THEME_CHAIN_PRESENTATION_MAPPING_FAILED",
      "Future Note type is unsupported.",
      `$.notes.${noteId}.noteType`,
    );
  }
  if (!Number.isSafeInteger(note.displayOrder) || note.displayOrder < 1) {
    throw new ThemeChainPresentationError(
      "THEME_CHAIN_PRESENTATION_MAPPING_FAILED",
      "Future Note displayOrder must be a positive integer.",
      `$.notes.${noteId}.displayOrder`,
    );
  }
  const title = requiredFutureText(
    note.title,
    `$.notes.${noteId}.title`,
    "Note title",
  );
  const content = requiredFutureText(
    note.content,
    `$.notes.${noteId}.content`,
    "Note content",
  );
  const scopeId = scope === "DATASET"
    ? `dataset:${ownerId}`
    : `chapter:${ownerId}`;
  return {
    id: `${scopeId}:note:${noteId}`,
    title: `Note: ${title}`,
    body: {
      kind: "items",
      items: [
        `Note ID: ${noteId}`,
        `Scope: ${scope}`,
        `Note type: ${note.noteType}`,
        `Title: ${title}`,
        `Content: ${content}`,
        `Display order: ${note.displayOrder}`,
      ],
    },
    defaultOpen: true,
    provenance,
  };
}

const SUPPORTED_FUTURE_REFERENCE_KINDS = new Set([
  "VERSE",
  "VERSE_RANGE",
  "MULTI_RANGE",
  "WHOLE_CHAPTER",
  "NARRATIVE_SCOPE",
  "NONE",
]);

function anchorMetadata(
  anchorId: string,
  label: string,
  value: string,
  provenance: ThemeChainFieldProvenance,
): ThemeChainDetailSectionPresentation {
  const metadataId = `${anchorId}:${label.toLowerCase().replace(/\s+/g, "-")}`;
  return {
    id: metadataId,
    title: "Anchor",
    tone: "default",
    body: {
      kind: "metadata",
      items: [metadata(metadataId, label, value, provenance)],
    },
    provenance,
  };
}

function projectAnchorPassage(
  anchor: FutureThemeChainAnchor,
  provenance: ThemeChainFieldProvenance,
): ThemeChainPassagePresentation | null {
  const book = CANONICAL_BOOKS.find((candidate) =>
    candidate.osisId === anchor.bookCode ||
    candidate.abbreviation === anchor.bookCode ||
    candidate.title === anchor.bookCode
  );
  if (!book ||
      anchor.startChapter !== anchor.endChapter ||
      anchor.startChapter < 1 ||
      anchor.endChapter < 1 ||
      anchor.startChapter > book.chapterCount ||
      anchor.endChapter > book.chapterCount) {
    return null;
  }
  const canonical = bookChapterToAbsoluteChapter(book.bookNumber, anchor.startChapter);
  if (!canonical.valid) return null;

  const verseStart = anchor.startVerse;
  const verseEnd = anchor.endVerse;
  const validWholeChapter = verseStart === null && verseEnd === null;
  const validClosedRange = verseStart !== null &&
    verseEnd !== null &&
    Number.isSafeInteger(verseStart) &&
    verseStart > 0 &&
    Number.isSafeInteger(verseEnd) &&
    verseEnd >= verseStart;
  const incompleteRange = (verseStart === null) !== (verseEnd === null);

  if (!validWholeChapter && !validClosedRange && !incompleteRange) return null;

  return {
    id: anchor.anchorId,
    workCode: anchor.workCode,
    bookNumber: book.bookNumber,
    chapterNumber: anchor.startChapter,
    absoluteChapterNumber: canonical.value,
    verseStart,
    verseEnd,
    displayReference: anchor.sourceReference,
    navigation: validWholeChapter
      ? {
          kind: "supported",
          target: {
            workCode: anchor.workCode,
            absoluteChapterNumber: canonical.value,
            requestedVerseRange: null,
          },
        }
      : validClosedRange
        ? {
            kind: "supported",
            target: {
              workCode: anchor.workCode,
              absoluteChapterNumber: canonical.value,
              requestedVerseRange: {
                verseStart: verseStart!,
                verseEnd: verseEnd!,
              },
            },
          }
        : {
            kind: "unsupported",
            reason: "incomplete-range",
          },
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
  const canonicalInput = normalizeFutureThemeChainInputV1(input);
  if (identityStatus !== "SYNTHETIC_TEST_DATA" &&
      identityStatus !== "UNVERIFIED_SOURCE_DATA") {
    throw new ThemeChainPresentationError(
      "THEME_CHAIN_IDENTITY_CONFLICT",
      "Future presentation cannot claim verified source data.",
      "$.entryContext.identityStatus",
    );
  }

  const { formula, dataset, revision } = canonicalInput;
  const provenance: ThemeChainFieldProvenance = {
    authority: "FUTURE",
    sourceId: formula.id,
    revisionId: revision.revisionId,
    datasetId: dataset.datasetId,
  };
  const steps = futureSteps(canonicalInput);
  const chapters = [...canonicalInput.chapters].sort((left, right) =>
    left.sequenceNo - right.sequenceNo ||
    left.displayOrder - right.displayOrder ||
    compareText(left.chapterThemeId, right.chapterThemeId),
  );
  const members = [...canonicalInput.members].sort((left, right) =>
    left.canonicalOrder - right.canonicalOrder ||
    compareText(left.memberId, right.memberId),
  );
  const chapterById = new Map(chapters.map((chapter) => [
    chapter.chapterThemeId,
    chapter,
  ]));
  const noteById = new Map<string, FutureThemeChainNote>();
  const allNotes: FutureThemeChainNote[] = [...(canonicalInput.notes ?? [])];
  for (const note of allNotes) {
    if (!note.noteId) {
      throw new ThemeChainPresentationError(
        "THEME_CHAIN_PRESENTATION_MAPPING_FAILED",
        "Future Note identity must be non-empty.",
        "$.notes.noteId",
      );
    }
    if (noteById.has(note.noteId)) {
      throw new ThemeChainPresentationError(
        "THEME_CHAIN_IDENTITY_CONFLICT",
        "Duplicate Future Note identity.",
        `$.notes.${note.noteId}`,
      );
    }
    if (note.chapterThemeId !== null) {
      if (!chapterById.has(note.chapterThemeId)) {
        throw new ThemeChainPresentationError(
          "THEME_CHAIN_IDENTITY_CONFLICT",
          "Future Note references an unknown Chapter.",
          `$.notes.${note.noteId}.chapterThemeId`,
        );
      }
    }
    noteById.set(note.noteId, note);
  }
  const orderedNotes = [...allNotes].sort((left, right) =>
    left.displayOrder - right.displayOrder ||
    compareText(left.noteId, right.noteId),
  );
  const chapterNotesByChapterId = new Map<string, FutureThemeChainNote[]>();
  for (const note of orderedNotes) {
    if (note.chapterThemeId === null) continue;
    const existing = chapterNotesByChapterId.get(note.chapterThemeId) ?? [];
    existing.push(note);
    chapterNotesByChapterId.set(note.chapterThemeId, existing);
  }
  const datasetNoteDisclosures = orderedNotes
    .filter((note) => note.chapterThemeId === null)
    .map((note) => projectFutureNote(
      note,
      "DATASET",
      dataset.datasetId,
      provenance,
    ));
  const projectedTransitions: readonly ThemeChainTransitionPresentation[] =
    [...(canonicalInput.transitions ?? [])]
      .sort((left, right) => compareText(left.transitionId, right.transitionId))
      .map((transition) => {
        const transitionId = requiredFutureText(
          transition.transitionId,
          "$.transitions.transitionId",
          "transitionId",
        );
        const fromChapterThemeId = requiredFutureText(
          transition.fromChapterThemeId,
          `$.transitions.${transitionId}.fromChapterThemeId`,
          "fromChapterThemeId",
        );
        const toChapterThemeId = requiredFutureText(
          transition.toChapterThemeId,
          `$.transitions.${transitionId}.toChapterThemeId`,
          "toChapterThemeId",
        );
        const fromChapter = chapterById.get(fromChapterThemeId);
        const toChapter = chapterById.get(toChapterThemeId);
        if (!fromChapter) {
          throw new ThemeChainPresentationError(
            "THEME_CHAIN_IDENTITY_CONFLICT",
            "Future Transition source Chapter identity is unknown.",
            `$.transitions.${transitionId}.fromChapterThemeId`,
          );
        }
        if (!toChapter) {
          throw new ThemeChainPresentationError(
            "THEME_CHAIN_IDENTITY_CONFLICT",
            "Future Transition destination Chapter identity is unknown.",
            `$.transitions.${transitionId}.toChapterThemeId`,
          );
        }
        return {
          id: transitionId,
          fromChapterThemeId,
          toChapterThemeId,
          fromLabel: fromChapter.themeName,
          toLabel: toChapter.themeName,
          label: requiredFutureText(
            transition.transitionLabel,
            `$.transitions.${transitionId}.transitionLabel`,
            "transitionLabel",
          ),
          explanation: nullableFutureText(
            transition.explanation,
            `$.transitions.${transitionId}.explanation`,
            "explanation",
          ),
          strengthLabel: nullableFutureText(
            transition.strengthLabel,
            `$.transitions.${transitionId}.strengthLabel`,
            "strengthLabel",
          ),
          provenance,
        };
      });
  const memberById = new Map(members.map((member) => [member.memberId, member]));
  const chapterMembers = canonicalInput.chapterMembers ?? canonicalInput.chapters.flatMap((chapter) =>
    chapter.memberContent ?? [],
  );
  const stepMembers = canonicalInput.stepMembers ?? canonicalInput.chapters.flatMap((chapter) =>
    (chapter.steps ?? []).flatMap((step) => step.memberContent ?? []),
  );
  const anchors = canonicalInput.anchors ?? stepMembers.flatMap((relation) => relation.anchors ?? []);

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
          const relationAnchors = anchors
            .filter((anchor) => anchor.parentStepMemberId === relation.stepMemberId)
            .sort((left, right) =>
              left.anchorOrder - right.anchorOrder ||
              compareText(left.anchorId, right.anchorId),
            );
          const referenceSections: ThemeChainDetailSectionPresentation[] = [
            {
              id: `${relation.stepMemberId}:reference-kind`,
              title: "ReferenceKind",
              tone: "default",
              body: {
                kind: "metadata",
                items: [
                  metadata(
                    `${relation.stepMemberId}:reference-kind-value`,
                    SUPPORTED_FUTURE_REFERENCE_KINDS.has(relation.referenceKind)
                      ? "ReferenceKind"
                      : "Unsupported ReferenceKind",
                    relation.referenceKind,
                    provenance,
                  ),
                ],
              },
              provenance,
            },
          ];
          if (relation.sourceReference !== null) {
            referenceSections.push({
              id: `${relation.stepMemberId}:source-reference`,
              title: "Source reference",
              tone: "default",
              body: { kind: "paragraphs", paragraphs: [relation.sourceReference] },
              provenance,
            });
          } else {
            referenceSections.push({
              id: `${relation.stepMemberId}:missing-source-reference`,
              title: "Source reference",
              tone: "default",
              body: { kind: "paragraphs", paragraphs: ["MISSING_REFERENCE"] },
              provenance,
            });
          }
          const anchorSections = relationAnchors.flatMap((anchor) => {
            const book = CANONICAL_BOOKS.find((candidate) =>
              candidate.osisId === anchor.bookCode ||
              candidate.abbreviation === anchor.bookCode ||
              candidate.title === anchor.bookCode
            );
            const crossChapter = anchor.startChapter !== anchor.endChapter ||
              (book !== undefined &&
                (anchor.startChapter > book.chapterCount ||
                  anchor.endChapter > book.chapterCount));
            const anchorDetails: ThemeChainDetailSectionPresentation[] = [
              anchorMetadata(anchor.anchorId, "Anchor identity", anchor.anchorId, provenance),
              anchorMetadata(anchor.anchorId, "Anchor order", String(anchor.anchorOrder), provenance),
              anchorMetadata(anchor.anchorId, "Work", anchor.workCode, provenance),
              anchorMetadata(anchor.anchorId, "Book", book
                ? `${book.title} (${book.osisId})`
                : anchor.bookCode, provenance),
              anchorMetadata(anchor.anchorId, "Start Chapter", String(anchor.startChapter), provenance),
              anchorMetadata(anchor.anchorId, "End Chapter", String(anchor.endChapter), provenance),
              anchorMetadata(
                anchor.anchorId,
                "Start Verse",
                anchor.startVerse === null ? "WHOLE_CHAPTER_OR_UNBOUNDED" : String(anchor.startVerse),
                provenance,
              ),
              anchorMetadata(
                anchor.anchorId,
                "End Verse",
                anchor.endVerse === null ? "WHOLE_CHAPTER_OR_UNBOUNDED" : String(anchor.endVerse),
                provenance,
              ),
              anchorMetadata(anchor.anchorId, "Source reference", anchor.sourceReference, provenance),
              anchorMetadata(
                anchor.anchorId,
                "Parent Step-Member",
                anchor.parentStepMemberId,
                provenance,
              ),
              anchorMetadata(
                anchor.anchorId,
                "Anchor status",
                crossChapter ? "CROSS_CHAPTER_UNSUPPORTED" : "SUPPORTED_OR_LOCAL_LIMITATION",
                provenance,
              ),
            ];
            return anchorDetails;
          });
          const scriptureGroups: ThemeChainScriptureGroupPresentation[] = [];
          const passages = relationAnchors
            .map((anchor) => projectAnchorPassage(anchor, provenance))
            .filter((passage): passage is ThemeChainPassagePresentation => passage !== null);
          if (passages.length > 0) {
            scriptureGroups.push({
              id: `${relation.stepMemberId}:anchor-scripture`,
              label: "Step-Member anchors",
              passages,
              provenance,
            });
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
            ...referenceSections,
            ...anchorSections,
          ].filter((section): section is ThemeChainDetailSectionPresentation => section !== null);
          return {
            memberId: member.memberId,
            memberLabel: member.bookLabel,
            scriptureGroups,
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
      disclosures: (chapterNotesByChapterId.get(chapter.chapterThemeId) ?? [])
        .map((note) => projectFutureNote(
          note,
          "CHAPTER",
          chapter.chapterThemeId,
          provenance,
        )),
      incomingTransitions: projectedTransitions.filter((transition) =>
        transition.toChapterThemeId === chapter.chapterThemeId),
      outgoingTransitions: projectedTransitions.filter((transition) =>
        transition.fromChapterThemeId === chapter.chapterThemeId),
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
          "PROJECTED: Formula, Dataset and Revision identity; Chapter identity, sequence, title and display order; Step identity, Chapter ownership, display order, number, focus and correspondence; Member identity, key, label, canonical order, Work, Book and chapter range; Chapter-Member summary/action; Step-Member observation, source reference text, ReferenceKind, Anchor identity/order/ownership/Work/Book/Chapter/Verse fields and same-Chapter Scripture navigation.",
          "PROJECTED: Transition identity, source and destination Chapter identity, incoming/outgoing ownership, label, explanation and strength wording.",
          "PROJECTED: Note identity, Chapter/Dataset scope, Note type, title, verbatim content and displayOrder ordering; Dataset Notes remain at Dataset scope.",
          "INTENTIONALLY_OUT_OF_SCOPE: Note editing and persistence.",
          "UNSUPPORTED: Revision and parent-Chapter relationships, cross-Chapter Anchors, opaque *Specific or formula-specific payloads. Unknown ReferenceKind values are disclosed verbatim and are not converted to NONE.",
          "SEMANTIC_CONFLICT: Research status, research confidence, questions, counterevidence and publication status are not projected as judgment, evidence strength, Scripture interpretation or formal publication.",
          "This probe does not establish complete Future Theme Chain compatibility.",
        ],
      },
      defaultOpen: false,
      provenance,
    }, ...datasetNoteDisclosures],
  });
}
