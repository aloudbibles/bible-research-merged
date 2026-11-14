import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import { grokTerminalEntry, parseGrokProvisioningBytes } from "../src/core/fingerprint/preparation/grokProvisioningParser.js";

const [command, file, flag] = process.argv.slice(2);
if (command !== "parse" || !file || (flag !== undefined && flag !== "--json")) {
  console.error("Usage: npm run fingerprint:parse-grok -- parse <artifact.txt> [--json]");
  process.exit(2);
}

const bytes = new Uint8Array(await readFile(file));
const result = parseGrokProvisioningBytes(bytes);
const sha256 = createHash("sha256").update(bytes).digest("hex");
const errors = result.diagnostics.filter((entry) => entry.severity === "ERROR");
const warnings = result.diagnostics.filter((entry) => entry.severity === "WARNING");
const summary = {
  file: basename(file), byteLength: bytes.byteLength, sha256, valid: result.valid,
  artifactVersion: result.artifactVersion, project: result.metadata.project,
  chapters: result.chapters.length, steps: result.stepCount, corrections: result.corrections.length,
  provisioningStatus: grokTerminalEntry(result.terminal, "PROVISIONING_STATUS")?.value ?? null,
  errors: errors.length, warnings: warnings.length,
};
if (flag === "--json") console.log(JSON.stringify({ summary, diagnostics: result.diagnostics }, null, 2));
else {
  console.log(Object.entries(summary).map(([key, value]) => `${key}: ${value}`).join("\n"));
  for (const entry of [...errors, ...warnings].slice(0, 50)) {
    console.log(`${entry.severity} ${entry.code} line ${entry.line ?? "-"}: ${entry.message}`);
  }
}
process.exit(result.valid ? 0 : 1);
