import { afterEach, describe, expect, it } from "vitest";
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { execFile } from "node:child_process";
import { BibleLibrary, SimulatedInterruption } from "../../../scripts/bible/bibleLibrary.js";
import { sha256 } from "../../../scripts/bible/mergedLibrary.js";
import { packages } from "./mergedLibraryPilot.test.js";

const cleanup: Array<() => Promise<void>> = [];
const run = promisify(execFile);
afterEach(async () => { while (cleanup.length) await cleanup.pop()!(); });

async function setup() {
  const fixture = await packages();
  cleanup.push(fixture.dispose);
  const parent = await mkdtemp(join(tmpdir(), "brm-library-test-"));
  cleanup.push(() => rm(parent, { recursive: true, force: true }));
  const root = join(parent, "library");
  const sources: string[] = [];
  for (const source of fixture.sources) {
    const path = join(parent, `${source.code} Legacy Baseline v1`);
    await mkdir(path);
    await writeFile(join(path, `${source.code}.db`), source.databaseBytes);
    await writeFile(join(path, `${source.code}.txt`), source.contentBytes);
    await writeFile(join(path, `${source.code}.manifest.json`), JSON.stringify({
      format: "AloudBiblesContentIdentity", version: 1,
      works: { [`${source.code}.txt`]: {
        fileName: `${source.code}.txt`, byteLength: source.contentBytes.length,
        hashAlgorithm: "SHA-256", sha256: source.contentSha256,
      } },
    }));
    sources.push(path);
  }
  return { root, sources, packages: fixture.sources };
}

async function fingerprint(root: string) {
  const files = ["bibles.sqlite", "bibles.manifest.json"];
  return Promise.all(files.map(async (file) => {
    const bytes = await readFile(join(root, file));
    return [bytes.length, sha256(bytes)];
  }));
}

describe("durable Bible library lifecycle", () => {
  it("verifies and reconciles persisted SQLite in a fresh process outside the repository", async () => {
    const { root, sources } = await setup();
    await new BibleLibrary(root).installFromLocalPackage(sources[0]);
    const before = await fingerprint(root);
    const repositoryRoot = resolve(fileURLToPath(new URL("../../../", import.meta.url)));
    const viteNode = join(repositoryRoot, "node_modules", "vite-node", "vite-node.mjs");
    const probe = fileURLToPath(new URL("./fixtures/verifyFreshLibrary.ts", import.meta.url));
    const { stdout } = await run(process.execPath, [
      viteNode, "--root", repositoryRoot, "--script", probe, root,
    ], { cwd: repositoryRoot });
    expect(stdout).toContain("FRESH_LIBRARY_PROCESS_PASS");
    expect(await fingerprint(root)).toEqual(before);
  }, 20_000);

  it("installs, verifies without rewriting, removes and reinstalls", async () => {
    const { root, sources } = await setup();
    const library = new BibleLibrary(root);
    expect(await library.installFromLocalPackage(sources[0])).toBe("INSTALLED");
    const first = await library.inspectLibrary();
    expect(first).toMatchObject({ status: "HEALTHY", works: [{ code: "A" }] });
    expect(first.works[0].offsets).toEqual({ books: 0, chapters: 0, sections: 0, verses: 0 });
    expect(await new BibleLibrary(root).installFromLocalPackage(sources[1])).toBe("INSTALLED");
    const two = await new BibleLibrary(root).verifyLibrary();
    expect(two.works.map((work) => work.code)).toEqual(["A", "B"]);
    expect(two.works[1].offsets).toEqual({ books: 1, chapters: 1, sections: 1, verses: 1 });
    const bytes = await fingerprint(root);
    expect(await new BibleLibrary(root).installFromLocalPackage(sources[1])).toBe("ALREADY_INSTALLED");
    expect(await new BibleLibrary(root).reconcileLibrary()).toBe("NO_CHANGES");
    expect(await fingerprint(root)).toEqual(bytes);
    await expect(new BibleLibrary(root).removeWork("Z")).rejects.toThrow("WORK_NOT_INSTALLED");
    expect(await new BibleLibrary(root).removeWork("B")).toBe("REMOVED");
    expect((await new BibleLibrary(root).verifyLibrary()).works.map((entry) => entry.code)).toEqual(["A"]);
    expect(await new BibleLibrary(root).installFromLocalPackage(sources[1])).toBe("INSTALLED");
    expect((await new BibleLibrary(root).verifyLibrary()).works[1].offsets.books).toBe(1);
    expect((await readdir(join(root, "sources"))).sort()).toEqual(["A", "B"]);
  }, 20_000);

  it("rebuilds corrupt/missing manifest but refuses missing or mutated installed source", async () => {
    const { root, sources } = await setup();
    await new BibleLibrary(root).installFromLocalPackage(sources[0]);
    const original = await readFile(join(root, "bibles.manifest.json"));
    await writeFile(join(root, "bibles.manifest.json"), "{");
    expect((await new BibleLibrary(root).inspectLibrary()).status).toBe("RECONCILIATION_REQUIRED");
    expect(await new BibleLibrary(root).reconcileLibrary()).toBe("RECONCILED");
    expect(await readFile(join(root, "bibles.manifest.json"))).toEqual(original);
    await rm(join(root, "bibles.manifest.json"));
    await new BibleLibrary(root).reconcileLibrary();
    expect(await readFile(join(root, "bibles.manifest.json"))).toEqual(original);
    const active = join(root, "sources", "A", "A.txt");
    await rm(active);
    await expect(new BibleLibrary(root).reconcileLibrary()).rejects.toThrow("INSTALLED_SOURCE_MISSING");
    await writeFile(active, Buffer.from("12345"));
    await expect(new BibleLibrary(root).reconcileLibrary()).rejects.toThrow("INSTALLED_SOURCE_IDENTITY_MISMATCH");
  });

  it.each([
    ["STAGED", "install", []],
    ["SOURCE_PUBLISHED", "install", []],
    ["DATABASE_COMMITTED", "install", ["A"]],
    ["DATABASE_COMMITTED", "remove", []],
  ] as const)("reconciles fresh runtime after %s %s interruption", async (phase, kind, expected) => {
    const { root, sources } = await setup();
    if (kind === "remove") await new BibleLibrary(root).installFromLocalPackage(sources[0]);
    const interrupted = new BibleLibrary(root, (current, operation) => {
      if (current === phase && operation === kind) throw new SimulatedInterruption();
    });
    if (kind === "remove") await expect(interrupted.removeWork("A")).rejects.toBeInstanceOf(SimulatedInterruption);
    else await expect(interrupted.installFromLocalPackage(sources[0])).rejects.toBeInstanceOf(SimulatedInterruption);
    expect((await new BibleLibrary(root).inspectLibrary()).status).toBe("LOCKED");
    await expect(new BibleLibrary(root).reconcileLibrary()).rejects.toThrow("LIBRARY_MUTATION_LOCKED");
    expect(await new BibleLibrary(root).reconcileLibrary(true)).toBe("RECONCILED");
    const result = await new BibleLibrary(root).verifyLibrary();
    expect(result.status).toBe("HEALTHY");
    expect(result.works.map((work) => work.code)).toEqual(expected);
    expect(await readdir(join(root, "sources"))).toEqual(expected);
  });

  it("rejects concurrent mutation and conflicting identity without changing durable files", async () => {
    const { root, sources, packages } = await setup();
    await new BibleLibrary(root).installFromLocalPackage(sources[0]);
    const before = await fingerprint(root);
    const lock = join(root, ".brm-bible-library.lock");
    await writeFile(lock, "other operation", { flag: "wx" });
    await expect(new BibleLibrary(root).installFromLocalPackage(sources[1])).rejects.toThrow("LIBRARY_MUTATION_LOCKED");
    await rm(lock);
    const content = Buffer.from(packages[0].contentBytes);
    content[0] ^= 1;
    await writeFile(join(sources[0], "A.txt"), content);
    await expect(new BibleLibrary(root).installFromLocalPackage(sources[0])).rejects.toThrow("SOURCE_IDENTITY_MISMATCH");
    expect(await fingerprint(root)).toEqual(before);
  });

  it("quarantines an orphan, discards stale manifest entries, and rejects corrupt SQLite", async () => {
    const { root, sources } = await setup();
    await new BibleLibrary(root).installFromLocalPackage(sources[0]);
    const orphan = join(root, "sources", "B");
    await mkdir(orphan);
    await writeFile(join(orphan, "B.txt"), "orphan");
    await writeFile(join(root, "bibles.manifest.json"), JSON.stringify({
      format: "BRMMultiWorkBibleLibrary", version: 1, works: { B: {} },
    }));
    expect(await new BibleLibrary(root).reconcileLibrary()).toBe("RECONCILED");
    expect(await readdir(join(root, "sources"))).toEqual(["A"]);
    expect((await readdir(join(root, "trash"))).some((name) => name.startsWith("B-"))).toBe(true);
    expect(Object.keys(JSON.parse((await readFile(join(root, "bibles.manifest.json"))).toString()).works))
      .toEqual(["A"]);
    await writeFile(join(root, "bibles.sqlite"), "invalid SQLite");
    await expect(new BibleLibrary(root).reconcileLibrary()).rejects.toThrow("DATABASE_INTEGRITY_FAILURE");
  });

  it("rejects a valid but different source identity for an installed code", async () => {
    const { root, sources } = await setup();
    await new BibleLibrary(root).installFromLocalPackage(sources[0]);
    const before = await fingerprint(root);
    const content = Buffer.from(await readFile(join(sources[0], "A.txt")));
    content[0] ^= 1;
    await writeFile(join(sources[0], "A.txt"), content);
    const sourceManifest = join(sources[0], "A.manifest.json");
    const parsed = JSON.parse((await readFile(sourceManifest)).toString());
    parsed.works["A.txt"].sha256 = sha256(content);
    await writeFile(sourceManifest, JSON.stringify(parsed));
    await expect(new BibleLibrary(root).installFromLocalPackage(sources[0])).rejects.toThrow("INSTALLED_WORK_CONFLICT");
    expect(await fingerprint(root)).toEqual(before);
  });

  it("does not mistake a missing installed database for an empty library", async () => {
    const { root, sources } = await setup();
    await new BibleLibrary(root).installFromLocalPackage(sources[0]);
    await rm(join(root, "bibles.sqlite"));
    await expect(new BibleLibrary(root).verifyLibrary()).rejects.toThrow("DATABASE_INTEGRITY_FAILURE");
    await expect(new BibleLibrary(root).reconcileLibrary()).rejects.toThrow("DATABASE_INTEGRITY_FAILURE");
    expect(await readdir(join(root, "sources"))).toEqual(["A"]);
  });
});
