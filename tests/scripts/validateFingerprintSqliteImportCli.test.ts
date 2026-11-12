import { execFile, type ExecFileException } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  FINGERPRINT_IMPORT_BOOKS, fingerprintImportDiagnostic, type FingerprintPreparedImport,
} from "../../src/core/fingerprint/import/fingerprintImportTypes";
import { projectionFixture } from "../core/fingerprint/import/fixtureFactory";

const repositoryRoot = process.cwd();
const runnerName = "run-fingerprint-sqlite-import-validation.mjs";
const validatorName = "validate-fingerprint-sqlite-import.ts";
const project = "FP-PROVISIONING-01";
const names = [
  `${project}-BRM-IMPORT-TEST.sqlite`,
  `${project}-BRM-SQLITE-IMPORT-SUMMARY-V1.txt`,
  `${project}-BRM-SQLITE-IMPORT-VALIDATION-V1.json`,
];
const directories: string[] = [];
afterEach(async () => {
  await Promise.all(directories.splice(0).map((directory) => rm(directory, { recursive: true })));
});
function hash(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}
async function save(path: string, value: string | Uint8Array): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, value, { flag: "wx" });
}

async function syntheticPackage() {
  const root = await mkdtemp(join(tmpdir(), "brm-cli-lifecycle-"));
  directories.push(root);
  await mkdir(join(root, "scripts"));
  for (const directory of ["src", "node_modules"]) {
    await symlink(join(repositoryRoot, directory), join(root, directory),
      process.platform === "win32" ? "junction" : "dir");
  }
  await mkdir(join(root, "scripts", "fingerprint"));
  await copyFile(join(repositoryRoot, "scripts", runnerName), join(root, "scripts", runnerName));
  await copyFile(join(repositoryRoot, "scripts", validatorName), join(root, "scripts", validatorName));
  const { prepared: base, input } = projectionFixture();
  const selected: { scriptureWitness: Record<string, string>; sources: {
    sourceId: string; path: string; sha256: string;
  }[] } = JSON.parse(new TextDecoder().decode(input.manifestBytes));
  const inputDirectory = join(root, "local-input", "fingerprint-provisioning", "fp-provisioning-01");
  for (const source of selected.sources) {
    const bytes = new TextEncoder().encode((`Synthetic ${source.sourceId}` + "\n".repeat(99)).padEnd(1000, "x"));
    source.sha256 = hash(bytes);
    await save(join(inputDirectory, source.path), bytes);
  }
  const emptyVerses = [
    { bookCode: "Gen", chapter: 24, verse: 30 },
    { bookCode: "Exod", chapter: 38, verse: 15 },
    { bookCode: "Lev", chapter: 3, verse: 15 },
  ] as const;
  const chapters = base.chapters.map((chapter) => {
    const p = chapter.passage;
    const source = selected.sources.find((entry) => entry.sourceId === chapter.source.sourceId)!;
    const lastVerse = emptyVerses.find((entry) => entry.bookCode === p.bookCode &&
      entry.chapter === p.startChapter)?.verse ?? p.endVerse;
    return {
      ...chapter,
      passage: { ...p, endVerse: lastVerse,
        canonicalLabel: `${p.bookCode}.${p.startChapter}.1-${p.bookCode}.${p.startChapter}.${lastVerse}` },
      source: { ...chapter.source, fileSha256: source.sha256 },
      revision: { ...chapter.revision, steps: chapter.revision.steps.map((step, index) => {
        const range = step.canonicalRange;
        if (!range) throw new Error("Synthetic Steps require canonical ranges.");
        return {
          ...step,
          ...(index === chapter.revision.steps.length - 1 ? {
            canonicalRange: { ...range, endVerse: lastVerse },
            sourceRange: `${FINGERPRINT_IMPORT_BOOKS.find((book) => book.bookCode === p.bookCode)!.englishName} ${p.startChapter}:${range.startVerse}-${lastVerse}`,
          } : {}),
          source: { ...step.source, fileSha256: source.sha256 },
        };
      }) },
    };
  });
  const corpus = new TextEncoder().encode(chapters.flatMap(({ passage: p }, index) => [
    `CHAPTER ${index + 1} - ${FINGERPRINT_IMPORT_BOOKS.find((book) => book.bookCode === p.bookCode)!.englishName} ${p.startChapter}`,
    ...Array.from({ length: p.endVerse }, (_, verse) => {
      const number = verse + 1;
      const empty = emptyVerses.some((entry) =>
        entry.bookCode === p.bookCode && entry.chapter === p.startChapter && entry.verse === number);
      return `${number} ${empty ? "" : "Synthetic Scripture"}`;
    }),
  ]).join("\n"));
  const corpusSha256 = hash(corpus);
  selected.scriptureWitness.corpusSha256 = corpusSha256;
  const manifestBytes = new TextEncoder().encode(JSON.stringify(selected));
  const warnings = emptyVerses.map((entry) => fingerprintImportDiagnostic(
    "EMPTY_SCRIPTURE_TEXT", "WARNING", "Synthetic empty Scripture text.", entry,
  ));
  const prepared: FingerprintPreparedImport = {
    ...base, chapters,
    witness: { ...base.witness, contentHash: corpusSha256 },
    validation: { errors: [], warnings },
    inputAnomalies: emptyVerses.map((entry) => ({
      type: "EMPTY_SCRIPTURE_TEXT", ...entry, source: "SUPPLIED_CUVS_CORPUS",
    })),
    sourceFiles: base.sourceFiles.map((source) => {
      const selectedSource = selected.sources.find((entry) => entry.sourceId === source.sourceId)!;
      return { ...source, expectedSha256: selectedSource.sha256, actualSha256: selectedSource.sha256 };
    }),
  };
  const preparedBytes = new TextEncoder().encode(JSON.stringify(prepared));
  const preparedDirectory = join(root, "local-output", "fingerprint-provisioning", "fp-provisioning-01", "prepared");
  const preparedPath = join(preparedDirectory, `${project}-BRM-PREPARED-IMPORT-V1.json`);
  await save(preparedPath, preparedBytes);
  await save(join(inputDirectory, `${project}-SOURCE-SELECTION.json`), manifestBytes);
  await save(join(inputDirectory, selected.scriptureWitness.corpusPath!), corpus);
  await save(join(inputDirectory, selected.scriptureWitness.sha256RecordPath!), `${corpusSha256}  synthetic.txt`);
  await save(join(inputDirectory, selected.scriptureWitness.validationPath!), [
    "STATUS: PASS", `OUTPUT_SHA256: ${corpusSha256}`, `OUTPUT_BYTES: ${corpus.byteLength}`,
    "BOOK_COUNT: 3", "CHAPTER_COUNT: 117",
    `VERSE_COUNT: ${chapters.reduce((sum, chapter) => sum + chapter.passage.endVerse, 0)}`,
    "ADDRESS_RECOVERY_UTF8_ERRORS: 0", "ADDRESS_RECOVERY_LENGTH_ERRORS: 0", "CHAPTER_VERSE_SEQUENCE_ERRORS: 0",
  ].join("\n"));
  await save(join(preparedDirectory, `${project}-BRM-PARSER-VALIDATION-V1.json`), JSON.stringify({
    status: "VALID", errors: [], warnings,
    summary: {
      selectedChapters: 117, uniqueChapters: 117, missingChapters: 0, duplicateChapters: 0, duplicateSelections: 0,
      invalidStatuses: 0, invalidStepSequences: 0, missingRequiredFields: 0, duplicateRequiredFields: 0,
      invalidSourceRanges: 0, coverageGaps: 0, coverageOverlaps: 0, sourceHashMismatches: 0,
      preparedPackageErrors: 0, parserWarnings: 3, databaseWritesPerformed: 0,
    },
  }));
  await save(join(preparedDirectory, `${project}-BRM-SOURCE-PRESERVATION-V1.json`),
    JSON.stringify({ sources: prepared.sourceFiles }));
  await save(join(preparedDirectory, `${project}-BRM-IMPORT-SUMMARY-V1.txt`), "database writes performed: 0");

  // Only the temporary loader's frozen identities change to bind synthetic bytes.
  const loader = join("scripts", "fingerprint", "preparedPackageInputs.ts");
  let inputs = await readFile(join(repositoryRoot, loader), "utf8");
  for (const [key, value] of Object.entries({
    prepared: hash(preparedBytes), manifest: hash(manifestBytes), corpus: corpusSha256,
  })) {
    const pattern = new RegExp(`(${key}: ")[0-9a-f]{64}(")`, "u");
    expect(inputs.match(pattern)).not.toBeNull();
    inputs = inputs.replace(pattern, `$1${value}$2`);
  }
  await save(join(root, loader), inputs);
  const validatorPath = join(root, "scripts", validatorName);
  const output = join(root, "local-output", "fingerprint-provisioning", "fp-provisioning-01", "sqlite-validation");
  await mkdir(output);
  const temp = join(root, "runner-temp");
  await mkdir(temp);
  await save(join(temp, "pre-existing"), "not owned by runner");
  const trace = join(root, "processes.jsonl");
  const preload = join(root, "lifecycle-probe.mjs");
  await save(preload, `
import fs from "node:fs";
import promises from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
const trace = (event, details = {}) => fs.appendFileSync(process.env.BRM_CLI_TRACE,
  JSON.stringify({ pid: process.pid, event, ...details }) + "\\n");
trace("start");
process.on("exit", (code) => trace("exit", { code }));
const watch = fs.watch;
fs.watch = (...args) => { trace("watch"); return watch(...args); };
const link = promises.link;
let publications = 0;
promises.link = async (...args) => {
  if (process.env.BRM_CLI_FAIL_PUBLICATION === "1" && ++publications === 2) {
    trace("publication-failure");
    throw Object.assign(new Error("SYNTHETIC_PUBLICATION_FAILURE"), { code: "EIO" });
  }
  return link(...args);
};
syncBuiltinESMExports();
`);
  return { root, output, temp, trace, preload, preparedPath, validatorPath };
}

async function run(pkg: Awaited<ReturnType<typeof syntheticPackage>>, args: string[] = [], publicationFailure = false) {
  const packageJson: { scripts: Record<string, string> } =
    JSON.parse(await readFile(join(repositoryRoot, "package.json"), "utf8"));
  const [node, script] = packageJson.scripts["fingerprint:validate-sqlite-import"]!.split(" ");
  expect(node).toBe("node");
  const result = await new Promise<{
    code: number; signal: string | null; killed: boolean; timeout: boolean; stdout: string; stderr: string;
  }>((accept) => {
    const child = execFile(process.execPath, [resolve(pkg.root, script!), ...args], {
      cwd: pkg.root, encoding: "utf8", timeout: 120000, maxBuffer: 1024 * 1024,
      env: { ...process.env, TEMP: pkg.temp, TMP: pkg.temp, TMPDIR: pkg.temp,
        NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ""} --import=${pathToFileURL(pkg.preload).href}`,
        BRM_CLI_TRACE: pkg.trace, BRM_CLI_FAIL_PUBLICATION: publicationFailure ? "1" : "0" },
    }, (error: ExecFileException | null, stdout, stderr) => {
      accept({ code: error ? typeof error.code === "number" ? error.code : -1 : 0,
        signal: error?.signal ?? null, killed: child.killed, timeout: child.killed,
        stdout, stderr });
    });
  });
  expect(result.timeout).toBe(false);
  expect(result.killed).toBe(false);
  expect(result.signal).toBeNull();
  const events: { pid: number; event: string; code?: number }[] =
    (await readFile(pkg.trace, "utf8")).trim().split("\n").map((line) => JSON.parse(line));
  expect(events.filter((entry) => entry.event === "watch")).toEqual([]);
  for (const started of events.filter((entry) => entry.event === "start")) {
    expect(events.some((entry) => entry.pid === started.pid && entry.event === "exit")).toBe(true);
    expect(() => process.kill(started.pid, 0)).toThrowError(expect.objectContaining({ code: "ESRCH" }));
  }
  expect(await readdir(pkg.temp)).toEqual(["pre-existing"]);
  expect(await readFile(join(pkg.temp, "pre-existing"), "utf8")).toBe("not owned by runner");
  return { ...result, events };
}

describe("One-shot SQLite acceptance CLI lifecycle", () => {
  it("executes every synthetic acceptance gate, verifies three outputs and exits naturally with no watcher or child", async () => {
    const pkg = await syntheticPackage();
    const result = await run(pkg);
    expect(result.stderr).toBe("");
    expect(result.code).toBe(0);
    expect(result.events.filter((entry) => entry.event === "start")).toHaveLength(2);
    expect((await readdir(pkg.output)).sort()).toEqual([...names].sort());
    const report = JSON.parse(await readFile(join(pkg.output, names[2]!), "utf8"));
    expect(report).toMatchObject({
      SQLITE_IMPORT_ACCEPTANCE: "PASS", chaptersProjected: 117, stepsProjected: 485,
      unresolvedResolutionsProjected: 2425, pressureNotAssessedSteps: 485, chapter39Rollback: "PASS",
      identicalReimport: "ALREADY_IMPORTED", partialHistory: "PARTIAL_TARGET_HISTORY_CONFLICT",
      correctedReimport: "CORRECTED_IMPORT_REQUIRES_AUTHORIZATION", conflictBusinessWrites: 0,
      preExportSemanticEquality: "PASS", fileReopenSemanticEquality: "PASS", reexportReopenSemanticEquality: "PASS",
      persistedCounts: { passage: 117, textual_witness_ref: 117, vocabulary_snapshot: 1,
        fingerprint_artifact: 117, fingerprint_revision: 117, fingerprint_step: 485, concept_resolution: 2425,
        concept_resolution_alternative: 0, concept_proposal: 0, review_decision: 0 },
    });
    expect(JSON.parse(result.stdout)).toEqual(report);
    expect(report.databaseSha256).toBe(hash(await readFile(join(pkg.output, names[0]!))));
    expect(await readFile(join(pkg.output, names[1]!), "utf8")).toContain("SQLITE_IMPORT_ACCEPTANCE: PASS");
  }, 150000);

  it.each(["existing-output", "invalid-hash", "rejected-path", "publication-failure", "build-failure"])(
    "exits nonzero on %s without false PASS, mixed outputs, temporary artifacts or persistent children", async (failure) => {
      const pkg = await syntheticPackage();
      if (failure === "existing-output") await save(join(pkg.output, names[0]!), "pre-existing database");
      if (failure === "invalid-hash") await writeFile(pkg.preparedPath, "corrupt");
      if (failure === "build-failure") await writeFile(pkg.validatorPath, "export {");
      const result = await run(pkg, failure === "rejected-path" ? ["--database=production.sqlite"] : [],
        failure === "publication-failure");
      expect(result.code).toBe(1);
      expect(result.stdout).not.toContain("PASS");
      expect(result.stderr).not.toContain('"SQLITE_IMPORT_ACCEPTANCE": "PASS"');
      const codes: Record<string, string> = {
        "existing-output": "DATABASE_FILE_ALREADY_EXISTS", "invalid-hash": "PREPARED_PACKAGE_HASH_MISMATCH",
        "rejected-path": "DISPOSABLE_PATH_REJECTED", "publication-failure": "SYNTHETIC_PUBLICATION_FAILURE",
        "build-failure": "FINGERPRINT_SQLITE_RUNNER_FAILED",
      };
      expect(result.stderr).toContain(codes[failure]);
      expect(await readdir(pkg.output)).toEqual(failure === "existing-output" ? [names[0]] : []);
      if (failure === "existing-output") {
        expect(await readFile(join(pkg.output, names[0]!), "utf8")).toBe("pre-existing database");
      }
      if (failure === "publication-failure") {
        expect(result.events.some((entry) => entry.event === "publication-failure")).toBe(true);
      }
    }, 150000,
  );

  it("propagates a child's real nonzero code rather than inferring success from stdout", async () => {
    const pkg = await syntheticPackage();
    await writeFile(pkg.validatorPath, `
export async function runFingerprintSqliteImportCli() {
  console.log("child finished");
  process.exitCode = 7;
}
`);
    const result = await run(pkg);
    expect(result.code).toBe(7);
    expect(result.stdout).toContain("child finished");
    expect(await readdir(pkg.output)).toEqual([]);
  }, 150000);
});
