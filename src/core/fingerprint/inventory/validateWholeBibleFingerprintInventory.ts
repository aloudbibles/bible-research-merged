import { CANONICAL_BOOKS } from "../../scripture/standardBookStructure.js";
import {
  DEFAULT_WORK_CODE, INVENTORY_PROJECTS, INVENTORY_VERSION, inventoryDiagnostic,
  type InventoryChapter, type WholeBibleFingerprintInventory, type WholeBibleInventoryValidation,
} from "./fingerprintInventoryTypes.js";

export function validateWholeBibleFingerprintInventory(
  inventory: WholeBibleFingerprintInventory,
): WholeBibleInventoryValidation {
  const diagnostics = [...inventory.diagnostics];
  const expected = CANONICAL_BOOKS.flatMap((book) => Array.from(
    { length: book.chapterCount }, (_, index) => `${DEFAULT_WORK_CODE}:${book.osisId}:${index + 1}`,
  ));
  const byKey = new Map<string, InventoryChapter[]>();
  for (const chapter of inventory.chapters) {
    const values = byKey.get(chapter.passageKey) ?? [];
    values.push(chapter);
    byKey.set(chapter.passageKey, values);
  }
  const missing = expected.filter((key) => !byKey.has(key));
  for (const passageKey of missing) {
    diagnostics.push(inventoryDiagnostic("CHAPTER_MISSING", "Expected chapter is not selected.", { passageKey }));
    diagnostics.push(inventoryDiagnostic("CROSS_PROJECT_GAP", "No project owns the expected chapter.", { passageKey }));
  }
  let duplicates = 0;
  let overlaps = 0;
  for (const [passageKey, records] of byKey) {
    if (records.length > 1) {
      duplicates += records.length - 1;
      diagnostics.push(inventoryDiagnostic("CHAPTER_DUPLICATE", "Chapter identity is selected more than once.", { passageKey }));
      if (new Set(records.map((record) => record.projectId)).size > 1) {
        overlaps += 1;
        diagnostics.push(inventoryDiagnostic("CROSS_PROJECT_OVERLAP", "Chapter has multiple project owners.", { passageKey }));
      }
    }
  }
  const actual = inventory.chapters.map((chapter) => chapter.passageKey);
  const orderedIdentityEquality = actual.length === expected.length &&
    expected.every((key, index) => actual[index] === key);
  if (!orderedIdentityEquality) {
    diagnostics.push(inventoryDiagnostic("ORDERED_IDENTITY_MISMATCH", "Canonical actual selected identities do not equal all expected identities."));
  }
  const books = new Set(inventory.chapters.filter((chapter) =>
    chapter.workCode === DEFAULT_WORK_CODE && CANONICAL_BOOKS.some((book) =>
      book.osisId === chapter.bookCode && chapter.chapter >= 1 && chapter.chapter <= book.chapterCount,
    ),
  ).map((chapter) => chapter.bookCode));
  const count = (code: string) => diagnostics.filter((entry) => entry.code === code).length;
  const summary = {
    DEFAULT_WORK_CODE,
    PROJECTS_EXPECTED: INVENTORY_PROJECTS.length,
    PROJECTS_FOUND: inventory.projectsFound.length,
    ARTIFACTS_DISCOVERED: inventory.artifacts.length,
    ARTIFACTS_SELECTED: inventory.artifacts.filter((artifact) => artifact.selected).length,
    BOOKS_EXPECTED: CANONICAL_BOOKS.length,
    BOOKS_SELECTED: books.size,
    CHAPTERS_EXPECTED: expected.length,
    CHAPTERS_SELECTED: actual.length,
    UNIQUE_CHAPTERS: byKey.size,
    FIRST_PASSAGE: inventory.chapters[0] ? `${inventory.chapters[0].bookCode}.${inventory.chapters[0].chapter}` : null,
    LAST_PASSAGE: inventory.chapters.at(-1) ? `${inventory.chapters.at(-1)!.bookCode}.${inventory.chapters.at(-1)!.chapter}` : null,
    TOTAL_STEPS: inventory.chapters.reduce((sum, chapter) => sum + chapter.stepCount, 0),
    MISSING_PROJECTS: INVENTORY_PROJECTS.filter((project) => !inventory.projectsFound.includes(project)).length,
    MISSING_BOOKS: CANONICAL_BOOKS.length - books.size,
    MISSING_CHAPTERS: missing.length,
    DUPLICATE_SELECTED_CHAPTERS: duplicates,
    CROSS_PROJECT_GAPS: missing.length,
    CROSS_PROJECT_OVERLAPS: overlaps,
    UNKNOWN_BOOK_CODES: count("UNKNOWN_BOOK_CODE"),
    OUT_OF_RANGE_CHAPTERS: count("CHAPTER_OUT_OF_RANGE"),
    MISSING_SELECTED_FILES: count("SELECTED_SOURCE_MISSING"),
    SOURCE_HASH_FAILURES: count("SOURCE_HASH_MISMATCH"),
    NON_CUVS_SELECTED_ARTIFACTS: count("NON_CUVS_SELECTED_ARTIFACT"),
    WORK_CODE_CONFLICTS: count("WORK_CODE_CONFLICT"),
    INVALID_SELECTED_CHAPTER_STATUSES: count("INVALID_SELECTED_CHAPTER_STATUS"),
    INVALID_STEP_SEQUENCES: count("INVALID_STEP_SEQUENCE"),
    FORMAT_FAMILIES: [...new Set(inventory.artifacts.map((artifact) => artifact.formatFamily))].sort().join(", "),
    DATABASE_WRITES: 0,
  };
  return {
    format: "BRMWholeBibleFingerprintInventoryValidation", version: INVENTORY_VERSION,
    status: orderedIdentityEquality && summary.MISSING_PROJECTS === 0 &&
      !diagnostics.some((entry) => entry.severity === "ERROR") ? "PASS" : "FAIL",
    orderedIdentityEquality, summary, diagnostics,
  };
}
