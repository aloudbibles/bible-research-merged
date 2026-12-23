import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, readdir, unlink, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { deterministicJson } from "../src/core/fingerprint/import/deterministicJson.js";
import { buildWholeBibleFingerprintInventory } from "../src/core/fingerprint/inventory/buildWholeBibleFingerprintInventory.js";
import { validateWholeBibleFingerprintInventory } from "../src/core/fingerprint/inventory/validateWholeBibleFingerprintInventory.js";
import {
  INVENTORY_PROJECTS, compareInventoryText,
  type InventoryProjectInput,
} from "../src/core/fingerprint/inventory/fingerprintInventoryTypes.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outputNames = [
  "WHOLE-BIBLE-PROVISIONING-INVENTORY-V1.json",
  "WHOLE-BIBLE-PROVISIONING-VALIDATION-V1.json",
  "WHOLE-BIBLE-PROVISIONING-SUMMARY-V1.txt",
] as const;

function missing(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT";
}

async function inspect(path: string): Promise<Awaited<ReturnType<typeof lstat>> | null> {
  try {
    const stat = await lstat(path);
    if (stat.isSymbolicLink()) throw new Error(`INVENTORY_SCOPE_VIOLATION: links are not allowed: ${path}`);
    return stat;
  } catch (error) {
    if (missing(error)) return null;
    throw error;
  }
}

async function directoryExists(path: string): Promise<boolean> {
  const stat = await inspect(path);
  if (stat && !stat.isDirectory()) throw new Error(`INVENTORY_SCOPE_VIOLATION: expected directory: ${path}`);
  return stat !== null;
}

async function readOptionalFile(path: string): Promise<Uint8Array | null> {
  const stat = await inspect(path);
  if (!stat) return null;
  if (!stat.isFile()) throw new Error(`INVENTORY_SCOPE_VIOLATION: expected regular file: ${path}`);
  return readFile(path);
}

export async function scanFingerprintProvisioning(inputRoot: string): Promise<readonly InventoryProjectInput[]> {
  const rootExists = await directoryExists(inputRoot);
  const projects: InventoryProjectInput[] = [];
  for (const projectId of INVENTORY_PROJECTS) {
    const projectDirectory = join(inputRoot, projectId);
    const exists = rootExists && await directoryExists(projectDirectory);
    const artifactsDirectory = join(projectDirectory, "artifacts");
    const artifactsDirectoryExists = exists && await directoryExists(artifactsDirectory);
    const artifacts = [];
    if (artifactsDirectoryExists) {
      const entries = await readdir(artifactsDirectory, { withFileTypes: true });
      for (const entry of entries.sort((a, b) => compareInventoryText(a.name, b.name))) {
        if (!/\.txt$/iu.test(entry.name)) continue;
        const path = join(artifactsDirectory, entry.name);
        const stat = await inspect(path);
        if (!stat || stat.isDirectory()) continue;
        if (!stat.isFile()) throw new Error(`INVENTORY_SCOPE_VIOLATION: expected TXT file: ${path}`);
        artifacts.push({ fileName: entry.name, bytes: await readFile(path) });
      }
    }
    projects.push({
      projectId, exists, artifactsDirectoryExists, artifacts,
      manifestBytes: exists && projectId === INVENTORY_PROJECTS[0]
        ? await readOptionalFile(join(projectDirectory, "FP-PROVISIONING-01-SOURCE-SELECTION.json"))
        : null,
    });
  }
  return projects;
}

async function outputDirectory(): Promise<string> {
  let current = root;
  for (const name of ["local-output", "fingerprint-provisioning", "whole-bible-inventory"]) {
    current = join(current, name);
    if (!await directoryExists(current)) await mkdir(current);
  }
  return current;
}

export async function runFingerprintProvisioningInventory(): Promise<void> {
  if (process.argv.slice(2).length > 0) throw new Error("Inventory V1 accepts no paths or command-line options.");
  await directoryExists(join(root, "local-input"));
  const projects = await scanFingerprintProvisioning(join(root, "local-input", "fingerprint-provisioning"));
  const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
  const inventory = await buildWholeBibleFingerprintInventory({ projects, sha256 });
  const validation = validateWholeBibleFingerprintInventory(inventory);
  const summaryText = [
    `WHOLE_BIBLE_INVENTORY_STATUS: ${validation.status}`,
    ...Object.entries(validation.summary).map(([key, value]) => `${key}: ${value}`),
    ...validation.diagnostics.map((entry) =>
      `${entry.severity} ${entry.code}: ${entry.projectId ?? "-"} ${entry.passageKey ?? "-"} ${entry.message}`,
    ),
    "",
  ].join("\n");
  const payloads = [deterministicJson(inventory), deterministicJson(validation), summaryText];
  const output = await outputDirectory();
  const existing = await Promise.all(outputNames.map((name) => readOptionalFile(join(output, name))));
  if (existing.some((bytes) => bytes !== null)) {
    if (!existing.every((bytes, index) =>
      bytes !== null && Buffer.from(bytes).equals(Buffer.from(payloads[index]!, "utf8")),
    )) throw new Error("SOURCE_IDENTITY_OR_REPORT_CONFLICT: previous inventory differs or is partial; existing outputs preserved.");
  } else {
    const created: string[] = [];
    try {
      for (let index = 0; index < outputNames.length; index += 1) {
        const path = join(output, outputNames[index]!);
        await writeFile(path, payloads[index]!, { encoding: "utf8", flag: "wx" });
        created.push(path);
        const saved = await readFile(path);
        if (!saved.equals(Buffer.from(payloads[index]!, "utf8"))) {
          throw new Error(`Inventory report read-back mismatch: ${path}`);
        }
      }
    } catch (error) {
      await Promise.all(created.map((path) => unlink(path)));
      throw error;
    }
  }
  console.log(summaryText);
  console.log("OUTPUT_SHA256:");
  for (let index = 0; index < outputNames.length; index += 1) {
    console.log(`${outputNames[index]}: ${sha256(new TextEncoder().encode(payloads[index]!))}`);
  }
  if (validation.status !== "PASS") process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await runFingerprintProvisioningInventory();
}
