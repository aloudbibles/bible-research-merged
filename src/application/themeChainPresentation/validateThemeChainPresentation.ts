import { bookChapterToAbsoluteChapter } from "../../core/scripture/chapterCoordinates.js";
import { ThemeChainPresentationError } from "./ThemeChainPresentationError.js";
import type {
  ThemeChainPresentationErrorCode,
} from "./ThemeChainPresentationError.js";
import type {
  ThemeChainPresentationModel,
} from "./ThemeChainPresentationModel.js";

type JsonValue = null | string | number | boolean | JsonValue[] | { [key: string]: JsonValue };

function fail(
  message: string,
  path: string,
  code: ThemeChainPresentationErrorCode = "THEME_CHAIN_PRESENTATION_MAPPING_FAILED",
): never {
  throw new ThemeChainPresentationError(code, message, path);
}

function cloneJson(
  value: unknown,
  path: string,
  ancestors: Set<object>,
): JsonValue {
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) fail("Non-finite numbers are not supported.", path);
    return value;
  }
  if (typeof value !== "object") fail("Presentation values must be inert data.", path);
  if (ancestors.has(value)) fail("Presentation values must not contain cycles.", path);

  const prototype = Object.getPrototypeOf(value);
  if (Array.isArray(value)) {
    if (prototype !== Array.prototype || Object.getOwnPropertySymbols(value).length > 0) {
      fail("Presentation arrays must be plain data arrays.", path);
    }
    ancestors.add(value);
    const descriptors = Object.getOwnPropertyDescriptors(value);
    const result: JsonValue[] = [];
    for (let index = 0; index < value.length; index += 1) {
      const descriptor = descriptors[String(index)];
      if (!descriptor || !("value" in descriptor)) {
        fail("Presentation arrays must be dense data arrays.", `${path}[${index}]`);
      }
      result.push(cloneJson(descriptor.value, `${path}[${index}]`, ancestors));
    }
    const extraKeys = Object.keys(descriptors).filter((key) =>
      key !== "length" && !/^(0|[1-9]\d*)$/.test(key),
    );
    if (extraKeys.length > 0) fail("Presentation arrays cannot have named properties.", path);
    ancestors.delete(value);
    return result;
  }

  if (prototype !== Object.prototype && prototype !== null) {
    fail("Presentation records must be plain objects.", path);
  }
  if (Object.getOwnPropertySymbols(value).length > 0) {
    fail("Presentation records cannot have symbol properties.", path);
  }
  ancestors.add(value);
  const descriptors = Object.getOwnPropertyDescriptors(value);
  const result: { [key: string]: JsonValue } = {};
  for (const [key, descriptor] of Object.entries(descriptors)) {
    if (!descriptor.enumerable || !("value" in descriptor)) {
      fail("Presentation records must contain enumerable data properties only.", `${path}.${key}`);
    }
    Object.defineProperty(result, key, {
      value: cloneJson(descriptor.value, `${path}.${key}`, ancestors),
      enumerable: true,
      configurable: false,
      writable: false,
    });
  }
  ancestors.delete(value);
  return result;
}

function freezeJson(value: JsonValue): JsonValue {
  if (Array.isArray(value)) {
    value.forEach(freezeJson);
  } else if (value !== null && typeof value === "object") {
    Object.values(value).forEach(freezeJson);
  }
  Object.freeze(value);
  return value;
}

function record(value: unknown, path: string): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    fail("Expected an object.", path);
  }
  return value as Record<string, unknown>;
}

function exactKeys(
  value: Record<string, unknown>,
  keys: readonly string[],
  path: string,
  optionalKeys: readonly string[] = [],
): void {
  const actual = Object.keys(value).sort();
  const expected = [...keys, ...optionalKeys.filter((key) => Object.prototype.hasOwnProperty.call(value, key))].sort();
  if (actual.length !== expected.length || actual.some((key, index) => key !== expected[index])) {
    fail("Object fields do not match the Presentation contract.", path);
  }
}

function text(value: unknown, path: string, allowEmpty = false): string {
  if (typeof value !== "string" || (!allowEmpty && value.trim().length === 0)) {
    fail("Expected non-empty text.", path);
  }
  return value;
}

function nullableText(value: unknown, path: string): string | null {
  return value === null ? null : text(value, path);
}

function positiveInteger(value: unknown, path: string): number {
  if (!Number.isSafeInteger(value) || (value as number) < 1) {
    fail("Expected a positive safe integer.", path);
  }
  return value as number;
}

function list(value: unknown, path: string): readonly unknown[] {
  if (!Array.isArray(value)) fail("Expected an array.", path);
  return value;
}

function uniqueText(
  value: unknown,
  path: string,
  seen: Set<string>,
): string {
  const id = text(value, path);
  if (seen.has(id)) {
    fail("Presentation identities must be unique.", path, "THEME_CHAIN_IDENTITY_CONFLICT");
  }
  seen.add(id);
  return id;
}

function validateProvenance(value: unknown, path: string): void {
  const item = record(value, path);
  exactKeys(item, ["authority", "sourceId", "revisionId", "datasetId"], path);
  if (item.authority !== "NATIVE" && item.authority !== "REVIEWED" && item.authority !== "FUTURE") {
    fail("Unknown provenance authority.", `${path}.authority`);
  }
  text(item.sourceId, `${path}.sourceId`);
  nullableText(item.revisionId, `${path}.revisionId`);
  nullableText(item.datasetId, `${path}.datasetId`);
  if (item.authority === "REVIEWED" && (item.revisionId === null || item.datasetId === null)) {
    fail("Reviewed provenance requires both Dataset and Revision identities.", path);
  }
  if (item.authority === "FUTURE" && (item.revisionId === null || item.datasetId === null)) {
    fail("Future provenance requires Formula, Dataset, and Revision identities.", path);
  }
}

interface PresentationProvenance {
  readonly path: string;
  readonly authority: "NATIVE" | "REVIEWED" | "FUTURE";
  readonly sourceId: string;
  readonly revisionId: string | null;
  readonly datasetId: string | null;
}

function collectProvenance(
  value: JsonValue,
  path: string,
  result: PresentationProvenance[],
): void {
  if (Array.isArray(value)) {
    value.forEach((item, index) => collectProvenance(item, `${path}[${index}]`, result));
    return;
  }
  if (value === null || typeof value !== "object") return;
  for (const [key, child] of Object.entries(value)) {
    const childPath = `${path}.${key}`;
    if (key === "provenance" && child !== null && typeof child === "object" && !Array.isArray(child)) {
      const item = child as Record<string, JsonValue>;
      result.push({
        path: childPath,
        authority: item.authority as "NATIVE" | "REVIEWED" | "FUTURE",
        sourceId: item.sourceId as string,
        revisionId: item.revisionId as string | null,
        datasetId: item.datasetId as string | null,
      });
    } else {
      collectProvenance(child, childPath, result);
    }
  }
}

export function createFutureThemeChainPresentationKey(
  formulaId: string,
  datasetId: string,
  revisionId: string,
): string {
  return `FUTURE_THEME_CHAIN:${JSON.stringify([formulaId, datasetId, revisionId])}`;
}

function validateIdentityProvenance(
  provenanceSource: JsonValue,
  model: Record<string, unknown>,
  identity: Record<string, unknown>,
  context: Record<string, unknown>,
  summary: Record<string, unknown>,
): void {
  const sourceKind = model.sourceKind;
  const datasetId = identity.datasetId;
  const expectedSummaryAuthority = sourceKind === "FUTURE_THEME_CHAIN"
    ? "FUTURE"
    : sourceKind === "REVIEWED_THEME_CHAIN" || datasetId !== null
      ? "REVIEWED"
      : "NATIVE";
  const summaryProvenance = record(summary.provenance, "$.summary.provenance");
  if (summaryProvenance.authority !== expectedSummaryAuthority) {
    fail(
      "Summary provenance does not identify the authority for its source fields.",
      "$.summary.provenance.authority",
      "THEME_CHAIN_IDENTITY_CONFLICT",
    );
  }

  if (sourceKind === "FUTURE_THEME_CHAIN") {
    const formulaId = text(context.formulaId, "$.entryContext.formulaId");
    const futureDatasetId = text(context.datasetId, "$.entryContext.datasetId");
    const revisionId = text(context.revisionId, "$.entryContext.revisionId");
    if (context.kind !== "FUTURE_THEME_CHAIN" ||
        identity.sourceId !== formulaId ||
        identity.datasetId !== futureDatasetId ||
        identity.revisionId !== revisionId) {
      fail(
        "Future Formula, Dataset, and Revision identities must match the entry context.",
        "$.identity",
        "THEME_CHAIN_IDENTITY_CONFLICT",
      );
    }
    if (identity.presentationKey !== createFutureThemeChainPresentationKey(
      formulaId,
      futureDatasetId,
      revisionId,
    )) {
      fail(
        "Future presentation key must bind the source kind and complete identity tuple.",
        "$.identity.presentationKey",
        "THEME_CHAIN_IDENTITY_CONFLICT",
      );
    }
    if (context.identityStatus === "VERIFIED_SOURCE_DATA") {
      fail(
        "Verified Future source identity requires a separately authorized verification contract.",
        "$.entryContext.identityStatus",
        "THEME_CHAIN_IDENTITY_CONFLICT",
      );
    }
    if (context.identityStatus !== "SYNTHETIC_TEST_DATA" &&
        context.identityStatus !== "UNVERIFIED_SOURCE_DATA") {
      fail(
        "Unsupported Future identity status.",
        "$.entryContext.identityStatus",
      );
    }
  }

  if (sourceKind === "NATIVE_FORMULA") {
    if (context.kind !== "NATIVE_FORMULA" || identity.sourceId !== context.projectId) {
      fail(
        "Native Formula identity must match its Formula entry context.",
        "$.identity.sourceId",
        "THEME_CHAIN_IDENTITY_CONFLICT",
      );
    }
  }

  const provenances: PresentationProvenance[] = [];
  collectProvenance(provenanceSource, "$", provenances);
  let reviewedRevisionId: string | null = null;
  for (const provenance of provenances) {
    if (provenance.authority === "FUTURE") {
      if (sourceKind !== "FUTURE_THEME_CHAIN" ||
          context.kind !== "FUTURE_THEME_CHAIN" ||
          provenance.sourceId !== context.formulaId ||
          provenance.datasetId !== context.datasetId ||
          provenance.revisionId !== context.revisionId) {
        fail(
          "Future field provenance must match the model's Future Formula, Dataset, and Revision identities.",
          provenance.path,
          "THEME_CHAIN_IDENTITY_CONFLICT",
        );
      }
      continue;
    }
    if (sourceKind === "FUTURE_THEME_CHAIN") {
      fail(
        "Future presentations require Future field provenance.",
        provenance.path,
        "THEME_CHAIN_IDENTITY_CONFLICT",
      );
    }

    if (provenance.authority === "REVIEWED") {
      if (provenance.sourceId !== provenance.datasetId ||
          datasetId === null ||
          provenance.datasetId !== datasetId) {
        fail(
          "Reviewed field provenance must identify the model's bound Dataset.",
          provenance.path,
          "THEME_CHAIN_IDENTITY_CONFLICT",
        );
      }
      if (sourceKind === "REVIEWED_THEME_CHAIN" && provenance.revisionId !== identity.revisionId) {
        fail(
          "Reviewed field provenance must match the model Revision.",
          provenance.path,
          "THEME_CHAIN_REVISION_CONFLICT",
        );
      }
      if (reviewedRevisionId !== null && reviewedRevisionId !== provenance.revisionId) {
        fail(
          "Reviewed field provenance must use one Revision identity.",
          provenance.path,
          "THEME_CHAIN_REVISION_CONFLICT",
        );
      }
      reviewedRevisionId = provenance.revisionId;
      continue;
    }

    if (provenance.datasetId !== null) {
      fail(
        "Native field provenance cannot claim a Reviewed Dataset.",
        provenance.path,
        "THEME_CHAIN_IDENTITY_CONFLICT",
      );
    }
    if (context.kind === "NATIVE_FORMULA") {
      if (provenance.sourceId !== context.projectId ||
          provenance.revisionId !== identity.revisionId) {
        fail(
          "Native Formula field provenance must match the model's Formula identity.",
          provenance.path,
          provenance.revisionId === identity.revisionId
            ? "THEME_CHAIN_IDENTITY_CONFLICT"
            : "THEME_CHAIN_REVISION_CONFLICT",
        );
      }
    } else if (context.kind === "NATIVE_CHAPTER_PAIR") {
      if (provenance.sourceId !== context.pairId || provenance.revisionId !== null) {
        fail(
          "Native Chapter Pair provenance must identify the Pair, not a Reviewed Revision.",
          provenance.path,
          provenance.revisionId === null
            ? "THEME_CHAIN_IDENTITY_CONFLICT"
            : "THEME_CHAIN_REVISION_CONFLICT",
        );
      }
    } else {
      fail(
        "Reviewed-only entry context cannot contain Native field provenance.",
        provenance.path,
        "THEME_CHAIN_IDENTITY_CONFLICT",
      );
    }
  }
}

function validateStructuredContent(value: unknown, path: string): void {
  const item = record(value, path);
  if (item.kind === "paragraphs" || item.kind === "items") {
    const key = item.kind === "paragraphs" ? "paragraphs" : "items";
    exactKeys(item, ["kind", key], path);
    const content = list(item[key], `${path}.${key}`);
    if (content.length === 0) fail("Empty structured content must be omitted.", path);
    content.forEach((entry, index) => text(entry, `${path}.${key}[${index}]`));
    return;
  }
  if (item.kind === "metadata") {
    exactKeys(item, ["kind", "items"], path);
    const metadata = list(item.items, `${path}.items`);
    if (metadata.length === 0) fail("Empty structured content must be omitted.", path);
    metadata.forEach((entry, index) => validateMetadata(entry, `${path}.items[${index}]`));
    return;
  }
  fail("Unknown structured content kind.", `${path}.kind`);
}

function validateMetadata(value: unknown, path: string): void {
  const item = record(value, path);
  exactKeys(item, ["id", "label", "value", "provenance"], path);
  text(item.id, `${path}.id`);
  text(item.label, `${path}.label`);
  text(item.value, `${path}.value`);
  validateProvenance(item.provenance, `${path}.provenance`);
}

function validateBadge(value: unknown, path: string): void {
  const item = record(value, path);
  exactKeys(item, ["id", "label", "tone", "provenance"], path);
  text(item.id, `${path}.id`);
  text(item.label, `${path}.label`);
  if (!["neutral", "positive", "warning", "critical"].includes(String(item.tone))) {
    fail("Unknown badge tone.", `${path}.tone`);
  }
  validateProvenance(item.provenance, `${path}.provenance`);
}

function validateLabeledValue(value: unknown, path: string): void {
  const item = record(value, path);
  const keys = ["label", "value"];
  if (Object.hasOwn(item, "tone")) keys.push("tone");
  if (Object.hasOwn(item, "provenance")) keys.push("provenance");
  exactKeys(item, keys, path);
  text(item.label, `${path}.label`);
  text(item.value, `${path}.value`);
  if (Object.hasOwn(item, "tone") &&
      !["neutral", "positive", "warning", "critical"].includes(String(item.tone))) {
    fail("Unknown labeled-value tone.", `${path}.tone`);
  }
  if (Object.hasOwn(item, "provenance")) {
    validateProvenance(item.provenance, `${path}.provenance`);
  }
}

function validateStepAssessment(value: unknown, path: string): void {
  const item = record(value, path);
  const keys = ["evidenceStrength", "supportAssessment"];
  if (Object.keys(item).some((key) => !keys.includes(key))) {
    fail("Object fields do not match the Step assessment contract.", path);
  }
  if (Object.hasOwn(item, "evidenceStrength")) {
    validateLabeledValue(item.evidenceStrength, `${path}.evidenceStrength`);
  }
  if (Object.hasOwn(item, "supportAssessment")) {
    validateLabeledValue(item.supportAssessment, `${path}.supportAssessment`);
  }
}

function validateGroup(
  value: unknown,
  path: string,
  groupIds: Set<string>,
): void {
  const item = record(value, path);
  exactKeys(item, ["id", "label", "passages", "provenance"], path);
  uniqueText(item.id, `${path}.id`, groupIds);
  if (item.label !== null) text(item.label, `${path}.label`);
  validateProvenance(item.provenance, `${path}.provenance`);
  const passages = list(item.passages, `${path}.passages`);
  if (passages.length === 0) fail("Empty Scripture groups must be omitted.", path);
  const passageIds = new Set<string>();
  passages.forEach((passage, index) => {
    const passagePath = `${path}.passages[${index}]`;
    const part = record(passage, passagePath);
    exactKeys(part, [
      "id", "workCode", "bookNumber", "chapterNumber", "absoluteChapterNumber",
      "verseStart", "verseEnd", "displayReference", "navigation", "provenance",
    ], passagePath);
    uniqueText(part.id, `${passagePath}.id`, passageIds);
    text(part.workCode, `${passagePath}.workCode`);
    const bookNumber = positiveInteger(part.bookNumber, `${passagePath}.bookNumber`);
    const chapterNumber = positiveInteger(part.chapterNumber, `${passagePath}.chapterNumber`);
    const absolute = positiveInteger(part.absoluteChapterNumber, `${passagePath}.absoluteChapterNumber`);
    const canonical = bookChapterToAbsoluteChapter(bookNumber, chapterNumber);
    if (!canonical.valid || canonical.value !== absolute) {
      fail(
        "Passage coordinates do not match the canonical Chapter.",
        passagePath,
        "THEME_CHAIN_SCRIPTURE_RANGE_INVALID",
      );
    }
    const verseStart = part.verseStart;
    const verseEnd = part.verseEnd;
    if ((verseStart !== null && typeof verseStart !== "number") ||
        (verseEnd !== null && typeof verseEnd !== "number")) {
      fail("Passage Verse boundaries must be numbers or null.", passagePath);
    }
    const validVerseStart = verseStart === null ||
      (Number.isSafeInteger(verseStart) && verseStart > 0);
    const validVerseEnd = verseEnd === null ||
      (Number.isSafeInteger(verseEnd) && verseEnd > 0);
    const validWholeChapter = verseStart === null && verseEnd === null;
    const validClosedRange = validVerseStart && validVerseEnd &&
      verseStart !== null && verseEnd !== null && verseEnd >= verseStart;
    const incompleteRange = validVerseStart && validVerseEnd &&
      ((verseStart === null) !== (verseEnd === null));
    text(part.displayReference, `${passagePath}.displayReference`);
    const navigation = record(part.navigation, `${passagePath}.navigation`);
    if (navigation.kind === "supported") {
      exactKeys(navigation, ["kind", "target"], `${passagePath}.navigation`);
      if (!validWholeChapter && !validClosedRange) {
        fail("Supported Passage navigation requires a valid Chapter or Verse range.", `${passagePath}.navigation`);
      }
      const target = record(navigation.target, `${passagePath}.navigation.target`);
      exactKeys(target, ["workCode", "absoluteChapterNumber", "requestedVerseRange"], `${passagePath}.navigation.target`);
      if (target.workCode !== part.workCode ||
          target.absoluteChapterNumber !== absolute) {
        fail("Passage navigation target does not match its coordinates.", `${passagePath}.navigation.target`);
      }
      if (validWholeChapter) {
        if (target.requestedVerseRange !== null) {
          fail("Chapter navigation must not include a Verse range.", `${passagePath}.navigation.target.requestedVerseRange`);
        }
      } else {
        const targetRange = record(target.requestedVerseRange, `${passagePath}.navigation.target.requestedVerseRange`);
        exactKeys(targetRange, ["verseStart", "verseEnd"], `${passagePath}.navigation.target.requestedVerseRange`);
        const targetVerseStart = positiveInteger(targetRange.verseStart, `${passagePath}.navigation.target.requestedVerseRange.verseStart`);
        const targetVerseEnd = positiveInteger(targetRange.verseEnd, `${passagePath}.navigation.target.requestedVerseRange.verseEnd`);
        if (targetVerseStart !== verseStart || targetVerseEnd !== verseEnd || targetVerseEnd < targetVerseStart) {
          fail("Passage navigation target does not match its Verse range.", `${passagePath}.navigation.target.requestedVerseRange`);
        }
      }
    } else if (navigation.kind === "unsupported") {
      exactKeys(navigation, ["kind", "reason"], `${passagePath}.navigation`);
      if (navigation.reason === "incomplete-range") {
        if (!incompleteRange) {
          fail("Incomplete-range navigation requires exactly one valid Verse boundary.", `${passagePath}.navigation.reason`);
        }
      } else if (navigation.reason === "invalid-range") {
        if (validWholeChapter || validClosedRange || incompleteRange) {
          fail("Invalid-range navigation requires an invalid Verse range.", `${passagePath}.navigation.reason`);
        }
      } else {
        fail("Unknown unsupported Passage navigation reason.", `${passagePath}.navigation.reason`);
      }
    } else {
      fail("Unknown Passage navigation kind.", `${passagePath}.navigation.kind`);
    }
    validateProvenance(part.provenance, `${passagePath}.provenance`);
  });
}

function validateSection(value: unknown, path: string): void {
  const item = record(value, path);
  exactKeys(item, ["id", "title", "tone", "body", "provenance"], path);
  text(item.id, `${path}.id`);
  text(item.title, `${path}.title`);
  if (!["default", "positive", "warning"].includes(String(item.tone))) {
    fail("Unknown detail-section tone.", `${path}.tone`);
  }
  validateStructuredContent(item.body, `${path}.body`);
  validateProvenance(item.provenance, `${path}.provenance`);
}

function validateDisclosure(value: unknown, path: string): void {
  const item = record(value, path);
  exactKeys(item, ["id", "title", "body", "defaultOpen", "provenance"], path);
  text(item.id, `${path}.id`);
  text(item.title, `${path}.title`);
  if (typeof item.defaultOpen !== "boolean") fail("Disclosure defaultOpen must be boolean.", `${path}.defaultOpen`);
  validateStructuredContent(item.body, `${path}.body`);
  validateProvenance(item.provenance, `${path}.provenance`);
}

function validateBranch(
  value: unknown,
  path: string,
  branchIds: Set<string>,
): void {
  const item = record(value, path);
  exactKeys(item, [
    "id", "kind", "order", "title", "summary", "targetNavigationItemId",
    "targetStepId", "scriptureGroups", "detailSections", "provenance",
  ], path);
  uniqueText(item.id, `${path}.id`, branchIds);
  if (!["branch", "bridge", "counterevidence", "foreshadowing", "mirror"].includes(String(item.kind))) {
    fail(
      "Unknown production Branch kind.",
      `${path}.kind`,
      "THEME_CHAIN_BRANCH_KIND_UNSUPPORTED",
    );
  }
  positiveInteger(item.order, `${path}.order`);
  text(item.title, `${path}.title`);
  if (item.summary !== null) text(item.summary, `${path}.summary`);
  nullableText(item.targetNavigationItemId, `${path}.targetNavigationItemId`);
  nullableText(item.targetStepId, `${path}.targetStepId`);
  const groupIds = new Set<string>();
  list(item.scriptureGroups, `${path}.scriptureGroups`).forEach((group, index) =>
    validateGroup(group, `${path}.scriptureGroups[${index}]`, groupIds),
  );
  list(item.detailSections, `${path}.detailSections`).forEach((section, index) =>
    validateSection(section, `${path}.detailSections[${index}]`),
  );
  validateProvenance(item.provenance, `${path}.provenance`);
}

function validateComparison(value: unknown, path: string): void {
  const item = record(value, path);
  exactKeys(item, ["id", "subjectId", "kind", "groups", "structuredDetail", "notes", "provenance"], path);
  text(item.id, `${path}.id`);
  text(item.subjectId, `${path}.subjectId`);
  if (item.kind !== "native-parallel" && item.kind !== "reviewed-comparison") {
    fail("Unknown comparison kind.", `${path}.kind`);
  }
  const groupIds = new Set<string>();
  list(item.groups, `${path}.groups`).forEach((group, index) =>
    validateGroup(group, `${path}.groups[${index}]`, groupIds),
  );
  if (item.structuredDetail !== null) {
    const detail = record(item.structuredDetail, `${path}.structuredDetail`);
    const required = [
      "sharedQuestion", "leftSubject", "rightSubject", "leftAction", "rightAction",
      "leftObject", "rightObject", "leftStateChange", "rightStateChange",
      "leftGodRelationshipChange", "rightGodRelationshipChange", "relationshipLabel",
      "assessmentLabel", "conclusion",
    ];
    exactKeys(detail, required, `${path}.structuredDetail`);
    required.forEach((key) => {
      if (key === "leftGodRelationshipChange" || key === "rightGodRelationshipChange" || key === "assessmentLabel") {
        nullableText(detail[key], `${path}.structuredDetail.${key}`);
      } else {
        text(detail[key], `${path}.structuredDetail.${key}`);
      }
    });
  }
  list(item.notes, `${path}.notes`).forEach((note, index) => text(note, `${path}.notes[${index}]`));
  validateProvenance(item.provenance, `${path}.provenance`);
}

function validateTransition(
  value: unknown,
  path: string,
  transitionIds: Set<string>,
  sourceKind: ThemeChainPresentationModel["sourceKind"],
): void {
  const item = record(value, path);
  const requiredKeys = [
    "id", "fromLabel", "toLabel", "label", "explanation", "strengthLabel", "provenance",
  ];
  const hasFromChapter = Object.hasOwn(item, "fromChapterThemeId");
  const hasToChapter = Object.hasOwn(item, "toChapterThemeId");
  if (hasFromChapter) requiredKeys.push("fromChapterThemeId");
  if (hasToChapter) requiredKeys.push("toChapterThemeId");
  exactKeys(item, requiredKeys, path);
  uniqueText(item.id, `${path}.id`, transitionIds);
  text(item.fromLabel, `${path}.fromLabel`);
  text(item.toLabel, `${path}.toLabel`);
  text(item.label, `${path}.label`);
  nullableText(item.explanation, `${path}.explanation`);
  nullableText(item.strengthLabel, `${path}.strengthLabel`);
  if (sourceKind === "FUTURE_THEME_CHAIN") {
    if (!hasFromChapter || !hasToChapter) {
      fail(
        "Future Transitions require both source and destination Chapter identities.",
        path,
        "THEME_CHAIN_IDENTITY_CONFLICT",
      );
    }
  }
  if (hasFromChapter) text(item.fromChapterThemeId, `${path}.fromChapterThemeId`);
  if (hasToChapter) text(item.toChapterThemeId, `${path}.toChapterThemeId`);
  validateProvenance(item.provenance, `${path}.provenance`);
}

function validateStep(
  value: unknown,
  path: string,
  stepIds: Set<string>,
  branchIds: Set<string>,
): void {
  const item = record(value, path);
  const keys = [
    "id", "number", "title", "typeLabel", "badges", "metadata", "scriptureGroups",
    "detailSections", "disclosures", "memberProjections", "branches", "comparison",
    "provenance",
  ];
  if (Object.hasOwn(item, "assessment")) keys.push("assessment");
  exactKeys(item, keys, path);
  uniqueText(item.id, `${path}.id`, stepIds);
  if (item.number !== null) positiveInteger(item.number, `${path}.number`);
  text(item.title, `${path}.title`);
  nullableText(item.typeLabel, `${path}.typeLabel`);
  list(item.badges, `${path}.badges`).forEach((badge, index) => validateBadge(badge, `${path}.badges[${index}]`));
  if (Object.hasOwn(item, "assessment")) {
    validateStepAssessment(item.assessment, `${path}.assessment`);
  }
  list(item.metadata, `${path}.metadata`).forEach((metadata, index) => validateMetadata(metadata, `${path}.metadata[${index}]`));
  const groupIds = new Set<string>();
  list(item.scriptureGroups, `${path}.scriptureGroups`).forEach((group, index) =>
    validateGroup(group, `${path}.scriptureGroups[${index}]`, groupIds),
  );
  list(item.detailSections, `${path}.detailSections`).forEach((section, index) =>
    validateSection(section, `${path}.detailSections[${index}]`),
  );
  list(item.disclosures, `${path}.disclosures`).forEach((disclosure, index) =>
    validateDisclosure(disclosure, `${path}.disclosures[${index}]`),
  );
  const memberIds = new Set<string>();
  list(item.memberProjections, `${path}.memberProjections`).forEach((projection, index) => {
    const memberPath = `${path}.memberProjections[${index}]`;
    const member = record(projection, memberPath);
    exactKeys(member, ["memberId", "memberLabel", "scriptureGroups", "detailSections", "provenance"], memberPath);
    uniqueText(member.memberId, `${memberPath}.memberId`, memberIds);
    text(member.memberLabel, `${memberPath}.memberLabel`);
    const memberGroupIds = new Set<string>();
    list(member.scriptureGroups, `${memberPath}.scriptureGroups`).forEach((group, groupIndex) =>
      validateGroup(group, `${memberPath}.scriptureGroups[${groupIndex}]`, memberGroupIds),
    );
    list(member.detailSections, `${memberPath}.detailSections`).forEach((section, sectionIndex) =>
      validateSection(section, `${memberPath}.detailSections[${sectionIndex}]`),
    );
    validateProvenance(member.provenance, `${memberPath}.provenance`);
  });
  list(item.branches, `${path}.branches`).forEach((branch, index) =>
    validateBranch(branch, `${path}.branches[${index}]`, branchIds),
  );
  if (item.comparison !== null) validateComparison(item.comparison, `${path}.comparison`);
  validateProvenance(item.provenance, `${path}.provenance`);
}

function validateResearchCandidate(
  value: unknown,
  path: string,
  candidateIds: Set<string>,
): void {
  const item = record(value, path);
  exactKeys(item, [
    "id", "candidateNumber", "chapterThemeId", "status", "candidateClass",
    "formalStepClass", "sourceReference", "scriptureGroups", "evidenceStrength",
    "observations", "counterevidence", "limitations", "provenance",
  ], path, [
    "researchQuestion",
    "scriptureAObservation",
    "scriptureBObservation",
    "evidenceNature",
    "sourceRecordId",
    "extensionJson",
  ]);
  uniqueText(item.id, `${path}.id`, candidateIds);
  text(item.candidateNumber, `${path}.candidateNumber`);
  text(item.chapterThemeId, `${path}.chapterThemeId`);
  text(item.status, `${path}.status`);
  text(item.candidateClass, `${path}.candidateClass`);
  text(item.formalStepClass, `${path}.formalStepClass`);
  nullableText(item.sourceReference, `${path}.sourceReference`);
  nullableText(item.evidenceStrength, `${path}.evidenceStrength`);
  for (const optionalTextKey of [
    "researchQuestion",
    "scriptureAObservation",
    "scriptureBObservation",
    "evidenceNature",
    "sourceRecordId",
  ] as const) {
    if (Object.prototype.hasOwnProperty.call(item, optionalTextKey)) {
      nullableText(item[optionalTextKey], `${path}.${optionalTextKey}`);
    }
  }
  const scriptureGroupIds = new Set<string>();
  list(item.scriptureGroups, `${path}.scriptureGroups`).forEach((group, index) =>
    validateGroup(group, `${path}.scriptureGroups[${index}]`, scriptureGroupIds),
  );
  list(item.observations, `${path}.observations`).forEach((observation, index) =>
    text(observation, `${path}.observations[${index}]`, true),
  );
  list(item.counterevidence, `${path}.counterevidence`).forEach((observation, index) =>
    text(observation, `${path}.counterevidence[${index}]`, true),
  );
  list(item.limitations, `${path}.limitations`).forEach((observation, index) =>
    text(observation, `${path}.limitations[${index}]`, true),
  );
  validateProvenance(item.provenance, `${path}.provenance`);
}

export function validateThemeChainPresentation(
  input: unknown,
): ThemeChainPresentationModel {
  const cloned = cloneJson(input, "$", new Set());
  if (cloned === null || typeof cloned !== "object" || Array.isArray(cloned)) {
    fail("Expected a ThemeChainPresentationModel.", "$");
  }
  const model = cloned as unknown as Record<string, unknown>;
  exactKeys(model, [
    "version", "identity", "sourceKind", "entryContext", "summary",
    "navigationItems", "disclosures",
    ...(model.researchCandidates !== undefined ? ["researchCandidates"] : []),
  ], "$");
  if (model.version !== 1) fail("Unsupported Presentation version.", "$.version");
  if (model.sourceKind !== "NATIVE_FORMULA" &&
      model.sourceKind !== "REVIEWED_THEME_CHAIN" &&
      model.sourceKind !== "FUTURE_THEME_CHAIN") {
    fail("Unsupported Revision-level source kind.", "$.sourceKind", "THEME_CHAIN_SOURCE_UNSUPPORTED");
  }

  const identity = record(model.identity, "$.identity");
  exactKeys(identity, ["presentationKey", "sourceId", "revisionId", "datasetId"], "$.identity");
  text(identity.presentationKey, "$.identity.presentationKey");
  text(identity.sourceId, "$.identity.sourceId");
  nullableText(identity.revisionId, "$.identity.revisionId");
  nullableText(identity.datasetId, "$.identity.datasetId");

  const context = record(model.entryContext, "$.entryContext");
  if (context.kind === "NATIVE_FORMULA") {
    exactKeys(context, ["kind", "formulaId", "projectId"], "$.entryContext");
    text(context.formulaId, "$.entryContext.formulaId");
    text(context.projectId, "$.entryContext.projectId");
  } else if (context.kind === "NATIVE_CHAPTER_PAIR") {
    exactKeys(context, ["kind", "formulaId", "pairId"], "$.entryContext");
    text(context.formulaId, "$.entryContext.formulaId");
    text(context.pairId, "$.entryContext.pairId");
  } else if (context.kind === "REVIEWED_THEME_CHAIN") {
    exactKeys(context, ["kind", "datasetId"], "$.entryContext");
    text(context.datasetId, "$.entryContext.datasetId");
  } else if (context.kind === "FUTURE_THEME_CHAIN") {
    exactKeys(context, [
      "kind", "formulaId", "datasetId", "revisionId", "identityStatus",
    ], "$.entryContext");
    text(context.formulaId, "$.entryContext.formulaId");
    text(context.datasetId, "$.entryContext.datasetId");
    text(context.revisionId, "$.entryContext.revisionId");
  } else {
    fail("Unsupported Presentation entry context.", "$.entryContext.kind");
  }
  if (context.kind === "NATIVE_CHAPTER_PAIR" && model.sourceKind !== "REVIEWED_THEME_CHAIN") {
    fail("Chapter Pair is an entry context, not a Revision-level source kind.", "$.sourceKind");
  }
  if (context.kind === "REVIEWED_THEME_CHAIN" && model.sourceKind !== "REVIEWED_THEME_CHAIN") {
    fail("Reviewed entry context requires Reviewed Revision authority.", "$.sourceKind");
  }
  if (context.kind === "FUTURE_THEME_CHAIN" && model.sourceKind !== "FUTURE_THEME_CHAIN") {
    fail("Future entry context requires Future source authority.", "$.sourceKind");
  }
  if (model.sourceKind === "FUTURE_THEME_CHAIN" && context.kind !== "FUTURE_THEME_CHAIN") {
    fail("Future source kind requires a Future entry context.", "$.entryContext.kind");
  }
  if (model.sourceKind === "REVIEWED_THEME_CHAIN" &&
      (identity.datasetId === null || identity.revisionId === null || identity.sourceId !== identity.datasetId)) {
    fail("Reviewed source identity must retain its Dataset and Revision.", "$.identity");
  }
  if (context.kind === "REVIEWED_THEME_CHAIN" && context.datasetId !== identity.datasetId) {
    fail("Reviewed entry Dataset does not match the model identity.", "$.entryContext.datasetId");
  }

  const summary = record(model.summary, "$.summary");
  exactKeys(summary, [
    "title", "subtitle", "sourceLabel", "revisionLabel", "badges", "metadata", "provenance",
  ], "$.summary");
  text(summary.title, "$.summary.title");
  nullableText(summary.subtitle, "$.summary.subtitle");
  text(summary.sourceLabel, "$.summary.sourceLabel");
  nullableText(summary.revisionLabel, "$.summary.revisionLabel");
  list(summary.badges, "$.summary.badges").forEach((badge, index) => validateBadge(badge, `$.summary.badges[${index}]`));
  list(summary.metadata, "$.summary.metadata").forEach((metadata, index) => validateMetadata(metadata, `$.summary.metadata[${index}]`));
  validateProvenance(summary.provenance, "$.summary.provenance");

  if (model.researchCandidates !== undefined) {
    const candidateIds = new Set<string>();
    list(model.researchCandidates, "$.researchCandidates").forEach((candidate, index) =>
      validateResearchCandidate(candidate, `$.researchCandidates[${index}]`, candidateIds),
    );
  }

  list(model.disclosures, "$.disclosures").forEach((disclosure, index) =>
    validateDisclosure(disclosure, `$.disclosures[${index}]`),
  );

  const navigationIds = new Set<string>();
  const stepIds = new Set<string>();
  const branchIds = new Set<string>();
  const navigationItems = list(model.navigationItems, "$.navigationItems");
  navigationItems.forEach((navigation, index) => {
    const path = `$.navigationItems[${index}]`;
    const item = record(navigation, path);
    exactKeys(item, [
      "id", "order", "title", "subtitle", "badges", "metadata", "detailSections",
      "disclosures", "incomingTransitions", "outgoingTransitions", "branches",
      "comparisons", "memberProjections", "steps", "provenance",
    ], path);
    uniqueText(item.id, `${path}.id`, navigationIds);
    positiveInteger(item.order, `${path}.order`);
    text(item.title, `${path}.title`);
    nullableText(item.subtitle, `${path}.subtitle`);
    list(item.badges, `${path}.badges`).forEach((badge, badgeIndex) => validateBadge(badge, `${path}.badges[${badgeIndex}]`));
    list(item.metadata, `${path}.metadata`).forEach((metadata, metadataIndex) => validateMetadata(metadata, `${path}.metadata[${metadataIndex}]`));
    list(item.detailSections, `${path}.detailSections`).forEach((section, sectionIndex) => validateSection(section, `${path}.detailSections[${sectionIndex}]`));
    list(item.disclosures, `${path}.disclosures`).forEach((disclosure, disclosureIndex) => validateDisclosure(disclosure, `${path}.disclosures[${disclosureIndex}]`));
    const incomingTransitionIds = new Set<string>();
    list(item.incomingTransitions, `${path}.incomingTransitions`).forEach((transition, transitionIndex) =>
      validateTransition(
        transition,
        `${path}.incomingTransitions[${transitionIndex}]`,
        incomingTransitionIds,
        model.sourceKind as ThemeChainPresentationModel["sourceKind"],
      ),
    );
    const outgoingTransitionIds = new Set<string>();
    list(item.outgoingTransitions, `${path}.outgoingTransitions`).forEach((transition, transitionIndex) =>
      validateTransition(
        transition,
        `${path}.outgoingTransitions[${transitionIndex}]`,
        outgoingTransitionIds,
        model.sourceKind as ThemeChainPresentationModel["sourceKind"],
      ),
    );
    list(item.branches, `${path}.branches`).forEach((branch, branchIndex) => validateBranch(branch, `${path}.branches[${branchIndex}]`, branchIds));
    list(item.comparisons, `${path}.comparisons`).forEach((comparison, comparisonIndex) => validateComparison(comparison, `${path}.comparisons[${comparisonIndex}]`));
    const memberIds = new Set<string>();
    list(item.memberProjections, `${path}.memberProjections`).forEach((projection, projectionIndex) => {
      const memberPath = `${path}.memberProjections[${projectionIndex}]`;
      const member = record(projection, memberPath);
      exactKeys(member, ["memberId", "memberLabel", "scriptureGroups", "detailSections", "provenance"], memberPath);
      uniqueText(member.memberId, `${memberPath}.memberId`, memberIds);
      text(member.memberLabel, `${memberPath}.memberLabel`);
      const memberGroupIds = new Set<string>();
      list(member.scriptureGroups, `${memberPath}.scriptureGroups`).forEach((group, groupIndex) =>
        validateGroup(group, `${memberPath}.scriptureGroups[${groupIndex}]`, memberGroupIds),
      );
      list(member.detailSections, `${memberPath}.detailSections`).forEach((section, sectionIndex) =>
        validateSection(section, `${memberPath}.detailSections[${sectionIndex}]`),
      );
      validateProvenance(member.provenance, `${memberPath}.provenance`);
    });
    list(item.steps, `${path}.steps`).forEach((step, stepIndex) => validateStep(step, `${path}.steps[${stepIndex}]`, stepIds, branchIds));
    validateProvenance(item.provenance, `${path}.provenance`);
  });

  if (model.sourceKind === "FUTURE_THEME_CHAIN") {
    interface FutureTransitionCopy {
      readonly canonicalKey: string;
      readonly outgoingChapterIds: Set<string>;
      readonly incomingChapterIds: Set<string>;
      readonly firstPath: string;
    }
    const compareTransitionIds = (
      left: Record<string, unknown>,
      right: Record<string, unknown>,
      path: string,
    ): void => {
      const leftId = text(left.id, `${path}.id`);
      const rightId = text(right.id, `${path}.id`);
      if (leftId > rightId) {
        fail(
          "Future Transition lists must use deterministic transitionId lexical order.",
          path,
          "THEME_CHAIN_IDENTITY_CONFLICT",
        );
      }
    };
    const copies = new Map<string, FutureTransitionCopy>();
    const getCopy = (
      transition: Record<string, unknown>,
      path: string,
    ): FutureTransitionCopy => {
      const id = uniqueText(transition.id, `${path}.id`, new Set<string>());
      const fromChapterThemeId = text(
        transition.fromChapterThemeId,
        `${path}.fromChapterThemeId`,
      );
      const toChapterThemeId = text(
        transition.toChapterThemeId,
        `${path}.toChapterThemeId`,
      );
      if (!navigationIds.has(fromChapterThemeId)) {
        fail(
          "Future Transition source Chapter identity is unknown.",
          `${path}.fromChapterThemeId`,
          "THEME_CHAIN_IDENTITY_CONFLICT",
        );
      }
      if (!navigationIds.has(toChapterThemeId)) {
        fail(
          "Future Transition destination Chapter identity is unknown.",
          `${path}.toChapterThemeId`,
          "THEME_CHAIN_IDENTITY_CONFLICT",
        );
      }
      const provenance = record(transition.provenance, `${path}.provenance`);
      const canonicalKey = JSON.stringify([
        id,
        fromChapterThemeId,
        toChapterThemeId,
        transition.fromLabel,
        transition.toLabel,
        transition.label,
        transition.explanation,
        transition.strengthLabel,
        provenance.authority,
        provenance.sourceId,
        provenance.revisionId,
        provenance.datasetId,
      ]);
      const current = copies.get(id);
      if (current && current.canonicalKey !== canonicalKey) {
        fail(
          "Conflicting incoming/outgoing copies exist for one Future Transition.",
          path,
          "THEME_CHAIN_IDENTITY_CONFLICT",
        );
      }
      if (current) return current;
      const created: FutureTransitionCopy = {
        canonicalKey,
        outgoingChapterIds: new Set<string>(),
        incomingChapterIds: new Set<string>(),
        firstPath: path,
      };
      copies.set(id, created);
      return created;
    };

    navigationItems.forEach((navigation, index) => {
      const chapter = record(navigation, `$.navigationItems[${index}]`);
      const chapterId = text(chapter.id, `$.navigationItems[${index}].id`);
      const incomingPath = `$.navigationItems[${index}].incomingTransitions`;
      const incomingTransitions = list(chapter.incomingTransitions, incomingPath);
      incomingTransitions.forEach((value, transitionIndex) => {
        if (transitionIndex > 0) {
          const previous = record(incomingTransitions[transitionIndex - 1], `${incomingPath}[${transitionIndex - 1}]`);
          const current = record(value, `${incomingPath}[${transitionIndex}]`);
          compareTransitionIds(previous, current, incomingPath);
        }
          const path = `$.navigationItems[${index}].incomingTransitions[${transitionIndex}]`;
          const transition = record(value, path);
          const copy = getCopy(transition, path);
          const toChapterThemeId = text(
            transition.toChapterThemeId,
            `${path}.toChapterThemeId`,
          );
          if (toChapterThemeId !== chapterId) {
            fail(
              "Future Transition incoming attachment does not match its destination Chapter.",
              `${path}.toChapterThemeId`,
              "THEME_CHAIN_IDENTITY_CONFLICT",
            );
          }
          copy.incomingChapterIds.add(chapterId);
        });
      const outgoingPath = `$.navigationItems[${index}].outgoingTransitions`;
      const outgoingTransitions = list(chapter.outgoingTransitions, outgoingPath);
      outgoingTransitions.forEach((value, transitionIndex) => {
        if (transitionIndex > 0) {
          const previous = record(outgoingTransitions[transitionIndex - 1], `${outgoingPath}[${transitionIndex - 1}]`);
          const current = record(value, `${outgoingPath}[${transitionIndex}]`);
          compareTransitionIds(previous, current, outgoingPath);
        }
          const path = `$.navigationItems[${index}].outgoingTransitions[${transitionIndex}]`;
          const transition = record(value, path);
          const copy = getCopy(transition, path);
          const fromChapterThemeId = text(
            transition.fromChapterThemeId,
            `${path}.fromChapterThemeId`,
          );
          if (fromChapterThemeId !== chapterId) {
            fail(
              "Future Transition outgoing attachment does not match its source Chapter.",
              `${path}.fromChapterThemeId`,
              "THEME_CHAIN_IDENTITY_CONFLICT",
            );
          }
          copy.outgoingChapterIds.add(chapterId);
        });
    });

    copies.forEach((copy, transitionId) => {
      if (copy.outgoingChapterIds.size !== 1) {
        fail(
          `Future Transition ${transitionId} must have exactly one outgoing projection.`,
          copy.firstPath,
          "THEME_CHAIN_IDENTITY_CONFLICT",
        );
      }
      if (copy.incomingChapterIds.size !== 1) {
        fail(
          `Future Transition ${transitionId} must have exactly one incoming projection.`,
          copy.firstPath,
          "THEME_CHAIN_IDENTITY_CONFLICT",
        );
      }
    });
  }

  validateIdentityProvenance(cloned, model, identity, context, summary);
  freezeJson(cloned);
  return cloned as unknown as ThemeChainPresentationModel;
}
