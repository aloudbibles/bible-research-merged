import {
  createScanner,
  LanguageVariant,
  SyntaxKind,
} from "typescript/unstable/ast";

export type ModuleReferenceKind =
  | "type-only"
  | "runtime"
  | "re-export"
  | "dynamic-import"
  | "require";

export interface ModuleReference {
  readonly file: string;
  readonly line: number;
  readonly specifier: string;
  readonly kind: ModuleReferenceKind;
  readonly rule: string;
}

export interface ModuleReferenceScanResult {
  readonly file: string;
  readonly references: readonly ModuleReference[];
  readonly parseErrors: readonly string[];
}

interface ScannerToken {
  readonly kind: SyntaxKind;
  readonly value: string;
  readonly pos: number;
}

function isStringLiteral(kind: SyntaxKind): boolean {
  return kind === SyntaxKind.StringLiteral ||
    kind === SyntaxKind.NoSubstitutionTemplateLiteral;
}

function lineNumber(source: string, pos: number): number {
  return source.slice(0, pos).split(/\r\n|[\n\r]/u).length;
}

function scanTokens(source: string, file: string): readonly ScannerToken[] {
  const scanner = createScanner(
    true,
    file.endsWith(".tsx") || file.endsWith(".jsx")
      ? LanguageVariant.JSX
      : LanguageVariant.Standard,
    source,
  );
  const tokens: ScannerToken[] = [];
  let previousEnd = -1;
  for (;;) {
    const kind = scanner.scan();
    const end = scanner.getTokenEnd();
    const value = scanner.getTokenValue();
    let pos =
      previousEnd >= 0
        ? source.indexOf(value, previousEnd)
        : source.indexOf(value);
    if (pos < 0) pos = Math.max(previousEnd, 0);
    if (kind !== SyntaxKind.EndOfFile && end <= previousEnd) {
      throw new Error(
        `Module reference scanner failed to advance in ${file} at ${end}`,
      );
    }
    previousEnd = end;
    tokens.push({ kind, value, pos });
    if (kind === SyntaxKind.EndOfFile) return tokens;
  }
}

function parseErrors(source: string): readonly string[] {
  const trimmed = source.trimEnd();
  const trailing = trimmed.at(-1);
  if (trailing === "{" || trailing === "(" || trailing === "[") {
    return Object.freeze([
      `${lineNumber(source, source.length)}: syntax may be incomplete`,
    ]);
  }
  return Object.freeze([]);
}

function findStatementEnd(
  tokens: readonly ScannerToken[],
  start: number,
): number {
  for (let index = start; index < tokens.length; index += 1) {
    if (tokens[index]!.kind === SyntaxKind.SemicolonToken ||
        tokens[index]!.kind === SyntaxKind.EndOfFile ||
        (index > start &&
          tokens[index]!.kind === SyntaxKind.ImportKeyword) ||
        (index > start &&
          tokens[index]!.kind === SyntaxKind.ExportKeyword)) {
      return index;
    }
  }
  return tokens.length;
}

function findModuleSpecifier(
  tokens: readonly ScannerToken[],
  start: number,
  end: number,
): ScannerToken | null {
  for (let index = start; index < end - 1; index += 1) {
    if (tokens[index]!.kind === SyntaxKind.FromKeyword &&
        isStringLiteral(tokens[index + 1]!.kind)) {
      return tokens[index + 1]!;
    }
  }
  return null;
}

export function scanModuleReferences(
  file: string,
  source: string,
  rule: string,
): ModuleReferenceScanResult {
  let tokens: readonly ScannerToken[];
  try {
    tokens = scanTokens(source, file);
  } catch (error) {
    return Object.freeze({
      file,
      references: Object.freeze([]),
      parseErrors: Object.freeze([
        `1: ${error instanceof Error ? error.message : String(error)}`,
      ]),
    });
  }

  const references: ModuleReference[] = [];
  const add = (
    token: ScannerToken,
    specifier: string,
    kind: ModuleReferenceKind,
  ) => {
    references.push({
      file,
      line: lineNumber(source, token.pos),
      specifier,
      kind,
      rule,
    });
  };

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index]!;

    if ((token.kind === SyntaxKind.ImportKeyword ||
        token.kind === SyntaxKind.RequireKeyword ||
        (token.kind === SyntaxKind.Identifier && token.value === "require")) &&
        tokens[index + 1]?.kind === SyntaxKind.OpenParenToken &&
        tokens[index + 2] &&
        isStringLiteral(tokens[index + 2]!.kind)) {
      const specifierToken = tokens[index + 2]!;
      let isTypeContext = false;
      if (token.kind === SyntaxKind.ImportKeyword) {
        for (let cursor = index - 1; cursor >= 0 && cursor >= index - 8; cursor -= 1) {
          if (tokens[cursor]!.kind === SyntaxKind.TypeKeyword ||
              tokens[cursor]!.kind === SyntaxKind.TypeOfKeyword) {
            isTypeContext = true;
            break;
          }
          if (tokens[cursor]!.kind === SyntaxKind.SemicolonToken) break;
        }
      }
      add(
        specifierToken,
        specifierToken.value,
        isTypeContext
          ? "type-only"
          : token.kind === SyntaxKind.ImportKeyword
            ? "dynamic-import"
            : "require",
      );
      continue;
    }

    if (token.kind === SyntaxKind.ImportKeyword) {
      const end = findStatementEnd(tokens, index + 1);
      if (tokens[index + 1] &&
          isStringLiteral(tokens[index + 1]!.kind)) {
        add(tokens[index + 1]!, tokens[index + 1]!.value, "runtime");
        continue;
      }

      const importTypeOnly =
        tokens[index + 1]?.kind === SyntaxKind.TypeKeyword;
      const fromToken = findModuleSpecifier(tokens, index + 1, end);
      if (!fromToken) continue;
      const specifier = fromToken.value;
      if (importTypeOnly) {
        add(fromToken, specifier, "type-only");
        continue;
      }

      let braceStart = -1;
      let braceEnd = -1;
      for (let cursor = index + 1; cursor < end; cursor += 1) {
        if (tokens[cursor]!.kind === SyntaxKind.OpenBraceToken) braceStart = cursor;
        if (braceStart >= 0 &&
            tokens[cursor]!.kind === SyntaxKind.CloseBraceToken) {
          braceEnd = cursor;
          break;
        }
      }

      if (braceStart >= 0 && braceEnd >= braceStart) {
        for (let cursor = braceStart + 1; cursor < braceEnd;) {
          if (tokens[cursor]!.kind === SyntaxKind.CommaToken) {
            cursor += 1;
            continue;
          }
          let segmentEnd = cursor;
          let segmentTypeOnly = false;
          for (; segmentEnd < braceEnd; segmentEnd += 1) {
            if (tokens[segmentEnd]!.kind === SyntaxKind.CommaToken) break;
            if (tokens[segmentEnd]!.kind === SyntaxKind.TypeKeyword ||
                (tokens[segmentEnd]!.kind === SyntaxKind.Identifier &&
                  tokens[segmentEnd]!.value === "type")) {
              segmentTypeOnly = true;
            }
          }
          add(
            tokens[cursor]!,
            specifier,
            segmentTypeOnly ? "type-only" : "runtime",
          );
          cursor = segmentEnd < braceEnd ? segmentEnd + 1 : braceEnd;
        }

        for (let cursor = index + 1; cursor < braceStart; cursor += 1) {
          if (tokens[cursor]!.kind === SyntaxKind.Identifier ||
              tokens[cursor]!.kind === SyntaxKind.ThisKeyword) {
            add(tokens[cursor]!, specifier, "runtime");
            break;
          }
        }
      } else {
        add(fromToken, specifier, "runtime");
      }
      continue;
    }

    if (token.kind === SyntaxKind.ExportKeyword) {
      const end = findStatementEnd(tokens, index + 1);
      const exportTypeOnly =
        tokens[index + 1]?.kind === SyntaxKind.TypeKeyword;
      const fromToken = findModuleSpecifier(tokens, index + 1, end);
      if (fromToken) {
        add(
          fromToken,
          fromToken.value,
          exportTypeOnly ? "type-only" : "re-export",
        );
      }
    }
  }

  return Object.freeze({
    file,
    references: Object.freeze(references),
    parseErrors: parseErrors(source),
  });
}
