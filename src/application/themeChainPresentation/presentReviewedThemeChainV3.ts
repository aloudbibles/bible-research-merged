import type {
  ReviewedThemeChainV3BusinessRecord,
  ReviewedThemeChainV3Snapshot,
} from "../../core/reviewedThemeChainV3/index.js";
import {
  makeDisclosure,
  makeMetadata,
  makeProvenance,
  makeScriptureGroup,
  makeSection,
  requiredText,
} from "./presentationPrimitives.js";
import type {
  ThemeChainDetailSectionPresentation,
  ThemeChainMemberProjectionPresentation,
  ThemeChainMetadataPresentation,
  ThemeChainNavigationPresentation,
  ThemeChainPresentationModel,
  ThemeChainStepPresentation,
  ThemeChainTransitionPresentation,
} from "./ThemeChainPresentationModel.js";

function text(record: ReviewedThemeChainV3BusinessRecord, field: string): string | null {
  const value = record.fields[field];
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

function integer(record: ReviewedThemeChainV3BusinessRecord, field: string): number | null {
  const value = record.fields[field];
  return typeof value === "number" && Number.isSafeInteger(value) ? value : null;
}

function recordMap(records: readonly ReviewedThemeChainV3BusinessRecord[]) {
  return new Map(records.map((record) => [record.recordId, record]));
}

export function presentReviewedThemeChainV3(
  snapshot: ReviewedThemeChainV3Snapshot,
): ThemeChainPresentationModel {
  const dataset = snapshot.businessRecords.reviewed_theme_dataset[0];
  if (!dataset) throw new Error("The v3 Candidate has no Dataset.");
  const datasetId = requiredText(text(dataset, "dataset_id"), "$.dataset.dataset_id");
  const datasetCode = requiredText(text(dataset, "dataset_code"), "$.dataset.dataset_code");
  const revisionId = snapshot.candidate.currentRevisionId;
  const revisions = snapshot.businessRecords.reviewed_theme_revision.filter((record) =>
    record.fields.dataset_id === datasetId);
  const currentRevision = revisions.find((record) => record.recordId === revisionId) ?? null;
  const authoritativeRevisionId = currentRevision?.recordId ?? revisionId;
  const provenance = makeProvenance(
    "REVIEWED",
    datasetId,
    authoritativeRevisionId,
    datasetId,
  );

  const members = snapshot.businessRecords.reviewed_theme_member.filter((record) =>
    record.fields.revision_id === authoritativeRevisionId);
  const membersById = recordMap(members);
  const chapters = snapshot.businessRecords.reviewed_theme_chapter
    .filter((record) => record.fields.revision_id === authoritativeRevisionId)
    .sort((left, right) => {
      const leftOrder = integer(left, "display_order") ?? 0;
      const rightOrder = integer(right, "display_order") ?? 0;
      if (leftOrder !== rightOrder) return leftOrder - rightOrder;
      return (integer(left, "sequence_no") ?? 0) - (integer(right, "sequence_no") ?? 0);
    });
  const chapterIds = new Set(chapters.map((chapter) => chapter.recordId));
  const chapterMembers = snapshot.businessRecords.reviewed_theme_chapter_member
    .filter((record) => typeof record.fields.chapter_theme_id === "string" &&
      chapterIds.has(record.fields.chapter_theme_id));
  const steps = snapshot.businessRecords.reviewed_theme_step
    .filter((record) => typeof record.fields.chapter_theme_id === "string" &&
      chapterIds.has(record.fields.chapter_theme_id))
    .sort((left, right) =>
      ((integer(left, "display_order") ?? 0) - (integer(right, "display_order") ?? 0)) ||
      ((integer(left, "step_no") ?? 0) - (integer(right, "step_no") ?? 0)));
  const stepIds = new Set(steps.map((step) => step.recordId));
  const stepMembers = snapshot.businessRecords.reviewed_theme_step_member
    .filter((record) => typeof record.fields.theme_step_id === "string" &&
      stepIds.has(record.fields.theme_step_id));
  const stepMemberIds = new Set(stepMembers.map((record) => record.recordId));
  const anchors = snapshot.businessRecords.reviewed_theme_anchor
    .filter((record) => typeof record.fields.step_member_id === "string" &&
      stepMemberIds.has(record.fields.step_member_id))
    .sort((left, right) =>
      (integer(left, "anchor_order") ?? 0) - (integer(right, "anchor_order") ?? 0));
  const notes = snapshot.businessRecords.reviewed_theme_note
    .filter((record) => record.fields.revision_id === authoritativeRevisionId);
  const datasetNotes = notes
    .filter((note) => note.fields.chapter_theme_id === null);
  const datasetDisclosures = datasetNotes.map((note) => makeDisclosure(
    `dataset-note:${note.recordId}`,
    `Dataset Note: ${text(note, "title") ?? note.recordId}`,
    [
      `Note ID: ${note.recordId}`,
      `Title: ${text(note, "title") ?? ""}`,
      `Content: ${text(note, "content") ?? ""}`,
      `Revision: ${text(note, "revision_id") ?? authoritativeRevisionId}`,
      "Parent Scope: DATASET",
      `display_order: ${integer(note, "display_order")?.toString() ?? ""}`,
      `Note Type: ${text(note, "note_type") ?? ""}`,
    ],
    provenance,
  )).filter((disclosure): disclosure is NonNullable<typeof disclosure> => disclosure !== null);
  const transitions = snapshot.businessRecords.reviewed_theme_transition
    .filter((record) => record.fields.revision_id === authoritativeRevisionId);
  const chapterById = recordMap(chapters);

  function memberProjection(
    item: ReviewedThemeChainV3BusinessRecord,
    prefix: string,
  ): ThemeChainMemberProjectionPresentation | null {
    const memberId = text(item, "member_id");
    if (!memberId) return null;
    const member = membersById.get(memberId);
    if (!member) throw new Error(`Unknown v3 Member identity: ${memberId}`);
    const sections: ThemeChainDetailSectionPresentation[] = [];
    for (const [title, value, suffix] of [
      ["Member summary", text(item, "summary"), "summary"],
      ["Action chain", text(item, "action_chain"), "action-chain"],
      ["Observation", text(item, "observation"), "observation"],
      ["Source reference", text(item, "source_reference"), "source-reference"],
    ] as const) {
      const section = makeSection(`${prefix}:${suffix}`, title, "default", [value], provenance);
      if (section) sections.push(section);
    }

    const scriptureGroups = [];
    if (snapshot.candidate.identityState === "VERIFIED") {
      const itemAnchors = anchors.filter((anchor) =>
        anchor.fields.step_member_id === item.recordId);
      for (const anchor of itemAnchors) {
        const startChapter = integer(anchor, "start_chapter");
        const endChapter = integer(anchor, "end_chapter");
        const bookCode = text(anchor, "book_code");
        if (startChapter === null || endChapter === null || bookCode === null) continue;
        const group = makeScriptureGroup(
          `${prefix}:anchor:${anchor.recordId}`,
          text(anchor, "source_reference"),
          [{
            id: anchor.recordId,
            workCode: text(anchor, "work_code") ?? "CUVS",
            bookCode,
            startChapter,
            endChapter,
            startVerse: integer(anchor, "start_verse"),
            endVerse: integer(anchor, "end_verse"),
            sourceReference: text(anchor, "source_reference") ?? "",
            allowUnsupportedVerseRanges: true,
          }],
          provenance,
        );
        if (group) scriptureGroups.push(group);
      }
    }

    return {
      memberId,
      memberLabel: requiredText(text(member, "book_label"), "$.member.book_label"),
      scriptureGroups,
      detailSections: sections,
      provenance,
    };
  }

  function stepPresentation(step: ReviewedThemeChainV3BusinessRecord): ThemeChainStepPresentation {
    const metadata: ThemeChainMetadataPresentation[] = [];
    const parentChapterId = text(step, "chapter_theme_id");
    const parentChapter = parentChapterId ? chapterById.get(parentChapterId) : null;
    for (const [label, value] of [
      ["Step identity", step.recordId],
      ["Chapter identity", parentChapterId],
      ["Parent chapter", parentChapter ? text(parentChapter, "theme_name") : null],
      ["Parent sequence", parentChapter ? integer(parentChapter, "sequence_no")?.toString() ?? null : null],
      ["Display order", integer(step, "display_order")?.toString() ?? null],
      ["Row type", text(step, "row_type")],
      ["Source row type", text(step, "source_row_type")],
      ["Source row", integer(step, "source_row")?.toString() ?? null],
    ] as const) {
      const item = makeMetadata(`step:${step.recordId}:${label}`, label, value, provenance);
      if (item) metadata.push(item);
    }

    const detailSections: ThemeChainDetailSectionPresentation[] = [];
    for (const [title, value] of [
      ["Focus", text(step, "focus")],
      ["Correspondence", text(step, "correspondence")],
      ["Interpretation", text(step, "interpretation")],
      ["Anomaly", text(step, "anomaly")],
    ] as const) {
      const section = makeSection(`step:${step.recordId}:${title}`, title, "default", [value], provenance);
      if (section) detailSections.push(section);
    }

    const stepMemberRows = stepMembers.filter((record) =>
      record.fields.theme_step_id === step.recordId);
    const anchorItems: string[] = [];
    for (const stepMember of stepMemberRows) {
      const memberAnchors = anchors.filter((anchor) =>
        anchor.fields.step_member_id === stepMember.recordId);
      for (const anchor of memberAnchors) {
        anchorItems.push([
          anchor.recordId,
          text(anchor, "source_reference") ?? "",
          text(anchor, "book_code") ?? "",
          `${integer(anchor, "start_chapter") ?? ""}:${integer(anchor, "start_verse") ?? ""}`,
          `${integer(anchor, "end_chapter") ?? ""}:${integer(anchor, "end_verse") ?? ""}`,
        ].join(" | "));
      }
    }
    if (anchorItems.length > 0) {
      detailSections.push({
        id: `step:${step.recordId}:anchors`,
        title: "Anchors",
        tone: "default",
        body: { kind: "items", items: anchorItems },
        provenance,
      });
    }

    const memberProjections = stepMemberRows
      .map((item) => memberProjection(item, `step:${step.recordId}:member:${item.recordId}`))
      .filter((item): item is ThemeChainMemberProjectionPresentation => item !== null);
    const evidence = text(step, "evidence_strength");
    const support = text(step, "support_assessment");
    const assessment = evidence || support
      ? {
          ...(evidence
            ? { evidenceStrength: { label: "Evidence strength", value: evidence, provenance } }
            : {}),
          ...(support
            ? { supportAssessment: { label: "Support assessment", value: support, provenance } }
            : {}),
        }
      : undefined;

    return {
      id: step.recordId,
      number: integer(step, "step_no"),
      title: text(step, "focus") ?? step.recordId,
      typeLabel: text(step, "row_type"),
      badges: [],
      ...(assessment ? { assessment } : {}),
      metadata,
      scriptureGroups: [],
      detailSections,
      disclosures: [],
      memberProjections,
      branches: [],
      comparison: null,
      provenance,
    };
  }

  function transitionPresentation(item: ReviewedThemeChainV3BusinessRecord): ThemeChainTransitionPresentation {
    const fromId = text(item, "from_chapter_theme_id");
    const toId = text(item, "to_chapter_theme_id");
    const from = fromId ? chapterById.get(fromId) : null;
    const to = toId ? chapterById.get(toId) : null;
    return {
      id: item.recordId,
      fromLabel: from ? text(from, "theme_name") ?? from.recordId : fromId ?? item.recordId,
      toLabel: to ? text(to, "theme_name") ?? to.recordId : toId ?? item.recordId,
      label: text(item, "transition_label") ?? item.recordId,
      explanation: text(item, "explanation"),
      strengthLabel: text(item, "strength_label"),
      provenance,
    };
  }

  const navigationItems: ThemeChainNavigationPresentation[] = chapters.map((chapter) => {
    const chapterSteps = steps
      .filter((step) => step.fields.chapter_theme_id === chapter.recordId)
      .map(stepPresentation);
    const chapterMemberRows = chapterMembers
      .filter((record) => record.fields.chapter_theme_id === chapter.recordId);
    const memberProjections = chapterMemberRows
      .map((item) => memberProjection(item, `chapter:${chapter.recordId}:member:${item.recordId}`))
      .filter((item): item is ThemeChainMemberProjectionPresentation => item !== null);

    const detailSections: ThemeChainDetailSectionPresentation[] = [];
    for (const [title, value] of [
      ["Theme name", text(chapter, "theme_name")],
      ["Short label", text(chapter, "theme_short_label")],
      ["Common question", text(chapter, "common_question")],
      ["Compact question", text(chapter, "compact_question")],
      ["Boundary counterevidence", text(chapter, "boundary_counterevidence")],
      ["Research status", text(chapter, "research_status")],
      ["Research confidence", text(chapter, "research_confidence")],
    ] as const) {
      const section = makeSection(`chapter:${chapter.recordId}:${title}`, title, "default", [value], provenance);
      if (section) detailSections.push(section);
    }

    const chapterNotes = notes
      .filter((note) => note.fields.chapter_theme_id === chapter.recordId)
      .sort((left, right) =>
        (integer(left, "display_order") ?? 0) - (integer(right, "display_order") ?? 0));
    if (chapterNotes.length > 0) {
      detailSections.push({
        id: `chapter:${chapter.recordId}:notes`,
        title: "Notes",
        tone: "default",
        body: {
          kind: "items",
          items: chapterNotes.map((note) =>
            `${note.recordId} | ${text(note, "title") ?? ""}\n${text(note, "content") ?? ""}`),
        },
        provenance,
      });
    }

    const metadata: ThemeChainMetadataPresentation[] = [];
    for (const [label, value] of [
      ["Chapter identity", chapter.recordId],
      ["Sequence", integer(chapter, "sequence_no")?.toString() ?? null],
      ["Display order", integer(chapter, "display_order")?.toString() ?? null],
      ["Source row", integer(chapter, "source_row")?.toString() ?? null],
      ["Source sheet", text(chapter, "source_sheet")],
      ["Step count", chapterSteps.length.toString()],
      ["Note count", chapterNotes.length.toString()],
    ] as const) {
      const item = makeMetadata(`chapter:${chapter.recordId}:${label}`, label, value, provenance);
      if (item) metadata.push(item);
    }
    const identityDisclosure = makeDisclosure(
      `chapter:${chapter.recordId}:identity`,
      "v3 Identity",
      [
        `Candidate: ${snapshot.candidate.candidateId}`,
        `Dataset: ${datasetId}`,
        `Revision: ${authoritativeRevisionId}`,
        `Identity state: ${snapshot.candidate.identityState}`,
        `Navigation: ${snapshot.candidate.navigationCapability}`,
      ],
      provenance,
    );

    const incoming = transitions
      .filter((transition) => transition.fields.to_chapter_theme_id === chapter.recordId)
      .map(transitionPresentation);
    const outgoing = transitions
      .filter((transition) => transition.fields.from_chapter_theme_id === chapter.recordId)
      .map(transitionPresentation);

    return {
      id: chapter.recordId,
      order: integer(chapter, "sequence_no") ?? 0,
      title: text(chapter, "theme_name") ?? chapter.recordId,
      subtitle: text(chapter, "theme_short_label"),
      badges: [],
      metadata,
      detailSections,
      disclosures: identityDisclosure ? [identityDisclosure] : [],
      incomingTransitions: incoming,
      outgoingTransitions: outgoing,
      branches: [],
      comparisons: [],
      memberProjections,
      steps: chapterSteps,
      provenance,
    };
  });

  const summaryMetadata: ThemeChainMetadataPresentation[] = [];
  for (const [label, value] of [
    ["Candidate", snapshot.candidate.candidateId],
    ["Candidate profile", snapshot.candidate.profileId],
    ["Dataset", datasetCode],
    ["Revision", authoritativeRevisionId],
    ["Identity state", snapshot.candidate.identityState],
    ["Navigation", snapshot.candidate.navigationCapability],
    ["Chapter count", chapters.length.toString()],
    ["Step count", steps.length.toString()],
    ["Note count", notes.length.toString()],
    ["Transition count", transitions.length.toString()],
  ] as const) {
    const item = makeMetadata(`v3-summary:${label}`, label, value, provenance);
    if (item) summaryMetadata.push(item);
  }

  return {
    version: 1,
    identity: {
      presentationKey: `reviewed-v3:${snapshot.candidate.candidateId}:${authoritativeRevisionId}`,
      sourceId: datasetId,
      revisionId: authoritativeRevisionId,
      datasetId,
    },
    sourceKind: "REVIEWED_THEME_CHAIN",
    entryContext: { kind: "REVIEWED_THEME_CHAIN", datasetId },
    summary: {
      title: text(dataset, "title") ?? datasetCode,
      subtitle: `${snapshot.candidate.profileId} / unified v3 preview`,
      sourceLabel: `v3 Candidate ${snapshot.candidate.profileId}`,
      revisionLabel: authoritativeRevisionId,
      badges: [],
      metadata: summaryMetadata,
      provenance,
    },
    navigationItems,
    disclosures: datasetDisclosures,
  };
}
