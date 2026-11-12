import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("Fingerprint inventory dependency direction", () => {
  it("keeps pure inventory Core free of runtime, persistence and UI dependencies", async () => {
    const root = resolve(process.cwd(), "src", "core", "fingerprint", "inventory");
    const files = (await readdir(root)).filter((name) => name.endsWith(".ts"));
    const contents = await Promise.all(files.map((name) => readFile(join(root, name), "utf8")));
    expect(contents.filter((source) =>
      /(?:from|import)\s*(?:\(\s*)?["'][^"']*(?:node:|platform|sqlite|browser|react|sql\.js|projectPreparedFingerprintImport)/u.test(source),
    )).toEqual([]);
    expect(contents.filter((source) =>
      /\b(?:window|document|indexedDB|localStorage|sessionStorage|Date\.now|Math\.random)\b/u.test(source),
    )).toEqual([]);
  });

  it("keeps the CLI out of SQLite, Prepared Import and production composition", async () => {
    const source = await readFile(resolve(process.cwd(), "scripts", "inventory-fingerprint-provisioning.ts"), "utf8");
    expect(/(?:from|import)\s*(?:\(\s*)?["'][^"']*(?:sqlite|platform|prepareFingerprintImport|projectPreparedFingerprintImport|main\.tsx)/iu.test(source))
      .toBe(false);
  });
});
