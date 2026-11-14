import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { normalizeGrokProvisioning } from "../../../src/core/fingerprint/preparation/grokProvisioningNormalizer.js";
import { grokTerminalEntry, parseGrokProvisioningBytes } from "../../../src/core/fingerprint/preparation/grokProvisioningParser.js";

const root = join(process.cwd(), "local-input", "fingerprint-provisioning");
const projects = [
  { id: "FP-PROVISIONING-03", dir: "fp-provisioning-03", chapters: 249, steps: 1163, sha: "79139283bbe86fbc17324d7cb1968ce493158b0134b40d12f1eebd3b79409b66", version: "V0.5", corrections: 0 },
  { id: "FP-PROVISIONING-04", dir: "fp-provisioning-04", chapters: 243, steps: 941, sha: "4867226c75da85473700a5aa6127dbc82c50d3438b3de2e587d491105196083f", version: "V0.5", corrections: 0 },
  { id: "FP-PROVISIONING-05", dir: "fp-provisioning-05", chapters: 250, steps: 1148, sha: "ab7a69915660e90eacd2a9d2910e40495eb668258b8d1677807418cb6ffb50c2", version: "V0.5", corrections: 0 },
  { id: "FP-PROVISIONING-06", dir: "fp-provisioning-06", chapters: 260, steps: 1352, sha: "07d7dbf819dc59581147600d62bf248b6a1cfdb89b1d4ae2f61502ee9ee2ad81", version: "V0.5R", corrections: 1 },
];

function load(dir: string): Uint8Array | null {
  const folder = join(root, dir, "artifacts");
  if (!existsSync(folder)) return null;
  const files = readdirSync(folder).filter((name) => name.endsWith(".txt"));
  return files.length === 1 ? new Uint8Array(readFileSync(join(folder, files[0]!))) : null;
}

const available = projects.every((project) => load(project.dir) !== null);

describe.skipIf(!available)("Grok FP03-FP06 real artifacts (ignored local input, read-only)", () => {
  it("parses every artifact with exact counts and no errors, then normalizes it", () => {
    let chapters = 0;
    let steps = 0;
    for (const project of projects) {
      const bytes = load(project.dir)!;
      expect(createHash("sha256").update(bytes).digest("hex")).toBe(project.sha);
      const parsed = parseGrokProvisioningBytes(bytes);
      expect(parsed.diagnostics.filter((entry) => entry.severity === "ERROR")).toEqual([]);
      expect(parsed.valid).toBe(true);
      expect(parsed.artifactVersion).toBe(project.version);
      expect(parsed.corrections).toHaveLength(project.corrections);
      expect(parsed.chapters).toHaveLength(project.chapters);
      expect(parsed.stepCount).toBe(project.steps);
      expect(grokTerminalEntry(parsed.terminal, "TOTAL_STEPS")!.value).toBe(String(project.steps));
      const prepared = normalizeGrokProvisioning(parsed, {
        projectId: project.id, workCode: "CUVS", source: { sourceId: project.id, sha256: project.sha, byteLength: bytes.byteLength },
      });
      expect(prepared).toHaveLength(project.chapters);
      expect(prepared.reduce((sum, chapter) => sum + chapter.steps.length, 0)).toBe(project.steps);
      chapters += prepared.length;
      steps += parsed.stepCount;
    }
    expect([chapters, steps]).toEqual([1002, 4604]);
  });

  it("keeps whole-Bible chapters unique across the four projects", () => {
    const keys = new Set<string>();
    for (const project of projects) {
      const parsed = parseGrokProvisioningBytes(load(project.dir)!);
      const prepared = normalizeGrokProvisioning(parsed, {
        projectId: project.id, workCode: "CUVS", source: { sourceId: project.id, sha256: project.sha, byteLength: 1 },
      });
      for (const chapter of prepared) keys.add(`${chapter.bookCode}.${chapter.chapter}`);
    }
    expect(keys.size).toBe(1002);
  });
});
