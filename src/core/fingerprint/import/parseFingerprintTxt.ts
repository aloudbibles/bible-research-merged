import {
  FINGERPRINT_IMPORT_BOOKS,
  fingerprintImportDiagnostic,
  type FingerprintImportBookCode,
  type FingerprintImportDiagnostic,
  type FingerprintImportSourceBytes,
  type FingerprintParsedChapter,
  type FingerprintParsedField,
  type FingerprintParsedSource,
  type FingerprintParsedStep,
} from "./fingerprintImportTypes.js";

const REQUIRED_STEP_FIELDS = [
  "sourceRange",
  "sourceSummary",
  "actorRole",
  "action",
  "target",
  "stateChange",
  "relationToPrevious",
  "BOUNDED_FIDELITY_CHECK",
] as const;
const STEP_FIELD_NAMES = new Set<string>(REQUIRED_STEP_FIELDS);
const FOOTER_FIELD_NAMES = new Set([
  "CHAPTER_FIDELITY_RESULT",
  "VERSE_COVERAGE",
  "RUN_SUMMARY",
  "RUN_FIDELITY_RESULT",
  "AUDIT_RESULT",
]);
const FIELD_ALIASES = new Map<string, string>([
  ["passage", "PASSAGE"],
  ["status", "STATUS"],
  ["summary", "SUMMARY"],
  ["sourcerange", "sourceRange"],
  ["sourcesummary", "sourceSummary"],
  ["actorrole", "actorRole"],
  ["action", "action"],
  ["target", "target"],
  ["statechange", "stateChange"],
  ["relationtoprevious", "relationToPrevious"],
  ["bounded_fidelity_check", "BOUNDED_FIDELITY_CHECK"],
  ["chapter_fidelity_result", "CHAPTER_FIDELITY_RESULT"],
  ["verse_coverage", "VERSE_COVERAGE"],
  ["run_summary", "RUN_SUMMARY"],
  ["run_fidelity_result", "RUN_FIDELITY_RESULT"],
  ["audit_result", "AUDIT_RESULT"],
]);
const DECORATIVE_LINE = /^[\s=*_~—–-]+$/u;
const FOOTER_HEADING = /^(?:RUN SUMMARY(?:\s*\/.*)?|GENERATOR FOOTER(?:\s*\(.*)?|END OF GENERATOR ARTIFACT|FINAL QC AUDIT TRAIL|AUDIT(?: BLOCK)?|END OF (?:RUN|ARTIFACT)|FINAL QC)$/iu;
const CHAPTER_RUN_SUMMARY = /^CHAPTER\s+\d+\s*[-–—]\s+.+:\s+\d+\s+steps?\s*\|/iu;
const HTML_BREAK_MARKER = "\uE000";

interface MutableStep {
  label: string;
  startLine: number;
  endLine: number;
  fields: FingerprintParsedField[];
  requiredFields: Map<string, FingerprintParsedField>;
  unrecognizedFields: FingerprintParsedField[];
}

interface MutableChapter {
  bookCode: FingerprintImportBookCode | null;
  chapter: number | null;
  startLine: number;
  endLine: number;
  passageField: FingerprintParsedField | null;
  statusField: FingerprintParsedField | null;
  summaryField: FingerprintParsedField | null;
  fields: FingerprintParsedField[];
  steps: FingerprintParsedStep[];
  currentStep: MutableStep | null;
  unrecognizedFields: FingerprintParsedField[];
  footerFields: FingerprintParsedField[];
}

interface ParsedPassage {
  readonly bookCode: FingerprintImportBookCode;
  readonly chapter: number;
}

function decodeUtf8(bytes: Uint8Array): string {
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

function parsedPassage(value: string): ParsedPassage | null {
  const first = value.split("/")[0]!.trim();
  for (const book of FINGERPRINT_IMPORT_BOOKS) {
    const aliases = [book.englishName, book.chineseName];
    for (const alias of aliases) {
      const separator = alias.charCodeAt(0) > 255 ? "\\s*" : "\\s+";
      const match = new RegExp(`^${alias}\\s*${separator}(\\d+)(?:\\s|$)`, "iu").exec(first);
      if (!match) continue;
      const chapter = Number(match[1]);
      if (Number.isSafeInteger(chapter) && chapter > 0 && chapter <= book.chapterCount) {
        return Object.freeze({ bookCode: book.bookCode, chapter });
      }
    }
  }
  return null;
}

function fieldLine(line: string): {
  readonly rawFieldName: string;
  readonly normalizedFieldName: string;
  readonly rawValue: string;
  readonly normalizedValue: string;
} | null {
  const trimmed = line.trimStart().trimEnd();
  const markdown = /^\*\*([^*]+?):\*\*\s*(.*)$/u.exec(trimmed);
  const plain = /^([A-Za-z][A-Za-z0-9_\\ ]*?):\s*(.*)$/u.exec(trimmed);
  const match = markdown ?? plain;
  if (!match) return null;
  const rawFieldName = match[1]!.trim();
  const unescaped = rawFieldName.replace(/\\_/gu, "_").replace(/\s+/gu, " ");
  const key = unescaped.replace(/[\s_]/gu, "").toLowerCase();
  const normalizedFieldName = FIELD_ALIASES.get(key) ??
    FIELD_ALIASES.get(unescaped.toLowerCase()) ??
    unescaped;
  return Object.freeze({
    rawFieldName,
    normalizedFieldName,
    rawValue: match[2]!,
    normalizedValue: match[2]!.trim(),
  });
}

function newField(
  parsed: ReturnType<typeof fieldLine> & {},
  file: string,
  line: number,
): FingerprintParsedField {
  return Object.freeze({
    sourceFile: file,
    line,
    rawFieldName: parsed.rawFieldName,
    normalizedFieldName: parsed.normalizedFieldName,
    rawValue: parsed.rawValue.replaceAll(HTML_BREAK_MARKER, "<br>"),
    normalizedValue: parsed.normalizedValue.replaceAll(HTML_BREAK_MARKER, "\n"),
  });
}

function stepLabel(line: string): string | null {
  const normalized = line.trim().replace(/^\*+|\*+$/gu, "").trim();
  const match = /^(?:STEP\s+)?(S[^\s:]*)\s*$/iu.exec(normalized);
  return match?.[1]?.toUpperCase() ?? null;
}

function chapterHeader(line: string): { readonly identity: ParsedPassage; readonly globalNumber: number } | null {
  const normalized = line.trim().replace(/^#{1,6}\s*/u, "").replace(/^\*\*|\*\*$/gu, "").trim();
  const match = /^CHAPTER\s+(\d+)\s*[-–—]\s*(.+)$/iu.exec(normalized);
  if (!match) return null;
  const identity = parsedPassage(match[2]!.split("|")[0]!.trim());
  if (!identity) return null;
  return Object.freeze({ identity, globalNumber: Number(match[1]) });
}

function expectedGlobalChapter(identity: ParsedPassage): number {
  const bookIndex = FINGERPRINT_IMPORT_BOOKS.findIndex((book) => book.bookCode === identity.bookCode);
  const chapterOffset = FINGERPRINT_IMPORT_BOOKS
    .slice(0, bookIndex)
    .reduce((sum, book) => sum + book.chapterCount, 0);
  return chapterOffset + identity.chapter;
}

function freezeStep(step: MutableStep, file: string, sourceId: string): FingerprintParsedStep {
  return Object.freeze({
    label: step.label,
    sourceFile: file,
    sourceId,
    startLine: step.startLine,
    endLine: step.endLine,
    fields: Object.freeze([...step.fields]),
    requiredFields: Object.freeze(Object.fromEntries(step.requiredFields)),
    unrecognizedFields: Object.freeze([...step.unrecognizedFields]),
  });
}

export function parseFingerprintTxt(
  input: FingerprintImportSourceBytes & { readonly bytes: Uint8Array },
): FingerprintParsedSource {
  const diagnostics: FingerprintImportDiagnostic[] = [];
  const chapters: FingerprintParsedChapter[] = [];
  let text: string;
  try {
    text = decodeUtf8(input.bytes);
  } catch {
    return Object.freeze({
      sourceId: input.sourceId,
      file: input.path,
      sha256: "",
      byteLength: input.bytes.byteLength,
      chapters: Object.freeze([]),
      diagnostics: Object.freeze([
        fingerprintImportDiagnostic(
          "UNSUPPORTED_ENCODING",
          "ERROR",
          "Source bytes are not valid UTF-8.",
          { sourceId: input.sourceId, file: input.path, expectedRule: "Decode strictly as UTF-8, optionally with a UTF-8 BOM." },
        ),
      ]),
    });
  }

  const lines = text
    .replace(/<br\s*\/?>/giu, HTML_BREAK_MARKER)
    .replace(/\r\n?/gu, "\n")
    .split("\n");
  let chapter: MutableChapter | null = null;
  let sawChapter = false;
  let inFooter = false;

  const finishStep = (): void => {
    const activeChapter = chapter;
    const current = activeChapter?.currentStep;
    if (!activeChapter || !current) return;
    for (const required of REQUIRED_STEP_FIELDS) {
      const field = current.requiredFields.get(required);
      if (!field || !/\S/u.test(field.normalizedValue)) {
        diagnostics.push(fingerprintImportDiagnostic(
          "REQUIRED_FIELD_MISSING",
          "ERROR",
          `Step ${current.label} is missing required field ${required}.`,
          {
            sourceId: input.sourceId,
            file: input.path,
            line: current.startLine,
            bookCode: activeChapter.bookCode,
            chapter: activeChapter.chapter,
            stepLabel: current.label,
            field: required,
            expectedRule: "Every Step contains each required field exactly once with a non-empty value.",
          },
        ));
      }
    }
    current.endLine = Math.max(current.endLine, current.startLine);
    activeChapter.steps.push(freezeStep(current, input.path, input.sourceId));
    activeChapter.currentStep = null;
  };

  const finishChapter = (endLine: number): void => {
    const activeChapter = chapter;
    if (!activeChapter) return;
    finishStep();
    activeChapter.endLine = Math.max(activeChapter.endLine, endLine);
    for (const [fieldName, fieldValue] of [
      ["PASSAGE", activeChapter.passageField],
      ["STATUS", activeChapter.statusField],
      ["SUMMARY", activeChapter.summaryField],
    ] as const) {
      if (!fieldValue) {
        diagnostics.push(fingerprintImportDiagnostic(
          "CHAPTER_FIELD_MISSING",
          "ERROR",
          `Chapter is missing required field ${fieldName}.`,
          {
            sourceId: input.sourceId,
            file: input.path,
            line: activeChapter.startLine,
            bookCode: activeChapter.bookCode,
            chapter: activeChapter.chapter,
            field: fieldName,
            expectedRule: "Every selected chapter has PASSAGE, STATUS and SUMMARY exactly once.",
          },
        ));
      }
    }
    if (activeChapter.summaryField && !/\S/u.test(activeChapter.summaryField.normalizedValue)) {
      diagnostics.push(fingerprintImportDiagnostic(
        "CHAPTER_SUMMARY_EMPTY",
        "ERROR",
        "Chapter SUMMARY must contain non-empty text.",
        {
          sourceId: input.sourceId,
          file: input.path,
          line: activeChapter.summaryField.line,
          bookCode: activeChapter.bookCode,
          chapter: activeChapter.chapter,
          field: "SUMMARY",
          expectedRule: "Chapter SUMMARY is a trimmed non-empty string.",
        },
      ));
    }
    if (activeChapter.statusField && activeChapter.statusField.normalizedValue !== "COMPLETED") {
      diagnostics.push(fingerprintImportDiagnostic(
        "STATUS_NOT_COMPLETED",
        "ERROR",
        "Only COMPLETED chapters may enter the prepared batch.",
        {
          sourceId: input.sourceId,
          file: input.path,
          line: activeChapter.statusField.line,
          bookCode: activeChapter.bookCode,
          chapter: activeChapter.chapter,
          field: "STATUS",
          actualValue: activeChapter.statusField.normalizedValue,
          expectedRule: "STATUS must be exactly COMPLETED.",
        },
      ));
    }
    if (activeChapter.steps.length === 0) {
      diagnostics.push(fingerprintImportDiagnostic(
        "CHAPTER_STEPS_MISSING",
        "ERROR",
        "Chapter must contain at least one Step.",
        {
          sourceId: input.sourceId,
          file: input.path,
          line: activeChapter.startLine,
          bookCode: activeChapter.bookCode,
          chapter: activeChapter.chapter,
          expectedRule: "Every selected chapter has one or more Steps.",
        },
      ));
    }
    const labels = new Set<string>();
    activeChapter.steps.forEach((step, index) => {
      const expected = `S${String(index + 1).padStart(2, "0")}`;
      if (labels.has(step.label) || step.label !== expected) {
        diagnostics.push(fingerprintImportDiagnostic(
          "STEP_SEQUENCE_INVALID",
          "ERROR",
          `Expected Step ${expected}; found ${step.label}.`,
          {
            sourceId: input.sourceId,
            file: input.path,
            line: step.startLine,
            bookCode: activeChapter.bookCode,
            chapter: activeChapter.chapter,
            stepLabel: step.label,
            actualValue: step.label,
            expectedRule: "Step labels are unique and contiguous from S01 in source order.",
          },
        ));
      }
      labels.add(step.label);
    });
    chapters.push(Object.freeze({
      bookCode: activeChapter.bookCode,
      chapter: activeChapter.chapter,
      sourceFile: input.path,
      sourceId: input.sourceId,
      startLine: activeChapter.startLine,
      endLine: activeChapter.endLine,
      passageField: activeChapter.passageField,
      statusField: activeChapter.statusField,
      summaryField: activeChapter.summaryField,
      fields: Object.freeze([...activeChapter.fields]),
      steps: Object.freeze([...activeChapter.steps]),
      unrecognizedFields: Object.freeze([...activeChapter.unrecognizedFields]),
      footerFields: Object.freeze([...activeChapter.footerFields]),
    }));
    chapter = null;
  };

  const startChapter = (
    lineNumber: number,
    identity: ParsedPassage | null,
  ): void => {
    finishChapter(lineNumber - 1);
    chapter = {
      bookCode: identity?.bookCode ?? null,
      chapter: identity?.chapter ?? null,
      startLine: lineNumber,
      endLine: lineNumber,
      passageField: null,
      statusField: null,
      summaryField: null,
      fields: [],
      steps: [],
      currentStep: null,
      unrecognizedFields: [],
      footerFields: [],
    };
    sawChapter = true;
    inFooter = false;
  };

  const addChapterField = (field: FingerprintParsedField): void => {
    const activeChapter = chapter;
    if (!activeChapter) return;
    const name = field.normalizedFieldName;
    if (name === "PASSAGE" || name === "STATUS" || name === "SUMMARY") {
      const property = name === "PASSAGE" ? "passageField" : name === "STATUS" ? "statusField" : "summaryField";
      const previous = activeChapter[property];
      if (previous) {
        diagnostics.push(fingerprintImportDiagnostic(
          "CHAPTER_FIELD_DUPLICATE",
          "ERROR",
          `Chapter field ${name} occurs more than once.`,
          {
            sourceId: input.sourceId,
            file: input.path,
            line: field.line,
            bookCode: activeChapter.bookCode,
            chapter: activeChapter.chapter,
            field: name,
            actualValue: field.normalizedValue,
            expectedRule: "Each required chapter field appears exactly once.",
          },
        ));
        return;
      }
      activeChapter[property] = field;
      if (name === "PASSAGE") {
        const identity = parsedPassage(field.normalizedValue);
        if (!identity) {
          diagnostics.push(fingerprintImportDiagnostic(
            "CHAPTER_PASSAGE_INVALID",
            "ERROR",
            "PASSAGE does not identify a supported canonical book and chapter.",
            {
              sourceId: input.sourceId,
              file: input.path,
              line: field.line,
              field: name,
              actualValue: field.normalizedValue,
              expectedRule: "Use Genesis, Exodus, Leviticus or their specified Chinese book labels and a positive chapter number.",
            },
          ));
        } else if (activeChapter.bookCode && (
          activeChapter.bookCode !== identity.bookCode || activeChapter.chapter !== identity.chapter
        )) {
          diagnostics.push(fingerprintImportDiagnostic(
            "CHAPTER_IDENTITY_MISMATCH",
            "ERROR",
            "PASSAGE does not match the explicit chapter header.",
            {
              sourceId: input.sourceId,
              file: input.path,
              line: field.line,
              bookCode: activeChapter.bookCode,
              chapter: activeChapter.chapter,
              field: name,
              actualValue: field.normalizedValue,
              expectedRule: "CHAPTER header and PASSAGE field identify the same canonical chapter.",
            },
          ));
        } else {
          activeChapter.bookCode = identity.bookCode;
          activeChapter.chapter = identity.chapter;
        }
      }
      return;
    }
    activeChapter.unrecognizedFields.push(field);
    diagnostics.push(fingerprintImportDiagnostic(
      "UNKNOWN_FIELD",
      "WARNING",
      `Unknown chapter field ${field.rawFieldName} was preserved.`,
      {
        sourceId: input.sourceId,
        file: input.path,
        line: field.line,
        bookCode: activeChapter.bookCode,
        chapter: activeChapter.chapter,
        field: field.normalizedFieldName,
        actualValue: field.normalizedValue,
        expectedRule: "Unknown fields are retained and reported; they are not discarded.",
      },
    ));
  };

  const activeChapterState = (): MutableChapter | null => chapter;
  for (let index = 0; index < lines.length; index += 1) {
    const lineNumber = index + 1;
    const line = lines[index]!.trimEnd();
    const trimmed = line.trim();
    const currentChapter = activeChapterState();
    if (!trimmed || DECORATIVE_LINE.test(trimmed)) {
      if (currentChapter) currentChapter.endLine = lineNumber;
      continue;
    }
    if (FOOTER_HEADING.test(trimmed)) {
      finishStep();
      inFooter = true;
      if (currentChapter) currentChapter.endLine = lineNumber;
      continue;
    }
    if (CHAPTER_RUN_SUMMARY.test(trimmed)) {
      inFooter = true;
      diagnostics.push(fingerprintImportDiagnostic(
        "CHAPTER_RUN_SUMMARY",
        "INFO",
        "Recognized chapter-level run summary metadata; canonical chapter content is parsed from the following chapter block.",
        {
          sourceId: input.sourceId,
          file: input.path,
          line: lineNumber,
          actualValue: trimmed,
          expectedRule: "Run-summary text does not replace chapter headers, Steps or sourceRange validation.",
        },
      ));
      continue;
    }
    const header = chapterHeader(trimmed);
    if (header) {
      startChapter(lineNumber, header.identity);
      if (header.globalNumber !== expectedGlobalChapter(header.identity)) {
        diagnostics.push(fingerprintImportDiagnostic(
          "CHAPTER_HEADER_NUMBER_MISMATCH",
          "ERROR",
          "Global CHAPTER number does not match its canonical book and chapter.",
          {
            sourceId: input.sourceId,
            file: input.path,
            line: lineNumber,
            bookCode: header.identity.bookCode,
            chapter: header.identity.chapter,
            field: "CHAPTER",
            actualValue: String(header.globalNumber),
            expectedRule: "Global CHAPTER number is retained for audit and must agree with canonical Scripture order.",
          },
        ));
      }
      continue;
    }
    const label = stepLabel(trimmed);
    if (label) {
      if (!currentChapter) {
        diagnostics.push(fingerprintImportDiagnostic(
          "STEP_OUTSIDE_CHAPTER",
          "ERROR",
          `Step ${label} appears outside a chapter.`,
          {
            sourceId: input.sourceId,
            file: input.path,
            line: lineNumber,
            stepLabel: label,
            expectedRule: "Every Step belongs to an explicit selected chapter.",
          },
        ));
        continue;
      }
      finishStep();
      currentChapter.currentStep = {
        label,
        startLine: lineNumber,
        endLine: lineNumber,
        fields: [],
        requiredFields: new Map(),
        unrecognizedFields: [],
      };
      currentChapter.endLine = lineNumber;
      inFooter = false;
      if (!/^S\d{2,}$/u.test(label)) {
        diagnostics.push(fingerprintImportDiagnostic(
          "STEP_SEQUENCE_INVALID",
          "ERROR",
          `Step label ${label} must use S followed by at least two digits.`,
          {
            sourceId: input.sourceId,
            file: input.path,
            line: lineNumber,
            bookCode: currentChapter.bookCode,
            chapter: currentChapter.chapter,
            stepLabel: label,
            actualValue: label,
            expectedRule: "Step labels use S01, S02, and contiguous numeric suffixes.",
          },
        ));
      }
      continue;
    }
    const parsedField = fieldLine(trimmed);
    if (parsedField) {
      const field = newField(parsedField, input.path, lineNumber);
      if (/<\/?[A-Za-z][^>]*>/u.test(field.normalizedValue)) {
        diagnostics.push(fingerprintImportDiagnostic(
          "UNSUPPORTED_HTML_TAG",
          "ERROR",
          "Unsupported HTML markup was found in a field value.",
          {
            sourceId: input.sourceId,
            file: input.path,
            line: lineNumber,
            bookCode: currentChapter?.bookCode ?? null,
            chapter: currentChapter?.chapter ?? null,
            field: field.normalizedFieldName,
            actualValue: field.normalizedValue,
            expectedRule: "Only <br> line-break markup is accepted and normalized.",
          },
        ));
      }
      if (
        parsedField.normalizedFieldName === "PASSAGE" &&
        currentChapter &&
        !currentChapter.currentStep &&
        inFooter
      ) {
        startChapter(lineNumber, parsedPassage(parsedField.normalizedValue));
        addChapterField(field);
        continue;
      }
      if (!currentChapter) {
        if (parsedField.normalizedFieldName === "PASSAGE") {
          startChapter(lineNumber, parsedPassage(parsedField.normalizedValue));
          addChapterField(field);
          continue;
        }
        if (sawChapter) {
          diagnostics.push(fingerprintImportDiagnostic(
            "FIELD_OUTSIDE_CHAPTER",
            "ERROR",
            `Field ${field.rawFieldName} appears outside a chapter.`,
            {
              sourceId: input.sourceId,
              file: input.path,
              line: lineNumber,
              field: field.normalizedFieldName,
              actualValue: field.normalizedValue,
              expectedRule: "Chapter and Step fields must occur within an explicit chapter.",
            },
          ));
        }
        continue;
      }
      currentChapter.endLine = lineNumber;
      currentChapter.fields.push(field);
      if (FOOTER_FIELD_NAMES.has(field.normalizedFieldName)) {
        finishStep();
        currentChapter.footerFields.push(field);
        inFooter = true;
        continue;
      }
      if (inFooter) {
        currentChapter.footerFields.push(field);
        continue;
      }
      if (currentChapter.currentStep) {
        currentChapter.currentStep.endLine = lineNumber;
        currentChapter.currentStep.fields.push(field);
        if (STEP_FIELD_NAMES.has(field.normalizedFieldName)) {
          if (currentChapter.currentStep.requiredFields.has(field.normalizedFieldName)) {
            diagnostics.push(fingerprintImportDiagnostic(
              "REQUIRED_FIELD_DUPLICATE",
              "ERROR",
              `Required Step field ${field.normalizedFieldName} occurs more than once.`,
              {
                sourceId: input.sourceId,
                file: input.path,
                line: lineNumber,
                bookCode: currentChapter.bookCode,
                chapter: currentChapter.chapter,
                stepLabel: currentChapter.currentStep.label,
                field: field.normalizedFieldName,
                actualValue: field.normalizedValue,
                expectedRule: "Every required Step field appears exactly once; the first value is retained for diagnostics.",
              },
            ));
          } else {
            currentChapter.currentStep.requiredFields.set(field.normalizedFieldName, field);
          }
        } else {
          currentChapter.currentStep.unrecognizedFields.push(field);
          diagnostics.push(fingerprintImportDiagnostic(
            "UNKNOWN_FIELD",
            "WARNING",
            `Unknown Step field ${field.rawFieldName} was preserved.`,
            {
              sourceId: input.sourceId,
              file: input.path,
              line: lineNumber,
              bookCode: currentChapter.bookCode,
              chapter: currentChapter.chapter,
              stepLabel: currentChapter.currentStep.label,
              field: field.normalizedFieldName,
              actualValue: field.normalizedValue,
              expectedRule: "Unknown fields are retained under extension.unrecognizedFields.",
            },
          ));
        }
        continue;
      }
      addChapterField(field);
      continue;
    }
    if (sawChapter && currentChapter && !inFooter) {
      diagnostics.push(fingerprintImportDiagnostic(
        "PARSER_LINE_UNRECOGNIZED",
        "ERROR",
        "Unrecognized line could not be assigned to a chapter field, Step or footer.",
        {
          sourceId: input.sourceId,
          file: input.path,
          line: lineNumber,
          bookCode: currentChapter.bookCode,
          chapter: currentChapter.chapter,
          stepLabel: currentChapter.currentStep?.label ?? null,
          actualValue: trimmed,
          expectedRule: "Only recognized headers, fields, Step labels, blank lines, separators and footer lines are accepted.",
        },
      ));
    }
  }
  finishChapter(lines.length);

  return Object.freeze({
    sourceId: input.sourceId,
    file: input.path,
    sha256: "",
    byteLength: input.bytes.byteLength,
    chapters: Object.freeze(chapters),
    diagnostics: Object.freeze(diagnostics),
  });
}

export function requiredStepFieldNames(): readonly string[] {
  return REQUIRED_STEP_FIELDS;
}
