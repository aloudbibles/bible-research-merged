import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getFingerprintsForPassage } from "../../src/application/fingerprint/getFingerprintsForPassage.js";
import { projectPassageFingerprintStructure } from "../../src/application/fingerprint/projectPassageFingerprintStructure.js";
import { CANONICAL_BOOKS, TOTAL_CHAPTERS } from "../../src/core/scripture/standardBookStructure.js";
import { initializeSqlJs } from "../../src/platform/sqlite/initializeSqlJs.js";
import { SqliteFingerprintRepository } from "../../src/platform/sqlite/SqliteFingerprintRepository.js";

export interface WholeBibleCoverageReport {
  readonly databaseSha256: string;
  readonly books: number;
  readonly chapters: number;
  readonly artifacts: number;
  readonly uniqueArtifactKeys: number;
  readonly revisions: number;
  readonly steps: number;
  readonly resolutions: number;
  readonly proposals: number;
  readonly reviews: number;
  readonly missingChapters: readonly string[];
  readonly duplicateChapters: readonly string[];
  readonly nonInitialRevisions: number;
  readonly nonUnresolvedResolutions: number;
  readonly invalidStructures: readonly string[];
}

const count = (database: { exec(sql: string): { values: unknown[][] }[] }, table: string) =>
  Number(database.exec(`SELECT COUNT(*) FROM ${table}`)[0]!.values[0]![0]);

/** Read-only: the database bytes live only in isolated in-memory sql.js copies. */
export async function verifyWholeBibleCoverage(root: string, databaseBytes: Uint8Array): Promise<WholeBibleCoverageReport> {
  const wasmBinary = new Uint8Array(await readFile(join(root, "node_modules", "sql.js", "dist", "sql-wasm.wasm")));
  const runtime = await initializeSqlJs(wasmBinary);
  const database = new runtime.Database(databaseBytes);
  const repository = await SqliteFingerprintRepository.open({ databaseBytes, wasmBinary });
  try {
    const missing: string[] = [];
    const duplicate: string[] = [];
    const invalid: string[] = [];
    const keys = new Set<string>();
    let artifacts = 0, revisions = 0, steps = 0, nonInitial = 0, nonUnresolved = 0, chapters = 0;
    for (const book of CANONICAL_BOOKS) {
      const model = await getFingerprintsForPassage(repository, {
        workCode: "CUVS",
        passage: { bookCode: book.osisId, startChapter: 1, startVerse: 1,
          endChapter: book.chapterCount, endVerse: Number.MAX_SAFE_INTEGER },
      });
      const byChapter = new Map<number, number>();
      for (const fingerprint of model.fingerprints) {
        artifacts++;
        keys.add(fingerprint.artifactKey);
        const { startChapter, endChapter } = fingerprint.passage;
        if (startChapter !== endChapter) invalid.push(`${book.osisId}.${startChapter}-${endChapter}`);
        byChapter.set(startChapter, (byChapter.get(startChapter) ?? 0) + 1);
        revisions += fingerprint.revisions.length;
        for (const revision of fingerprint.revisions) {
          if (revision.revisionNumber !== 1) nonInitial++;
          steps += revision.steps.length;
          for (const step of revision.steps)
            for (const resolution of step.resolutions)
              if (!("resolutionOutcome" in resolution) || resolution.resolutionOutcome !== "UNRESOLVED_OBSERVATION") nonUnresolved++;
        }
        const projection = projectPassageFingerprintStructure({
          ...model, fingerprints: [fingerprint],
        });
        if (projection.length !== fingerprint.revisions[0]!.steps.length) invalid.push(`${book.osisId}.${startChapter}`);
      }
      for (let chapter = 1; chapter <= book.chapterCount; chapter++) {
        chapters++;
        const found = byChapter.get(chapter) ?? 0;
        if (found === 0) missing.push(`${book.osisId}.${chapter}`);
        else if (found > 1) duplicate.push(`${book.osisId}.${chapter}`);
      }
    }
    return {
      databaseSha256: createHash("sha256").update(databaseBytes).digest("hex"),
      books: CANONICAL_BOOKS.length, chapters, artifacts, uniqueArtifactKeys: keys.size, revisions, steps,
      resolutions: count(database, "concept_resolution"), proposals: count(database, "concept_proposal"),
      reviews: count(database, "review_decision"), missingChapters: missing, duplicateChapters: duplicate,
      nonInitialRevisions: nonInitial, nonUnresolvedResolutions: nonUnresolved, invalidStructures: invalid,
    };
  } finally {
    database.close();
    await repository.dispose();
  }
}

export const WHOLE_BIBLE_COVERAGE_EXPECTED = Object.freeze({
  books: 66, chapters: TOTAL_CHAPTERS, artifacts: 1189, uniqueArtifactKeys: 1189, revisions: 1189,
  steps: 5588, resolutions: 27940, proposals: 0, reviews: 0,
});

export function wholeBibleCoverageFailures(report: WholeBibleCoverageReport): string[] {
  const failures = Object.entries(WHOLE_BIBLE_COVERAGE_EXPECTED)
    .filter(([key, value]) => report[key as keyof WholeBibleCoverageReport] !== value)
    .map(([key, value]) => `${key}: expected ${value}, actual ${String(report[key as keyof WholeBibleCoverageReport])}`);
  for (const key of ["missingChapters", "duplicateChapters", "invalidStructures"] as const)
    if (report[key].length > 0) failures.push(`${key}: ${report[key].join(",")}`);
  if (report.nonInitialRevisions > 0) failures.push("non-initial revisions present");
  if (report.nonUnresolvedResolutions > 0) failures.push("non-UNRESOLVED_OBSERVATION resolutions present");
  return failures;
}

if (process.argv[1]?.endsWith("verifyWholeBibleCoverage.ts")) {
  const target = process.argv.slice(2).filter((arg) => arg !== "--")[0];
  if (target === undefined) throw new Error("Usage: verifyWholeBibleCoverage.ts <sqlite-path>");
  const report = await verifyWholeBibleCoverage(process.cwd(), new Uint8Array(await readFile(target)));
  const failures = wholeBibleCoverageFailures(report);
  console.log(JSON.stringify({ result: failures.length === 0 ? "PASS" : "FAIL", failures, report }, null, 2));
  process.exitCode = failures.length === 0 ? 0 : 1;
}
