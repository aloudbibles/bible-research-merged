import { canonicalFingerprintJson } from "../fingerprintPersistenceValidation.js";
import type { FingerprintImportSha256 } from "../import/fingerprintImportTypes.js";
import type { WholeBibleFingerprintInventory } from "../inventory/fingerprintInventoryTypes.js";
import { validateWholeBibleFingerprintInventory } from "../inventory/validateWholeBibleFingerprintInventory.js";
import {
  canonicalCatalogIdentity, canonicalChapter, chapterKey, exactPreparationKeys, failPreparation,
  hashPreparation, preparationArray, preparationDigest, preparationInteger, preparationRecord,
  preparationText, snapshotPreparation,
  type NormalizedFingerprintChapter,
  type PreparationProjectSelection, type PreparationSourceSelectionV1, type SourceSpan,
} from "./fingerprintPreparationTypes.js";
import { normalizeFingerprintSource } from "./fingerprintFormatAdapter.js";
import { validateScriptureEvidenceIdentity, type ScriptureEvidenceIdentity } from "./scriptureEvidence.js";
import { CANONICAL_BOOKS } from "../../scripture/standardBookStructure.js";

export interface PreparationSourceAuthority extends PreparationProjectSelection {
  readonly workCode: string;
  readonly inventoryIdentity: string;
  readonly selectionContractIdentity: string;
  readonly scriptureEvidenceIdentity: ScriptureEvidenceIdentity;
  readonly inventorySpans: readonly SourceSpan[];
  readonly identity: string;
}

export function validatePreparationSourceSelection(value: unknown): PreparationSourceSelectionV1 {
  const r = preparationRecord(value);
  exactPreparationKeys(r, [
    "format", "version", "workCode", "canonicalCatalogIdentity", "inventoryIdentity",
    "scriptureEvidenceIdentity", "projects",
  ]);
  if (r.format !== "BRMPreparationSourceSelection" || r.version !== 1) {
    failPreparation("SOURCE_SELECTION_MISMATCH", "Unsupported selection contract.");
  }
  const projects = preparationArray(r.projects).map((value): PreparationProjectSelection => {
    const project = preparationRecord(value);
    exactPreparationKeys(project, ["projectId", "parserProfile", "sources", "chapters"]);
    const profile = preparationRecord(project.parserProfile);
    exactPreparationKeys(profile, ["family", "version", "ordinalMode", "bookAliases"]);
    if (profile.family !== "FP01_LEGACY" && profile.family !== "V05" && profile.family !== "KJV_GATE_B") {
      failPreparation("FORMAT_FAMILY_UNSUPPORTED", "Selection requires an explicit supported format family.");
    }
    if (profile.version !== 1 || (profile.ordinalMode !== "CANONICAL" && profile.ordinalMode !== "PROJECT_LOCAL") ||
        (profile.family === "FP01_LEGACY" && profile.ordinalMode !== "CANONICAL") ||
        (profile.family === "KJV_GATE_B" && profile.ordinalMode !== "CANONICAL")) {
      failPreparation("SOURCE_SELECTION_MISMATCH", "Unsupported parser profile.");
    }
    const aliases = Object.fromEntries(Object.entries(preparationRecord(profile.bookAliases)).map(([alias, code]) => {
      preparationText(alias);
      if (!CANONICAL_BOOKS.some((book) => book.osisId === code) ||
          CANONICAL_BOOKS.some((book) =>
            [book.osisId.toLowerCase(), book.title.toLowerCase(), ...(book.osisId === "Song" ? ["song of songs"] : [])]
              .includes(alias.toLowerCase()) && book.osisId !== code)) {
        failPreparation("SOURCE_SELECTION_MISMATCH", "Alias must map unambiguously to a canonical book.");
      }
      return [alias, preparationText(code)];
    }));
    if (profile.family === "KJV_GATE_B" && Object.keys(aliases).length > 0) {
      failPreparation("SOURCE_SELECTION_MISMATCH", "Gate B KJV profile cannot define book aliases.");
    }
    if (new Set(Object.keys(aliases).map((alias) => alias.trim().toLowerCase())).size !== Object.keys(aliases).length ||
        Object.keys(aliases).some((alias) => alias !== alias.trim())) {
      failPreparation("SOURCE_SELECTION_MISMATCH", "Book aliases must be distinct and unpadded.");
    }
    const sources = preparationArray(project.sources).map((value) => {
      const source = preparationRecord(value);
      exactPreparationKeys(source, ["sourceId", "sha256", "byteLength"]);
      const sourceId = preparationText(source.sourceId);
      if (sourceId.includes("\\") || sourceId.includes(":") || sourceId.startsWith("/") ||
          sourceId.split("/").some((part) => part === "" || part === "." || part === "..")) {
        failPreparation("SOURCE_SELECTION_MISMATCH", "Source identity must be a stable relative artifact name.");
      }
      return {
        sourceId, sha256: preparationDigest(source.sha256),
        byteLength: preparationInteger(source.byteLength),
      };
    });
    const chapters = preparationArray(project.chapters).map((value) => {
      const chapter = preparationRecord(value);
      exactPreparationKeys(chapter, ["bookCode", "chapter", "sourceId"]);
      const coordinate = {
        bookCode: preparationText(chapter.bookCode), chapter: preparationInteger(chapter.chapter),
        sourceId: preparationText(chapter.sourceId),
      };
      canonicalChapter(coordinate);
      if (!sources.some((source) => source.sourceId === coordinate.sourceId)) {
        failPreparation("CHAPTER_OWNER_MISMATCH", "Chapter references an unselected source.");
      }
      return coordinate;
    });
    if (!sources.length || !chapters.length || new Set(sources.map((source) => source.sourceId)).size !== sources.length ||
        sources.some((source) => !chapters.some((chapter) => chapter.sourceId === source.sourceId))) {
      failPreparation("SOURCE_SELECTION_MISMATCH", "Sources must be distinct and own selected chapters.");
    }
    if (new Set(chapters.map(chapterKey)).size !== chapters.length) {
      failPreparation("CHAPTER_DUPLICATE", "Selection repeats a chapter.");
    }
    const order = chapters.map((chapter) => {
      const book = CANONICAL_BOOKS.find((book) => book.osisId === chapter.bookCode)!;
      return book.chaptersOffset + chapter.chapter;
    });
    if (order.some((number, index) => index > 0 && number <= order[index - 1]!)) {
      failPreparation("CHAPTER_ORDER_MISMATCH", "Selected chapters must be in canonical order.");
    }
    return {
      projectId: preparationText(project.projectId),
      parserProfile: { family: profile.family, version: 1, ordinalMode: profile.ordinalMode, bookAliases: aliases },
      sources, chapters,
    };
  });
  if (!projects.length || new Set(projects.map((project) => project.projectId)).size !== projects.length) {
    failPreparation("SOURCE_SELECTION_MISMATCH", "Projects must be non-empty and distinct.");
  }
  const allChapters = projects.flatMap((project) => project.chapters.map(chapterKey));
  if (new Set(allChapters).size !== allChapters.length) {
    failPreparation("CHAPTER_DUPLICATE", "Selection gives a chapter multiple project owners.");
  }
  return snapshotPreparation({
    format: "BRMPreparationSourceSelection", version: 1, workCode: preparationText(r.workCode),
    canonicalCatalogIdentity: preparationDigest(r.canonicalCatalogIdentity),
    inventoryIdentity: preparationDigest(r.inventoryIdentity),
    scriptureEvidenceIdentity: validateScriptureEvidenceIdentity(r.scriptureEvidenceIdentity), projects,
  });
}

function isInventory(value: unknown): value is WholeBibleFingerprintInventory {
  if (!value || typeof value !== "object") return false;
  const r = preparationRecord(value);
  const nullableText = (value: unknown) => value === null || typeof value === "string";
  const workSource = (value: unknown) => value === "DEFAULT" || value === "ARTIFACT" || value === "MANIFEST";
  return r.format === "BRMWholeBibleFingerprintInventory" && r.version === "1.0.0" &&
    r.defaultWorkCode === "CUVS" &&
    Array.isArray(r.projectsFound) && r.projectsFound.every((v) => typeof v === "string") &&
    Array.isArray(r.expectedChapterKeys) && r.expectedChapterKeys.every((v) => typeof v === "string") &&
    Array.isArray(r.actualSelectedChapterKeys) && r.actualSelectedChapterKeys.every((v) => typeof v === "string") &&
    Array.isArray(r.manifests) && r.manifests.every((value) => {
      const m = preparationRecord(value);
      return typeof m.projectId === "string" && typeof m.sha256 === "string" && typeof m.byteLength === "number";
    }) &&
    Array.isArray(r.diagnostics) && r.diagnostics.every((value) => {
      const d = preparationRecord(value);
      return typeof d.code === "string" && ["ERROR", "WARNING"].includes(String(d.severity)) &&
        typeof d.message === "string" && nullableText(d.projectId) && nullableText(d.file) &&
        nullableText(d.passageKey) && (d.line === null || typeof d.line === "number");
    }) &&
    Array.isArray(r.catalog) && r.catalog.every((value) => {
      const b = preparationRecord(value);
      return typeof b.bookCode === "string" && typeof b.canonicalOrder === "number" &&
        typeof b.englishName === "string" && typeof b.expectedChapterCount === "number";
    }) &&
    Array.isArray(r.artifacts) && r.artifacts.every((value) => {
      const a = preparationRecord(value);
      return ["projectId", "fileName", "relativePath", "sha256", "workCode", "formatFamily"].every((key) =>
        typeof a[key] === "string") && ["FP01_LEGACY", "V05", "UNKNOWN"].includes(String(a.formatFamily)) &&
        typeof a.byteLength === "number" && typeof a.selected === "boolean" && workSource(a.workCodeSource) &&
        nullableText(a.firstPassage) && nullableText(a.lastPassage) &&
        typeof a.chapterCount === "number" && typeof a.stepCount === "number" &&
        Object.values(preparationRecord(a.formatFeatures)).every((v) => typeof v === "boolean" || typeof v === "string") &&
        Array.isArray(a.selectedChapterRanges) && a.selectedChapterRanges.every((value) => {
          const range = preparationRecord(value);
          return typeof range.bookCode === "string" && typeof range.startChapter === "number" && typeof range.endChapter === "number";
        });
    }) &&
    Array.isArray(r.chapters) && r.chapters.every((value) => {
      const c = preparationRecord(value);
      return ["workCode", "bookCode", "passageKey", "projectId", "sourceFile", "sourceRelativePath",
        "sourceSha256", "formatFamily"].every((key) => typeof c[key] === "string") &&
        ["canonicalOrder", "chapter", "sourceChapterLineStart", "sourceChapterLineEnd", "stepCount"].every((key) =>
          typeof c[key] === "number") && nullableText(c.status) && workSource(c.workCodeSource) &&
        ["FP01_LEGACY", "V05", "UNKNOWN"].includes(String(c.formatFamily));
    });
}

export async function resolvePreparationSourceAuthority(input: {
  readonly selection: unknown;
  readonly inventoryBytes: Uint8Array;
  readonly evidenceIdentity: ScriptureEvidenceIdentity;
  readonly projectId: string;
  readonly sha256: FingerprintImportSha256;
  readonly sources: readonly { readonly sourceId: string; readonly bytes: Uint8Array }[];
}): Promise<{
  readonly authority: PreparationSourceAuthority;
  readonly chapters: readonly NormalizedFingerprintChapter[];
}> {
  const selection = validatePreparationSourceSelection(input.selection);
  const evidence = validateScriptureEvidenceIdentity(input.evidenceIdentity);
  const bytes = new Uint8Array(input.inventoryBytes);
  const sources = input.sources.map((source) => ({ sourceId: source.sourceId, bytes: new Uint8Array(source.bytes) }));
  if (selection.workCode !== evidence.workCode) {
    failPreparation("SCRIPTURE_WORK_MISMATCH", "Selection Work differs from evidence Work.");
  }
  if (canonicalFingerprintJson(selection.scriptureEvidenceIdentity) !== canonicalFingerprintJson(evidence) ||
      selection.canonicalCatalogIdentity !== await canonicalCatalogIdentity(input.sha256) ||
      evidence.canonicalMappingIdentity !== selection.canonicalCatalogIdentity) {
    failPreparation("SCRIPTURE_EVIDENCE_IDENTITY_MISMATCH", "Selection evidence or canonical mapping differs.");
  }
  if (await input.sha256(bytes) !== selection.inventoryIdentity) {
    failPreparation("SOURCE_SELECTION_MISMATCH", "Inventory identity must be the exact raw artifact hash.");
  }
  let inventory: unknown;
  try {
    inventory = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch (cause) {
    failPreparation("SOURCE_SELECTION_MISMATCH", `Inventory is not strict JSON: ${String(cause)}`);
  }
  if (!isInventory(inventory) || validateWholeBibleFingerprintInventory(inventory).status !== "PASS" ||
      canonicalFingerprintJson(inventory.catalog) !== canonicalFingerprintJson(CANONICAL_BOOKS.map((book) => ({
        canonicalOrder: book.bookNumber, bookCode: book.osisId, englishName: book.title,
        expectedChapterCount: book.chapterCount,
      })))) {
    failPreparation("SOURCE_SELECTION_MISMATCH", "Inventory does not pass the existing V1 validation.");
  }
  for (const project of selection.projects) {
    const context = { stage: "authority", workCode: selection.workCode, projectId: project.projectId };
    const facts = inventory.chapters.filter((chapter) => chapter.projectId === project.projectId);
    if (canonicalFingerprintJson(facts.map(chapterKey)) !== canonicalFingerprintJson(project.chapters.map(chapterKey))) {
      failPreparation("CHAPTER_OWNER_MISMATCH", "Selection must retain the complete ordered Inventory project ownership.", context);
    }
    for (const [index, chapter] of project.chapters.entries()) {
      const fact = facts[index]!;
      const source = project.sources.find((source) => source.sourceId === chapter.sourceId)!;
      const artifacts = inventory.artifacts.filter((artifact) =>
        artifact.projectId === project.projectId && artifact.relativePath === chapter.sourceId && artifact.selected);
      if (artifacts.length !== 1 || artifacts[0]!.sha256 !== source.sha256 ||
          artifacts[0]!.byteLength !== source.byteLength || artifacts[0]!.workCode !== selection.workCode ||
          artifacts[0]!.formatFamily !== project.parserProfile.family ||
          fact.sourceFile !== artifacts[0]!.fileName ||
          fact.sourceRelativePath !== source.sourceId || fact.sourceSha256 !== source.sha256 ||
          fact.workCode !== selection.workCode || fact.formatFamily !== project.parserProfile.family ||
          fact.passageKey !== `${selection.workCode}:${chapter.bookCode}:${chapter.chapter}` ||
          fact.status !== "COMPLETED" || !Number.isSafeInteger(fact.stepCount) || fact.stepCount < 1 ||
          !Number.isSafeInteger(fact.sourceChapterLineStart) || fact.sourceChapterLineStart < 1 ||
          !Number.isSafeInteger(fact.sourceChapterLineEnd) || fact.sourceChapterLineEnd < fact.sourceChapterLineStart) {
        failPreparation("SOURCE_SELECTION_MISMATCH", "Selected source does not match Inventory facts.", {
          ...context, passage: chapterKey(chapter), source: chapter.sourceId,
        });
      }
    }
  }
  const project = selection.projects.find((project) => project.projectId === input.projectId);
  if (!project) failPreparation("SOURCE_SELECTION_MISMATCH", "Project is not explicitly selected.");
  const payload = {
    ...project, workCode: selection.workCode, inventoryIdentity: selection.inventoryIdentity,
    selectionContractIdentity: await hashPreparation({ domain: "BRM_PREPARATION_SELECTION_V1", selection }, input.sha256),
    scriptureEvidenceIdentity: evidence,
    inventorySpans: inventory.chapters.filter((chapter) => chapter.projectId === project.projectId).map((chapter) => ({
      lineStart: chapter.sourceChapterLineStart, lineEnd: chapter.sourceChapterLineEnd,
    })),
  };
  const authority = snapshotPreparation({
    ...payload, identity: await hashPreparation({ domain: "BRM_PREPARATION_AUTHORITY_V1", ...payload }, input.sha256),
  });
  if (sources.length !== authority.sources.length || new Set(sources.map((source) => source.sourceId)).size !== sources.length ||
      sources.some((source) => !authority.sources.some((selected) => selected.sourceId === source.sourceId))) {
    failPreparation("SOURCE_SELECTION_MISMATCH", "Supply exactly the explicitly selected sources, once each.");
  }
  const chapters: NormalizedFingerprintChapter[] = [];
  for (const source of authority.sources) {
    const bytes = sources.find((candidate) => candidate.sourceId === source.sourceId)!.bytes;
    if (bytes.byteLength !== source.byteLength || await input.sha256(bytes) !== source.sha256) {
      failPreparation("SOURCE_ARTIFACT_HASH_MISMATCH", "Current raw source bytes do not match selection.", {
        stage: "source", projectId: authority.projectId, workCode: authority.workCode, source: source.sourceId,
      });
    }
    chapters.push(...normalizeFingerprintSource(authority, source, bytes,
      inventory.chapters.filter((chapter) => chapter.projectId === authority.projectId && chapter.sourceRelativePath === source.sourceId)));
  }
  return Object.freeze({ authority, chapters: Object.freeze(chapters) });
}
