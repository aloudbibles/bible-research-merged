import type {
  ScriptureSearchSnapshot,
  ScriptureSearchVerseSpan,
} from "./ScriptureSearchSnapshot.js";

export interface ScriptureSearchMatch {
  readonly characterStart: number;
  readonly characterLength: number;
  readonly characterEnd: number;
  readonly matchedText: string;
  readonly captureGroups: readonly (string | undefined)[];
}

export interface ScriptureSearchVerseResult {
  readonly span: ScriptureSearchVerseSpan;
  readonly verseText: string;
  readonly matches: readonly ScriptureSearchMatch[];
}

export type ScriptureSearchResult = ScriptureSearchVerseResult;
export type ScriptureSearchVerseMatch = ScriptureSearchMatch;

export interface ScriptureSearchHighlightSegment {
  readonly text: string;
  readonly marked: boolean;
}

export function getScriptureSearchHighlightSegments(
  verseText: string,
  result: ScriptureSearchVerseResult,
): readonly ScriptureSearchHighlightSegment[] {
  const sorted = [...result.matches]
    .filter((match) => match.characterLength > 0)
    .sort((left, right) => left.characterStart - right.characterStart);
  const segments: ScriptureSearchHighlightSegment[] = [];
  let cursor = 0;
  for (let index = 0; index < sorted.length; index += 1) {
    const match = sorted[index];
    const start = Math.max(0, match.characterStart);
    const end = Math.min(verseText.length, start + match.characterLength);
    if (start < cursor) continue;
    if (cursor < start) {
      segments.push(Object.freeze({ text: verseText.slice(cursor, start), marked: false }));
    }
    segments.push(Object.freeze({
      text: verseText.slice(start, end),
      marked: true,
    }));
    cursor = end;
  }
  if (cursor < verseText.length) {
    segments.push(Object.freeze({ text: verseText.slice(cursor), marked: false }));
  }
  return Object.freeze(segments);
}

export function countScriptureSearchMatches(
  results: readonly ScriptureSearchVerseResult[],
): number {
  return results.reduce(
    (total, result) =>
      total + result.matches.filter((match) => match.characterLength > 0).length,
    0,
  );
}

export class ScriptureSearchRegexError extends Error {
  constructor(pattern: string, options?: ErrorOptions) {
    super(`Invalid Scripture search regular expression: ${pattern}`, options);
    this.name = "ScriptureSearchRegexError";
  }
}

function findContainingSpan(
  snapshot: ScriptureSearchSnapshot,
  start: number,
  end: number,
): { readonly span: ScriptureSearchVerseSpan; readonly index: number } | undefined {
  const spans = snapshot.verseSpans;
  let low = 0;
  let high = spans.length;

  while (low < high) {
    const middle = low + Math.floor((high - low) / 2);
    if (spans[middle].characterStart <= start) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }

  const candidate = spans[low - 1];
  if (
    candidate &&
    candidate.characterStart <= start &&
    end <= candidate.characterStart + candidate.characterLength
  ) {
    return { span: candidate, index: low - 1 };
  }
  return undefined;
}

function freezeSearchMatch(
  characterStart: number,
  matchedText: string,
  captureGroups: readonly (string | undefined)[] = Object.freeze([]),
): ScriptureSearchMatch {
  return Object.freeze({
    characterStart,
    characterLength: matchedText.length,
    characterEnd: characterStart + matchedText.length,
    matchedText,
    captureGroups: Object.freeze([...captureGroups]),
  });
}

function pushGroupedMatch(
  grouped: Map<number, ScriptureSearchMatch[]>,
  spanIndex: number,
  match: ScriptureSearchMatch,
): void {
  const matches = grouped.get(spanIndex);
  if (matches) {
    matches.push(match);
  } else {
    grouped.set(spanIndex, [match]);
  }
}

export function searchWholeCorpusLiteral(
  snapshot: ScriptureSearchSnapshot,
  literal: string,
): readonly ScriptureSearchVerseResult[] {
  if (typeof literal !== "string" || literal.length === 0) {
    return Object.freeze([]);
  }

  const grouped = new Map<number, ScriptureSearchMatch[]>();
  let start = snapshot.wholeText.indexOf(literal);
  while (start >= 0) {
    const end = start + literal.length;
    const containing = findContainingSpan(snapshot, start, end);
    if (containing) {
      const spanIndex = containing.index;
      const relativeStart = start - containing.span.characterStart;
      pushGroupedMatch(grouped, spanIndex, freezeSearchMatch(relativeStart, literal));
    }
    start = snapshot.wholeText.indexOf(literal, start + 1);
  }

  return Object.freeze(Array.from(grouped.entries())
    .sort(([left], [right]) => left - right)
    .map(([spanIndex, matches]) =>
      Object.freeze({
        span: Object.freeze({ ...snapshot.verseSpans[spanIndex] }),
        verseText: snapshot.wholeText.slice(
          snapshot.verseSpans[spanIndex].characterStart,
          snapshot.verseSpans[spanIndex].characterStart +
            snapshot.verseSpans[spanIndex].characterLength,
        ),
        matches: Object.freeze(matches),
      })
    ));
}

export function searchVersesByRegex(
  snapshot: ScriptureSearchSnapshot,
  pattern: string,
  flags = "",
): readonly ScriptureSearchVerseResult[] {
  let regex: RegExp;
  const normalizedFlags = flags.includes("g") ? flags : `${flags}g`;
  try {
    regex = new RegExp(pattern, normalizedFlags);
  } catch (error) {
    throw new ScriptureSearchRegexError(pattern, { cause: error });
  }

  const results: ScriptureSearchVerseResult[] = [];
  for (const span of snapshot.verseSpans) {
    const verseText = snapshot.wholeText.slice(
      span.characterStart,
      span.characterStart + span.characterLength,
    );
    regex.lastIndex = 0;
    const verseMatches: ScriptureSearchMatch[] = [];
    let match: RegExpExecArray | null;
    while ((match = regex.exec(verseText)) !== null) {
      if (match[0].length === 0) {
        if (match.index === verseText.length) {
          break;
        }
        const nextIndex = regex.unicode
          ? advanceUnicodeStringIndex(verseText, match.index)
          : match.index + 1;
        regex.lastIndex = Math.min(nextIndex, verseText.length);
        continue;
      }
      verseMatches.push(freezeSearchMatch(
        match.index,
        match[0],
        match.slice(1),
      ));
    }
    if (verseMatches.length > 0) {
      results.push(Object.freeze({
        span: Object.freeze({ ...span }),
        verseText,
        matches: Object.freeze(verseMatches),
      }));
    }
  }
  return Object.freeze(results);
}

function advanceUnicodeStringIndex(text: string, index: number): number {
  if (index + 1 >= text.length) return index + 1;
  const first = text.charCodeAt(index);
  if (first < 0xd800 || first > 0xdbff) return index + 1;
  const second = text.charCodeAt(index + 1);
  if (second < 0xdc00 || second > 0xdfff) return index + 1;
  return index + 2;
}
