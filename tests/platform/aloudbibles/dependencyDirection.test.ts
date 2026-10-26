import { readdir, readFile } from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

async function listTypeScriptFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map((entry) => {
      const entryPath = join(directory, entry.name);
      return entry.isDirectory()
        ? listTypeScriptFiles(entryPath)
        : entry.isFile() && entry.name.endsWith(".ts")
          ? [entryPath]
          : [];
    }),
  );
  return files.flat();
}

describe("Core dependency direction", () => {
  it("contains no imports from Platform", async () => {
    const coreDirectory = resolve(process.cwd(), "src", "core");
    const files = await listTypeScriptFiles(coreDirectory);
    const violations: string[] = [];

    for (const file of files) {
      const source = await readFile(file, "utf8");
      if (
        /(?:from\s*|import\s*(?:\(\s*)?)["'][^"']*platform(?:[\\/][^"']*)?["']/m.test(
          source,
        )
      ) {
        violations.push(relative(process.cwd(), file));
      }
    }

    expect(violations).toEqual([]);
  });
});
