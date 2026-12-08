import {
  getScriptureSearchHighlightSegments,
  type ScriptureSearchResult,
} from "../core/search/index.js";

export function scriptureSearchResultKey(result: ScriptureSearchResult): string {
  return `${result.span.workCode}-${result.span.absoluteChapterNumber}-${result.span.verseNumber}`;
}

export function highlightScriptureSearchResult(result: ScriptureSearchResult) {
  return getScriptureSearchHighlightSegments(result.verseText, result).map(
    (segment, index) =>
      segment.marked
        ? <mark key={index}>{segment.text}</mark>
        : <span key={index}>{segment.text}</span>,
  );
}
