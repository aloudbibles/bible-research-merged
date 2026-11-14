export type GrokDiagnosticSeverity = "ERROR" | "WARNING" | "INFORMATION";

export interface GrokDiagnostic {
  readonly severity: GrokDiagnosticSeverity;
  readonly code: string;
  readonly message: string;
  readonly line: number | null;
  readonly field: string | null;
}

export interface GrokPassageRange {
  readonly bookName: string;
  readonly chapter: number;
  readonly startVerse: number;
  readonly endVerse: number;
}

export interface GrokBoundedFidelityCheck {
  readonly raw: string;
  readonly status: string;
  readonly explanation: string | null;
}

export interface GrokStep {
  readonly label: string;
  readonly stepNumber: number;
  readonly labelSuffix: string;
  readonly sourceRange: string;
  readonly sourceSummary: string;
  readonly actorRole: string;
  readonly action: string;
  readonly target: string;
  readonly stateChange: string;
  readonly relationToPrevious: string;
  readonly boundedFidelityCheck: GrokBoundedFidelityCheck;
  readonly unrecognizedFields: readonly { readonly name: string; readonly value: string; readonly line: number }[];
  readonly lineStart: number;
  readonly lineEnd: number;
}

export interface GrokChapter {
  readonly ordinal: number;
  readonly headingLine: number;
  readonly headingEnglish: string;
  readonly headingChinese: string;
  readonly passage: string;
  readonly englishBookName: string;
  readonly chapterNumber: number;
  readonly passageRange: GrokPassageRange | null;
  readonly status: string;
  readonly summary: string;
  readonly majorMovementsIdentified: number | null;
  readonly majorMovementsRepresented: number | null;
  readonly movementMappingNote: string | null;
  readonly unrecognizedFields: readonly { readonly name: string; readonly value: string; readonly line: number }[];
  readonly steps: readonly GrokStep[];
  readonly lineStart: number;
  readonly lineEnd: number;
}

export interface GrokMetadata {
  readonly project: string | null;
  readonly role: string | null;
  readonly analyst: string | null;
  readonly executionMode: string | null;
  readonly guideVersion: string | null;
  readonly governingGuide: string | null;
  readonly scriptureCorpus: string | null;
  readonly scriptureIndex: string | null;
  readonly scriptureManifest: string | null;
  readonly scriptureCorpusByteLength: number | null;
  readonly scriptureCorpusSha256: string | null;
  readonly sourcePolicy: string | null;
  readonly batchScope: string | null;
  readonly bookScope: string | null;
  readonly firstPassage: string | null;
  readonly lastPassage: string | null;
  readonly expectedChapters: number | null;
  readonly nextChapterNotGenerated: string | null;
  readonly preflight: string | null;
  readonly extras: Readonly<Record<string, string>>;
}

export interface GrokTerminalEntry {
  readonly key: string;
  readonly value: string;
  readonly items: readonly string[];
  readonly line: number;
}

export interface GrokTerminalReport {
  readonly heading: string;
  readonly headingLine: number;
  readonly entries: readonly GrokTerminalEntry[];
  readonly notes: readonly { readonly text: string; readonly line: number }[];
  readonly endMarkerPresent: boolean;
}

export interface GrokCorrection {
  readonly code: "V05R";
  readonly text: string;
  readonly line: number;
}

export interface GrokParseResult {
  readonly artifactVersion: "V0.5" | "V0.5R" | null;
  readonly sourceByteLength: number | null;
  readonly metadata: GrokMetadata;
  readonly chapters: readonly GrokChapter[];
  readonly terminal: GrokTerminalReport | null;
  readonly corrections: readonly GrokCorrection[];
  readonly diagnostics: readonly GrokDiagnostic[];
  readonly valid: boolean;
  readonly stepCount: number;
}

const HEADING = /^###\s+CHAPTER\s+(\d+)\s*[—–-]\s*(.*?)\s*$/u;
const TAIL_START = /^FINAL\s+(?:MECHANICAL\s+)?GATE\b/u;
const END_MARKER = /^END OF GENERATOR ARTIFACT\s*$/u;
const SEPARATOR = /^=+\s*$/u;
const KEY = /^([A-Za-z][A-Za-z0-9_]*)(?:[ \t]*\([^)]*\))?:[ \t]*(.*)$/u;
const STEP_LABEL = /^S(\d+)([A-Za-z]*)$/u;
const PASSAGE = /^(.+?)\s+([1-9]\d*)\s*\(\s*(.+?)\s+([1-9]\d*):([1-9]\d*)(?:\s*[-–—]\s*([1-9]\d*))?\s*\)$/u;
const RANGE = /^(.+?)\s+([1-9]\d*):([1-9]\d*)(?:\s*[-–—]\s*([1-9]\d*))?$/u;
const STEP_FIELDS = [
  "sourceRange", "sourceSummary", "actorRole", "action", "target", "stateChange", "relationToPrevious",
  "BOUNDED_FIDELITY_CHECK",
] as const;
const LIST_KEYS = new Set([
  "INPUT_ANOMALIES", "CHECKPOINT_STATUS", "STEPS_PER_CHAPTER", "STEPS_PER_CHAPTER_HISTOGRAM",
]);

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

class Diagnostics {
  readonly list: GrokDiagnostic[] = [];
  add(severity: GrokDiagnosticSeverity, code: string, message: string, line: number | null, field: string | null = null): void {
    this.list.push({ severity, code, message, line, field });
  }
}

function integer(value: string | null | undefined): number | null {
  return value !== undefined && value !== null && /^\d+$/u.test(value.trim()) && Number.isSafeInteger(Number(value))
    ? Number(value) : null;
}

function emptyMetadata(extras: Record<string, string> = {}): GrokMetadata {
  return {
    project: null, role: null, analyst: null, executionMode: null, guideVersion: null, governingGuide: null,
    scriptureCorpus: null, scriptureIndex: null, scriptureManifest: null, scriptureCorpusByteLength: null,
    scriptureCorpusSha256: null, sourcePolicy: null, batchScope: null, bookScope: null, firstPassage: null,
    lastPassage: null, expectedChapters: null, nextChapterNotGenerated: null, preflight: null, extras,
  };
}

function invalid(code: string, message: string, sourceByteLength: number | null): GrokParseResult {
  return {
    artifactVersion: null, sourceByteLength, metadata: emptyMetadata(), chapters: [], terminal: null,
    corrections: [], diagnostics: [{ severity: "ERROR", code, message, line: null, field: null }],
    valid: false, stepCount: 0,
  };
}

// Header values may sit on the key line or on the next non-blank line.
function parseHeader(
  lines: readonly string[], end: number, diagnostics: Diagnostics, corrections: GrokCorrection[],
): GrokMetadata {
  const values = new Map<string, string>();
  for (let index = 0; index < end; index++) {
    const line = lines[index]!;
    if (!line.trim() || SEPARATOR.test(line.trim())) continue;
    const match = /^([A-Z][A-Z0-9_]*):[ \t]*(.*)$/u.exec(line.trimEnd());
    if (!match) {
      diagnostics.add("WARNING", "HEADER_LINE_UNRECOGNIZED", "Header line is neither a key nor a key value.", index + 1);
      continue;
    }
    const key = match[1]!;
    let value = match[2]!.trim();
    if (key === "CORRECTION_V05R") {
      corrections.push({ code: "V05R", text: value, line: index + 1 });
      continue;
    }
    if (!value) {
      let next = index + 1;
      while (next < end && !lines[next]!.trim()) next++;
      const candidate = next < end ? lines[next]!.trim() : "";
      if (candidate && !/^[A-Z][A-Z0-9_]*:/u.test(candidate) && !SEPARATOR.test(candidate)) {
        value = candidate;
        index = next;
      }
    }
    if (values.has(key)) diagnostics.add("ERROR", "HEADER_FIELD_DUPLICATE", `Header field ${key} is repeated.`, index + 1, key);
    else values.set(key, value);
    if (!value) diagnostics.add("ERROR", "HEADER_FIELD_EMPTY", `Header field ${key} has no value.`, index + 1, key);
  }
  const known = new Set([
    "PROJECT", "ROLE", "ANALYST", "EXECUTION_MODE", "GUIDE_VERSION", "GOVERNING_GUIDE", "SCRIPTURE_CORPUS",
    "SCRIPTURE_INDEX", "SCRIPTURE_MANIFEST", "SCRIPTURE_CORPUS_BYTELENGTH", "SCRIPTURE_CORPUS_SHA256",
    "SOURCE_POLICY", "BATCH_SCOPE", "BOOK_SCOPE", "FIRST_PASSAGE", "LAST_PASSAGE", "EXPECTED_CHAPTERS",
    "NEXT_CHAPTER_NOT_GENERATED", "PREFLIGHT",
  ]);
  const get = (key: string) => values.get(key) ?? null;
  const extras: Record<string, string> = {};
  for (const [key, value] of values) if (!known.has(key)) extras[key] = value;
  return {
    project: get("PROJECT"), role: get("ROLE"), analyst: get("ANALYST"), executionMode: get("EXECUTION_MODE"),
    guideVersion: get("GUIDE_VERSION"), governingGuide: get("GOVERNING_GUIDE"),
    scriptureCorpus: get("SCRIPTURE_CORPUS"), scriptureIndex: get("SCRIPTURE_INDEX"),
    scriptureManifest: get("SCRIPTURE_MANIFEST"), scriptureCorpusByteLength: integer(get("SCRIPTURE_CORPUS_BYTELENGTH")),
    scriptureCorpusSha256: get("SCRIPTURE_CORPUS_SHA256"), sourcePolicy: get("SOURCE_POLICY"),
    batchScope: get("BATCH_SCOPE"), bookScope: get("BOOK_SCOPE"), firstPassage: get("FIRST_PASSAGE"),
    lastPassage: get("LAST_PASSAGE"), expectedChapters: integer(get("EXPECTED_CHAPTERS")),
    nextChapterNotGenerated: get("NEXT_CHAPTER_NOT_GENERATED"), preflight: get("PREFLIGHT"), extras,
  };
}

function parseRange(value: string): GrokPassageRange | null {
  const match = RANGE.exec(value.trim());
  if (!match) return null;
  const startVerse = Number(match[3]);
  const endVerse = Number(match[4] ?? match[3]);
  const chapter = Number(match[2]);
  if (![chapter, startVerse, endVerse].every(Number.isSafeInteger) || endVerse < startVerse) return null;
  return { bookName: match[1]!, chapter, startVerse, endVerse };
}

function parseBfc(raw: string): GrokBoundedFidelityCheck {
  const split = raw.indexOf("|");
  if (split < 0) return { raw, status: raw.trim(), explanation: null };
  return { raw, status: raw.slice(0, split).trim(), explanation: raw.slice(split + 1).trim() || null };
}

function parseChapter(
  lines: readonly string[], start: number, end: number, diagnostics: Diagnostics,
): GrokChapter {
  const heading = HEADING.exec(lines[start]!)!;
  const [headingEnglish, headingChinese = ""] = heading[2]!.split("|").map((part) => part.trim());
  const chapterFields = new Map<string, { value: string; line: number }>();
  const chapterExtras: { name: string; value: string; line: number }[] = [];
  const steps: GrokStep[] = [];
  let step: {
    label: string; start: number; end: number; fields: Map<string, string>;
    extras: { name: string; value: string; line: number }[];
  } | null = null;

  const closeStep = () => {
    if (!step) return;
    const label = STEP_LABEL.exec(step.label)!;
    const text = (name: string): string => {
      const value = step!.fields.get(name);
      if (value === undefined) {
        diagnostics.add("ERROR", "STEP_FIELD_MISSING", `Step ${step!.label} lacks ${name}.`, step!.start, name);
        return "";
      }
      if (!value) diagnostics.add("ERROR", "STEP_FIELD_EMPTY", `Step ${step!.label} has empty ${name}.`, step!.start, name);
      return value;
    };
    const raw = text("BOUNDED_FIDELITY_CHECK");
    const bfc = parseBfc(raw);
    if (raw && bfc.status !== "PASS") {
      diagnostics.add("WARNING", "BFC_STATUS_NOT_PASS", `Step ${step.label} BFC status is ${bfc.status}.`, step.start, "BOUNDED_FIDELITY_CHECK");
    }
    if (raw && bfc.status === "PASS" && !bfc.explanation) {
      diagnostics.add("WARNING", "BFC_BARE_PASS", `Step ${step.label} BFC is a bare PASS.`, step.start, "BOUNDED_FIDELITY_CHECK");
    }
    steps.push({
      label: step.label, stepNumber: Number(label[1]), labelSuffix: label[2]!,
      sourceRange: text("sourceRange"), sourceSummary: text("sourceSummary"), actorRole: text("actorRole"),
      action: text("action"), target: text("target"), stateChange: text("stateChange"),
      relationToPrevious: text("relationToPrevious"), boundedFidelityCheck: bfc,
      unrecognizedFields: step.extras, lineStart: step.start, lineEnd: step.end,
    });
    step = null;
  };

  for (let index = start + 1; index < end; index++) {
    const raw = lines[index]!;
    const line = raw.trim();
    const lineNumber = index + 1;
    if (!line || SEPARATOR.test(line)) continue;
    if (STEP_LABEL.test(line)) {
      closeStep();
      step = { label: line, start: lineNumber, end: lineNumber, fields: new Map(), extras: [] };
      continue;
    }
    const match = KEY.exec(line);
    if (!match) {
      diagnostics.add("ERROR", "BODY_LINE_UNRECOGNIZED", "Body line is neither a field nor a Step label; fields must be single-line.", lineNumber);
      continue;
    }
    const name = match[1]!;
    const value = match[2]!.trim();
    if (step) {
      step.end = lineNumber;
      if ((STEP_FIELDS as readonly string[]).includes(name)) {
        if (step.fields.has(name)) diagnostics.add("ERROR", "STEP_FIELD_DUPLICATE", `Step ${step.label} repeats ${name}.`, lineNumber, name);
        else step.fields.set(name, value);
      } else if (/^[A-Z][A-Z0-9_]*$/u.test(name)) {
        diagnostics.add("ERROR", "CHAPTER_FIELD_AFTER_STEP", `Chapter field ${name} appears inside Step ${step.label}.`, lineNumber, name);
      } else {
        step.extras.push({ name, value, line: lineNumber });
        diagnostics.add("WARNING", "STEP_FIELD_UNRECOGNIZED", `Unrecognized Step field ${name}.`, lineNumber, name);
      }
    } else if (["PASSAGE", "STATUS", "SUMMARY", "MAJOR_MOVEMENTS_IDENTIFIED", "MAJOR_MOVEMENTS_REPRESENTED", "MOVEMENT_MAPPING_NOTE"].includes(name)) {
      if (chapterFields.has(name)) diagnostics.add("ERROR", "CHAPTER_FIELD_DUPLICATE", `Chapter repeats ${name}.`, lineNumber, name);
      else chapterFields.set(name, { value, line: lineNumber });
    } else {
      chapterExtras.push({ name, value, line: lineNumber });
      diagnostics.add("WARNING", "CHAPTER_FIELD_UNRECOGNIZED", `Unrecognized chapter field ${name}.`, lineNumber, name);
    }
  }
  closeStep();

  const required = (name: string): string => {
    const field = chapterFields.get(name);
    if (!field || !field.value) {
      diagnostics.add("ERROR", "CHAPTER_FIELD_MISSING", `Chapter ${heading[1]} lacks ${name}.`, start + 1, name);
      return "";
    }
    return field.value;
  };
  const passage = required("PASSAGE");
  const status = required("STATUS");
  const summary = required("SUMMARY");
  const identified = required("MAJOR_MOVEMENTS_IDENTIFIED");
  const represented = required("MAJOR_MOVEMENTS_REPRESENTED");
  const passageMatch = PASSAGE.exec(passage);
  if (passage && !passageMatch) {
    diagnostics.add("ERROR", "PASSAGE_INVALID", "PASSAGE must be 'Book N (中文 N:a-b)'.", chapterFields.get("PASSAGE")!.line, "PASSAGE");
  }
  for (const [name, value] of [["MAJOR_MOVEMENTS_IDENTIFIED", identified], ["MAJOR_MOVEMENTS_REPRESENTED", represented]] as const) {
    if (value && integer(value) === null) {
      diagnostics.add("ERROR", "MOVEMENT_COUNT_INVALID", `${name} must be a non-negative integer.`, chapterFields.get(name)!.line, name);
    }
  }
  const chapterNumber = passageMatch ? Number(passageMatch[2]) : 0;
  return {
    ordinal: Number(heading[1]), headingLine: start + 1, headingEnglish: headingEnglish ?? "", headingChinese,
    passage, englishBookName: passageMatch?.[1] ?? "", chapterNumber,
    passageRange: passageMatch ? {
      bookName: passageMatch[3]!, chapter: Number(passageMatch[4]), startVerse: Number(passageMatch[5]),
      endVerse: Number(passageMatch[6] ?? passageMatch[5]),
    } : null,
    status, summary, majorMovementsIdentified: integer(identified), majorMovementsRepresented: integer(represented),
    movementMappingNote: chapterFields.get("MOVEMENT_MAPPING_NOTE")?.value ?? null,
    unrecognizedFields: chapterExtras, steps, lineStart: start + 1, lineEnd: end,
  };
}

function parseTail(
  lines: readonly string[], start: number, diagnostics: Diagnostics, corrections: GrokCorrection[],
): GrokTerminalReport {
  const entries: Mutable<GrokTerminalEntry>[] = [];
  const itemLists = new Map<GrokTerminalEntry, string[]>();
  const notes: { text: string; line: number }[] = [];
  let endMarkerPresent = false;
  let open: { entry: Mutable<GrokTerminalEntry>; items: string[] } | null = null;
  for (let index = start + 1; index < lines.length; index++) {
    const raw = lines[index]!;
    const line = raw.trim();
    const lineNumber = index + 1;
    if (endMarkerPresent) {
      if (line) diagnostics.add("WARNING", "TAIL_CONTENT_AFTER_END", "Content follows the artifact end marker.", lineNumber);
      continue;
    }
    if (!line) { open = null; continue; }
    if (END_MARKER.test(line)) { endMarkerPresent = true; open = null; continue; }
    if (SEPARATOR.test(line)) { open = null; continue; }
    const indented = /^\s/u.test(raw);
    const match = indented ? null : /^([A-Z][A-Z0-9_]*)(?:[ \t]*\([^)]*\))?:[ \t]*(.*)$/u.exec(line);
    if (match) {
      const key = match[1]!;
      if (key === "CORRECTION_V05R") {
        corrections.push({ code: "V05R", text: match[2]!.trim(), line: lineNumber });
        open = null;
        continue;
      }
      if (entries.some((entry) => entry.key === key)) {
        diagnostics.add("ERROR", "TERMINAL_FIELD_DUPLICATE", `Terminal field ${key} is repeated.`, lineNumber, key);
      }
      const entry: Mutable<GrokTerminalEntry> = { key, value: match[2]!.trim(), items: [], line: lineNumber };
      entries.push(entry);
      open = LIST_KEYS.has(key) ? { entry, items: [] } : null;
      if (open) itemLists.set(entry, open.items);
      continue;
    }
    if (open) {
      const itemStart = indented || /^\d+[ :]/u.test(line);
      if (itemStart || (open.items.length === 0 && !open.entry.value)) open.items.push(line);
      else if (open.items.length) open.items[open.items.length - 1] += ` ${line}`;
      else open.entry.value += ` ${line}`;
      continue;
    }
    notes.push({ text: line, line: lineNumber });
    diagnostics.add("INFORMATION", "TAIL_NOTE", "Unattached terminal note retained.", lineNumber);
  }
  for (const entry of entries) entry.items = itemLists.get(entry) ?? [];
  return {
    heading: lines[start]!.trim(), headingLine: start + 1, entries, notes, endMarkerPresent,
  };
}

export function grokTerminalEntry(report: GrokTerminalReport | null, key: string): GrokTerminalEntry | null {
  return report?.entries.find((entry) => entry.key === key) ?? null;
}

function declaredInteger(
  report: GrokTerminalReport, key: string, diagnostics: Diagnostics,
): number | null {
  const entry = grokTerminalEntry(report, key);
  if (!entry) return null;
  const value = integer(entry.value);
  if (value === null) diagnostics.add("ERROR", "TERMINAL_FIELD_INVALID", `${key} must be an integer.`, entry.line, key);
  return value;
}

function crossCheck(
  chapters: readonly GrokChapter[], metadata: GrokMetadata, report: GrokTerminalReport, diagnostics: Diagnostics,
): void {
  const stepCount = chapters.reduce((sum, chapter) => sum + chapter.steps.length, 0);
  const expect = (key: string, actual: number): void => {
    const declared = declaredInteger(report, key, diagnostics);
    if (declared !== null && declared !== actual) {
      diagnostics.add("ERROR", "TERMINAL_COUNT_MISMATCH", `${key} declares ${declared} but the body has ${actual}.`, grokTerminalEntry(report, key)!.line, key);
    }
  };
  expect("CHAPTERS_COMPLETED", chapters.length);
  expect("TOTAL_STEPS", stepCount);
  expect("MAJOR_MOVEMENTS_IDENTIFIED_TOTAL", chapters.reduce((sum, chapter) => sum + (chapter.majorMovementsIdentified ?? 0), 0));
  expect("MAJOR_MOVEMENTS_REPRESENTED_TOTAL", chapters.reduce((sum, chapter) => sum + (chapter.majorMovementsRepresented ?? 0), 0));
  expect("BARE_BFC_PASS_COUNT", chapters.flatMap((chapter) => chapter.steps)
    .filter((step) => step.boundedFidelityCheck.status === "PASS" && !step.boundedFidelityCheck.explanation).length);
  expect("DUPLICATE_CHAPTERS", chapters.length - new Set(chapters.map((chapter) => `${chapter.englishBookName} ${chapter.chapterNumber}`)).size);
  expect("SINGLE_STEP_CHAPTER_COUNT", chapters.filter((chapter) => chapter.steps.length === 1).length);
  if (metadata.expectedChapters !== null && metadata.expectedChapters !== chapters.length) {
    diagnostics.add("ERROR", "EXPECTED_CHAPTER_COUNT_MISMATCH", `Header expects ${metadata.expectedChapters} chapters; body has ${chapters.length}.`, null, "EXPECTED_CHAPTERS");
  }
  for (const key of ["CHAPTERS_PENDING", "MISSING_CHAPTERS", "EMPTY_REQUIRED_FIELDS", "SOURCE_RANGE_PARSE_FAILURES", "VERSE_COVERAGE_GAPS", "VERSE_COVERAGE_OVERLAPS"]) {
    const declared = declaredInteger(report, key, diagnostics);
    if (declared !== null && declared !== 0) {
      diagnostics.add("ERROR", "TERMINAL_GATE_NOT_ZERO", `${key} declares ${declared}.`, grokTerminalEntry(report, key)!.line, key);
    }
  }
  const first = chapters[0];
  const last = chapters[chapters.length - 1];
  const edge = (declared: string | null, actual: GrokChapter | undefined, code: string): void => {
    if (declared && actual && declared !== actual.headingEnglish) {
      diagnostics.add("ERROR", code, `Declared passage '${declared}' differs from body '${actual.headingEnglish}'.`, null);
    }
  };
  edge(metadata.firstPassage, first, "FIRST_PASSAGE_MISMATCH");
  edge(metadata.lastPassage, last, "LAST_PASSAGE_MISMATCH");
  edge(grokTerminalEntry(report, "FIRST_PASSAGE")?.value ?? null, first, "FIRST_PASSAGE_MISMATCH");
  edge(grokTerminalEntry(report, "LAST_PASSAGE")?.value ?? null, last, "LAST_PASSAGE_MISMATCH");

  const perChapter = grokTerminalEntry(report, "STEPS_PER_CHAPTER");
  if (perChapter?.items.length) {
    const declared = perChapter.items.map((item) => /^(\d+)\s+(.+?):\s*(\d+)$/u.exec(item));
    const bad = declared.length !== chapters.length || declared.some((match, index) =>
      !match || Number(match[1]) !== chapters[index]!.ordinal || match[2] !== chapters[index]!.headingEnglish ||
      Number(match[3]) !== chapters[index]!.steps.length);
    if (bad) diagnostics.add("ERROR", "STEPS_PER_CHAPTER_MISMATCH", "Declared per-chapter Step counts differ from the body.", perChapter.line, "STEPS_PER_CHAPTER");
  }
  const histogram: Record<number, number> = {};
  for (const chapter of chapters) histogram[chapter.steps.length] = (histogram[chapter.steps.length] ?? 0) + 1;
  const distribution = grokTerminalEntry(report, "STEP_COUNT_DISTRIBUTION");
  const histogramEntry = grokTerminalEntry(report, "STEPS_PER_CHAPTER_HISTOGRAM");
  const pairs = distribution
    ? [...distribution.value.matchAll(/(\d+)\s*:\s*(\d+)/gu)].map((match) => [Number(match[1]), Number(match[2])] as const)
    : histogramEntry?.items.map((item) => /^(\d+)\s*:\s*(\d+)$/u.exec(item)).map((match) =>
      match ? [Number(match[1]), Number(match[2])] as const : null).filter((pair) => pair !== null) ?? null;
  const histogramSource = distribution ?? histogramEntry;
  if (pairs && histogramSource) {
    const declared = Object.fromEntries(pairs.map((pair) => [pair![0], pair![1]]));
    const keys = new Set([...Object.keys(declared), ...Object.keys(histogram)]);
    if (pairs.length === 0 || [...keys].some((key) => declared[Number(key)] !== histogram[Number(key)])) {
      diagnostics.add("ERROR", "STEP_HISTOGRAM_MISMATCH", "Declared Step-count histogram differs from the body.", histogramSource.line, histogramSource.key);
    }
  }
  const anomalies = grokTerminalEntry(report, "INPUT_ANOMALIES");
  const anomalyCount = anomalies ? /^(\d+)\b/u.exec(anomalies.value)?.[1] : undefined;
  if (anomalies?.items.length && anomalyCount !== undefined && Number(anomalyCount) !== anomalies.items.length) {
    diagnostics.add("ERROR", "INPUT_ANOMALY_COUNT_MISMATCH", "INPUT_ANOMALIES count differs from its listed records.", anomalies.line, "INPUT_ANOMALIES");
  }
  if (grokTerminalEntry(report, "SEMANTIC_QC_STATUS")?.value === "NOT_INDEPENDENTLY_REVIEWED") {
    diagnostics.add("INFORMATION", "SEMANTIC_QC_NOT_INDEPENDENTLY_REVIEWED", "Generator artifact has no independent semantic review.", grokTerminalEntry(report, "SEMANTIC_QC_STATUS")!.line, "SEMANTIC_QC_STATUS");
  }
  const provisioning = grokTerminalEntry(report, "PROVISIONING_STATUS");
  if (!provisioning || provisioning.value !== "COMPLETED") {
    diagnostics.add("ERROR", "PROVISIONING_NOT_COMPLETED", "PROVISIONING_STATUS must be COMPLETED.", provisioning?.line ?? null, "PROVISIONING_STATUS");
  }
}

function checkChapterStructure(chapters: readonly GrokChapter[], diagnostics: Diagnostics): void {
  const keys = new Set<string>();
  for (const [index, chapter] of chapters.entries()) {
    if (chapter.ordinal !== index + 1) {
      diagnostics.add("ERROR", "CHAPTER_ORDINAL_MISMATCH", `Chapter ordinal ${chapter.ordinal} must be ${index + 1}.`, chapter.headingLine, "CHAPTER");
    }
    const key = `${chapter.englishBookName} ${chapter.chapterNumber}`;
    if (keys.has(key)) diagnostics.add("ERROR", "CHAPTER_DUPLICATE", `Chapter ${key} is repeated.`, chapter.headingLine);
    keys.add(key);
    if (chapter.passage && chapter.headingEnglish !== key) {
      diagnostics.add("ERROR", "HEADING_PASSAGE_MISMATCH", "Chapter heading disagrees with PASSAGE.", chapter.headingLine, "PASSAGE");
    }
    if (chapter.status && chapter.status !== "COMPLETED") {
      diagnostics.add("ERROR", "CHAPTER_STATUS_NOT_COMPLETED", `Chapter status is ${chapter.status}.`, chapter.headingLine, "STATUS");
    }
    if (chapter.passageRange && chapter.passageRange.chapter !== chapter.chapterNumber) {
      diagnostics.add("ERROR", "PASSAGE_CHAPTER_MISMATCH", "PASSAGE chapter numbers disagree.", chapter.headingLine, "PASSAGE");
    }
    if (!chapter.steps.length) diagnostics.add("ERROR", "CHAPTER_WITHOUT_STEPS", "Chapter has no Steps.", chapter.headingLine);
    let expected = 1;
    const labels = new Set<string>();
    for (const step of chapter.steps) {
      if (labels.has(step.label)) diagnostics.add("ERROR", "STEP_LABEL_DUPLICATE", `Step ${step.label} is repeated.`, step.lineStart);
      labels.add(step.label);
      if (step.labelSuffix === "") {
        if (step.stepNumber !== expected) {
          diagnostics.add("ERROR", "STEP_ORDER_MISMATCH", `Step ${step.label} must be S${String(expected).padStart(2, "0")}.`, step.lineStart);
        }
        expected = step.stepNumber + 1;
      } else if (step.stepNumber !== expected - 1) {
        diagnostics.add("ERROR", "STEP_ORDER_MISMATCH", `Suffixed Step ${step.label} must follow its base Step.`, step.lineStart);
      }
    }
    let previousEnd = chapter.passageRange ? chapter.passageRange.startVerse - 1 : null;
    for (const step of chapter.steps) {
      const range = parseRange(step.sourceRange);
      if (!range) {
        if (step.sourceRange) diagnostics.add("ERROR", "SOURCE_RANGE_INVALID", `Step ${step.label} sourceRange is not 'Book C:a-b'.`, step.lineStart, "sourceRange");
        previousEnd = null;
        continue;
      }
      if (chapter.passageRange && (range.bookName !== chapter.passageRange.bookName || range.chapter !== chapter.chapterNumber)) {
        diagnostics.add("ERROR", "SOURCE_RANGE_OUTSIDE_PASSAGE", `Step ${step.label} names another chapter.`, step.lineStart, "sourceRange");
      }
      if (previousEnd !== null && range.startVerse !== previousEnd + 1) {
        diagnostics.add("ERROR", range.startVerse <= previousEnd ? "VERSE_COVERAGE_OVERLAP" : "VERSE_COVERAGE_GAP",
          `Step ${step.label} starts at verse ${range.startVerse}, expected ${previousEnd + 1}.`, step.lineStart, "sourceRange");
      }
      previousEnd = range.endVerse;
    }
    if (previousEnd !== null && chapter.passageRange && previousEnd !== chapter.passageRange.endVerse) {
      diagnostics.add("ERROR", "VERSE_COVERAGE_GAP", `Steps end at verse ${previousEnd}, PASSAGE ends at ${chapter.passageRange.endVerse}.`, chapter.lineEnd);
    }
  }
}

export function parseGrokProvisioningText(text: string, sourceByteLength: number | null = null): GrokParseResult {
  const diagnostics = new Diagnostics();
  const corrections: GrokCorrection[] = [];
  const lines = text.replace(/^\uFEFF/u, "").replace(/\r\n?/gu, "\n").split("\n");
  const headings = lines.flatMap((line, index) => HEADING.test(line) ? [index] : []);
  if (!headings.length) return invalid("CHAPTER_MISSING", "Artifact contains no chapter headings.", sourceByteLength);
  const tailStart = lines.findIndex((line, index) => index > headings[headings.length - 1]! && TAIL_START.test(line.trim()));
  const bodyEnd = tailStart < 0 ? lines.length : tailStart;
  if (tailStart < 0) diagnostics.add("ERROR", "TAIL_MISSING", "Artifact has no final gate report.", null);

  const metadata = parseHeader(lines, headings[0]!, diagnostics, corrections);
  const chapters = headings.map((start, index) =>
    parseChapter(lines, start, headings[index + 1] ?? bodyEnd, diagnostics));
  checkChapterStructure(chapters, diagnostics);
  const terminal = tailStart < 0 ? null : parseTail(lines, tailStart, diagnostics, corrections);
  if (terminal) {
    if (!terminal.endMarkerPresent) diagnostics.add("ERROR", "END_MARKER_MISSING", "END OF GENERATOR ARTIFACT marker is missing.", null);
    crossCheck(chapters, metadata, terminal, diagnostics);
  }
  if (!metadata.project) diagnostics.add("ERROR", "HEADER_FIELD_MISSING", "PROJECT is required.", null, "PROJECT");
  const guide = metadata.guideVersion;
  if (!guide || !/^V0\.5R?$/u.test(guide)) {
    diagnostics.add("ERROR", "GUIDE_VERSION_UNSUPPORTED", `Unsupported GUIDE_VERSION '${guide ?? ""}'.`, null, "GUIDE_VERSION");
  }
  for (const correction of corrections) {
    diagnostics.add("INFORMATION", "CORRECTION_V05R", "V0.5R correction retained as provenance.", correction.line, "CORRECTION_V05R");
  }
  const artifactVersion = guide === "V0.5R" || corrections.length ? "V0.5R" : guide === "V0.5" ? "V0.5" : null;
  return {
    artifactVersion, sourceByteLength, metadata, chapters, terminal, corrections,
    diagnostics: diagnostics.list, valid: !diagnostics.list.some((entry) => entry.severity === "ERROR"),
    stepCount: chapters.reduce((sum, chapter) => sum + chapter.steps.length, 0),
  };
}

export function parseGrokProvisioningBytes(bytes: Uint8Array): GrokParseResult {
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return invalid("UTF8_INVALID", "Artifact is not strict UTF-8.", bytes.byteLength);
  }
  return parseGrokProvisioningText(text, bytes.byteLength);
}
