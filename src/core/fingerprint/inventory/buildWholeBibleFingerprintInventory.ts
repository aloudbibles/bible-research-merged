import { CANONICAL_BOOKS, TOTAL_CHAPTERS } from "../../scripture/standardBookStructure.js";
import { parseFingerprintTxt } from "../import/parseFingerprintTxt.js";
import { FINGERPRINT_IMPORT_BOOKS } from "../import/fingerprintImportTypes.js";
import {
  readSourceSelectionManifest, sourceSelectionForChapter,
} from "../import/sourceSelectionManifest.js";
import {
  DEFAULT_WORK_CODE, INVENTORY_PROJECTS, INVENTORY_VERSION,
  compareInventoryText, inventoryDiagnostic,
  type FormatFamily, type InventoryArtifact, type InventoryBuildInput,
  type InventoryChapter, type InventoryDiagnostic, type WholeBibleFingerprintInventory,
} from "./fingerprintInventoryTypes.js";

function passageIdentity(value: string): {
  bookCode: string; chapter: number; canonicalOrder: number;
} | null {
  const match = /^(.*?)\s+(\d+)(?:\s*\([^)]*\))?(?:\s*\/.*)?$/u.exec(value.trim());
  if (!match) return null;
  const name = match[1]!;
  const book = CANONICAL_BOOKS.find((entry) =>
    entry.title.toLowerCase() === name.toLowerCase() || entry.osisId === name ||
    (entry.osisId === "Song" && name === "Song of Songs"),
  );
  return {
    bookCode: book?.osisId ?? name,
    chapter: Number(match[2]),
    canonicalOrder: book?.bookNumber ?? 0,
  };
}

function filenamePassage(token: string): string | null {
  const match = /^([A-Z0-9]+?)(\d{3})$/u.exec(token);
  if (!match) return null;
  const aliases: Readonly<Record<string, string>> = {
    EXO: "Exod", DEU: "Deut", JOS: "Josh", EST: "Esth", SNG: "Song", MAT: "Matt",
  };
  const code = aliases[match[1]!] ??
    CANONICAL_BOOKS.find((book) => book.osisId.toUpperCase() === match[1])?.osisId;
  return code ? `${code}.${Number(match[2])}` : null;
}

function inventoryDeclarations(
  lines: readonly string[], field: "WORK_CODE" | "STATUS",
): { line: number; value: string | null }[] {
  const name = field === "WORK_CODE" ? String.raw`WORK(?:\\_|_|[ \t]+)?CODE` : "STATUS";
  const attempted = new RegExp(`^${name}(?=$|[^A-Za-z0-9_])`, "iu");
  const plain = new RegExp(`^${name}[ \\t]*:[ \\t]*(.*)$`, "iu");
  const emphasized = new RegExp(`^(\\*{1,2}|_{1,2})${name}(?:[ \\t]*:\\1|\\1[ \\t]*:)[ \\t]*(.*)$`, "iu");
  return lines.flatMap((line, index) => {
    const trimmed = line.trim();
    if (!attempted.test(trimmed.replace(/^[*_]+/u, ""))) return [];
    const value = (plain.exec(trimmed)?.[1] ?? emphasized.exec(trimmed)?.[2])?.trim();
    return [{ line: index + 1, value: value || null }];
  });
}

export async function buildWholeBibleFingerprintInventory(
  input: InventoryBuildInput,
): Promise<WholeBibleFingerprintInventory> {
  const diagnostics: InventoryDiagnostic[] = [];
  const artifacts: InventoryArtifact[] = [];
  const chapters: InventoryChapter[] = [];
  const invalidStatusChapterKeys = new Set<string>();
  const manifests: { projectId: string; sha256: string; byteLength: number }[] = [];
  const projectsFound: string[] = [];
  if (
    CANONICAL_BOOKS.length !== 66 || TOTAL_CHAPTERS !== 1189 ||
    new Set(CANONICAL_BOOKS.map((book) => book.osisId)).size !== 66 ||
    CANONICAL_BOOKS.some((book, index) =>
      book.bookNumber !== index + 1 || !Number.isSafeInteger(book.chapterCount) ||
      book.chapterCount < 1 || book.chaptersOffset !==
        CANONICAL_BOOKS.slice(0, index).reduce((sum, entry) => sum + entry.chapterCount, 0),
    ) ||
    FINGERPRINT_IMPORT_BOOKS.some((book) => !CANONICAL_BOOKS.some((entry) =>
      entry.osisId === book.bookCode && entry.title === book.englishName &&
      entry.chapterCount === book.chapterCount,
    ))
  ) throw new Error("INVENTORY_SPEC_CONTRACT_CONFLICT: canonical catalog is inconsistent.");

  const hash = async (bytes: Uint8Array): Promise<string> => {
    const value = await input.sha256(bytes);
    if (!/^[0-9a-f]{64}$/u.test(value)) throw new Error("Inventory SHA-256 provider returned an invalid digest.");
    return value;
  };
  for (const projectId of INVENTORY_PROJECTS) {
    const matches = input.projects.filter((project) => project.projectId === projectId);
    if (matches.length > 1) throw new Error(`Duplicate project input: ${projectId}.`);
    const project = matches[0];
    const context = { projectId };
    if (!project?.exists) {
      diagnostics.push(inventoryDiagnostic("MISSING_PROJECT", "Expected project directory is absent.", context));
      continue;
    }
    projectsFound.push(projectId);
    if (!project.artifactsDirectoryExists) {
      diagnostics.push(inventoryDiagnostic("MISSING_ARTIFACT_DIRECTORY", "Project artifacts directory is absent.", context));
    }
    const files = [...project.artifacts].sort((a, b) => compareInventoryText(a.fileName, b.fileName));
    if (files.some((file, index) =>
      !/^[^\\/:]+\.txt$/iu.test(file.fileName) ||
      files.slice(0, index).some((prior) => prior.fileName.toLowerCase() === file.fileName.toLowerCase()),
    )) throw new Error(`Inventory input must contain distinct top-level TXT file names: ${projectId}.`);
    let manifest = null;
    if (projectId === INVENTORY_PROJECTS[0]) {
      if (!project.manifestBytes) {
        diagnostics.push(inventoryDiagnostic("SOURCE_SELECTION_MANIFEST_MISSING", "FP01 source-selection manifest is absent.", context));
      } else {
        manifests.push({ projectId, sha256: await hash(project.manifestBytes), byteLength: project.manifestBytes.byteLength });
        const result = readSourceSelectionManifest(project.manifestBytes);
        manifest = result.manifest;
        for (const diagnostic of result.diagnostics) {
          diagnostics.push(inventoryDiagnostic("SOURCE_SELECTION_MANIFEST_INVALID", diagnostic.message, {
            ...context, file: diagnostic.file, line: diagnostic.line,
          }));
        }
        for (const source of manifest?.sources ?? []) {
          if (!/^artifacts\/[^\\/:]+\.txt$/iu.test(source.path)) {
            diagnostics.push(inventoryDiagnostic("SOURCE_SELECTION_MANIFEST_INVALID", "Selected source is outside top-level artifacts scope.", {
              ...context, file: source.path,
            }));
            manifest = null;
            break;
          }
          if (!files.some((file) => `artifacts/${file.fileName}` === source.path)) {
            diagnostics.push(inventoryDiagnostic("SELECTED_SOURCE_MISSING", "Manifest-selected source was not discovered in artifacts.", {
              ...context, file: source.path,
            }));
          }
        }
      }
    } else if (files.length !== 1) {
      diagnostics.push(inventoryDiagnostic(
        files.length === 0 ? "MISSING_PROJECT_ARTIFACT" : "AMBIGUOUS_PROJECT_ARTIFACT_SELECTION",
        "FP02-FP06 require exactly one top-level TXT artifact.", context,
      ));
    }
    const selection = manifest ? sourceSelectionForChapter(manifest) : null;
    for (const file of files) {
      const relativePath = `${projectId}/artifacts/${file.fileName}`;
      const fileContext = { projectId, file: relativePath };
      const sha256 = await hash(file.bytes);
      const source = manifest?.sources.find((entry) => entry.path === `artifacts/${file.fileName}`);
      const selected = projectId === INVENTORY_PROJECTS[0] ? source !== undefined : files.length === 1;
      if (source && sha256 !== source.sha256) {
        diagnostics.push(inventoryDiagnostic("SOURCE_HASH_MISMATCH", "Selected raw source bytes do not match the manifest hash.", fileContext));
      }
      let text: string;
      try {
        text = new TextDecoder("utf-8", { fatal: true }).decode(file.bytes);
      } catch {
        diagnostics.push(inventoryDiagnostic("PASSAGE_PARSE_FAILURE", "Artifact is not strict UTF-8.", fileContext,
          selected ? "ERROR" : "WARNING"));
        text = "";
      }
      const lines = text.replace(/\r\n?/gu, "\n").split("\n");
      const formatFamily: FormatFamily = /(?:GUIDE_VERSION|GUIDE):[^\n]*V0\.5/iu.test(text)
        ? "V05" : projectId === INVENTORY_PROJECTS[0] ? "FP01_LEGACY" : "UNKNOWN";
      const starts: number[] = [];
      const footerStart = lines.findIndex((line) =>
        /^(?:(?:BATCH )?RUN SUMMARY(?:\s*\/.*)?|GENERATOR FOOTER(?:\s*\(.*)?|FINAL (?:MECHANICAL )?GATE(?:\s*\(.*)?|FINAL QC AUDIT TRAIL|END OF (?:GENERATOR ARTIFACT|BATCH CHECKPOINT|RUN|ARTIFACT)|RUN_SUMMARY:)/iu.test(line.trim()),
      );
      lines.forEach((line, index) => {
        if ((footerStart < 0 || index < footerStart) && /^\s*(?:\*\*)?PASSAGE:\s*(?:\*\*)?/iu.test(line)) starts.push(index);
      });
      const workDeclarations = inventoryDeclarations(lines, "WORK_CODE");
      const headerDeclarations = workDeclarations.filter((entry) => entry.line <= (starts[0] ?? lines.length));
      for (const declaration of headerDeclarations) {
        if (declaration.value === null) diagnostics.push(inventoryDiagnostic(
          "WORK_CODE_DECLARATION_INVALID", "Artifact WorkCode declaration must have valid field syntax and a non-empty value.",
          { ...fileContext, line: declaration.line },
        ));
      }
      if (selected) {
        for (const declaration of workDeclarations.filter((entry) => entry.line > (starts[0] ?? lines.length))) {
          diagnostics.push(inventoryDiagnostic(
            "WORK_CODE_DECLARATION_MISPLACED", "Artifact WorkCode declarations must precede the first PASSAGE.",
            { ...fileContext, line: declaration.line },
          ));
        }
      }
      const declaredValues = headerDeclarations.flatMap((entry) => entry.value === null ? [] : [entry.value]);
      const explicitWork = declaredValues[0] ?? (headerDeclarations.length > 0 ? "" : undefined);
      const manifestWork = source ? manifest?.scriptureWitness.workCode : undefined;
      const workCode = manifestWork ?? explicitWork ?? DEFAULT_WORK_CODE;
      const workCodeSource = manifestWork !== undefined ? "MANIFEST" : explicitWork !== undefined ? "ARTIFACT" : "DEFAULT";
      if (
        new Set(declaredValues).size > 1 ||
        (manifestWork !== undefined && declaredValues.some((value) => value !== manifestWork))
      ) diagnostics.push(inventoryDiagnostic("WORK_CODE_CONFLICT", "Explicit WorkCode declarations disagree.", fileContext));
      else if (headerDeclarations.length > 1) {
        diagnostics.push(inventoryDiagnostic("WORK_CODE_DECLARATION_DUPLICATE", "Artifact WorkCode must be declared at most once.", fileContext));
      }
      if (selected && (workCode !== DEFAULT_WORK_CODE || declaredValues.some((value) => value !== DEFAULT_WORK_CODE))) {
        diagnostics.push(inventoryDiagnostic("NON_CUVS_SELECTED_ARTIFACT", "Selected inventory permits only CUVS.", fileContext));
      }
      if (selected && starts.length === 0) {
        diagnostics.push(inventoryDiagnostic("PASSAGE_PARSE_FAILURE", "Selected artifact has no body PASSAGE blocks.", fileContext));
      }
      const observed: { label: string; steps: number }[] = [];
      const selectedKeys = new Set<string>();
      starts.forEach((start, index) => {
        const block = lines.slice(start, starts[index + 1] ?? (footerStart < 0 ? lines.length : footerStart));
        // Reuse the frozen parser's field/Step and normalized line view, not its FP01-only identity/QC policy.
        const parsed = parseFingerprintTxt({
          sourceId: relativePath, path: relativePath,
          bytes: new TextEncoder().encode(block.join("\n")),
        });
        const chapter = parsed.chapters[0];
        const passage = chapter?.passageField;
        const legacyBook = chapter?.bookCode;
        const identity = passage ? passageIdentity(passage.normalizedValue) ?? (
          legacyBook && chapter?.chapter !== null && chapter?.chapter !== undefined
          ? { bookCode: legacyBook, chapter: chapter.chapter,
            canonicalOrder: CANONICAL_BOOKS.find((book) => book.osisId === legacyBook)!.bookNumber }
          : null
        ) : null;
        if (!chapter || !passage || !identity) {
          diagnostics.push(inventoryDiagnostic("PASSAGE_PARSE_FAILURE", "PASSAGE does not identify a single chapter.", {
            ...fileContext, line: start + 1,
          }, selected ? "ERROR" : "WARNING"));
          return;
        }
        const label = `${identity.bookCode}.${identity.chapter}`;
        observed.push({ label, steps: chapter.steps.length });
        const include = selected && (!selection || selection.get(label)?.path === source?.path);
        if (!include) return;
        selectedKeys.add(label);
        const passageKey = `${workCode}:${identity.bookCode}:${identity.chapter}`;
        const chapterContext = { ...fileContext, line: start + 1, passageKey };
        const book = CANONICAL_BOOKS.find((entry) => entry.osisId === identity.bookCode);
        if (!book) diagnostics.push(inventoryDiagnostic("UNKNOWN_BOOK_CODE", "PASSAGE book is outside the canonical catalog.", chapterContext));
        else if (
          !Number.isSafeInteger(identity.chapter) || identity.chapter < 1 || identity.chapter > book.chapterCount
        ) diagnostics.push(inventoryDiagnostic("CHAPTER_OUT_OF_RANGE", "PASSAGE chapter exceeds canonical bounds.", chapterContext));
        const statusDeclarations = inventoryDeclarations(block, "STATUS");
        const firstStepLine = chapter.steps[0]?.startLine ?? block.length + 1;
        const status = statusDeclarations.find((entry) => entry.line < firstStepLine)?.value ?? null;
        if (
          (status !== "COMPLETED" || statusDeclarations.length !== 1 ||
            statusDeclarations.some((entry) => entry.line >= firstStepLine || entry.value === null)) &&
          !invalidStatusChapterKeys.has(passageKey)
        ) {
          invalidStatusChapterKeys.add(passageKey);
          diagnostics.push(inventoryDiagnostic(
            "INVALID_SELECTED_CHAPTER_STATUS", "Chapter must declare STATUS COMPLETED exactly once, before its first Step.",
            chapterContext,
          ));
        }
        if (chapter.steps.length === 0 || chapter.steps.some((step, stepIndex) =>
          step.label !== `S${String(stepIndex + 1).padStart(2, "0")}`,
        )) diagnostics.push(inventoryDiagnostic("INVALID_STEP_SEQUENCE", "Steps must be unique and contiguous from S01.", chapterContext));
        const semanticEnd = Math.max(
          passage.line, chapter.statusField?.line ?? 0, chapter.summaryField?.line ?? 0,
          ...chapter.steps.map((step) => step.endLine),
        );
        chapters.push({
          ...identity, workCode, workCodeSource, passageKey, projectId,
          sourceFile: file.fileName, sourceRelativePath: relativePath, sourceSha256: sha256,
          sourceChapterLineStart: start + passage.line,
          sourceChapterLineEnd: start + semanticEnd,
          status, stepCount: chapter.steps.length, formatFamily,
        });
      });
      for (const range of source?.include ?? []) {
        for (let chapter = range.startChapter; chapter <= range.endChapter; chapter += 1) {
          if (!selectedKeys.has(`${range.bookCode}.${chapter}`)) {
            diagnostics.push(inventoryDiagnostic("CHAPTER_MISSING", "Manifest-selected chapter has no matching body PASSAGE.", {
              ...fileContext, passageKey: `${workCode}:${range.bookCode}:${chapter}`,
            }));
          }
        }
      }
      const claimed = /(?:^|-)([A-Z0-9]+\d{3})-([A-Z0-9]*\d{3})(?:-|\.)/u.exec(file.fileName);
      const lastClaim = claimed && /^\d{3}$/u.test(claimed[2]!)
        ? `${claimed[1]!.slice(0, -3)}${claimed[2]}` : claimed?.[2];
      if (claimed && (
        filenamePassage(claimed[1]!) !== observed[0]?.label ||
        filenamePassage(lastClaim!) !== observed.at(-1)?.label
      )) diagnostics.push(inventoryDiagnostic("FILENAME_SCOPE_MISMATCH", "Filename range differs from body PASSAGE endpoints; no coverage is inferred.", fileContext, "WARNING"));
      artifacts.push({
        projectId, fileName: file.fileName, relativePath, sha256, byteLength: file.bytes.byteLength,
        workCode, workCodeSource, selected,
        selectedChapterRanges: [...(source?.include ?? [])].sort((a, b) =>
          CANONICAL_BOOKS.findIndex((book) => book.osisId === a.bookCode) -
          CANONICAL_BOOKS.findIndex((book) => book.osisId === b.bookCode) ||
          a.startChapter - b.startChapter || a.endChapter - b.endChapter,
        ),
        firstPassage: observed[0]?.label ?? null, lastPassage: observed.at(-1)?.label ?? null,
        chapterCount: observed.length, stepCount: observed.reduce((sum, entry) => sum + entry.steps, 0),
        formatFamily,
        formatFeatures: {
          chapterHeaderStyle: /^#{1,6}\s+CHAPTER /mu.test(text) ? "MARKDOWN" : "PLAIN_OR_ABSENT",
          statusField: /^STATUS:/mu.test(text),
          summaryField: /^SUMMARY:/mu.test(text),
          movementMetadataPresent: /MAJOR_MOVEMENTS_IDENTIFIED:/u.test(text),
          movementMappingNotePresent: /MOVEMENT_MAPPING_NOTE:/u.test(text),
          singleStepJustificationPresent: /SINGLE_STEP_JUSTIFICATION:/u.test(text),
          boundedFidelityStyle: /BOUNDED_FIDELITY_CHECK:\s*PASS\s*\|/u.test(text) ? "EXPLANATORY" : "OTHER",
          correctionAuditLinePresent: /^(?:CORRECTION_|QC_CORRECTION_|FINAL QC AUDIT TRAIL)/mu.test(text),
          footerStyle: /END OF GENERATOR ARTIFACT/u.test(text) ? "GENERATOR" : "OTHER",
        },
      });
    }
  }
  chapters.sort((a, b) =>
    a.canonicalOrder - b.canonicalOrder || a.chapter - b.chapter ||
    compareInventoryText(a.workCode, b.workCode) || compareInventoryText(a.projectId, b.projectId) ||
    compareInventoryText(a.sourceFile, b.sourceFile) || a.sourceChapterLineStart - b.sourceChapterLineStart,
  );
  diagnostics.sort((a, b) => compareInventoryText(
    `${a.projectId ?? ""}|${a.file ?? ""}|${a.line ?? 0}|${a.code}|${a.passageKey ?? ""}|${a.message}`,
    `${b.projectId ?? ""}|${b.file ?? ""}|${b.line ?? 0}|${b.code}|${b.passageKey ?? ""}|${b.message}`,
  ));
  return {
    format: "BRMWholeBibleFingerprintInventory", version: INVENTORY_VERSION,
    defaultWorkCode: DEFAULT_WORK_CODE,
    catalog: CANONICAL_BOOKS.map((book) => ({
      canonicalOrder: book.bookNumber, bookCode: book.osisId,
      englishName: book.title, expectedChapterCount: book.chapterCount,
    })),
    projectsFound, manifests, artifacts, chapters,
    expectedChapterKeys: CANONICAL_BOOKS.flatMap((book) =>
      Array.from({ length: book.chapterCount }, (_, index) => `${DEFAULT_WORK_CODE}:${book.osisId}:${index + 1}`),
    ),
    actualSelectedChapterKeys: chapters.map((chapter) => chapter.passageKey),
    diagnostics,
  };
}
