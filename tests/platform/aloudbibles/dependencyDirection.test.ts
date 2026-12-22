import { readdir, readFile } from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { scanModuleReferences } from "../../architecture/helpers/moduleReferenceScanner.js";

async function listTypeScriptFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map((entry) => {
      const entryPath = join(directory, entry.name);
      return entry.isDirectory()
        ? listTypeScriptFiles(entryPath)
        : entry.isFile() &&
            (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx"))
          ? [entryPath]
          : [];
    }),
  );
  return files.flat();
}

describe("Core dependency direction", () => {
  it("keeps the Node Bible lifecycle and Node mutation APIs out of browser production code", async () => {
    const files = await listTypeScriptFiles(resolve(process.cwd(), "src"));
    const violations: string[] = [];
    for (const file of files) {
      const source = await readFile(file, "utf8");
      for (const match of source.matchAll(/(?:from\s*|import\s*(?:\(\s*)?)["']([^"']+)["']/gm)) {
        if (/(?:^|\/)scripts\/bible(?:\/|$)|^node:(?:fs|path|child_process|module|crypto)(?:\/|$)/.test(match[1])) {
          violations.push(`${relative(process.cwd(), file)} -> ${match[1]}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it("keeps Comparison History application orchestration independent of UI and Platform", async () => {
    const applicationDirectory = resolve(
      process.cwd(),
      "src",
      "application",
      "comparison-history",
    );
    const files = await listTypeScriptFiles(applicationDirectory);
    const violations: string[] = [];

    for (const file of files) {
      const source = await readFile(file, "utf8");
      const imports = source.matchAll(
        /(?:from\s*|import\s*(?:\(\s*)?)["']([^"']+)["']/gm,
      );
      for (const match of imports) {
        const moduleName = match[1];
        if (
          moduleName === "react" ||
          moduleName.startsWith("react/") ||
          moduleName.split(/[\\/]/).includes("platform")
        ) {
          violations.push(`${relative(process.cwd(), file)} -> ${moduleName}`);
        }
      }
    }

    expect(violations).toEqual([]);
  });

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

  it("keeps Node filesystem imports out of production Platform code", async () => {
    const platformDirectory = resolve(process.cwd(), "src", "platform");
    const files = await listTypeScriptFiles(platformDirectory);
    const violations: string[] = [];

    for (const file of files) {
      const source = await readFile(file, "utf8");
      if (
        /(?:from\s*|import\s*(?:\(\s*)?)["']node:(?:fs|fs\/promises|path|os)(?:["/]|$)/m.test(
          source,
        )
      ) {
        violations.push(relative(process.cwd(), file));
      }
    }

    expect(violations).toEqual([]);
  });

  it("keeps concrete storage and legacy reading out of React presentation", async () => {
    const appFile = resolve(process.cwd(), "src", "App.tsx");
    const componentDirectory = resolve(process.cwd(), "src", "components");
    const files = [appFile, ...(await listTypeScriptFiles(componentDirectory))];
    const violations: string[] = [];

    for (const file of files) {
      const source = await readFile(file, "utf8");
      const relativeFile = relative(process.cwd(), file).replaceAll("\\", "/");
      const scan = scanModuleReferences(relativeFile, source,
        "presentation-free-of-concrete-storage-and-legacy-reading");
      expect(scan.parseErrors).toEqual([]);
      for (const reference of scan.references) {
        if (
          reference.kind !== "type-only" &&
          /(?:^|\/)platform(?:\/|$)/u.test(reference.specifier)
        ) {
          violations.push(`${relativeFile}:${reference.line} -> ${reference.specifier} [${reference.kind}]`);
        }
      }
      const forbiddenSource =
        /(?:SAMPLE_VERSES|SQL\.js|SqliteAloudBiblesRepositorySource|AloudBiblesReader|LegacyContentVerifier|Sha256Provider|LegacyTextDecoder|byteStart|byteLength|characterStart|characterLength|bStart|cStart|versesOffset)/i;
      if (forbiddenSource.test(source)) {
        violations.push(relativeFile);
      }
    }

    expect(violations).toEqual([]);
  });

  it("keeps Node filesystem imports out of browser Platform adapters", async () => {
    const browserDirectory = resolve(process.cwd(), "src", "platform", "browser");
    const files = await listTypeScriptFiles(browserDirectory);
    const violations: string[] = [];

    for (const file of files) {
      const source = await readFile(file, "utf8");
      if (
        /(?:from\s*|import\s*(?:\(\s*)?)["']node:(?:fs|fs\/promises|path|os)(?:["/]|$)/m.test(
          source,
        )
      ) {
        violations.push(relative(process.cwd(), file));
      }
    }

    expect(violations).toEqual([]);
  });
});
