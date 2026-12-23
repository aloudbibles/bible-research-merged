import { createHash } from "node:crypto";
import { CANONICAL_BOOKS } from "../../../../src/core/scripture/standardBookStructure.js";
import { buildWholeBibleFingerprintInventory } from "../../../../src/core/fingerprint/inventory/buildWholeBibleFingerprintInventory.js";
import { INVENTORY_PROJECTS, type InventoryProjectInput } from "../../../../src/core/fingerprint/inventory/fingerprintInventoryTypes.js";
import {
  canonicalCatalogIdentity, chapterKey, failPreparation, snapshotPreparation,
  type PreparationSourceSelectionV1,
} from "../../../../src/core/fingerprint/preparation/fingerprintPreparationTypes.js";
import type {
  ScriptureEvidence, ScriptureEvidenceChapter, ScriptureVerseText,
} from "../../../../src/core/fingerprint/preparation/scriptureEvidence.js";
import type { PrepareFingerprintProjectInput } from "../../../../src/core/fingerprint/preparation/prepareFingerprintProject.js";
import { syntheticInputs } from "../import/fixtureFactory.js";

export const encode = (text: string) => new TextEncoder().encode(text);
export const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
export const serialize = (value: unknown) => encode(JSON.stringify(value));

export async function syntheticEvidence(): Promise<ScriptureEvidence> {
  const raw = { sha256: hash(encode("synthetic")), byteLength: 9 };
  const identity = snapshotPreparation({
    profile: { id: "SYNTHETIC", version: 1 as const }, workCode: "CUVS",
    content: raw, index: raw, manifest: raw, catalog: raw, canonicalMappingIdentity: await canonicalCatalogIdentity(hash),
  });
  const readChapter = (bookCode: string, chapter: number): ScriptureEvidenceChapter => {
    if (!CANONICAL_BOOKS.some((book) => book.osisId === bookCode && chapter >= 1 && chapter <= book.chapterCount)) {
      failPreparation("SCRIPTURE_CHAPTER_MISSING", "Synthetic chapter missing.");
    }
    return snapshotPreparation({
      identity: { workCode: "CUVS", bookCode, chapter, verseCount: 2 },
      verses: [1, 2].map((verse): ScriptureVerseText => ({
        identity: { workCode: "CUVS", bookCode, chapter, verse },
        ...(verse === 2 ? { state: "PRESENT_EMPTY", text: "" } : { state: "PRESENT_TEXT", text: "Synthetic text." }),
      })),
      rawChapterContentHash: hash(encode("Synthetic text.")),
    });
  };
  return {
    identity,
    resolveWork: () => ({
      workCode: "CUVS", books: CANONICAL_BOOKS.map((book) => ({ bookCode: book.osisId, chapterCount: book.chapterCount })),
      chapterCount: 1189, verseCount: 2378,
    }),
    resolveChapter: (book, chapter) => readChapter(book, chapter).identity,
    listVerseIdentities: (book, chapter) => readChapter(book, chapter).verses.map((verse) => verse.identity),
    readChapter, chapterContentHash: (book, chapter) => readChapter(book, chapter).rawChapterContentHash,
    readVerseText: (book, chapter, verse) => {
      const value = readChapter(book, chapter).verses.find((value) => value.identity.verse === verse);
      if (!value) failPreparation("SCRIPTURE_VERSE_MISSING", "Synthetic verse missing.");
      return value;
    },
  };
}

export async function fixture(
  mutate?: { readonly index: number; readonly transform: (source: string) => string },
  splitLegacy = false,
) {
  const legacy = syntheticInputs().manifest;
  const bounds = [[1, 3], [4, 5], [6, 17], [18, 22], [23, 39], [40, 66]] as const;
  const projects: InventoryProjectInput[] = INVENTORY_PROJECTS.map((projectId, index) => {
    const [first, last] = bounds[index]!;
    let localOrdinal = 0;
    let text = (index === 0 ? "" : "GUIDE_VERSION: V0.5\n") +
      CANONICAL_BOOKS.filter((book) => book.bookNumber >= first && book.bookNumber <= last)
        .flatMap((book) => Array.from({ length: book.chapterCount }, (_, i) => [
          `### CHAPTER ${String(index === 5 ? ++localOrdinal : book.chaptersOffset + i + 1).padStart(3, "0")} — ${book.title} ${i + 1}`,
          `PASSAGE: ${book.title} ${i + 1}`, "STATUS: COMPLETED", "SUMMARY: Synthetic chapter summary.",
          ...(index === 0 ? [] : [
            "MAJOR_MOVEMENTS_IDENTIFIED: 2", "  M01 -> S01: Synthetic movement", "  M02 -> S01: Another movement",
            "MAJOR_MOVEMENTS_REPRESENTED: 2", "MOVEMENT_MAPPING_NOTE: Synthetic mapping",
            "  preserved continuation",
          ]),
          "S01", `sourceRange: ${book.title} ${i + 1}:1-2`, "sourceSummary: Synthetic source summary",
          "actorRole: Synthetic actor", "action: Synthetic action", "target: Synthetic target",
          "stateChange: Synthetic change", "relationToPrevious: START", "BOUNDED_FIDELITY_CHECK: PASS | Self-check only",
          "CHAPTER_FIDELITY_RESULT: PASS", "",
        ].join("\n"))).join("\n");
    if (mutate?.index === index) text = mutate.transform(text);
    const bytes = encode(text);
    const sources = splitLegacy && index === 0 ? [
      { ...legacy.sources[0]!, sourceId: "early", path: "artifacts/early.txt", sha256: hash(bytes),
        include: [{ bookCode: "Gen", startChapter: 1, endChapter: 10 }] },
      { ...legacy.sources[0]!, sourceId: "later", path: "artifacts/later.txt", sha256: hash(bytes),
        include: [{ bookCode: "Gen", startChapter: 11, endChapter: 50 },
          { bookCode: "Exod", startChapter: 1, endChapter: 40 }, { bookCode: "Lev", startChapter: 1, endChapter: 27 }] },
    ] : [{ ...legacy.sources[0]!, sha256: hash(bytes) }];
    return {
      projectId, exists: true, artifactsDirectoryExists: true,
      artifacts: index === 0 ? sources.map((source) => ({ fileName: source.path.slice("artifacts/".length), bytes })) :
        [{ fileName: "synthetic.txt", bytes }],
      manifestBytes: index === 0 ? serialize({
        ...legacy, sources,
      }) : null,
    };
  });
  const inventory = await buildWholeBibleFingerprintInventory({ projects, sha256: hash });
  const inventoryBytes = serialize(inventory);
  const evidence = await syntheticEvidence();
  const selection: PreparationSourceSelectionV1 = {
    format: "BRMPreparationSourceSelection", version: 1, workCode: "CUVS",
    canonicalCatalogIdentity: await canonicalCatalogIdentity(hash),
    inventoryIdentity: hash(inventoryBytes), scriptureEvidenceIdentity: evidence.identity,
    projects: INVENTORY_PROJECTS.map((projectId, index) => ({
      projectId, parserProfile: {
        family: index === 0 ? "FP01_LEGACY" : "V05", version: 1,
        ordinalMode: index === 5 ? "PROJECT_LOCAL" : "CANONICAL", bookAliases: {},
      },
      sources: inventory.artifacts.filter((artifact) => artifact.projectId === projectId && artifact.selected)
        .map((artifact) => ({ sourceId: artifact.relativePath, sha256: artifact.sha256, byteLength: artifact.byteLength })),
      chapters: inventory.chapters.filter((chapter) => chapter.projectId === projectId)
        .map((chapter) => ({ bookCode: chapter.bookCode, chapter: chapter.chapter, sourceId: chapter.sourceRelativePath })),
    })),
  };
  const inputs: PrepareFingerprintProjectInput[] = selection.projects.map((project, index) => ({
    selection, inventoryBytes, projectId: project.projectId, evidence, sha256: hash,
    sources: project.sources.map((source) => ({ sourceId: source.sourceId, bytes: projects[index]!.artifacts[0]!.bytes })),
  }));
  return { inputs, selection, inventory, inventoryBytes, evidence, projects, chapterKey };
}
