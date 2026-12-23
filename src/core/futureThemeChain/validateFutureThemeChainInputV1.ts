import { CANONICAL_BOOKS } from "../scripture/standardBookStructure.js";
import { bookChapterToAbsoluteChapter } from "../scripture/chapterCoordinates.js";

export type FutureThemeChainEntityKind =
  | "input" | "formula" | "dataset" | "revision" | "member" | "chapter-member"
  | "chapter" | "step" | "step-member" | "anchor" | "transition" | "note";

export interface FutureThemeChainValidationIssue {
  readonly code: string;
  readonly message: string;
  readonly entityKind: FutureThemeChainEntityKind;
  readonly entityId?: string;
  readonly path: string;
}

export type FutureThemeChainValidationResult =
  | { readonly valid: true; readonly issues: readonly [] }
  | { readonly valid: false; readonly issues: readonly FutureThemeChainValidationIssue[] };

export class FutureThemeChainInputValidationError extends Error {
  readonly code = "FUTURE_THEME_CHAIN_INPUT_INVALID";
  readonly issues: readonly FutureThemeChainValidationIssue[];

  constructor(issues: readonly FutureThemeChainValidationIssue[]) {
    super(`Future Theme Chain input is invalid (${issues.length} issue(s)).`);
    this.name = "FutureThemeChainInputValidationError";
    this.issues = Object.freeze(issues.map((issue) => Object.freeze(issue)));
  }
}

const emptyIssues: readonly [] = Object.freeze([]);

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function issue(
  code: string,
  message: string,
  entityKind: FutureThemeChainEntityKind,
  path: string,
  entityId?: string,
): FutureThemeChainValidationIssue {
  return Object.freeze(entityId === undefined
    ? { code, message, entityKind, path }
    : { code, message, entityKind, entityId, path });
}

class IssueCollector {
  private readonly issues: FutureThemeChainValidationIssue[] = [];
  private readonly seen = new Set<string>();

  add(value: FutureThemeChainValidationIssue): void {
    const key = `${value.code}\u0000${value.entityKind}\u0000${value.entityId ?? ""}\u0000${value.path}`;
    if (!this.seen.has(key)) {
      this.seen.add(key);
      this.issues.push(value);
    }
  }

  result(): FutureThemeChainValidationResult {
    if (this.issues.length === 0) return { valid: true, issues: emptyIssues };
    return { valid: false, issues: Object.freeze([...this.issues]) };
  }
}

function assertRecord(value: unknown, path: string, kind: FutureThemeChainEntityKind, collector: IssueCollector): value is Record<string, unknown> {
  if (!isObject(value)) {
    collector.add(issue("input.object.required", `${path} must be an object.`, kind, path));
    return false;
  }
  return true;
}

function validateIdentityIds(
  value: unknown[],
  kind: FutureThemeChainEntityKind,
  idField: string,
  pathPrefix: string,
  collector: IssueCollector,
): Set<string> {
  const ids = new Set<string>();
  value.forEach((item, index) => {
    if (!isObject(item)) return;
    const id = item[idField];
    const path = `${pathPrefix}[${index}].${idField}`;
    if (!isNonEmpty(id)) {
      collector.add(issue("id.empty", `${idField} must be non-empty.`, kind, path));
      return;
    }
    if (ids.has(id)) {
      collector.add(issue("id.duplicate", `${idField} must be unique.`, kind, path, id));
    } else {
      ids.add(id);
    }
  });
  return ids;
}

function validateAnchor(
  anchor: unknown,
  index: number,
  collector: IssueCollector,
  stepMemberIds: ReadonlySet<string>,
): void {
  const path = `anchors[${index}]`;
  if (!assertRecord(anchor, path, "anchor", collector)) return;
  const id = anchor.anchorId;
  if (!isNonEmpty(id)) collector.add(issue("id.empty", "anchorId must be non-empty.", "anchor", `${path}.anchorId`));
  if (!isNonEmpty(anchor.workCode)) collector.add(issue("anchor.work.empty", "Anchor workCode must be non-empty.", "anchor", `${path}.workCode`, typeof id === "string" ? id : undefined));
  if (!isNonEmpty(anchor.bookCode)) collector.add(issue("anchor.book.empty", "Anchor bookCode must be non-empty.", "anchor", `${path}.bookCode`, typeof id === "string" ? id : undefined));
  for (const [field, value] of [
    ["startChapter", anchor.startChapter],
    ["startVerse", anchor.startVerse],
    ["endChapter", anchor.endChapter],
  ] as const) {
    if (value !== null && !isPositiveInteger(value)) {
      collector.add(issue("anchor.coordinate.invalid", `Anchor ${field} must be a positive integer or null.`, "anchor", `${path}.${field}`, typeof id === "string" ? id : undefined));
    }
  }
  if (anchor.startVerse !== null && anchor.endVerse !== null &&
      isPositiveInteger(anchor.startVerse) && isPositiveInteger(anchor.endVerse) &&
      anchor.endVerse < anchor.startVerse) {
    collector.add(issue("anchor.verse.reversed", "Anchor endVerse must not precede startVerse.", "anchor", `${path}.endVerse`, typeof id === "string" ? id : undefined));
  }
  if (isPositiveInteger(anchor.startChapter) && isPositiveInteger(anchor.endChapter) &&
      isPositiveInteger(anchor.startVerse) && isPositiveInteger(anchor.endVerse) &&
      anchor.startChapter === anchor.endChapter && anchor.endVerse < anchor.startVerse) {
    collector.add(issue("anchor.verse.reversed", "Anchor endVerse must not precede startVerse.", "anchor", `${path}.endVerse`, typeof id === "string" ? id : undefined));
  }
  if (!isPositiveInteger(anchor.startChapter) || !isPositiveInteger(anchor.endChapter)) return;
  const book = CANONICAL_BOOKS.find((candidate) =>
    candidate.osisId === anchor.bookCode ||
    candidate.abbreviation === anchor.bookCode ||
    candidate.title === anchor.bookCode
  );
  if (!book) {
    collector.add(issue("anchor.book.unknown", "Anchor bookCode must identify a canonical Bible book.", "anchor", `${path}.bookCode`, typeof id === "string" ? id : undefined));
  } else {
    if (anchor.startChapter > book.chapterCount) {
      collector.add(issue("anchor.chapter.outsideCanonical", "Anchor startChapter is outside the canonical book.", "anchor", `${path}.startChapter`, typeof id === "string" ? id : undefined));
    }
    if (anchor.endChapter > book.chapterCount) {
      collector.add(issue("anchor.chapter.outsideCanonical", "Anchor endChapter is outside the canonical book.", "anchor", `${path}.endChapter`, typeof id === "string" ? id : undefined));
    }
    if (isPositiveInteger(anchor.startChapter) && isPositiveInteger(anchor.endChapter) &&
        anchor.startChapter <= book.chapterCount && anchor.endChapter <= book.chapterCount) {
      const start = bookChapterToAbsoluteChapter(book.bookNumber, anchor.startChapter);
      const end = bookChapterToAbsoluteChapter(book.bookNumber, anchor.endChapter);
      if (start.valid && end.valid && end.value < start.value) {
        collector.add(issue("anchor.range.reversed", "Anchor end Chapter must not precede start Chapter.", "anchor", `${path}.endChapter`, typeof id === "string" ? id : undefined));
      }
    }
  }
  if (!isNonEmpty(anchor.parentStepMemberId) || !stepMemberIds.has(anchor.parentStepMemberId)) {
    collector.add(issue("anchor.parent.missing", "Anchor parentStepMemberId must refer to an existing Step Member.", "anchor", `${path}.parentStepMemberId`, typeof id === "string" ? id : undefined));
  }
  if (!isNonEmpty(anchor.sourceReference)) {
    collector.add(issue("anchor.sourceReference.empty", "Anchor sourceReference must be non-empty.", "anchor", `${path}.sourceReference`, typeof id === "string" ? id : undefined));
  }
}

export function validateFutureThemeChainInputV1(value: unknown): FutureThemeChainValidationResult {
  const collector = new IssueCollector();
  if (!assertRecord(value, "input", "input", collector)) return collector.result();

  const hasNotes = Object.prototype.hasOwnProperty.call(value, "notes");
  const hasDatasetNotes = Object.prototype.hasOwnProperty.call(value, "datasetNotes");
  if (hasNotes && hasDatasetNotes) {
    collector.add(issue(
      "note.source.mutuallyExclusive",
      "Notes and datasetNotes must not both be present.",
      "input",
      "$",
    ));
    return collector.result();
  }

  if (value.format !== "BRMFutureThemeChainInput") {
    collector.add(issue("input.format.unsupported", "Future Theme Chain format must be BRMFutureThemeChainInput.", "input", "format"));
  }
  if (value.version !== 1) {
    collector.add(issue("input.version.unsupported", "Future Theme Chain version must be 1.", "input", "version"));
  }

  if (!assertRecord(value.formula, "formula", "formula", collector)) {
    return collector.result();
  }
  const formulaId = value.formula.id;
  const expression = value.formula.expression;
  if (!isNonEmpty(formulaId)) collector.add(issue("formula.id.empty", "Formula id must be non-empty.", "formula", "formula.id"));
  if (expression !== "n+644" && expression !== "n+737") {
    collector.add(issue("formula.expression.unsupported", "Formula expression must be n+644 or n+737.", "formula", "formula.expression"));
  }
  if (expression === "n+644" && formulaId !== "formula-translation-n-plus-644") {
    collector.add(issue("formula.identity.mismatch", "n+644 must use formula-translation-n-plus-644.", "formula", "formula.id", typeof formulaId === "string" ? formulaId : undefined));
  }
  if (expression === "n+737" && formulaId !== "formula-translation-n-plus-737") {
    collector.add(issue("formula.identity.mismatch", "n+737 must use formula-translation-n-plus-737.", "formula", "formula.id", typeof formulaId === "string" ? formulaId : undefined));
  }
  if (value.formula.formulaSpecific !== undefined && !isObject(value.formula.formulaSpecific)) {
    collector.add(issue("formula.specific.invalid", "formulaSpecific must be an object.", "formula", "formula.formulaSpecific"));
  }
  if (isObject(value.formula.formulaSpecific)) {
    const forbidden = expression === "n+644" ? "nPlus737" : expression === "n+737" ? "nPlus644" : null;
    if (forbidden && forbidden in value.formula.formulaSpecific) {
      collector.add(issue("formula.specific.crossFormula", "Formula-specific fields belong only to the matching Formula.", "formula", `formula.formulaSpecific.${forbidden}`));
    }
  }
  if (expression === "n+644" && Object.prototype.hasOwnProperty.call(value, "nPlus737")) {
    collector.add(issue("formula.specific.crossFormula", "nPlus737 is only valid for n+737.", "formula", "nPlus737"));
  }
  if (expression === "n+737" && Object.prototype.hasOwnProperty.call(value, "nPlus644")) {
    collector.add(issue("formula.specific.crossFormula", "nPlus644 is only valid for n+644.", "formula", "nPlus644"));
  }

  if (Object.prototype.hasOwnProperty.call(value, "nPlus755")) {
    collector.add(issue("formula.specific.unauthorized", "nPlus755 is not an authorized formula-specific field.", "formula", "nPlus755"));
  }
  if (isObject(value.formula.formulaSpecific) && Object.prototype.hasOwnProperty.call(value.formula.formulaSpecific, "nPlus755")) {
    collector.add(issue("formula.specific.unauthorized", "nPlus755 is not an authorized formula-specific field.", "formula", "formula.formulaSpecific.nPlus755"));
  }

  if (!assertRecord(value.dataset, "dataset", "dataset", collector)) return collector.result();
  if (!isNonEmpty(value.dataset.datasetId)) collector.add(issue("dataset.id.empty", "datasetId must be non-empty.", "dataset", "dataset.datasetId"));
  if (!isNonEmpty(value.dataset.datasetCode)) collector.add(issue("dataset.code.empty", "datasetCode must be non-empty.", "dataset", "dataset.datasetCode"));
  if (!isNonEmpty(value.dataset.title)) collector.add(issue("dataset.title.empty", "Dataset title must be non-empty.", "dataset", "dataset.title"));

  if (!assertRecord(value.revision, "revision", "revision", collector)) return collector.result();
  const revisionRecord = value.revision as Record<string, unknown>;
  const revisionIds = new Set<string>();
  const revisions = Array.isArray(value.revisions) ? [...value.revisions] : [revisionRecord];
  if (!revisions.some((revisionValue) =>
    isObject(revisionValue) && revisionValue.revisionId === revisionRecord.revisionId
  )) {
    revisions.push(revisionRecord);
  }
  revisions.forEach((revisionValue, index) => {
    if (!assertRecord(revisionValue, `revisions[${index}]`, "revision", collector)) return;
    const revisionId = revisionValue.revisionId;
    if (!isNonEmpty(revisionId)) {
      collector.add(issue("revision.id.empty", "revisionId must be non-empty.", "revision", `revisions[${index}].revisionId`));
      return;
    }
    if (revisionIds.has(revisionId)) {
      collector.add(issue("revision.id.duplicate", "revisionId must be unique.", "revision", `revisions[${index}].revisionId`, revisionId));
    } else {
      revisionIds.add(revisionId);
    }
    if (!isPositiveInteger(revisionValue.revisionNumber)) {
      collector.add(issue("revision.number.invalid", "revisionNumber must be a positive integer.", "revision", `revisions[${index}].revisionNumber`, revisionId));
    }
  });

  const revisionMap = new Map<string, Record<string, unknown>>();
  revisions.forEach((revisionValue) => {
    if (isObject(revisionValue) && isNonEmpty(revisionValue.revisionId)) revisionMap.set(revisionValue.revisionId, revisionValue);
  });
  revisionMap.forEach((revisionValue, revisionId) => {
    for (const field of ["parentRevisionId", "supersedesRevisionId"] as const) {
      const relatedId = revisionValue[field];
      if (relatedId === null) continue;
      if (!isNonEmpty(relatedId)) {
        collector.add(issue("revision.parent.invalid", `${field} must be an existing revisionId or null.`, "revision", `revision.${field}`, revisionId));
      } else if (!revisionIds.has(relatedId)) {
        collector.add(issue("revision.parent.missing", `${field} must refer to an existing revision.`, "revision", `revision.${field}`, revisionId));
      } else if (relatedId === revisionId) {
        collector.add(issue("revision.cycle", "A revision cannot refer to itself.", "revision", `revision.${field}`, revisionId));
      }
    }
  });

  revisionMap.forEach((_revisionValue, startId) => {
    const visiting = new Set<string>();
    let current: string | null = startId;
    while (current !== null && !visiting.has(current)) {
      visiting.add(current);
      const revision = revisionMap.get(current);
      if (!revision) break;
      const parent = revision.parentRevisionId ?? revision.supersedesRevisionId;
      current = isNonEmpty(parent) ? parent : null;
    }
    if (current !== null && visiting.has(current)) {
      collector.add(issue("revision.cycle", "Revision parent relationships must not cycle.", "revision", "revision.parentRevisionId", startId));
    }
  });

  if (!Array.isArray(value.members)) collector.add(issue("members.required", "members must be an array.", "member", "members"));
  if (!Array.isArray(value.chapters)) collector.add(issue("chapters.required", "chapters must be an array.", "chapter", "chapters"));

  const members = Array.isArray(value.members) ? value.members : [];
  const chapters = Array.isArray(value.chapters) ? value.chapters : [];
  const chapterMembers = Array.isArray(value.chapterMembers)
    ? value.chapterMembers
    : chapters.flatMap((chapter) => isObject(chapter) && Array.isArray(chapter.memberContent) ? chapter.memberContent : []);
  const steps = Array.isArray(value.steps)
    ? value.steps
    : chapters.flatMap((chapter) => isObject(chapter) && Array.isArray(chapter.steps) ? chapter.steps : []);
  const stepMembers = Array.isArray(value.stepMembers)
    ? value.stepMembers
    : steps.flatMap((step) => isObject(step) && Array.isArray(step.memberContent) ? step.memberContent : []);
  let anchors = Array.isArray(value.anchors)
    ? value.anchors
    : stepMembers.flatMap((stepMember) => isObject(stepMember) && Array.isArray(stepMember.anchors) ? stepMember.anchors : []);
  const transitions = Array.isArray(value.transitions) ? value.transitions : [];
  let notes: unknown[] = [];
  let notePath = "notes";
  if (hasNotes) {
    if (Array.isArray(value.notes)) {
      notes = value.notes;
    } else {
      collector.add(issue("note.collection.type", "notes must be an array.", "note", "notes"));
    }
  } else if (hasDatasetNotes) {
    notePath = "datasetNotes";
    if (Array.isArray(value.datasetNotes)) {
      notes = value.datasetNotes;
    } else {
      collector.add(issue("note.collection.type", "datasetNotes must be an array.", "note", "datasetNotes"));
    }
  }

  const memberIds = validateIdentityIds(members, "member", "memberId", "members", collector);
  const chapterIds = validateIdentityIds(chapters, "chapter", "chapterThemeId", "chapters", collector);
  const stepIds = validateIdentityIds(steps, "step", "themeStepId", "steps", collector);
  const stepMemberIds = validateIdentityIds(stepMembers, "step-member", "stepMemberId", "stepMembers", collector);
  const chapterMemberIds = validateIdentityIds(chapterMembers, "chapter-member", "chapterMemberId", "chapterMembers", collector);
  validateIdentityIds(anchors, "anchor", "anchorId", "anchors", collector);
  validateIdentityIds(transitions, "transition", "transitionId", "transitions", collector);
  validateIdentityIds(notes, "note", "noteId", notePath, collector);

  members.forEach((member, index) => {
    if (!isObject(member)) return;
    if (!isNonEmpty(member.memberKey)) collector.add(issue("member.key.empty", "memberKey must be non-empty.", "member", `members[${index}].memberKey`, typeof member.memberId === "string" ? member.memberId : undefined));
    if (!isNonEmpty(member.workCode)) collector.add(issue("member.work.empty", "Member workCode must be non-empty.", "member", `members[${index}].workCode`, typeof member.memberId === "string" ? member.memberId : undefined));
    if (!isPositiveInteger(member.startChapter) || !isPositiveInteger(member.endChapter) || member.endChapter < member.startChapter) {
      collector.add(issue("member.chapter.range.invalid", "Member chapter range must be valid and ordered.", "member", `members[${index}]`, typeof member.memberId === "string" ? member.memberId : undefined));
    }
    if (!isPositiveInteger(member.canonicalOrder)) collector.add(issue("member.order.invalid", "Member canonicalOrder must be a positive integer.", "member", `members[${index}].canonicalOrder`, typeof member.memberId === "string" ? member.memberId : undefined));
    if (member.parentDatasetId !== (value.dataset as Record<string, unknown>).datasetId) {
      collector.add(issue("member.parent.missing", "Member parentDatasetId must match dataset.datasetId.", "member", `members[${index}].parentDatasetId`, typeof member.memberId === "string" ? member.memberId : undefined));
    }
  });

  chapterMembers.forEach((chapterMember, index) => {
    if (!isObject(chapterMember)) return;
    const id = chapterMember.chapterMemberId;
    if (!isNonEmpty(chapterMember.chapterThemeId) || !chapterIds.has(chapterMember.chapterThemeId)) {
      collector.add(issue("chapter-member.parent.missing", "Chapter Member chapterThemeId must refer to an existing Chapter.", "chapter-member", `chapterMembers[${index}].chapterThemeId`, typeof id === "string" ? id : undefined));
    }
    if (!isNonEmpty(chapterMember.memberId) || !memberIds.has(chapterMember.memberId)) {
      collector.add(issue("chapter-member.member.missing", "Chapter Member memberId must refer to an existing Member.", "chapter-member", `chapterMembers[${index}].memberId`, typeof id === "string" ? id : undefined));
    }
  });

  chapters.forEach((chapter, index) => {
    if (!isObject(chapter)) return;
    const id = chapter.chapterThemeId;
    if (!isPositiveInteger(chapter.sequenceNo)) collector.add(issue("chapter.sequence.invalid", "Chapter sequenceNo must be positive.", "chapter", `chapters[${index}].sequenceNo`, typeof id === "string" ? id : undefined));
    if (!isNonEmpty(chapter.themeName)) collector.add(issue("chapter.themeName.empty", "Chapter themeName must be non-empty.", "chapter", `chapters[${index}].themeName`, typeof id === "string" ? id : undefined));
    if (chapter.parentChapterThemeId !== null) {
      if (!isNonEmpty(chapter.parentChapterThemeId) || !chapterIds.has(chapter.parentChapterThemeId)) {
        collector.add(issue("chapter.parent.missing", "Chapter parentChapterThemeId must refer to an existing Chapter or be null.", "chapter", `chapters[${index}].parentChapterThemeId`, typeof id === "string" ? id : undefined));
      } else if (chapter.parentChapterThemeId === id) {
        collector.add(issue("chapter.cycle", "A Chapter cannot be its own parent.", "chapter", `chapters[${index}].parentChapterThemeId`, typeof id === "string" ? id : undefined));
      }
    }
  });

  chapters.forEach((chapter) => {
    if (!isObject(chapter) || !isNonEmpty(chapter.chapterThemeId)) return;
    const visiting = new Set<string>();
    let current: string | null = chapter.chapterThemeId;
    while (current !== null && !visiting.has(current)) {
      visiting.add(current);
      const parentChapter = chapters.find((candidate) => isObject(candidate) && candidate.chapterThemeId === current);
      if (!isObject(parentChapter)) break;
      const parent = parentChapter.parentChapterThemeId;
      current = isNonEmpty(parent) ? parent : null;
    }
    if (current !== null && visiting.has(current)) {
      collector.add(issue("chapter.cycle", "Chapter parent relationships must not cycle.", "chapter", "chapters.parentChapterThemeId", chapter.chapterThemeId));
    }
  });

  steps.forEach((step, index) => {
    if (!isObject(step)) return;
    const id = step.themeStepId;
    const nestedChapter = chapters.find((chapter) =>
      isObject(chapter) && Array.isArray(chapter.steps) && chapter.steps.includes(step)
    );
    const chapterThemeId = isNonEmpty(step.chapterThemeId)
      ? step.chapterThemeId
      : isObject(nestedChapter) ? nestedChapter.chapterThemeId : undefined;
    if (!isNonEmpty(chapterThemeId) || !chapterIds.has(chapterThemeId)) {
      collector.add(issue("step.parent.missing", "Step chapterThemeId must refer to an existing Chapter.", "step", `steps[${index}].chapterThemeId`, typeof id === "string" ? id : undefined));
    }
    if (!isNonEmpty(step.focus)) collector.add(issue("step.focus.empty", "Step focus must be non-empty.", "step", `steps[${index}].focus`, typeof id === "string" ? id : undefined));
  });

  stepMembers.forEach((stepMember, index) => {
    if (!isObject(stepMember)) return;
    const id = stepMember.stepMemberId;
    const nestedStep = steps.find((step) =>
      isObject(step) && Array.isArray(step.memberContent) && step.memberContent.includes(stepMember)
    );
    const stepThemeId = isNonEmpty(stepMember.stepThemeId)
      ? stepMember.stepThemeId
      : isObject(nestedStep) ? nestedStep.themeStepId : undefined;
    if (!isNonEmpty(stepThemeId) || !stepIds.has(stepThemeId)) {
      collector.add(issue("step-member.step.missing", "Step Member stepThemeId must refer to an existing Step.", "step-member", `stepMembers[${index}].stepThemeId`, typeof id === "string" ? id : undefined));
    }
    if (!isNonEmpty(stepMember.memberId) || !memberIds.has(stepMember.memberId)) {
      collector.add(issue("step-member.member.missing", "Step Member memberId must refer to an existing Member.", "step-member", `stepMembers[${index}].memberId`, typeof id === "string" ? id : undefined));
    }
  });

  anchors = anchors.map((anchor) => {
    if (!isObject(anchor) || isNonEmpty(anchor.parentStepMemberId)) return anchor;
    const nestedStepMember = stepMembers.find((stepMember) =>
      isObject(stepMember) && Array.isArray(stepMember.anchors) && stepMember.anchors.includes(anchor)
    );
    if (!isObject(nestedStepMember)) return anchor;
    return { ...anchor, parentStepMemberId: nestedStepMember.stepMemberId };
  });
  anchors.forEach((anchor, index) => validateAnchor(anchor, index, collector, stepMemberIds));

  transitions.forEach((transition, index) => {
    if (!isObject(transition)) return;
    const id = transition.transitionId;
    for (const field of ["fromChapterThemeId", "toChapterThemeId"] as const) {
      if (!isNonEmpty(transition[field]) || !chapterIds.has(transition[field])) {
        collector.add(issue("transition.parent.missing", `Transition ${field} must refer to an existing Chapter.`, "transition", `transitions[${index}].${field}`, typeof id === "string" ? id : undefined));
      }
    }
  });

  notes.forEach((note, index) => {
    if (!isObject(note)) return;
    const id = note.noteId;
    if (!isNonEmpty(note.noteId)) collector.add(issue("id.empty", "noteId must be non-empty.", "note", `${notePath}[${index}].noteId`));
    if (!isNonEmpty(note.noteType) || ![
      "METHOD",
      "DISPLAY_GUIDANCE",
      "FIELD_GUIDANCE",
      "STEP_SUMMARY",
      "LIMITATION",
      "CROSS_CHAPTER_CHAIN",
      "SOURCE",
      "OTHER",
    ].includes(note.noteType)) {
      collector.add(issue("note.type.invalid", "noteType must be an existing Future Note type.", "note", `${notePath}[${index}].noteType`, typeof id === "string" ? id : undefined));
    }
    if (!isNonEmpty(note.title)) collector.add(issue("note.title.empty", "Note title must be non-empty.", "note", `${notePath}[${index}].title`, typeof id === "string" ? id : undefined));
    if (note.chapterThemeId !== null) {
      if (!isNonEmpty(note.chapterThemeId) || !chapterIds.has(note.chapterThemeId)) {
        collector.add(issue("note.parent.missing", "A Chapter Note must refer to an existing Chapter; dataset notes use null.", "note", `${notePath}[${index}].chapterThemeId`, typeof id === "string" ? id : undefined));
      }
    }
    if (!isPositiveInteger(note.displayOrder)) collector.add(issue("note.order.invalid", "Note displayOrder must be a positive integer.", "note", `${notePath}[${index}].displayOrder`, typeof id === "string" ? id : undefined));
    if (!isNonEmpty(note.content)) collector.add(issue("note.content.empty", "Note content must be non-empty.", "note", `${notePath}[${index}].content`, typeof id === "string" ? id : undefined));
    if (Object.prototype.hasOwnProperty.call(note, "noteSpecific") && note.noteSpecific !== undefined && !isObject(note.noteSpecific)) {
      collector.add(issue("note.specific.invalid", "Note noteSpecific must be an object.", "note", `${notePath}[${index}].noteSpecific`, typeof id === "string" ? id : undefined));
    }
  });

  return collector.result();
}

