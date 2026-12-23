import { afterEach, describe, expect, it, vi } from "vitest";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BibleLibrary } from "../../../scripts/bible/bibleLibrary.js";
import { LibraryError } from "../../../scripts/bible/bibleLibraryPort.js";
import { nodeBibleLibraryPort as port } from "../../../scripts/bible/nodeBibleLibraryPort.js";

const cleanup: string[] = [];
afterEach(async () => {
  vi.restoreAllMocks();
  while (cleanup.length) await rm(cleanup.pop()!, { recursive: true, force: true });
});

async function root(): Promise<string> {
  const path = await mkdtemp(join(tmpdir(), "brm-node-port-"));
  cleanup.push(path);
  return path;
}

describe("Node Bible library filesystem/runtime port", () => {
  it("preserves root and package-source authority and rejects traversal", async () => {
    const directory = await root();
    const library = join(directory, "library");
    expect(port.libraryRoot(library)).toBe(library);
    expect(() => port.libraryRoot(join(process.cwd(), "not-an-authorized-root")))
      .toThrow(new LibraryError("LIBRARY_ROOT_REJECTED"));
    expect(() => port.sourceRoot(join(library, "sources", "KJV"), library))
      .toThrow(new LibraryError("SOURCE_ROOT_REJECTED"));
    expect(port.sourceRoot(join(directory, "KJV Legacy Baseline v1"), library).code).toBe("KJV");
    expect(() => port.scripturePath(library, "KJV", "sources/KJV/../CUVS.txt")).toThrow();
  });

  it("exclusively creates synced files, verifies replacement against prior bytes, and moves directories", async () => {
    const directory = await root();
    const file = join(directory, "bibles.sqlite");
    await port.writeExclusiveSynced(file, port.encode("first"));
    await expect(port.writeExclusiveSynced(file, port.encode("wrong"))).rejects.toMatchObject({ code: "EEXIST" });
    await expect(port.atomicBytes(file, port.encode("third"), port.encode("stale")))
      .rejects.toThrow(new LibraryError("LIBRARY_CONCURRENT_CHANGE"));
    expect(await readFile(file, "utf8")).toBe("first");
    await port.atomicBytes(file, port.encode("second"), port.encode("first"));
    expect(await readFile(file, "utf8")).toBe("second");
    expect((await port.children(directory)).sort()).toEqual(["bibles.sqlite"]);
    const staged = join(directory, "staging");
    await mkdir(staged);
    await writeFile(join(staged, "KJV.txt"), "text");
    const published = join(directory, "sources");
    await port.move(staged, published);
    expect(await port.kind(join(published, "KJV.txt"))).toBe("file");
    await port.remove(published, true);
    expect(await port.children(published)).toEqual([]);
  });

  it("injects the Node runtime through the lifecycle without changing empty-library inspection", async () => {
    const directory = await root();
    const optionalBytes = vi.fn(port.optionalBytes);
    const runtime = { ...port, optionalBytes };
    const library = new BibleLibrary(join(directory, "library"), undefined, runtime);
    expect((await library.verifyLibrary()).status).toBe("RECONCILIATION_REQUIRED");
    expect(await library.reconcileLibrary()).toBe("RECONCILED");
    expect((await library.verifyLibrary()).status).toBe("HEALTHY");
    expect(optionalBytes).toHaveBeenCalled();
  });
});
