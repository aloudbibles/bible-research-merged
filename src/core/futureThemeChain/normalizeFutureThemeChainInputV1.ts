import type { FutureThemeChainInputV1 } from "./FutureThemeChainInputV1.js";
import {
  FutureThemeChainInputValidationError,
  validateFutureThemeChainInputV1,
} from "./validateFutureThemeChainInputV1.js";

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

export function deepFreezeFutureThemeChainValue<T>(value: T): T {
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) {
    return Object.freeze(value.map((item) => deepFreezeFutureThemeChainValue(item))) as T;
  }
  const copy: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value as object)) {
    copy[key] = deepFreezeFutureThemeChainValue(item);
  }
  return Object.freeze(copy) as T;
}

function canonicalizeUnknown(value: unknown): unknown {
  if (Array.isArray(value)) return Object.freeze(value.map(canonicalizeUnknown));
  if (!isObject(value)) return value;
  const keys = Object.keys(value).sort();
  const copy: Record<string, unknown> = {};
  for (const key of keys) copy[key] = canonicalizeUnknown(value[key]);
  return Object.freeze(copy);
}

function compareString(left: unknown, right: unknown): number {
  const leftText = isString(left) ? left : "";
  const rightText = isString(right) ? right : "";
  return leftText < rightText ? -1 : leftText > rightText ? 1 : 0;
}

function cloneSpecific(value: unknown): Readonly<Record<string, unknown>> | undefined {
  if (!isObject(value)) return undefined;
  return deepFreezeFutureThemeChainValue(canonicalizeUnknown(value) as Record<string, unknown>);
}

export function normalizeFutureThemeChainInputV1(value: unknown): FutureThemeChainInputV1 {
  const validation = validateFutureThemeChainInputV1(value);
  if (!validation.valid) throw new FutureThemeChainInputValidationError(validation.issues);
  if (!isObject(value)) throw new FutureThemeChainInputValidationError([]);

  const formula = value.formula as Record<string, unknown>;
  const dataset = value.dataset as Record<string, unknown>;
  const revision = value.revision as Record<string, unknown>;
  const expression = formula.expression as "n+644" | "n+737";

  const chapters = Array.isArray(value.chapters) ? value.chapters : [];
  const topSteps = Array.isArray(value.steps) ? value.steps : null;
  const topStepMembers = Array.isArray(value.stepMembers) ? value.stepMembers : null;
  const topAnchors = Array.isArray(value.anchors) ? value.anchors : null;

  const members = (Array.isArray(value.members) ? value.members : [])
    .filter(isObject)
    .sort((left, right) =>
      ((left.canonicalOrder as number) - (right.canonicalOrder as number)) ||
      compareString(left.memberId, right.memberId)
    )
    .map((member) => deepFreezeFutureThemeChainValue({
      ...member,
      memberSpecific: cloneSpecific(member.memberSpecific),
    }));

  const chapterMembers = (Array.isArray(value.chapterMembers)
    ? value.chapterMembers
    : chapters.flatMap((chapter) => isObject(chapter) && Array.isArray(chapter.memberContent) ? chapter.memberContent : []))
    .filter(isObject)
    .sort((left, right) =>
      compareString(left.chapterThemeId, right.chapterThemeId) ||
      compareString(left.memberId, right.memberId) ||
      compareString(left.chapterMemberId, right.chapterMemberId)
    )
    .map((chapterMember) => deepFreezeFutureThemeChainValue({
      ...chapterMember,
      memberSpecific: cloneSpecific(chapterMember.memberSpecific),
    }));

  const normalizedChapters = chapters
    .filter(isObject)
    .sort((left, right) =>
      ((left.sequenceNo as number) - (right.sequenceNo as number)) ||
      ((left.displayOrder as number) - (right.displayOrder as number)) ||
      compareString(left.chapterThemeId, right.chapterThemeId)
    )
    .map((chapter) => deepFreezeFutureThemeChainValue({
      ...chapter,
      parentChapterThemeId: isString(chapter.parentChapterThemeId) ? chapter.parentChapterThemeId : null,
      chapterSpecific: cloneSpecific(chapter.chapterSpecific),
    }));

  const nestedSteps = chapters.flatMap((chapter) =>
    isObject(chapter) && Array.isArray(chapter.steps) ? chapter.steps : []
  ).filter(isObject);
  const steps = (topSteps ?? nestedSteps)
    .map((step) => {
      if (!isObject(step)) return step;
      const nestedChapter = chapters.find((chapter) =>
        isObject(chapter) && Array.isArray(chapter.steps) && chapter.steps.includes(step)
      );
      return deepFreezeFutureThemeChainValue({
        ...step,
        chapterThemeId: isString(step.chapterThemeId)
          ? step.chapterThemeId
          : isObject(nestedChapter) ? nestedChapter.chapterThemeId : null,
        stepSpecific: cloneSpecific(step.stepSpecific),
      });
    })
    .filter(isObject)
    .sort((left, right) =>
      ((left.displayOrder as number) - (right.displayOrder as number)) ||
      compareString(left.themeStepId, right.themeStepId)
    );

  const nestedStepMembers = nestedSteps.flatMap((step) =>
    isObject(step) && Array.isArray(step.memberContent) ? step.memberContent : []
  ).filter(isObject);
  const stepMembers = (topStepMembers ?? nestedStepMembers)
    .map((stepMember) => {
      if (!isObject(stepMember)) return stepMember;
      const nestedStep = nestedSteps.find((step) =>
        isObject(step) && Array.isArray(step.memberContent) && step.memberContent.includes(stepMember)
      );
      return deepFreezeFutureThemeChainValue({
        ...stepMember,
        stepThemeId: isString(stepMember.stepThemeId)
          ? stepMember.stepThemeId
          : isObject(nestedStep) ? nestedStep.themeStepId : null,
        memberSpecific: cloneSpecific(stepMember.memberSpecific),
      });
    })
    .filter(isObject)
    .sort((left, right) =>
      compareString(left.stepThemeId, right.stepThemeId) ||
      compareString(left.memberId, right.memberId) ||
      compareString(left.stepMemberId, right.stepMemberId)
    );

  const nestedAnchors = nestedStepMembers.flatMap((stepMember) =>
    isObject(stepMember) && Array.isArray(stepMember.anchors) ? stepMember.anchors : []
  ).filter(isObject);
  const anchors = (topAnchors ?? nestedAnchors)
    .map((anchor) => {
      if (!isObject(anchor)) return anchor;
      const nestedStepMember = nestedStepMembers.find((stepMember) =>
        isObject(stepMember) && Array.isArray(stepMember.anchors) && stepMember.anchors.includes(anchor)
      );
      return deepFreezeFutureThemeChainValue({
        ...anchor,
        parentStepMemberId: isString(anchor.parentStepMemberId)
          ? anchor.parentStepMemberId
          : isObject(nestedStepMember) ? nestedStepMember.stepMemberId : null,
        anchorSpecific: cloneSpecific(anchor.anchorSpecific),
      });
    })
    .filter(isObject)
    .sort((left, right) =>
      compareString(left.parentStepMemberId, right.parentStepMemberId) ||
      ((left.anchorOrder as number) - (right.anchorOrder as number)) ||
      compareString(left.anchorId, right.anchorId)
    );

  const transitions = (Array.isArray(value.transitions) ? value.transitions : [])
    .filter(isObject)
    .sort((left, right) => compareString(left.transitionId, right.transitionId))
    .map((transition) => deepFreezeFutureThemeChainValue({
      ...transition,
      transitionSpecific: cloneSpecific(transition.transitionSpecific),
    }));

  const hasNotes = Object.prototype.hasOwnProperty.call(value, "notes");
  const hasDatasetNotes = Object.prototype.hasOwnProperty.call(value, "datasetNotes");
  const selectedNotes = hasNotes
    ? value.notes
    : hasDatasetNotes
      ? value.datasetNotes
      : [];
  const notes = (Array.isArray(selectedNotes) ? selectedNotes : [])
    .filter(isObject)
    .sort((left, right) =>
      compareString(left.chapterThemeId as string | null, right.chapterThemeId as string | null) ||
      ((left.displayOrder as number) - (right.displayOrder as number)) ||
      compareString(left.noteId, right.noteId)
    )
    .map((note) => deepFreezeFutureThemeChainValue({
      ...note,
      chapterThemeId: isString(note.chapterThemeId) ? note.chapterThemeId : null,
      noteSpecific: cloneSpecific(note.noteSpecific),
    }));

  const revisions = (Array.isArray(value.revisions) ? value.revisions : [revision])
    .filter(isObject)
    .sort((left, right) =>
      ((left.revisionNumber as number) - (right.revisionNumber as number)) ||
      compareString(left.revisionId, right.revisionId)
    )
    .map((item) => deepFreezeFutureThemeChainValue({
      ...item,
      parentRevisionId: isString(item.parentRevisionId) ? item.parentRevisionId : null,
      supersedesRevisionId: isString(item.supersedesRevisionId) ? item.supersedesRevisionId : null,
      revisionSpecific: cloneSpecific(item.revisionSpecific),
    }));

  const normalizedUnknown = canonicalizeUnknown({
    format: "BRMFutureThemeChainInput",
    version: 1,
    formula: {
      ...formula,
      formulaSpecific: cloneSpecific(formula.formulaSpecific),
    },
    dataset: {
      ...dataset,
      datasetSpecific: cloneSpecific(dataset.datasetSpecific),
    },
    revision: {
      ...revision,
      parentRevisionId: isString(revision.parentRevisionId) ? revision.parentRevisionId : null,
      supersedesRevisionId: isString(revision.supersedesRevisionId) ? revision.supersedesRevisionId : null,
      revisionSpecific: cloneSpecific(revision.revisionSpecific),
    },
    revisions,
    members,
    chapterMembers,
    chapters: normalizedChapters,
    steps,
    stepMembers,
    anchors,
    transitions,
    notes,
    ...(expression === "n+644" && isObject(value.nPlus644)
      ? { nPlus644: cloneSpecific(value.nPlus644) }
      : {}),
    ...(expression === "n+737" && isObject(value.nPlus737)
      ? { nPlus737: cloneSpecific(value.nPlus737) }
      : {}),
  }) as Record<string, unknown>;

  return deepFreezeFutureThemeChainValue(normalizedUnknown) as unknown as FutureThemeChainInputV1;
}

export function serializeCanonicalFutureThemeChainInputV1(input: unknown): string {
  const normalized = normalizeFutureThemeChainInputV1(input);
  return JSON.stringify(canonicalizeUnknown(normalized));
}
