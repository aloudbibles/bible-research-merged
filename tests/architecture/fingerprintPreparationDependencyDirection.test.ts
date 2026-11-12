import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { createScanner, LanguageVariant, SyntaxKind } from "typescript/unstable/ast";

async function sourceFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  return (await Promise.all(entries.map((entry) => entry.isDirectory() ? sourceFiles(join(directory, entry.name)) :
    Promise.resolve(/\.[cm]?[jt]sx?$/u.test(entry.name) ? [join(directory, entry.name)] : [])))).flat();
}

interface Token {
  readonly kind: SyntaxKind;
  readonly value: string;
}

function scanTokens(source: string): readonly Token[] {
  const scanner = createScanner(true, LanguageVariant.Standard, source);
  const tokens: Token[] = [];
  const substitutions: number[] = [];
  let depth = 0;
  let previousEnd = -1;
  for (;;) {
    let kind = scanner.scan();
    if (kind === SyntaxKind.SlashToken && (tokens.length === 0 || [
      SyntaxKind.EqualsToken, SyntaxKind.EqualsGreaterThanToken, SyntaxKind.OpenParenToken,
      SyntaxKind.OpenBracketToken, SyntaxKind.CommaToken, SyntaxKind.ColonToken, SyntaxKind.ReturnKeyword,
      SyntaxKind.ExclamationToken, SyntaxKind.QuestionToken, SyntaxKind.BarBarToken,
      SyntaxKind.AmpersandAmpersandToken, SyntaxKind.QuestionQuestionToken,
    ].includes(tokens.at(-1)!.kind))) {
      kind = scanner.reScanSlashToken();
    }
    if (kind === SyntaxKind.CloseBraceToken && substitutions.at(-1) === depth) {
      kind = scanner.reScanTemplateToken(false);
      substitutions.pop();
    }
    if (kind === SyntaxKind.OpenBraceToken) depth++;
    else if (kind === SyntaxKind.CloseBraceToken) depth--;
    if (kind === SyntaxKind.TemplateHead || kind === SyntaxKind.TemplateMiddle) substitutions.push(depth);
    if (kind === SyntaxKind.EndOfFile) return tokens;
    if (scanner.getTokenEnd() <= previousEnd) {
      throw new Error(`Preparation dependency scanner failed to advance at ${previousEnd}: ${source.slice(previousEnd - 80, previousEnd + 80)}`);
    }
    previousEnd = scanner.getTokenEnd();
    tokens.push({ kind, value: scanner.getTokenValue() });
  }
}

function moduleReferences(tokens: readonly Token[]): readonly (string | null)[] {
  const references: (string | null)[] = [];
  const literal = (token: Token | undefined) =>
    token?.kind === SyntaxKind.StringLiteral || token?.kind === SyntaxKind.NoSubstitutionTemplateLiteral;
  for (const [index, token] of tokens.entries()) {
    const callStart = index + (tokens[index + 1]?.kind === SyntaxKind.QuestionDotToken ? 2 : 1);
    if ((token.kind === SyntaxKind.ImportKeyword || token.kind === SyntaxKind.RequireKeyword ||
        (token.kind === SyntaxKind.Identifier && token.value === "require")) &&
        tokens[callStart]?.kind === SyntaxKind.OpenParenToken) {
      const end = tokens[callStart + 2]?.kind;
      references.push(literal(tokens[callStart + 1]) && (end === SyntaxKind.CloseParenToken || end === SyntaxKind.CommaToken)
        ? tokens[callStart + 1]!.value : null);
    } else if (token.kind === SyntaxKind.ImportKeyword && literal(tokens[index + 1])) {
      references.push(tokens[index + 1]!.value);
    } else if (token.kind === SyntaxKind.ImportKeyword || token.kind === SyntaxKind.ExportKeyword) {
      for (let cursor = index + 1; cursor < tokens.length; cursor++) {
        const next = tokens[cursor]!;
        if ([SyntaxKind.SemicolonToken, SyntaxKind.ImportKeyword, SyntaxKind.ExportKeyword].includes(next.kind)) break;
        if (next.kind === SyntaxKind.FromKeyword && literal(tokens[cursor + 1])) {
          references.push(tokens[cursor + 1]!.value);
          break;
        }
      }
    }
  }
  return references;
}

function preparationViolations(source: string): readonly string[] {
  const tokens = scanTokens(source);
  const violations = moduleReferences(tokens).flatMap((specifier) =>
    specifier === null ? ["unresolved runtime dependency"] :
      /node:|(?:^|\/)(?:fs|path|crypto)(?:\/|$)|platform|scripts\/|sqlite|browser|react|sql\.js/iu.test(specifier.replace(/\\/gu, "/"))
        ? [specifier] : []);
  for (const [index, token] of tokens.entries()) {
    if (token.kind !== SyntaxKind.Identifier) continue;
    if (/^(?:window|document|indexedDB|localStorage|sessionStorage|bStart|bLength|cStart)$/u.test(token.value)) {
      violations.push(token.value);
    }
    let path = token.value;
    for (let cursor = index + 1; cursor < tokens.length;) {
      if (tokens[cursor]!.kind === SyntaxKind.QuestionDotToken &&
          tokens[cursor + 1]?.kind === SyntaxKind.OpenBracketToken) cursor++;
      if ([SyntaxKind.DotToken, SyntaxKind.QuestionDotToken].includes(tokens[cursor]!.kind) &&
          tokens[cursor + 1]?.kind === SyntaxKind.Identifier) {
        path += `.${tokens[cursor + 1]!.value}`;
        cursor += 2;
      } else if (tokens[cursor]!.kind === SyntaxKind.OpenBracketToken) {
        const key = tokens[cursor + 1];
        if ((key?.kind === SyntaxKind.StringLiteral || key?.kind === SyntaxKind.NoSubstitutionTemplateLiteral) &&
            tokens[cursor + 2]?.kind === SyntaxKind.CloseBracketToken) {
          path += `.${key.value}`;
          cursor += 3;
        } else {
          if (/^(?:globalThis|(?:globalThis\.)?(?:Date|Math|crypto))$/u.test(path)) {
            violations.push(`unresolved runtime access: ${path}`);
          }
          break;
        }
      } else break;
      if (/^(?:globalThis\.)?(?:Date\.now|Math\.random|crypto\.randomUUID)$/u.test(path) ||
          /^globalThis\.(?:window|document|indexedDB|localStorage|sessionStorage)$/u.test(path)) violations.push(path);
    }
  }
  if (source.includes("C:\\BibleResearch")) violations.push("physical source path");
  return violations;
}

describe("Preparation dependency direction", () => {
  it("keeps all preparation Core files independent of runtime, storage, UI, clocks and paths", async () => {
    const files = await sourceFiles(resolve("src", "core", "fingerprint", "preparation"));
    for (const file of files) {
      const source = await readFile(file, "utf8");
      expect(preparationViolations(source), file).toEqual([]);
    }
  });

  it("keeps the Node-only read adapter out of production composition and presentation", async () => {
    const files = await sourceFiles(resolve("src"));
    for (const file of files) {
      const tokens = scanTokens(await readFile(file, "utf8"));
      expect(moduleReferences(tokens).filter((reference) => reference?.includes("CuvsLegacySqliteEvidence")), file).toEqual([]);
    }
  });

  it("opens SQLite explicitly read-only and uses only SELECT statements without persistence dependencies", async () => {
    const source = await readFile(resolve("scripts", "scripture", "CuvsLegacySqliteEvidence.ts"), "utf8");
    expect(source).toContain("{ readOnly: true }");
    expect(source).not.toMatch(/\b(?:SqliteFingerprintRepository|initializeSchema|VACUUM|PRAGMA|INSERT|UPDATE|DELETE|BEGIN|COMMIT|exec)\b/u);
    expect(source).not.toMatch(/\b(?:writeFile|appendFile|copyFile|mkdir|unlink|rename)\b/u);
  });

  it.each([
    "node:fs", "node:fs/promises", "fs", "fs/promises", "node:path", "path", "node:crypto", "crypto",
    "node:sqlite", "sqlite", "sql.js", "../../platform/adapter.js", "../../../../scripts/adapter.js",
  ].flatMap((specifier) => [
    `import adapter from "${specifier}";`,
    `import "${specifier}";`,
    `export { adapter } from "${specifier}";`,
    `const adapter = require("${specifier}");`,
    `const adapter = import("${specifier}");`,
    `const adapter = import(\`${specifier}\`);`,
    `const dependency = "${specifier}"; const adapter = import(dependency);`,
    `const dependency = "${specifier}"; const adapter = import(\`\${dependency}\`);`,
  ]))("rejects forbidden synthetic dependency: %s", (source) => {
    expect(preparationViolations(source).length).toBeGreaterThan(0);
  });

  it.each([
    "globalThis.crypto.randomUUID()", "crypto.randomUUID()", "Date.now()", "Math.random()",
    "window.location", "document.title", "indexedDB.open('db')", "Date . now ()",
    "globalThis.crypto['randomUUID']()", "globalThis.Math.random()", "import type fs = require('fs')",
    "type Dependency = import('node:fs').Stats", "import(`node:${name}`)", "require(dependency)",
    'const pattern = /^#{1,6}\\s*/u; import "node:fs";',
    'const quotient = numerator / denominator; import("node:fs");',
  ])("rejects synthetic runtime access: %s", (source) => {
    expect(preparationViolations(source).length).toBeGreaterThan(0);
  });

  it.each([
    'require?.("node:fs")', "require?.(moduleName)", "require?.(`node:${name}`)",
    'require?.("node:" + name)', "require(moduleName)", "import(moduleName)", "import(`${moduleName}`)",
    ...["window", "document", "indexedDB", "localStorage", "sessionStorage"].flatMap((key) => [
      `globalThis["${key}"]`, `globalThis[\`${key}\`]`, `globalThis?.["${key}"]`,
    ]),
    ...["Date", "globalThis.Date", "Math", "globalThis.Math", "crypto", "globalThis.crypto"].flatMap((object) => {
      const key = object.endsWith("Date") ? "now" : object.endsWith("Math") ? "random" : "randomUUID";
      return [`${object}["${key}"]()`, `${object}[\`${key}\`]()`, `${object}?.[\`${key}\`]?.()`];
    }),
    'globalThis["crypto"][`randomUUID`]()', "globalThis[`Date`][`now`]()",
    "Date[`${name}`]()", "Math[name]()", "crypto[`${name}`]()", "globalThis[name]",
    "globalThis.crypto[name]()", 'globalThis["Math"][name]()',
    'const host = globalThis["window"]; host.location;',
    "const clock = Date[`now`]; clock();",
  ])("closes optional-call and computed-access dependency probes: %s", (source) => {
    expect(preparationViolations(source).length).toBeGreaterThan(0);
  });

  it("allows pure Core imports, exported types, injected hashes and authored provenance strings", () => {
    expect(preparationViolations(`
      import type { FingerprintImportSha256 } from "../import/fingerprintImportTypes.js";
      import type { Something } from "./types.js";
      import { helper } from "../someCoreHelper.js";
      export { chapterKey } from "./fingerprintPreparationTypes.js";
      const description = "Date.now() and node:fs are not dependencies in a string";
      const label = "window";
      const note = "Date.now is forbidden here";
      const pathDescription = "node:path";
      // import "node:fs";
      /* globalThis["window"]; require?.(moduleName); Date[\`now\`]() */
      const digest = sha256(bytes);
      export async function build(sha256: Sha256Provider) {
        return sha256("payload");
      }
    `)).toEqual([]);
  });
});
