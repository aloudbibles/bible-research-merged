import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFile, mkdtemp, mkdir, readFile, readdir, rm, symlink, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { scanFingerprintProvisioning } from "../../../../scripts/inventory-fingerprint-provisioning.js";
import { CANONICAL_BOOKS } from "../../../../src/core/scripture/standardBookStructure.js";
import { buildWholeBibleFingerprintInventory } from "../../../../src/core/fingerprint/inventory/buildWholeBibleFingerprintInventory.js";
import { validateWholeBibleFingerprintInventory } from "../../../../src/core/fingerprint/inventory/validateWholeBibleFingerprintInventory.js";
import { INVENTORY_PROJECTS } from "../../../../src/core/fingerprint/inventory/fingerprintInventoryTypes.js";
import { syntheticInputs } from "../import/fixtureFactory.js";

function execute(script: string, root: string): Promise<{ code: number; output: string }> {
  return new Promise((accept, reject) => {
    execFile(process.execPath, [
      resolve(process.cwd(), "node_modules", "vite-node", "dist", "cli.mjs"), "--script", script,
    ], { cwd: root, timeout: 15000 }, (error, stdout, stderr) => {
      if (!error) accept({ code: 0, output: stdout + stderr });
      else if (error.signal || typeof error.code !== "number") reject(error);
      else accept({ code: error.code, output: stdout + stderr });
    });
  });
}

describe("artifacts-only filesystem inventory", () => {
  it.runIf(process.env.BRM_INVENTORY_REAL_INPUT_PROBES === "1")(
    "preserves real CUVS inputs/reports while closing all three FP06 false-PASS paths in memory", async () => {
      const inputRoot = resolve(process.cwd(), "local-input", "fingerprint-provisioning");
      const outputRoot = resolve(process.cwd(), "local-output", "fingerprint-provisioning", "whole-bible-inventory");
      const names = [
        "WHOLE-BIBLE-PROVISIONING-INVENTORY-V1.json",
        "WHOLE-BIBLE-PROVISIONING-VALIDATION-V1.json",
        "WHOLE-BIBLE-PROVISIONING-SUMMARY-V1.txt",
      ];
      const reports = await Promise.all(names.map((name) => readFile(join(outputRoot, name))));
      const projects = await scanFingerprintProvisioning(inputRoot);
      const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
      const inventory = await buildWholeBibleFingerprintInventory({ projects, sha256 });
      const validation = validateWholeBibleFingerprintInventory(inventory);
      expect(validation.status).toBe("PASS");
      expect(validation.orderedIdentityEquality).toBe(true);
      expect(validation.summary).toMatchObject({
        PROJECTS_FOUND: 6, BOOKS_SELECTED: 66, CHAPTERS_SELECTED: 1189, UNIQUE_CHAPTERS: 1189,
        TOTAL_STEPS: 5588, FIRST_PASSAGE: "Gen.1", LAST_PASSAGE: "Rev.22",
      });
      expect(validation).toEqual(JSON.parse(reports[1]!.toString("utf8")));
      expect(inventory).toEqual(JSON.parse(reports[0]!.toString("utf8")));
      const fp01 = inventory.chapters.filter((chapter) => chapter.projectId === INVENTORY_PROJECTS[0]);
      expect(fp01).toHaveLength(117);
      expect(fp01.reduce((sum, chapter) => sum + chapter.stepCount, 0)).toBe(485);

      const fp06 = projects[5]!;
      const file = fp06.artifacts[0]!;
      const text = new TextDecoder("utf-8", { fatal: true }).decode(file.bytes);
      expect(text).toMatch(/^S01$/mu);
      const probes = [
        { name: "A", text: `WORK_CODE : OTHER\n${text}`, counter: "NON_CUVS_SELECTED_ARTIFACTS" },
        { name: "B", text: `**WORK\\_CODE:** OTHER\n${text}`, counter: "NON_CUVS_SELECTED_ARTIFACTS" },
        { name: "C", text: text.replace(/^S01$/mu, "S01\nSTATUS: FAILED"), counter: "INVALID_SELECTED_CHAPTER_STATUSES" },
      ];
      for (const probe of probes) {
        const changed = projects.map((project) => project === fp06 ? {
          ...project, artifacts: [{ ...file, bytes: new TextEncoder().encode(probe.text) }],
        } : project);
        const result = await buildWholeBibleFingerprintInventory({ projects: changed, sha256 });
        const checked = validateWholeBibleFingerprintInventory(result);
        expect.soft(checked.status, probe.name).toBe("FAIL");
        expect.soft(checked.summary[probe.counter], probe.name).toBe(1);
        if (probe.name !== "C") {
          expect.soft(result.artifacts.at(-1)).toMatchObject({ workCode: "OTHER", workCodeSource: "ARTIFACT" });
        } else {
          expect(checked.orderedIdentityEquality).toBe(true);
          expect.soft(checked.diagnostics).toContainEqual(expect.objectContaining({
            code: "INVALID_SELECTED_CHAPTER_STATUS", passageKey: "CUVS:Matt:1",
          }));
        }
      }
      const afterScan = await scanFingerprintProvisioning(inputRoot);
      for (const [index, project] of afterScan.entries()) {
        const before = projects[index]!;
        expect(project.projectId).toBe(before.projectId);
        expect(project.artifacts.map((artifact) => ({
          fileName: artifact.fileName, byteLength: artifact.bytes.byteLength, sha256: sha256(artifact.bytes),
        }))).toEqual(before.artifacts.map((artifact) => ({
          fileName: artifact.fileName, byteLength: artifact.bytes.byteLength, sha256: sha256(artifact.bytes),
        })));
        expect(project.manifestBytes ? sha256(project.manifestBytes) : null)
          .toBe(before.manifestBytes ? sha256(before.manifestBytes) : null);
      }
      const savedReports = await Promise.all(names.map((name) => readFile(join(outputRoot, name))));
      expect(savedReports.every((saved, index) => saved.equals(reports[index]!))).toBe(true);
    }, 15000,
  );

  it("reads only top-level artifact TXT and FP01 manifest, never excluded trees or nested artifacts", async () => {
    const root = await mkdtemp(join(tmpdir(), "fingerprint-inventory-"));
    try {
      const project = join(root, "fp-provisioning-01");
      for (const directory of ["artifacts", "artifacts/nested.txt", "audit", "archive", "scripture", "checkpoints", "prepared", "output"]) {
        await mkdir(join(project, directory), { recursive: true });
        await writeFile(join(project, directory, "excluded.txt"), "not an artifact");
      }
      await writeFile(join(project, "artifacts", "z.txt"), "last");
      await writeFile(join(project, "artifacts", "a.TXT"), "first");
      await writeFile(join(project, "artifacts", "not-json.json"), "{");
      await writeFile(join(project, "FP-PROVISIONING-01-SOURCE-SELECTION.json"), "{}");
      await mkdir(join(root, "fp-provisioning-99", "artifacts"), { recursive: true });
      await writeFile(join(root, "fp-provisioning-99", "artifacts", "extra.txt"), "out of scope");
      const projects = await scanFingerprintProvisioning(root);
      expect(projects).toHaveLength(6);
      expect(projects[0]?.artifacts.map((file) => file.fileName)).toEqual(["a.TXT", "excluded.txt", "z.txt"]);
      expect(new TextDecoder().decode(projects[0]?.manifestBytes ?? undefined)).toBe("{}");
      expect(projects[1]?.exists).toBe(false);
    } finally {
      await rm(root, { recursive: true });
    }
  });

  it("distinguishes absent artifact directories from empty ones", async () => {
    const root = await mkdtemp(join(tmpdir(), "fingerprint-inventory-"));
    try {
      await mkdir(join(root, "fp-provisioning-02"));
      await mkdir(join(root, "fp-provisioning-03", "artifacts"), { recursive: true });
      const projects = await scanFingerprintProvisioning(root);
      expect(projects[1]).toMatchObject({ exists: true, artifactsDirectoryExists: false, artifacts: [] });
      expect(projects[2]).toMatchObject({ exists: true, artifactsDirectoryExists: true, artifacts: [] });
    } finally {
      await rm(root, { recursive: true });
    }
  });

  it("rejects a project junction instead of following it", async () => {
    const root = await mkdtemp(join(tmpdir(), "fingerprint-inventory-"));
    const target = await mkdtemp(join(tmpdir(), "fingerprint-inventory-target-"));
    const link = join(root, "fp-provisioning-01");
    try {
      await symlink(target, link, "junction");
      await expect(scanFingerprintProvisioning(root)).rejects.toThrow("INVENTORY_SCOPE_VIOLATION");
    } finally {
      await unlink(link);
      await rm(root, { recursive: true });
      await rm(target, { recursive: true });
    }
  });

  it("executes the documented CLI, verifies identical reruns and preserves reports on changed bytes", async () => {
    const root = await mkdtemp(join(tmpdir(), "fingerprint-inventory-cli-"));
    try {
      await mkdir(join(root, "scripts"));
      await symlink(resolve(process.cwd(), "src"), join(root, "src"), "junction");
      await symlink(resolve(process.cwd(), "node_modules"), join(root, "node_modules"), "junction");
      const script = join(root, "scripts", "inventory-fingerprint-provisioning.ts");
      await copyFile(resolve(process.cwd(), "scripts", "inventory-fingerprint-provisioning.ts"), script);
      const bounds = [[1, 3], [4, 5], [6, 17], [18, 22], [23, 39], [40, 66]] as const;
      const base = syntheticInputs();
      for (let index = 0; index < INVENTORY_PROJECTS.length; index += 1) {
        const project = join(root, "local-input", "fingerprint-provisioning", INVENTORY_PROJECTS[index]!);
        await mkdir(join(project, "artifacts"), { recursive: true });
        const [first, last] = bounds[index]!;
        const text = CANONICAL_BOOKS.filter((book) => book.bookNumber >= first && book.bookNumber <= last)
          .flatMap((book) => Array.from({ length: book.chapterCount }, (_, chapter) =>
            `PASSAGE: ${book.title} ${chapter + 1}\nSTATUS: COMPLETED\nS01\nsourceSummary: Synthetic`,
          )).join("\n");
        await writeFile(join(project, "artifacts", "synthetic.txt"), index === 0 ? base.sourceBytes : text);
        if (index === 0) {
          await writeFile(join(project, "FP-PROVISIONING-01-SOURCE-SELECTION.json"), JSON.stringify(base.manifest));
        }
      }
      const first = await execute(script, root);
      expect(first.code).toBe(0);
      expect(first.output).toContain("WHOLE_BIBLE_INVENTORY_STATUS: PASS");
      const directory = join(root, "local-output", "fingerprint-provisioning", "whole-bible-inventory");
      const names = (await readdir(directory)).sort();
      expect(names).toEqual([
        "WHOLE-BIBLE-PROVISIONING-INVENTORY-V1.json",
        "WHOLE-BIBLE-PROVISIONING-SUMMARY-V1.txt",
        "WHOLE-BIBLE-PROVISIONING-VALIDATION-V1.json",
      ]);
      const saved = await Promise.all(names.map((name) => readFile(join(directory, name))));
      expect(await execute(script, root)).toEqual(first);
      const source = join(root, "local-input", "fingerprint-provisioning", "fp-provisioning-06", "artifacts", "synthetic.txt");
      const text = await readFile(source, "utf8");
      await writeFile(source, text.replace("Synthetic", "Different"));
      const changed = await execute(script, root);
      expect(changed.code).not.toBe(0);
      expect(changed.output).toContain("SOURCE_IDENTITY_OR_REPORT_CONFLICT");
      expect(await Promise.all(names.map((name) => readFile(join(directory, name))))).toEqual(saved);
    } finally {
      await rm(root, { recursive: true });
    }
  }, 45000);
});
