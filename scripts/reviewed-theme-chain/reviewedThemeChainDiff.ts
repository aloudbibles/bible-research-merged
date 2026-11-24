import type { Database, SqlValue } from "sql.js";
import type { PreparedReviewedThemeDatasetModel } from "./reviewedThemeChainPrepared.js";

function query(database: Database, sql: string, parameters: SqlValue[]) {
  const statement = database.prepare(sql);
  try {
    statement.bind(parameters);
    const result: Record<string, SqlValue>[] = [];
    while (statement.step()) result.push(statement.getAsObject());
    return result;
  } finally { statement.free(); }
}

function canonical(value: unknown): string | undefined {
  return JSON.stringify(value, (_key, item: unknown) => {
    if (typeof item !== "object" || item === null || Array.isArray(item)) return item;
    return Object.fromEntries(Object.entries(item).sort(([first], [second]) => first.localeCompare(second)));
  });
}

const changed = (before: unknown, after: unknown) => canonical(before) !== canonical(after);

function stepKeys(steps: readonly { rowType: string; stepNo: number | null }[]): string[] {
  const occurrences = new Map<string, number>();
  return steps.map((step) => {
    const type = `${step.rowType}:${step.stepNo ?? ""}`;
    const occurrence = (occurrences.get(type) ?? 0) + 1;
    occurrences.set(type, occurrence);
    return `${type}:${occurrence}`;
  });
}

export function summarizeReviewedThemeChainDiff(
  database: Database,
  previousRevisionId: string,
  model: PreparedReviewedThemeDatasetModel,
) {
  const memberKeys = new Map(model.members.map((member) => [member.memberId, member.memberKey]));
  const storedMembers = query(database, "SELECT member_id,member_key FROM reviewed_theme_member WHERE revision_id=? ORDER BY canonical_order", [previousRevisionId]);
  const previousMemberKeys = new Map(storedMembers.map((member) => [member.member_id, member.member_key]));
  const previousNotes = query(database, "SELECT chapter_theme_id,title,content,note_type FROM reviewed_theme_note WHERE revision_id=? ORDER BY display_order", [previousRevisionId]);
  const globalBefore = previousNotes.filter((note) => note.chapter_theme_id === null).map(({ title, content, note_type }) => [title, content, note_type]);
  const globalAfter = model.notes.filter((note) => note.chapterThemeId === null).map((note) => [note.title, note.content, note.noteType]);
  const globalNoteChangeCount = Array.from({ length: Math.max(globalBefore.length, globalAfter.length) })
    .filter((_, index) => changed(globalBefore[index], globalAfter[index])).length;
  const chapters = model.chapters.map((chapter) => {
    const previous = query(database, "SELECT * FROM reviewed_theme_chapter WHERE revision_id=? AND sequence_no=?", [previousRevisionId, chapter.sequenceNo])[0];
    if (!previous) throw new Error(`DIFF_CHAPTER_MISSING: ${chapter.sequenceNo}`);
    const previousContent = query(database, "SELECT member_id,summary,action_chain FROM reviewed_theme_chapter_member WHERE chapter_theme_id=?", [previous.chapter_theme_id]);
    const summaryBefore = Object.fromEntries(previousContent.map((member) => [previousMemberKeys.get(member.member_id), member.summary]));
    const summaryAfter = Object.fromEntries(chapter.memberContent.map((member) => [memberKeys.get(member.memberId), member.summary]));
    const actionBefore = Object.fromEntries(previousContent.map((member) => [previousMemberKeys.get(member.member_id), member.action_chain]));
    const actionAfter = Object.fromEntries(chapter.memberContent.map((member) => [memberKeys.get(member.memberId), member.actionChain]));
    const storedSteps = query(database, "SELECT * FROM reviewed_theme_step WHERE chapter_theme_id=? ORDER BY display_order", [previous.chapter_theme_id]);
    const beforeSteps = storedSteps.map((step) => {
      const members = query(database, "SELECT member_id,source_reference,observation,reference_kind,step_member_id FROM reviewed_theme_step_member WHERE theme_step_id=?", [step.theme_step_id]);
      return {
        rowType: String(step.row_type), stepNo: step.step_no === null ? null : Number(step.step_no),
        common: [step.row_type, step.step_no, step.focus, step.correspondence, step.strength_code, step.strength_label, step.anomaly, step.interpretation],
        members: Object.fromEntries(members.map((member) => [previousMemberKeys.get(member.member_id), {
          observation: member.observation,
          reference: [member.source_reference, member.reference_kind, query(database,
            "SELECT work_code,book_code,start_chapter,start_verse,end_chapter,end_verse,source_reference FROM reviewed_theme_anchor WHERE step_member_id=? ORDER BY anchor_order", [member.step_member_id])
            .map((anchor) => Object.values(anchor))],
        }])),
      };
    });
    const afterSteps = chapter.steps.map((step) => ({
      rowType: step.rowType, stepNo: step.stepNo,
      common: [step.rowType, step.stepNo, step.focus, step.correspondence, step.strengthCode, step.strengthLabel, step.anomaly, step.interpretation],
      members: Object.fromEntries(step.memberContent.map((member) => [memberKeys.get(member.memberId), {
        observation: member.observation,
        reference: [member.sourceReference, member.referenceKind, member.anchors.map((anchor) =>
          [anchor.workCode, anchor.bookCode, anchor.startChapter, anchor.startVerse, anchor.endChapter, anchor.endVerse, anchor.sourceReference])],
      }])),
    }));
    const beforeByKey = new Map(stepKeys(beforeSteps).map((key, index) => [key, beforeSteps[index]]));
    const afterByKey = new Map(stepKeys(afterSteps).map((key, index) => [key, afterSteps[index]]));
    let stepAddedCount = 0, stepDeletedCount = 0, stepModifiedCount = 0, referenceChangeCount = 0;
    for (const key of new Set([...beforeByKey.keys(), ...afterByKey.keys()])) {
      const before = beforeByKey.get(key), after = afterByKey.get(key);
      if (!before) stepAddedCount += 1;
      else if (!after) stepDeletedCount += 1;
      else if (changed(before, after)) stepModifiedCount += 1;
      for (const member of model.members) {
        if (changed(before?.members[member.memberKey]?.reference, after?.members[member.memberKey]?.reference)) referenceChangeCount += 1;
      }
    }
    const noteBefore = previousNotes.filter((note) => note.chapter_theme_id === previous.chapter_theme_id).map(({ title, content, note_type }) => [title, content, note_type]);
    const noteAfter = model.notes.filter((note) => note.chapterThemeId === chapter.chapterThemeId).map((note) => [note.title, note.content, note.noteType]);
    return {
      sequenceNo: chapter.sequenceNo,
      themeName: { before: previous.theme_name, after: chapter.themeName, changed: previous.theme_name !== chapter.themeName },
      commonQuestionChanged: previous.common_question !== chapter.commonQuestion,
      compactQuestionChanged: previous.compact_question !== chapter.compactQuestion,
      researchStatusChanged: previous.research_status !== chapter.researchStatus,
      memberSummaryChanged: changed(summaryBefore, summaryAfter),
      actionChainChanged: changed(actionBefore, actionAfter),
      stepAddedCount, stepDeletedCount, stepModifiedCount, referenceChangeCount,
      noteChangeCount: Array.from({ length: Math.max(noteBefore.length, noteAfter.length) }).filter((_, index) => changed(noteBefore[index], noteAfter[index])).length,
    };
  });
  return { previousRevisionId, revisionId: model.revision.revisionId, matching: "row type + explicit Step number + same-type occurrence; revision IDs and source coordinates excluded", chapters, globalNoteChangeCount };
}
