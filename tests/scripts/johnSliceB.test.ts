import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  APPROVED_EMPTY_IDS,
  JOHN_ASSET_DIR,
  JOHN_SOURCE_DIR,
  REPOSITORY_ROOT,
  assetNames,
  buildManifest,
  check,
  manifestBytes,
  manifestBytes,
  parseJson,
  prepare,
  readFrozenSources,
  sha256Hex,
  validateAndSummarize,
  validateManifest,
} from "../../scripts/l2l3/prepareJohnSliceB.js";

async function copySources(prefix: string): Promise<{ readonly root: string; readonly sourceDir: string }> {
  const root = await mkdtemp(join(tmpdir(), prefix));
  const sourceDir = join(root, "docs", "pilots", "active", "l2-l3-john-1-3");
  const relativePaths = [
    "l2-output/john-1.l2.json",
    "l2-output/john-2.l2.json",
    "l2-output/john-3.l2.json",
    "l2-approval-manifest.json",
    "l3-output/john-1-3.l3.json",
    "l3-approval-manifest.json",
  ];
  for (const relativePath of relativePaths) {
    const source = join(JOHN_SOURCE_DIR, relativePath);
    const destination = join(sourceDir, relativePath);
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, await readFile(source));
  }
  return { root, sourceDir };
}

describe("John 1-3 Slice B preparation", () => {
  it("recomputes the exact authoritative L2/L3 inventory", async () => {
    const result = validateAndSummarize(await readFrozenSources());
    expect(result.summary.chapterStepCounts).toEqual({ "1": 7, "2": 4, "3": 5 });
    expect(result.summary.totalSteps).toBe(16);
    expect(result.summary.uniqueRecordIds).toBe(16);
    expect(result.summary.duplicateRecordIds).toBe(0);
    expect(result.summary.duplicateCanonicalAddresses).toBe(0);
    expect(result.summary.unresolvedTransformIssues).toBe(0);
    expect(result.summary.relationalTraits).toBe(14);
    expect(result.summary.interpretiveHotspots).toBe(1);
    expect(result.summary.referencedUniqueRecordIds).toBe(10);
    expect(result.summary.approvedEmptyRecordIds).toEqual([...APPROVED_EMPTY_IDS].sort());
    expect(result.summary.unknownL2ReferenceCount).toBe(0);
    expect(result.summary.invalidL3BindingCount).toBe(0);
  });

  it("rejects source hash mismatch and malformed JSON", async () => {
    const temp = await copySources("brm-john-b-negative-");
    try {
      await writeFile(join(temp.sourceDir, "l2-output/john-1.l2.json"), '{"broken":');
      await expect(readFrozenSources(temp.sourceDir)).rejects.toThrow(/malformed JSON|source hash mismatch/u);
    } finally {
      await rm(temp.root, { recursive: true, force: true });
    }
  });

  it("rejects duplicate L2 IDs and duplicate canonical addresses", async () => {
    const sources = await readFrozenSources();
    const john1 = sources.find((source) => source.role === "JOHN_1_L2")!;
    const artifact = parseJson(john1.bytes, "john-1");
    const cloned = JSON.parse(JSON.stringify(artifact)) as Record<string, unknown>;
    const steps = cloned.steps as Record<string, unknown>[];
    const firstIdentity = (steps[0]!.identity as Record<string, unknown>);
    const secondIdentity = (steps[1]!.identity as Record<string, unknown>);
    secondIdentity.record_id = firstIdentity.record_id;
    cloned.steps = steps;
    const changed = [...sources];
    changed[changed.indexOf(john1)] = { ...john1, bytes: new TextEncoder().encode(JSON.stringify(cloned)) };
    expect(() => validateAndSummarize(changed)).toThrow(/duplicate L2 Record IDs|duplicate canonical Step addresses/u);
  });

  it("rejects unknown L3 Record IDs", async () => {
    const sources = await readFrozenSources();
    const l3 = sources.find((source) => source.role === "JOHN_1_3_L3")!;
    const pkg = parseJson(l3.bytes, "john-l3");
    const traits = pkg.relational_traits as unknown[];
    (traits[0] as Record<string, unknown>).l2_record_ids = ["sha256:unknown"];
    const changed = [...sources];
    changed[changed.indexOf(l3)] = { ...l3, bytes: new TextEncoder().encode(JSON.stringify(pkg)) };
    expect(() => validateAndSummarize(changed)).toThrow(/unknown L2/u);
  });

  it("preserves approved-empty L3 behavior and validates the owner manifest", async () => {
    const manifest = buildManifest(await readFrozenSources());
    expect(() => validateManifest(manifest)).not.toThrow();
  });

  it("prepares exact copies and proves byte-identical second generation", async () => {
    const temp = await copySources("brm-john-b-determinism-");
    try {
      const assetDir = join(temp.root, "assets", "l2-l3-pilot", "john-1-3");
      const first = await prepare({ root: temp.root, sourceDir: temp.sourceDir, assetDir });
      const firstHashes = { ...first.hashes };
      await rm(assetDir, { recursive: true, force: true });
      const second = await prepare({ root: temp.root, sourceDir: temp.sourceDir, assetDir });
      expect(second.hashes).toEqual(firstHashes);
      await expect(check({ root: temp.root, sourceDir: temp.sourceDir, assetDir })).resolves.toBeTruthy();
      for (const name of assetNames()) {
        if (name === "approved-analysis-package.manifest.json") continue;
        const candidates = [
          join(temp.sourceDir, "l2-output", name),
          join(temp.sourceDir, "l3-output", name),
          join(temp.sourceDir, name),
        ];
        let source: Uint8Array | undefined;
        for (const candidate of candidates) {
          try {
            source = await readFile(candidate);
            break;
          } catch {
            // Try the next source location.
          }
        }
        expect(source).toBeDefined();
        expect(await readFile(join(assetDir, name))).toEqual(source);
      }
    } finally {
      await rm(temp.root, { recursive: true, force: true });
    }
  });

  it("detects corrupted assets and check-only performs no writes", async () => {
    await expect(check({ root: REPOSITORY_ROOT, assetDir: JOHN_ASSET_DIR })).resolves.toBeTruthy();
    const temp = await copySources("brm-john-b-check-");
    try {
      const assetDir = join(temp.root, "assets", "l2-l3-pilot", "john-1-3");
      await prepare({ root: temp.root, sourceDir: temp.sourceDir, assetDir });
      const before = await readdir(assetDir);
      await writeFile(join(assetDir, "john-1.l2.json"), "{}");
      await expect(check({ root: temp.root, sourceDir: temp.sourceDir, assetDir })).rejects.toThrow(/differs from source/u);
      expect(await readdir(assetDir)).toEqual(before);
    } finally {
      await rm(temp.root, { recursive: true, force: true });
    }
  });

  it("uses canonical manifest bytes and retains the complete John 3 Step 3 ID", async () => {
    const sources = await readFrozenSources();
    const manifest = buildManifest(sources);
    expect(JSON.parse(Buffer.from(manifestBytes(manifest)).toString("utf8"))).toEqual(manifest);
    expect(JSON.stringify(manifest)).toContain(
      "2985cf85356e9b7cb577939e62a1f1204f5d1e6cd90f8fe910d6cecc5b3915a5");
    expect(sha256Hex(sources[0]!.bytes))
      .toBe("8e1bf6b66b1a77e8a539699eafd960f8e64ea1d02e5f03c013e366bd91fbc1ae");
  });
});
