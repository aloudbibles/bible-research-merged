import { createHash } from "node:crypto";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  prepareFp02Project, publishFp02PreparedPackage,
} from "../../../scripts/run-fp02-prepared-import-pilot.js";

vi.mock("../../../src/platform/sqlite/SqliteFingerprintRepository.js", () => {
  throw new Error("Prepared generation must not load a persistence repository.");
});
vi.mock("../../../src/core/fingerprint/import/projectPreparedFingerprintImport.js", () => {
  throw new Error("Prepared generation must not load a persistence projection.");
});
vi.mock("node:sqlite", async (importOriginal) => {
  const sqlite = await importOriginal<typeof import("node:sqlite")>();
  return {
    ...sqlite,
    DatabaseSync: class extends sqlite.DatabaseSync {
      constructor(path: string, options?: import("node:sqlite").DatabaseSyncOptions) {
        expect(options?.readOnly).toBe(true);
        super(path, options);
      }
      prepare(sql: string) {
        expect(sql).toMatch(/^SELECT\b/u);
        return super.prepare(sql);
      }
      exec(): never { throw new Error("Prepared generation cannot execute SQLite writes."); }
    },
  };
});

const outputName = "FP-PROVISIONING-02-BRM-PREPARED-PROJECT-V1.json";
const temporaryDirectories: string[] = [];
async function temporaryDirectory() {
  const directory = await mkdtemp(join(tmpdir(), "brm-fp02-prepared-"));
  temporaryDirectories.push(directory);
  return directory;
}
afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })));
});

describe("FP02 exclusive Prepared publication", () => {
  const bytes = new TextEncoder().encode('{"synthetic":"publication fixture"}\n');

  it("publishes verified bytes and accepts an identical existing output without rewriting it", async () => {
    const directory = await temporaryDirectory();
    const nested = join(directory, "prepared");
    expect(await publishFp02PreparedPackage(nested, bytes)).toBe("CREATED");
    const path = join(nested, outputName);
    expect(await readFile(path)).toEqual(Buffer.from(bytes));
    expect(await publishFp02PreparedPackage(nested, bytes)).toBe("ALREADY_EXISTS");
    expect(await readFile(path)).toEqual(Buffer.from(bytes));
    expect(await readdir(nested)).toEqual([outputName]);
  });

  it("preserves conflicting existing output byte-exactly", async () => {
    const directory = await temporaryDirectory();
    const path = join(directory, outputName);
    const conflict = Buffer.from("preserve this conflicting output");
    await writeFile(path, conflict);
    await expect(publishFp02PreparedPackage(directory, bytes)).rejects.toThrow("FP02_OUTPUT_CONFLICT");
    expect(await readFile(path)).toEqual(conflict);
    expect(await readdir(directory)).toEqual([outputName]);
  });

  it("never overwrites a concurrent publication and cleans up its own temporary files", async () => {
    const directory = await temporaryDirectory();
    const other = new TextEncoder().encode("a different concurrent package");
    const results = await Promise.allSettled([
      publishFp02PreparedPackage(directory, bytes),
      publishFp02PreparedPackage(directory, other),
    ]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    const rejected = results.find((result) => result.status === "rejected");
    expect(rejected).toMatchObject({ reason: { message: expect.stringContaining("FP02_OUTPUT_CONFLICT") } });
    const saved = await readFile(join(directory, outputName));
    expect(saved.equals(Buffer.from(bytes)) || saved.equals(Buffer.from(other))).toBe(true);
    expect(await readdir(directory)).toEqual([outputName]);
  });
});

const evidenceDirectory = process.env.BRM_CUVS_EVIDENCE_DIRECTORY;
describe.skipIf(!evidenceDirectory)("FP02 verified real inputs (read-only evidence; no persistence)", () => {
  it("produces the exact 70/499 package identity and deterministic serialized hash", async () => {
    const candidate = await prepareFp02Project(process.cwd(), evidenceDirectory!);
    expect(candidate.project).toMatchObject({
      format: "BRMPreparedFingerprintProject", version: 1, projectId: "fp-provisioning-02", workCode: "CUVS",
      packageIdentity: "07140c2cca1b3328c59148dc4cb4b19ffd016c2100a4ba46125c1e3e9fa56bde",
      diagnostics: [],
    });
    expect(candidate.project.chapters).toHaveLength(70);
    expect(candidate.project.chapters.reduce((sum, chapter) => sum + chapter.steps.length, 0)).toBe(499);
    expect(candidate.project.orderedChapterIdentities[0]).toEqual({ bookCode: "Num", chapter: 1 });
    expect(candidate.project.orderedChapterIdentities.at(-1)).toEqual({ bookCode: "Deut", chapter: 34 });
    expect(new Set(candidate.project.chapters.map((chapter) => chapter.artifactKey)).size).toBe(70);
    expect(candidate.bytes.length).toBe(10405292);
    expect(candidate.contentHash).toBe("05b49681016f2e60d3dfc3971966c63f9cbabbae2212c421dd7cd5a852ba9921");
    expect(createHash("sha256").update(candidate.bytes).digest("hex")).toBe(candidate.contentHash);
    const directory = await temporaryDirectory();
    await publishFp02PreparedPackage(directory, candidate.bytes);
    const saved = await readFile(join(directory, outputName));
    expect(saved.equals(Buffer.from(candidate.bytes))).toBe(true);
    expect(JSON.parse(saved.toString("utf8"))).toEqual(candidate.project);
  }, 30000);
});
