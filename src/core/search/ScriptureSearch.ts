import type {
  ScriptureSearchSnapshot,
  ScriptureSearchVerseSpan,
} from "./ScriptureSearchSnapshot.js";

export interface ScriptureLiteralSearchMatch {
  readonly characterStart: number;
  readonly characterLength: number;
  readonly characterEnd: number;
  readonly matchedText: string;
  readonly verseSpans: readonly ScriptureSearchVerseSpan[];
}

export interface ScriptureRegexSearchMatch {
  readonly span: ScriptureSearchVerseSpan;
  readonly characterStart: number;
  readonly characterLength: number;
  readonly characterEnd: number;
  readonly matchedText: string;
  readonly captureGroups: readonly (string | undefined)[];
}

export class ScriptureSearchRegexError extends Error {
  constructor(pattern: string, options?: ErrorOptions) {
    super(`Invalid Scripture search regular expression: ${pattern}`, options);
    this.name = "ScriptureSearchRegexError";
  }
}

export function searchWholeCorpusLiteral(
  snapshot: ScriptureSearchSnapshot,
  literal: string,
): readonly ScriptureLiteralSearchMatch[] {
  if (typeof literal !== "string" || literal.length === 0) {
    return Object.freeze([]);
  }

  const matches: ScriptureLiteralSearchMatch[] = [];
  let start = snapshot.wholeText.indexOf(literal);
  while (start >= 0) {
    const end = start + literal.length;
    const containingSpans = snapshot.verseSpans.filter((span) =>
      span.characterStart < end &&
      span.characterStart + span.characterLength > start
    );
    matches.push(Object.freeze({
      characterStart: start,
      characterLength: literal.length,
      characterEnd: end,
      matchedText: literal,
      verseSpans: Object.freeze(containingSpans.map((span) => Object.freeze({ ...span }))),
    }));
    start = snapshot.wholeText.indexOf(literal, start + 1);
  }
  return Object.freeze(matches);
}

export function searchScriptureLiteral(
  snapshot: ScriptureSearchSnapshot,
  literal: string,
): readonly ScriptureLiteralSearchMatch[] {
  return searchWholeCorpusLiteral(snapshot, literal);
}

export function searchVersesByRegex(
  snapshot: ScriptureSearchSnapshot,
  pattern: string,
  flags = "",
): readonly ScriptureRegexSearchMatch[] {
  let regex: RegExp;
  const normalizedFlags = flags.includes("g") ? flags : `${flags}g`;
  try {
    regex = new RegExp(pattern, normalizedFlags);
  } catch (error) {
    throw new ScriptureSearchRegexError(pattern, { cause: error });
  }

  const matches: ScriptureRegexSearchMatch[] = [];
  for (const span of snapshot.verseSpans) {
    const verseText = snapshot.wholeText.slice(
      span.characterStart,
      span.characterStart + span.characterLength,
    );
    regex.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(verseText)) !== null) {
      const absoluteStart = span.characterStart + match.index;
      matches.push(Object.freeze({
        span: Object.freeze({ ...span }),
        characterStart: absoluteStart,
        characterLength: match[0].length,
        characterEnd: absoluteStart + match[0].length,
        matchedText: match[0],
        captureGroups: Object.freeze(match.slice(1).map((group) => group)),
      }));
      if (match[0].length === 0) {
        regex.lastIndex = match.index + 1;
      }
    }
  }
  return Object.freeze(matches);
}

export function searchScriptureVersesByRegex(
  snapshot: ScriptureSearchSnapshot,
  pattern: string,
  flags = "",
): readonly ScriptureRegexSearchMatch[] {
  return searchVersesByRegex(snapshot, pattern, flags);
}
